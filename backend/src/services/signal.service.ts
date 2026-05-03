import { randomUUID } from "node:crypto";
import type { Incident } from "@prisma/client";
import type { ComponentType } from "../constants/incident.constants";
import type { Severity } from "../constants/severity.constants";
import { logger } from "../config/logger";
import type { SignalJobData } from "../queues/signal.queue";
import { IncidentRepository, type CreateIncidentInput } from "../repositories/incident.repository";
import { SignalRepository } from "../repositories/signal.repository";
import type { RawSignal } from "../models/rawSignal.model";
import { AlertStrategyFactory } from "../strategies/alert/AlertStrategyFactory";
import type { AlertStrategy } from "../strategies/alert/AlertStrategy";
import { retry } from "../utils/retry";
import type { SignalInput } from "../validators/signal.validator";
import type { IncidentAuditEventInput } from "./incidentAudit.service";
import { incidentAuditService } from "./incidentAudit.service";
import { signalAggregateService } from "./signalAggregate.service";
import { env } from "../config/env";
import { broadcastIncidentUpdate } from "../controllers/sse.controller";

const componentSeverity: Record<ComponentType, Severity> = {
  RDBMS: "P0",
  QUEUE: "P1",
  MCP: "P1",
  API: "P1",
  CACHE: "P2",
  NOSQL: "P2"
};

export interface DebounceStore {
  reserve(componentId: string, incidentId: string, ttlSeconds: number): Promise<boolean>;
  getIncidentId(componentId: string): Promise<string | null>;
  clear(componentId: string): Promise<void>;
}

export interface SignalRepositoryPort {
  create(rawSignal: RawSignal): Promise<{ id: string; incidentId?: string }>;
  linkToIncident(rawSignalId: string, incidentId: string): Promise<void>;
}

export interface IncidentRepositoryPort {
  create(input: CreateIncidentInput): Promise<Incident>;
  incrementSignalCount(id: string, lastSignalAt: Date): Promise<Incident>;
}

export interface DashboardCachePort {
  updateCache(): Promise<unknown>;
}

export interface MetricsRecorderPort {
  recordAcceptedSignal?(): void;
  recordProcessedSignal(): void;
  recordDebounceHit?(): void;
  recordDebounceMiss?(): void;
  recordIncidentCreated?(): void;
}

export interface AuditLoggerPort {
  logEvent(input: IncidentAuditEventInput): Promise<void>;
}

export interface SignalAggregateRecorderPort {
  recordSignal(params: {
    timestamp: Date;
    componentType: string;
    severity: string;
    incidentCreated: boolean;
  }): Promise<void>;
}

class LazyDashboardCache implements DashboardCachePort {
  async updateCache(): Promise<unknown> {
    const { dashboardService } = await import("./dashboard.service");
    return dashboardService.updateCache();
  }
}

class LazyMetricsRecorder implements MetricsRecorderPort {
  recordAcceptedSignal(): void {
    void import("./metrics.service").then(({ metricsService }) => {
      metricsService.recordAcceptedSignal();
    });
  }

  recordProcessedSignal(): void {
    void import("./metrics.service").then(({ metricsService }) => {
      metricsService.recordProcessedSignal();
    });
  }

  recordDebounceHit(): void {
    void import("./metrics.service").then(({ metricsService }) => {
      metricsService.recordDebounceHit();
    });
  }

  recordDebounceMiss(): void {
    void import("./metrics.service").then(({ metricsService }) => {
      metricsService.recordDebounceMiss();
    });
  }

  recordIncidentCreated(): void {
    void import("./metrics.service").then(({ metricsService }) => {
      metricsService.recordIncidentCreated();
    });
  }
}

class LazyAuditLogger implements AuditLoggerPort {
  async logEvent(input: IncidentAuditEventInput): Promise<void> {
    await incidentAuditService.logEvent(input);
  }
}

class LazySignalAggregateRecorder implements SignalAggregateRecorderPort {
  async recordSignal(params: {
    timestamp: Date;
    componentType: string;
    severity: string;
    incidentCreated: boolean;
  }): Promise<void> {
    await signalAggregateService.recordSignal(params);
  }
}

export class RedisDebounceStore implements DebounceStore {
  private key(componentId: string): string {
    return `debounce:component:${componentId}`;
  }

  async reserve(componentId: string, incidentId: string, ttlSeconds: number): Promise<boolean> {
    const { redisConnection } = await import("../config/redis");
    const result = await redisConnection.call("SET", this.key(componentId), incidentId, "EX", ttlSeconds, "NX");
    return result === "OK";
  }

  async getIncidentId(componentId: string): Promise<string | null> {
    const { redisConnection } = await import("../config/redis");
    return redisConnection.get(this.key(componentId));
  }

  async clear(componentId: string): Promise<void> {
    const { redisConnection } = await import("../config/redis");
    await redisConnection.del(this.key(componentId));
  }
}

export interface AlertFactory {
  create(componentType: ComponentType): AlertStrategy;
}

export class SignalService {
  constructor(
    private readonly signalRepository: SignalRepositoryPort = new SignalRepository(),
    private readonly incidentRepository: IncidentRepositoryPort = new IncidentRepository(),
    private readonly debounceStore: DebounceStore = new RedisDebounceStore(),
    private readonly dashboardCache: DashboardCachePort = new LazyDashboardCache(),
    private readonly alertFactory: AlertFactory = AlertStrategyFactory,
    private readonly metricsRecorder: MetricsRecorderPort = new LazyMetricsRecorder(),
    private readonly auditLogger: AuditLoggerPort = new LazyAuditLogger(),
    private readonly signalAggregateRecorder: SignalAggregateRecorderPort = new LazySignalAggregateRecorder()
  ) {}

  async acceptSignal(input: SignalInput): Promise<void> {
    const { addSignalJob } = await import("../queues/signal.queue");
    await addSignalJob(input);
    this.metricsRecorder.recordAcceptedSignal?.();
  }

  async processSignalJob(
    jobData: SignalJobData,
    queueJobId?: string
  ): Promise<{ incidentId: string; created: boolean }> {
    return this.processSignal(
      {
        ...jobData,
        timestamp: new Date(jobData.timestamp)
      },
      queueJobId
    );
  }

  async processSignal(
    input: SignalInput,
    queueJobId?: string
  ): Promise<{ incidentId: string; created: boolean }> {
    const rawSignal = await retry(() =>
      this.signalRepository.create({
        queueJobId,
        componentId: input.componentId,
        componentType: input.componentType,
        severity: input.severity,
        message: input.message,
        payload: input.payload,
        timestamp: input.timestamp,
        receivedAt: new Date()
      })
    );

    if (rawSignal.incidentId) {
      await this.dashboardCache.updateCache();
      this.metricsRecorder.recordProcessedSignal();
      logger.info(
        { incidentId: rawSignal.incidentId, componentId: input.componentId, queueJobId },
        "Signal job was already linked; skipping duplicate workflow mutation"
      );
      return { incidentId: rawSignal.incidentId, created: false };
    }

    const proposedIncidentId = randomUUID();
    const reserved = await this.debounceStore.reserve(
      input.componentId,
      proposedIncidentId,
      env.DEBOUNCE_WINDOW_SECONDS
    );

    let incidentId: string = proposedIncidentId;
    let created = false;

    if (reserved) {
      this.metricsRecorder.recordDebounceMiss?.();
      try {
        const incident = await retry(() =>
          this.incidentRepository.create({
            id: proposedIncidentId,
            ...this.toIncidentInput(input)
          })
        );
        created = true;
        this.metricsRecorder.recordIncidentCreated?.();
        await this.logAudit({
          incidentId: incident.id,
          action: "INCIDENT_CREATED",
          toStatus: incident.status,
          message: "Incident created from first signal in debounce window",
          metadata: {
            componentId: input.componentId,
            componentType: input.componentType,
            queueJobId
          }
        });
        await this.alertFactory.create(input.componentType).alert(input, incident);
      } catch (error) {
        await this.debounceStore.clear(input.componentId);
        throw error;
      }
    } else {
      this.metricsRecorder.recordDebounceHit?.();
      incidentId = await this.waitForIncidentId(input.componentId);
      await retry(() => this.incidentRepository.incrementSignalCount(incidentId, input.timestamp), {
        attempts: 8,
        delayMs: 100
      });
      await this.logAudit({
        incidentId,
        action: "SIGNAL_COUNT_UPDATED",
        message: "Signal linked to existing incident within debounce window",
        metadata: {
          componentId: input.componentId,
          componentType: input.componentType,
          queueJobId
        }
      });
    }

    await retry(() => this.signalRepository.linkToIncident(rawSignal.id, incidentId));
    await this.logAudit({
      incidentId,
      action: "SIGNAL_LINKED",
      message: "Raw signal linked to incident",
      metadata: {
        rawSignalId: rawSignal.id,
        queueJobId
      }
    });
    await this.recordAggregate({
      timestamp: input.timestamp,
      componentType: input.componentType,
      severity: input.severity,
      incidentCreated: created
    });
    await this.dashboardCache.updateCache();
    this.metricsRecorder.recordProcessedSignal();
    broadcastIncidentUpdate({
      type: created ? "INCIDENT_CREATED" : "SIGNAL_ADDED",
      incidentId,
      componentId: input.componentId,
      severity: input.severity,
      timestamp: new Date().toISOString()
    });

    logger.info({ incidentId, componentId: input.componentId, created }, "Signal processed");
    return { incidentId, created };
  }

  private toIncidentInput(input: SignalInput): CreateIncidentInput {
    return {
      componentId: input.componentId,
      componentType: input.componentType,
      severity: componentSeverity[input.componentType],
      title: `${input.componentType} incident on ${input.componentId}: ${input.message}`.slice(0, 240),
      firstSignalAt: input.timestamp,
      lastSignalAt: input.timestamp
    };
  }

  private async waitForIncidentId(componentId: string): Promise<string> {
    return retry(
      async () => {
        const incidentId = await this.debounceStore.getIncidentId(componentId);
        if (!incidentId) {
          throw new Error(`Debounce key missing for component ${componentId}`);
        }
        return incidentId;
      },
      { attempts: 5, delayMs: 50 }
    );
  }

  private async logAudit(input: IncidentAuditEventInput): Promise<void> {
    try {
      await this.auditLogger.logEvent(input);
    } catch (error) {
      logger.warn({ error, incidentId: input.incidentId, action: input.action }, "Unable to write incident audit log");
    }
  }

  private async recordAggregate(params: {
    timestamp: Date;
    componentType: string;
    severity: string;
    incidentCreated: boolean;
  }): Promise<void> {
    try {
      await this.signalAggregateRecorder.recordSignal(params);
    } catch (error) {
      logger.warn({ error, componentType: params.componentType }, "Unable to write signal aggregate bucket");
    }
  }
}

export const signalService = new SignalService();

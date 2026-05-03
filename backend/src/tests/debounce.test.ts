import type { Incident } from "@prisma/client";
import type { ComponentType } from "../constants/incident.constants";
import type { Severity } from "../constants/severity.constants";
import type { RawSignal } from "../models/rawSignal.model";
import type { CreateIncidentInput } from "../repositories/incident.repository";
import type { AlertStrategy } from "../strategies/alert/AlertStrategy";
import {
  SignalService,
  type AuditLoggerPort,
  type AlertFactory,
  type SignalAggregateRecorderPort,
  type DashboardCachePort,
  type DebounceStore,
  type IncidentRepositoryPort,
  type MetricsRecorderPort,
  type SignalRepositoryPort
} from "../services/signal.service";
import type { SignalInput } from "../validators/signal.validator";

class MemoryDebounceStore implements DebounceStore {
  private readonly values = new Map<string, string>();

  async reserve(componentId: string, incidentId: string, _ttlSeconds: number): Promise<boolean> {
    if (this.values.has(componentId)) {
      return false;
    }
    this.values.set(componentId, incidentId);
    return true;
  }

  async getIncidentId(componentId: string): Promise<string | null> {
    return this.values.get(componentId) ?? null;
  }

  async clear(componentId: string): Promise<void> {
    this.values.delete(componentId);
  }
}

class FakeSignalRepository implements SignalRepositoryPort {
  readonly rawSignals: Array<RawSignal & { id: string }> = [];

  async create(rawSignal: RawSignal): Promise<{ id: string; incidentId?: string }> {
    if (rawSignal.queueJobId) {
      const existingRawSignal = this.rawSignals.find((item) => item.queueJobId === rawSignal.queueJobId);
      if (existingRawSignal) {
        return { id: existingRawSignal.id, incidentId: existingRawSignal.incidentId };
      }
    }

    const id = `raw-${this.rawSignals.length + 1}`;
    this.rawSignals.push({ ...rawSignal, id });
    return { id };
  }

  async linkToIncident(rawSignalId: string, incidentId: string): Promise<void> {
    const rawSignal = this.rawSignals.find((item) => item.id === rawSignalId);
    if (rawSignal) {
      rawSignal.incidentId = incidentId;
    }
  }
}

class FakeIncidentRepository implements IncidentRepositoryPort {
  readonly incidents = new Map<string, Incident>();
  createCalls = 0;

  async create(input: CreateIncidentInput): Promise<Incident> {
    this.createCalls += 1;
    const now = new Date("2026-04-30T10:00:00Z");
    const incident: Incident = {
      id: input.id ?? "incident-1",
      componentId: input.componentId,
      componentType: input.componentType,
      severity: input.severity,
      status: "OPEN",
      title: input.title,
      signalCount: 1,
      firstSignalAt: input.firstSignalAt,
      lastSignalAt: input.lastSignalAt,
      createdAt: now,
      updatedAt: now
    };
    this.incidents.set(incident.id, incident);
    return incident;
  }

  async incrementSignalCount(id: string, lastSignalAt: Date): Promise<Incident> {
    const incident = this.incidents.get(id);
    if (!incident) {
      throw new Error("Incident not found");
    }
    const updatedIncident = {
      ...incident,
      signalCount: incident.signalCount + 1,
      lastSignalAt,
      updatedAt: lastSignalAt
    };
    this.incidents.set(id, updatedIncident);
    return updatedIncident;
  }
}

const dashboardCache: DashboardCachePort = {
  async updateCache(): Promise<unknown> {
    return undefined;
  }
};

const alertFactory: AlertFactory = {
  create(_componentType: ComponentType): AlertStrategy {
    return {
      async alert(_signal: SignalInput, _incident: Incident): Promise<void> {
        return undefined;
      }
    };
  }
};

const metricsRecorder: MetricsRecorderPort = {
  recordProcessedSignal(): void {
    return undefined;
  }
};

const auditLogger: AuditLoggerPort = {
  async logEvent(): Promise<void> {
    return undefined;
  }
};

const aggregateRecorder: SignalAggregateRecorderPort = {
  async recordSignal(): Promise<void> {
    return undefined;
  }
};

const buildSignal = (sequence: number): SignalInput => ({
  componentId: "CACHE_CLUSTER_01",
  componentType: "CACHE",
  severity: "P2" as Severity,
  message: `Redis latency spike ${sequence}`,
  payload: {
    latency: "900ms",
    host: "redis-01"
  },
  timestamp: new Date(`2026-04-30T10:00:${String(sequence % 10).padStart(2, "0")}Z`)
});

describe("debounce logic", () => {
  it("creates one incident for repeated component signals and links every raw signal", async () => {
    const signalRepository = new FakeSignalRepository();
    const incidentRepository = new FakeIncidentRepository();
    const service = new SignalService(
      signalRepository,
      incidentRepository,
      new MemoryDebounceStore(),
      dashboardCache,
      alertFactory,
      metricsRecorder,
      auditLogger,
      aggregateRecorder
    );

    for (let index = 0; index < 100; index += 1) {
      await service.processSignal(buildSignal(index));
    }

    const incidents = [...incidentRepository.incidents.values()];
    expect(incidentRepository.createCalls).toBe(1);
    expect(incidents).toHaveLength(1);
    expect(incidents[0].signalCount).toBe(100);
    expect(signalRepository.rawSignals).toHaveLength(100);
    expect(new Set(signalRepository.rawSignals.map((signal) => signal.incidentId)).size).toBe(1);
  });

  it("does not duplicate raw signals or increment incidents when a queue job is retried", async () => {
    const signalRepository = new FakeSignalRepository();
    const incidentRepository = new FakeIncidentRepository();
    const service = new SignalService(
      signalRepository,
      incidentRepository,
      new MemoryDebounceStore(),
      dashboardCache,
      alertFactory,
      metricsRecorder,
      auditLogger,
      aggregateRecorder
    );

    await service.processSignal(buildSignal(0), "queue-job-1");
    await service.processSignal(buildSignal(0), "queue-job-1");

    const incidents = [...incidentRepository.incidents.values()];
    expect(incidentRepository.createCalls).toBe(1);
    expect(incidents).toHaveLength(1);
    expect(incidents[0].signalCount).toBe(1);
    expect(signalRepository.rawSignals).toHaveLength(1);
    expect(signalRepository.rawSignals[0].incidentId).toBe(incidents[0].id);
  });
});

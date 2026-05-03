import type { Incident } from "@prisma/client";
import type { RawSignal } from "../models/rawSignal.model";
import type { CreateIncidentInput } from "../repositories/incident.repository";
import { SignalService } from "../services/signal.service";
import type {
  AlertFactory,
  AuditLoggerPort,
  DashboardCachePort,
  DebounceStore,
  IncidentRepositoryPort,
  MetricsRecorderPort,
  SignalAggregateRecorderPort,
  SignalRepositoryPort
} from "../services/signal.service";
import { IncidentStateFactory } from "../states/incident/IncidentStateFactory";
import type { AlertStrategy } from "../strategies/alert/AlertStrategy";
import { ApiError } from "../utils/apiError";
import { rcaSchema } from "../validators/rca.validator";
import type { SignalInput } from "../validators/signal.validator";

class MemDebounce implements DebounceStore {
  private readonly store = new Map<string, string>();

  async reserve(componentId: string, incidentId: string, _ttlSeconds: number): Promise<boolean> {
    if (this.store.has(componentId)) return false;
    this.store.set(componentId, incidentId);
    return true;
  }

  async getIncidentId(componentId: string): Promise<string | null> {
    return this.store.get(componentId) ?? null;
  }

  async clear(componentId: string): Promise<void> {
    this.store.delete(componentId);
  }
}

class MemSignalRepo implements SignalRepositoryPort {
  readonly signals: Array<RawSignal & { id: string; incidentId?: string }> = [];

  async create(signal: RawSignal): Promise<{ id: string }> {
    const id = `sig-${this.signals.length + 1}`;
    this.signals.push({ ...signal, id });
    return { id };
  }

  async linkToIncident(id: string, incidentId: string): Promise<void> {
    const signal = this.signals.find((item) => item.id === id);
    if (signal) signal.incidentId = incidentId;
  }
}

class MemIncidentRepo implements IncidentRepositoryPort {
  readonly incidents = new Map<string, Incident>();

  async create(input: CreateIncidentInput): Promise<Incident> {
    const incident: Incident = {
      id: input.id ?? "inc-1",
      componentId: input.componentId,
      componentType: input.componentType as Incident["componentType"],
      severity: input.severity as Incident["severity"],
      status: "OPEN",
      title: input.title,
      signalCount: 1,
      firstSignalAt: input.firstSignalAt,
      lastSignalAt: input.lastSignalAt,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.incidents.set(incident.id, incident);
    return incident;
  }

  async incrementSignalCount(id: string, lastSignalAt: Date): Promise<Incident> {
    const incident = this.incidents.get(id);
    if (!incident) {
      throw new Error("Incident missing");
    }
    incident.signalCount += 1;
    incident.lastSignalAt = lastSignalAt;
    incident.updatedAt = new Date();
    return incident;
  }
}

const noopCache: DashboardCachePort = { async updateCache() {} };
const noopAlertFactory: AlertFactory = { create: () => ({ async alert() {} }) as AlertStrategy };
const noopMetrics: MetricsRecorderPort = { recordProcessedSignal() {} };
const noopAudit: AuditLoggerPort = { async logEvent() {} };
const noopAggregate: SignalAggregateRecorderPort = { async recordSignal() {} };

function makeService() {
  const debounce = new MemDebounce();
  const incidentRepo = new MemIncidentRepo();
  const signalRepo = new MemSignalRepo();
  const service = new SignalService(
    signalRepo,
    incidentRepo,
    debounce,
    noopCache,
    noopAlertFactory,
    noopMetrics,
    noopAudit,
    noopAggregate
  );

  return { service, incidentRepo, signalRepo };
}

function makeSignal(componentId = "DB_PRIMARY_01"): SignalInput {
  return {
    componentId,
    componentType: "RDBMS",
    severity: "P0",
    message: "Connection timeout",
    payload: { host: "db-01" },
    timestamp: new Date()
  };
}

describe("Full pipeline integration", () => {
  it("creates one incident for 5 signals on the same component", async () => {
    const { service, incidentRepo, signalRepo } = makeService();
    const signal = makeSignal();

    for (let index = 0; index < 5; index += 1) {
      await service.processSignal({ ...signal, timestamp: new Date() });
    }

    expect(incidentRepo.incidents.size).toBe(1);
    const incident = [...incidentRepo.incidents.values()][0];
    expect(incident.signalCount).toBe(5);
    expect(signalRepo.signals.every((item) => item.incidentId === incident.id)).toBe(true);
  });

  it("creates separate incidents for different components", async () => {
    const { service, incidentRepo } = makeService();
    await service.processSignal(makeSignal("DB_PRIMARY_01"));
    await service.processSignal(makeSignal("CACHE_CLUSTER_01"));

    expect(incidentRepo.incidents.size).toBe(2);
  });

  it("rejects CLOSED transition without RCA via state machine", () => {
    const openState = IncidentStateFactory.create("OPEN");
    expect(() =>
      openState.transitionTo("CLOSED", {
        incident: { rcaRecord: null } as never
      })
    ).toThrow(ApiError);
  });

  it("rejects invalid RCA (end before start)", () => {
    expect(() =>
      rcaSchema.parse({
        incidentStartTime: "2026-05-01T10:00:00Z",
        incidentEndTime: "2026-05-01T09:00:00Z",
        rootCauseCategory: "NETWORK_PARTITION",
        fixApplied: "Rerouted traffic",
        preventionSteps: "Add redundant paths"
      })
    ).toThrow();
  });

  it("accepts a valid full RCA payload", () => {
    const rca = rcaSchema.parse({
      incidentStartTime: "2026-05-01T10:00:00Z",
      incidentEndTime: "2026-05-01T10:30:00Z",
      rootCauseCategory: "NETWORK_PARTITION",
      fixApplied: "Rerouted traffic",
      preventionSteps: "Add redundant paths"
    });
    expect(rca).toBeDefined();
  });
});

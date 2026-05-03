import type { RcaRecord } from "./rca.types";

export type Severity = "P0" | "P1" | "P2" | "P3";
export type IncidentStatus = "OPEN" | "INVESTIGATING" | "RESOLVED" | "CLOSED";
export type ComponentType = "RDBMS" | "QUEUE" | "MCP" | "API" | "CACHE" | "NOSQL";

export interface Incident {
  id: string;
  componentId: string;
  componentType: ComponentType;
  severity: Severity;
  status: IncidentStatus;
  title: string;
  signalCount: number;
  firstSignalAt: string;
  lastSignalAt: string;
  createdAt: string;
  updatedAt: string;
  rcaRecord?: RcaRecord | null;
}

export interface IncidentListResponse {
  incidents: Incident[];
  total: number;
  page: number;
  limit: number;
}

export interface DashboardMetrics {
  dashboard: {
    totalActive: number;
    p0Count: number;
    investigatingCount: number;
    resolvedCount: number;
  };
  queue: {
    waiting: number;
    active: number;
    delayed: number;
    failed: number;
    completed: number;
  };
  acceptedSignalsPerSecond: number;
  processedSignalsPerSecond: number;
  debounceHits: number;
  debounceMisses: number;
  incidentsCreated: number;
  rawSignalsStored: number;
}

export interface SignalAggregateBucket {
  bucketStart: string;
  bucketSize: string;
  componentType: string;
  severity: string;
  signalCount: number;
  incidentCount: number;
}

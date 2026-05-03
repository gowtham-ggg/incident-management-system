import type { ComponentType, Severity } from "./incident.types";

export interface RawSignal {
  id: string;
  incidentId?: string;
  componentId: string;
  componentType: ComponentType;
  severity: Severity;
  message: string;
  payload: Record<string, unknown>;
  timestamp: string;
  receivedAt: string;
}

export interface SignalRequest {
  componentId: string;
  componentType: ComponentType;
  severity: Severity;
  message: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

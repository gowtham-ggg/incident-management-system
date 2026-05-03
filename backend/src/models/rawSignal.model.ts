import { Schema, model, models, type HydratedDocument } from "mongoose";
import type { ComponentType } from "../constants/incident.constants";
import type { Severity } from "../constants/severity.constants";

export interface RawSignal {
  queueJobId?: string;
  incidentId?: string;
  componentId: string;
  componentType: ComponentType;
  severity: Severity;
  message: string;
  payload: Record<string, unknown>;
  timestamp: Date;
  receivedAt: Date;
}

export type RawSignalDocument = HydratedDocument<RawSignal>;

const rawSignalSchema = new Schema<RawSignal>(
  {
    queueJobId: { type: String, index: true, unique: true, sparse: true },
    incidentId: { type: String, index: true },
    componentId: { type: String, required: true, index: true },
    componentType: {
      type: String,
      required: true,
      enum: ["RDBMS", "QUEUE", "MCP", "API", "CACHE", "NOSQL"]
    },
    severity: {
      type: String,
      required: true,
      enum: ["P0", "P1", "P2", "P3"]
    },
    message: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true, default: {} },
    timestamp: { type: Date, required: true },
    receivedAt: { type: Date, required: true, default: Date.now }
  },
  {
    collection: "raw_signals",
    versionKey: false
  }
);

rawSignalSchema.index({ incidentId: 1, timestamp: -1 });
rawSignalSchema.index({ componentId: 1, timestamp: -1 });
// Raw signals are operational telemetry - 90-day retention matches typical SRE audit requirements.
// Incidents and RCA records in PostgreSQL are kept indefinitely as the authoritative record.
rawSignalSchema.index({ receivedAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const RawSignalModel =
  models.RawSignal ?? model<RawSignal>("RawSignal", rawSignalSchema);

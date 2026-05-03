import { z } from "zod";
import { COMPONENT_TYPES } from "../constants/incident.constants";
import { SEVERITIES } from "../constants/severity.constants";

export const signalSchema = z.object({
  componentId: z.string().trim().min(1).max(120),
  componentType: z.enum(COMPONENT_TYPES),
  severity: z.enum(SEVERITIES),
  message: z.string().trim().min(1).max(1000),
  payload: z.record(z.unknown()).default({}),
  timestamp: z.coerce.date()
});

export type SignalInput = z.infer<typeof signalSchema>;

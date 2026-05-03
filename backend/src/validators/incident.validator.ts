import { z } from "zod";
import { INCIDENT_STATUSES } from "../constants/incident.constants";

export const updateIncidentStatusSchema = z.object({
  status: z.enum(INCIDENT_STATUSES)
});

export type UpdateIncidentStatusInput = z.infer<typeof updateIncidentStatusSchema>;

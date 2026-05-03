import { z } from "zod";

export const rcaSchema = z
  .object({
    incidentStartTime: z.coerce.date(),
    incidentEndTime: z.coerce.date(),
    rootCauseCategory: z.string().trim().min(2).max(120),
    fixApplied: z.string().trim().min(5).max(4000),
    preventionSteps: z.string().trim().min(5).max(4000)
  })
  .refine((value) => value.incidentEndTime > value.incidentStartTime, {
    message: "Incident end time must be after incident start time",
    path: ["incidentEndTime"]
  });

export type RcaInput = z.infer<typeof rcaSchema>;

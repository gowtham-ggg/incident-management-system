import type { RcaRecord } from "@prisma/client";
import { prisma } from "../config/postgres";

export interface UpsertRcaInput {
  incidentId: string;
  incidentStartTime: Date;
  incidentEndTime: Date;
  rootCauseCategory: string;
  fixApplied: string;
  preventionSteps: string;
  mttrMinutes: number;
}

export class RcaRepository {
  async upsert(input: UpsertRcaInput): Promise<RcaRecord> {
    return prisma.rcaRecord.upsert({
      where: { incidentId: input.incidentId },
      create: input,
      update: {
        incidentStartTime: input.incidentStartTime,
        incidentEndTime: input.incidentEndTime,
        rootCauseCategory: input.rootCauseCategory,
        fixApplied: input.fixApplied,
        preventionSteps: input.preventionSteps,
        mttrMinutes: input.mttrMinutes
      }
    });
  }

  async findByIncidentId(incidentId: string): Promise<RcaRecord | null> {
    return prisma.rcaRecord.findUnique({
      where: { incidentId }
    });
  }
}

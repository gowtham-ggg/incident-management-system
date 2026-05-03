import type { IncidentAuditLog, Prisma } from "@prisma/client";
import { prisma } from "../config/postgres";

export interface CreateIncidentAuditLogInput {
  incidentId: string;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  message: string;
  metadata?: Prisma.InputJsonValue;
}

export class IncidentAuditLogRepository {
  async create(input: CreateIncidentAuditLogInput): Promise<IncidentAuditLog> {
    return prisma.incidentAuditLog.create({
      data: {
        incidentId: input.incidentId,
        action: input.action,
        fromStatus: input.fromStatus ?? null,
        toStatus: input.toStatus ?? null,
        message: input.message,
        metadata: input.metadata
      }
    });
  }

  async listByIncidentId(incidentId: string): Promise<IncidentAuditLog[]> {
    return prisma.incidentAuditLog.findMany({
      where: { incidentId },
      orderBy: { createdAt: "asc" }
    });
  }
}

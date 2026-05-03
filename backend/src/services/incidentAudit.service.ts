import type { Prisma } from "@prisma/client";
import { IncidentAuditLogRepository } from "../repositories/incidentAuditLog.repository";

export interface IncidentAuditEventInput {
  incidentId: string;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  message: string;
  metadata?: Prisma.InputJsonValue;
}

export class IncidentAuditService {
  constructor(private readonly auditRepository = new IncidentAuditLogRepository()) {}

  async logEvent(input: IncidentAuditEventInput): Promise<void> {
    await this.auditRepository.create(input);
  }

  async listIncidentEvents(incidentId: string) {
    return this.auditRepository.listByIncidentId(incidentId);
  }
}

export const incidentAuditService = new IncidentAuditService();

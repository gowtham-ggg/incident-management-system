export interface IncidentAuditLog {
  id: string;
  incidentId: string;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  message: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

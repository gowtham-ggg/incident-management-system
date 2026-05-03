import { request } from "./client";
import type { DashboardMetrics, Incident, IncidentListResponse, IncidentStatus, SignalAggregateBucket } from "../types/incident.types";
import type { RawSignal } from "../types/signal.types";
import type { RcaRecord, RcaRequest } from "../types/rca.types";
import type { IncidentAuditLog } from "../types/audit.types";
import type { FailedQueueJobsResponse } from "../types/queue.types";

export const incidentApi = {
  list: (params: { status?: IncidentStatus; page?: number; limit?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<IncidentListResponse>(`/incidents${suffix}`);
  },
  get: (id: string) => request<Incident>(`/incidents/${id}`),
  signals: (id: string) => request<RawSignal[]>(`/incidents/${id}/signals`),
  auditLogs: (id: string) => request<IncidentAuditLog[]>(`/incidents/${id}/audit-logs`),
  updateStatus: (id: string, status: IncidentStatus) =>
    request<Incident>(`/incidents/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    }),
  saveRca: (id: string, rca: RcaRequest) =>
    request<RcaRecord>(`/incidents/${id}/rca`, {
      method: "POST",
      body: JSON.stringify(rca)
    }),
  metrics: () => request<DashboardMetrics>("/metrics/system"),
  metricsTimeseries: (params: { from?: string; to?: string; componentType?: string; severity?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    if (params.componentType) query.set("componentType", params.componentType);
    if (params.severity) query.set("severity", params.severity);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request<SignalAggregateBucket[]>(`/metrics/timeseries${suffix}`);
  },
  failedJobs: () => request<FailedQueueJobsResponse>("/queue/failed"),
  retryFailedJob: (jobId: string) =>
    request<{ jobId: string }>(`/queue/failed/${jobId}/retry`, {
      method: "POST"
    })
};

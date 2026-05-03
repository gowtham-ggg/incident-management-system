export interface RcaRecord {
  id: string;
  incidentId: string;
  incidentStartTime: string;
  incidentEndTime: string;
  rootCauseCategory: string;
  fixApplied: string;
  preventionSteps: string;
  mttrMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface RcaRequest {
  incidentStartTime: string;
  incidentEndTime: string;
  rootCauseCategory: string;
  fixApplied: string;
  preventionSteps: string;
}

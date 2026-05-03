import type { IncidentStatus } from "../../constants/incident.constants";
import type { IncidentWithRca } from "../../repositories/incident.repository";

export interface IncidentTransitionContext {
  incident: IncidentWithRca;
}

export interface IncidentState {
  readonly status: IncidentStatus;
  transitionTo(targetStatus: IncidentStatus, context: IncidentTransitionContext): void;
}

export const isRcaComplete = (incident: IncidentWithRca): boolean => {
  const rca = incident.rcaRecord;

  return Boolean(
    rca?.incidentStartTime &&
      rca.incidentEndTime &&
      rca.rootCauseCategory.trim() &&
      rca.fixApplied.trim() &&
      rca.preventionSteps.trim() &&
      rca.mttrMinutes > 0
  );
};

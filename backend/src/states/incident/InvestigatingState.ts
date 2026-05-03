import type { IncidentStatus } from "../../constants/incident.constants";
import { ApiError } from "../../utils/apiError";
import type { IncidentState, IncidentTransitionContext } from "./IncidentState";

export class InvestigatingState implements IncidentState {
  readonly status = "INVESTIGATING";

  transitionTo(targetStatus: IncidentStatus, _context: IncidentTransitionContext): void {
    if (targetStatus !== "RESOLVED") {
      throw new ApiError(
        400,
        "Invalid incident status transition: INVESTIGATING can only move to RESOLVED"
      );
    }
  }
}

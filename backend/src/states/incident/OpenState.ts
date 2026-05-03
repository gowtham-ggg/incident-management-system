import type { IncidentStatus } from "../../constants/incident.constants";
import { ApiError } from "../../utils/apiError";
import type { IncidentState, IncidentTransitionContext } from "./IncidentState";

export class OpenState implements IncidentState {
  readonly status = "OPEN";

  transitionTo(targetStatus: IncidentStatus, _context: IncidentTransitionContext): void {
    if (targetStatus !== "INVESTIGATING") {
      throw new ApiError(400, "Invalid incident status transition: OPEN can only move to INVESTIGATING");
    }
  }
}

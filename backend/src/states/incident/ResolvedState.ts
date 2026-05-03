import type { IncidentStatus } from "../../constants/incident.constants";
import { ApiError } from "../../utils/apiError";
import type { IncidentState, IncidentTransitionContext } from "./IncidentState";
import { isRcaComplete } from "./IncidentState";

export class ResolvedState implements IncidentState {
  readonly status = "RESOLVED";

  transitionTo(targetStatus: IncidentStatus, context: IncidentTransitionContext): void {
    if (targetStatus !== "CLOSED") {
      throw new ApiError(400, "Invalid incident status transition: RESOLVED can only move to CLOSED");
    }

    if (!isRcaComplete(context.incident)) {
      throw new ApiError(400, "RCA is mandatory before closing incident");
    }
  }
}

import type { IncidentStatus } from "../../constants/incident.constants";
import { ApiError } from "../../utils/apiError";
import type { IncidentState, IncidentTransitionContext } from "./IncidentState";

export class ClosedState implements IncidentState {
  readonly status = "CLOSED";

  transitionTo(_targetStatus: IncidentStatus, _context: IncidentTransitionContext): void {
    throw new ApiError(400, "Closed incidents cannot transition to another status");
  }
}

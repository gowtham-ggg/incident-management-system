import type { IncidentStatus } from "../../constants/incident.constants";
import { ApiError } from "../../utils/apiError";
import type { IncidentState } from "./IncidentState";
import { ClosedState } from "./ClosedState";
import { InvestigatingState } from "./InvestigatingState";
import { OpenState } from "./OpenState";
import { ResolvedState } from "./ResolvedState";

export class IncidentStateFactory {
  static create(status: IncidentStatus): IncidentState {
    switch (status) {
      case "OPEN":
        return new OpenState();
      case "INVESTIGATING":
        return new InvestigatingState();
      case "RESOLVED":
        return new ResolvedState();
      case "CLOSED":
        return new ClosedState();
      default:
        throw new ApiError(400, `Unsupported incident status: ${String(status)}`);
    }
  }
}

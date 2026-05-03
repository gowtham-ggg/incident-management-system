import type { Incident } from "@prisma/client";
import { logger } from "../../config/logger";
import type { SignalInput } from "../../validators/signal.validator";
import type { AlertStrategy } from "./AlertStrategy";

export class RdbmsAlertStrategy implements AlertStrategy {
  readonly priority = "P0";

  async alert(signal: SignalInput, incident: Incident): Promise<void> {
    logger.error(
      { priority: this.priority, incidentId: incident.id, componentId: signal.componentId },
      "[ALERT P0] RDBMS incident - would dispatch PagerDuty critical page"
    );
    // Extension point:
    // await pagerduty.triggerCritical({ incidentId: incident.id, summary: incident.title });
    // await slack.postToChannel("#incidents-p0", { incidentId: incident.id, componentId: signal.componentId });
  }
}

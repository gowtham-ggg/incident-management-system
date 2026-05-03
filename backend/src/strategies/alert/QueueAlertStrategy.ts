import type { Incident } from "@prisma/client";
import { logger } from "../../config/logger";
import type { SignalInput } from "../../validators/signal.validator";
import type { AlertStrategy } from "./AlertStrategy";

export class QueueAlertStrategy implements AlertStrategy {
  readonly priority = "P1";

  async alert(signal: SignalInput, incident: Incident): Promise<void> {
    logger.warn(
      { priority: this.priority, incidentId: incident.id, componentId: signal.componentId },
      "[ALERT P1] Queue incident - would dispatch high-priority notification"
    );
    // Extension point for PagerDuty/Slack/email integrations.
  }
}

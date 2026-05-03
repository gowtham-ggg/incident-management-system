import type { Incident } from "@prisma/client";
import { logger } from "../../config/logger";
import type { SignalInput } from "../../validators/signal.validator";
import type { AlertStrategy } from "./AlertStrategy";

export class CacheAlertStrategy implements AlertStrategy {
  readonly priority = "P2";

  async alert(signal: SignalInput, incident: Incident): Promise<void> {
    logger.warn(
      { priority: this.priority, incidentId: incident.id, componentId: signal.componentId },
      "[ALERT P2] Cache incident - would dispatch medium-priority notification"
    );
    // Extension point for PagerDuty/Slack/email integrations.
  }
}

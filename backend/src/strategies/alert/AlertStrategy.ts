import type { Incident } from "@prisma/client";
import type { SignalInput } from "../../validators/signal.validator";

/**
 * AlertStrategy - Strategy pattern (GoF).
 *
 * Each component type maps to a concrete strategy with a fixed priority.
 * To add a new notification channel (PagerDuty, Slack, email):
 *   1. Inject notifier dependencies into the concrete strategy constructor.
 *   2. Call them inside `alert()`.
 * No changes are needed in SignalService or AlertStrategyFactory.
 */
export interface AlertStrategy {
  alert(signal: SignalInput, incident: Incident): Promise<void>;
}

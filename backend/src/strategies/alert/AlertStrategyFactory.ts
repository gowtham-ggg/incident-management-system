import type { ComponentType } from "../../constants/incident.constants";
import { ApiError } from "../../utils/apiError";
import type { AlertStrategy } from "./AlertStrategy";
import { ApiAlertStrategy } from "./ApiAlertStrategy";
import { CacheAlertStrategy } from "./CacheAlertStrategy";
import { McpAlertStrategy } from "./McpAlertStrategy";
import { QueueAlertStrategy } from "./QueueAlertStrategy";
import { RdbmsAlertStrategy } from "./RdbmsAlertStrategy";

export class AlertStrategyFactory {
  static create(componentType: ComponentType): AlertStrategy {
    switch (componentType) {
      case "RDBMS":
        return new RdbmsAlertStrategy();
      case "QUEUE":
        return new QueueAlertStrategy();
      case "MCP":
        return new McpAlertStrategy();
      case "API":
        return new ApiAlertStrategy();
      case "CACHE":
      case "NOSQL":
        return new CacheAlertStrategy();
      default:
        throw new ApiError(400, `Unsupported component type: ${String(componentType)}`);
    }
  }
}

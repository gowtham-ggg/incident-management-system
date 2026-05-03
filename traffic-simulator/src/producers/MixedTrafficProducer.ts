import { BaseProducer } from "./BaseProducer";
import { pickOne, randomFloat, randomInt, traceId, weightedPick } from "../utils/random";
import type { ComponentType, Severity, SignalRequest } from "../utils/httpClient";

interface ComponentDefinition {
  componentId: string;
  componentType: ComponentType;
}

const COMPONENTS: ComponentDefinition[] = [
  { componentId: "API_GATEWAY_01", componentType: "API" },
  { componentId: "API_WORKERS_02", componentType: "API" },
  { componentId: "CACHE_CLUSTER_01", componentType: "CACHE" },
  { componentId: "PRIMARY_DB_01", componentType: "RDBMS" },
  { componentId: "QUEUE_WORKERS_01", componentType: "QUEUE" },
  { componentId: "MCP_HOST_01", componentType: "MCP" },
  { componentId: "MCP_HOST_02", componentType: "MCP" },
  { componentId: "MONGO_RS_01", componentType: "NOSQL" }
];

export class MixedTrafficProducer extends BaseProducer {
  readonly name = "mixed-load";

  run(): Promise<void> {
    const total = Math.round(this.config.mixedDurationSeconds * this.config.mixedRps);
    return this.runAtRate(total, this.config.mixedDurationSeconds * 1000, (index) =>
      this.buildSignal(index)
    );
  }

  private buildSignal(index: number): SignalRequest {
    const component = pickOne(COMPONENTS);
    const severity = this.pickSeverity(component.componentType);

    return {
      componentId: component.componentId,
      componentType: component.componentType,
      severity,
      message: this.messageFor(component, severity),
      payload: this.payloadFor(component, severity, index),
      timestamp: this.timestamp()
    };
  }

  private pickSeverity(componentType: ComponentType): Severity {
    if (componentType === "RDBMS") {
      return weightedPick([
        { value: "P0", weight: 2 },
        { value: "P1", weight: 5 },
        { value: "P2", weight: 3 }
      ]);
    }

    return weightedPick([
      { value: "P1", weight: 2 },
      { value: "P2", weight: 5 },
      { value: "P3", weight: 3 }
    ]);
  }

  private messageFor(component: ComponentDefinition, severity: Severity): string {
    const suffix = severity === "P3" ? "warning threshold crossed" : "error budget burn detected";
    return `${component.componentType} ${suffix}`;
  }

  private payloadFor(
    component: ComponentDefinition,
    severity: Severity,
    index: number
  ): Record<string, unknown> {
    const common = {
      severity,
      region: pickOne(["us-east-1", "us-west-2", "eu-west-1"]),
      traceId: traceId("mixed", index)
    };

    switch (component.componentType) {
      case "API":
        return {
          ...common,
          route: pickOne(["/checkout", "/search", "/orders/:id", "/api/v1/incidents"]),
          statusCode: weightedPick([
            { value: 500, weight: 2 },
            { value: 502, weight: 1 },
            { value: 504, weight: 1 },
            { value: 429, weight: 1 }
          ]),
          latencyMs: randomInt(350, 3500),
          errorRatePercent: randomFloat(2, 30)
        };
      case "CACHE":
        return {
          ...common,
          node: `redis-${randomInt(1, 3)}`,
          latencyMs: randomInt(120, 1200),
          keyspaceMissRate: randomFloat(8, 55),
          evictionsPerSecond: randomInt(10, 700)
        };
      case "RDBMS":
        return {
          ...common,
          host: "postgres-primary-01",
          connectionErrorsPerSecond: randomInt(5, 180),
          poolSaturationPercent: randomInt(75, 100),
          lockWaitMs: randomInt(100, 12000)
        };
      case "QUEUE":
        return {
          ...common,
          queueName: pickOne(["signals", "notifications", "rca-validation"]),
          waitingJobs: randomInt(500, 20000),
          oldestJobAgeSeconds: randomInt(15, 900),
          retryRatePercent: randomFloat(1, 18)
        };
      case "MCP":
        return {
          ...common,
          host: component.componentId,
          tool: pickOne(["catalog.search", "ticket.create", "workflow.run"]),
          timeoutMs: randomInt(1000, 8000),
          failureMode: pickOne(["TIMEOUT", "SCHEMA_ERROR", "UPSTREAM_5XX"])
        };
      case "NOSQL":
        return {
          ...common,
          replicaSet: "mongo-rs-01",
          replicationLagMs: randomInt(500, 20000),
          writeConcernTimeouts: randomInt(1, 80),
          pageFaultsPerSecond: randomInt(20, 600)
        };
    }
  }
}

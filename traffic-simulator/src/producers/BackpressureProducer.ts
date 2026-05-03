import { BaseProducer } from "./BaseProducer";
import { pickOne, randomInt, traceId } from "../utils/random";
import type { ComponentType, Severity, SignalRequest } from "../utils/httpClient";

const HOT_COMPONENTS: Array<{
  componentId: string;
  componentType: ComponentType;
  severity: Severity;
}> = [
  { componentId: "API_GATEWAY_01", componentType: "API", severity: "P1" },
  { componentId: "QUEUE_WORKERS_01", componentType: "QUEUE", severity: "P1" },
  { componentId: "CACHE_CLUSTER_01", componentType: "CACHE", severity: "P2" },
  { componentId: "PRIMARY_DB_01", componentType: "RDBMS", severity: "P0" }
];

export class BackpressureProducer extends BaseProducer {
  readonly name = "backpressure";

  run(): Promise<void> {
    const total = Math.round(this.config.backpressureDurationSeconds * this.config.backpressureRps);
    return this.runAtRate(total, this.config.backpressureDurationSeconds * 1000, (index) =>
      this.buildSignal(index)
    );
  }

  private buildSignal(index: number): SignalRequest {
    const component = pickOne(HOT_COMPONENTS);

    return {
      componentId: component.componentId,
      componentType: component.componentType,
      severity: component.severity,
      message: `Backpressure load signal for ${component.componentId}`,
      payload: {
        producerRps: this.config.backpressureRps,
        workerConcurrencyExpectation: "lower-than-producer-rate",
        queueDepthSample: randomInt(1000, 50000),
        retryable: true,
        traceId: traceId("backpressure", index)
      },
      timestamp: this.timestamp()
    };
  }
}

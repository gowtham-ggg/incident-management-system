import { BaseProducer } from "./BaseProducer";
import { randomInt, traceId } from "../utils/random";
import type { SignalRequest } from "../utils/httpClient";

export class CacheBurstProducer extends BaseProducer {
  readonly name = "cache-burst";

  run(): Promise<void> {
    return this.runAtRate(
      this.config.cacheBurstTotal,
      this.config.cacheBurstDurationSeconds * 1000,
      (index) => this.buildSignal(index)
    );
  }

  private buildSignal(index: number): SignalRequest {
    return {
      componentId: "CACHE_CLUSTER_01",
      componentType: "CACHE",
      severity: "P2",
      message: `Redis cache latency spike ${index + 1}`,
      payload: {
        node: `redis-${(index % 3) + 1}`,
        latencyMs: randomInt(700, 1400),
        command: "GET",
        keyspaceMissRate: randomInt(35, 70),
        evictionsPerSecond: randomInt(300, 1200),
        traceId: traceId("cache", index)
      },
      timestamp: this.timestamp()
    };
  }
}

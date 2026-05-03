import { BaseProducer } from "./BaseProducer";
import { randomInt, traceId } from "../utils/random";
import type { SignalRequest } from "../utils/httpClient";

export class RdbmsOutageProducer extends BaseProducer {
  readonly name = "rdbms-outage";

  run(): Promise<void> {
    return this.runAtRate(
      this.config.rdbmsTotal,
      this.config.rdbmsDurationSeconds * 1000,
      (index) => this.buildSignal(index)
    );
  }

  private buildSignal(index: number): SignalRequest {
    return {
      componentId: "PRIMARY_DB_01",
      componentType: "RDBMS",
      severity: "P0",
      message: `Primary database outage signal ${index + 1}`,
      payload: {
        host: "postgres-primary-01",
        region: "us-east-1",
        sqlState: "08006",
        connectionErrorsPerSecond: randomInt(80, 250),
        poolSaturationPercent: randomInt(92, 100),
        replicationLagMs: randomInt(8000, 45000),
        sampleQueryHash: `q_${randomInt(1000, 9999)}`,
        traceId: traceId("rdbms", index)
      },
      timestamp: this.timestamp()
    };
  }
}

import type { SimulatorConfig } from "../config";
import type { HttpClient, SignalRequest } from "../utils/httpClient";
import type { Metrics } from "../utils/metrics";
import { runPaced } from "../utils/rateController";

export abstract class BaseProducer {
  abstract readonly name: string;

  constructor(
    protected readonly config: SimulatorConfig,
    protected readonly httpClient: HttpClient,
    protected readonly metrics: Metrics
  ) {}

  abstract run(): Promise<void>;

  protected async sendSignal(signal: SignalRequest): Promise<void> {
    const result = await this.httpClient.postSignal(signal);
    this.metrics.record(result);
  }

  protected runAtRate(
    total: number,
    durationMs: number,
    buildSignal: (index: number) => SignalRequest
  ): Promise<void> {
    return runPaced({
      total,
      durationMs,
      maxInFlight: this.config.maxInFlight,
      send: (index) => this.sendSignal(buildSignal(index))
    });
  }

  protected timestamp(): string {
    return new Date().toISOString();
  }
}

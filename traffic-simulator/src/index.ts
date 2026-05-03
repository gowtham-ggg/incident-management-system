import { config } from "./config";
import { BackpressureProducer } from "./producers/BackpressureProducer";
import { BaseProducer } from "./producers/BaseProducer";
import { CacheBurstProducer } from "./producers/CacheBurstProducer";
import { McpFailureProducer } from "./producers/McpFailureProducer";
import { MixedTrafficProducer } from "./producers/MixedTrafficProducer";
import { RdbmsOutageProducer } from "./producers/RdbmsOutageProducer";
import { HttpClient } from "./utils/httpClient";
import { Metrics } from "./utils/metrics";

const buildProducer = (
  httpClient: HttpClient,
  metrics: Metrics
): BaseProducer => {
  switch (config.scenario) {
    case "cache-burst":
      return new CacheBurstProducer(config, httpClient, metrics);
    case "rdbms-outage":
      return new RdbmsOutageProducer(config, httpClient, metrics);
    case "mcp-failure":
      return new McpFailureProducer(config, httpClient, metrics);
    case "mixed-load":
      return new MixedTrafficProducer(config, httpClient, metrics);
    case "backpressure":
      return new BackpressureProducer(config, httpClient, metrics);
  }
};

const main = async (): Promise<void> => {
  const metrics = new Metrics(config.targetApiUrl);
  const httpClient = new HttpClient(config.targetApiUrl, config.requestTimeoutMs);
  const producer = buildProducer(httpClient, metrics);

  console.log(
    JSON.stringify({
      event: "simulator_started",
      scenario: producer.name,
      targetApiUrl: config.targetApiUrl,
      maxInFlight: config.maxInFlight
    })
  );

  const metricsTimer = setInterval(() => metrics.printLive(), 5000);

  try {
    await producer.run();
    metrics.printSummary();
  } finally {
    clearInterval(metricsTimer);
  }
};

main().catch((error: unknown) => {
  console.error(
    JSON.stringify({
      event: "simulator_failed",
      error: error instanceof Error ? error.message : "Unknown simulator error"
    })
  );
  process.exit(1);
});

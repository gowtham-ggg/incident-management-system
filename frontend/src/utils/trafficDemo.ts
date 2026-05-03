import { signalApi } from "../api/signalApi";
import type { SignalRequest } from "../types/signal.types";

const DEMO_TOTAL_SIGNALS = 36;
const DEMO_BATCH_SIZE = 6;

const randomInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const buildDemoSignal = (index: number, runId: string): SignalRequest => ({
  componentId: "CACHE_CLUSTER_01",
  componentType: "CACHE",
  severity: "P2",
  message: `Live UI traffic demo cache latency spike ${index + 1}`,
  payload: {
    source: "landing-page-live-demo",
    scenario: "cache-burst",
    runId,
    node: `redis-${(index % 3) + 1}`,
    latencyMs: randomInt(720, 1450),
    command: "GET",
    keyspaceMissRate: randomInt(35, 70),
    evictionsPerSecond: randomInt(300, 1200),
    traceId: `ui-demo-${runId}-${String(index + 1).padStart(2, "0")}`
  },
  timestamp: new Date().toISOString()
});

export interface TrafficDemoResult {
  componentId: string;
  scenario: string;
  sent: number;
}

export const runTrafficDemo = async (onProgress?: (sent: number, total: number) => void): Promise<TrafficDemoResult> => {
  const runId = Date.now().toString(36);
  let sent = 0;

  for (let index = 0; index < DEMO_TOTAL_SIGNALS; index += DEMO_BATCH_SIZE) {
    const batch = Array.from({ length: Math.min(DEMO_BATCH_SIZE, DEMO_TOTAL_SIGNALS - index) }, (_, offset) =>
      buildDemoSignal(index + offset, runId)
    );

    await Promise.all(batch.map((signal) => signalApi.ingest(signal)));
    sent += batch.length;
    onProgress?.(sent, DEMO_TOTAL_SIGNALS);
  }

  return {
    componentId: "CACHE_CLUSTER_01",
    scenario: "cache-burst",
    sent
  };
};

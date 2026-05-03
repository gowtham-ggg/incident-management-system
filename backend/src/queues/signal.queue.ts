import { Queue } from "bullmq";
import { randomUUID } from "node:crypto";
import { queueConnection } from "./queue.connection";
import type { SignalInput } from "../validators/signal.validator";

export interface SignalJobData {
  componentId: string;
  componentType: SignalInput["componentType"];
  severity: SignalInput["severity"];
  message: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export const SIGNAL_QUEUE_NAME = "signals";

export const signalQueue = new Queue<SignalJobData>(SIGNAL_QUEUE_NAME, {
  connection: queueConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 1000
    },
    removeOnComplete: 1000,
    removeOnFail: 5000
  }
});

export const addSignalJob = async (signal: SignalInput): Promise<void> => {
  await signalQueue.add(
    "process-signal",
    {
      componentId: signal.componentId,
      componentType: signal.componentType,
      severity: signal.severity,
      message: signal.message,
      payload: signal.payload,
      timestamp: signal.timestamp.toISOString()
    },
    {
      jobId: randomUUID()
    }
  );
};

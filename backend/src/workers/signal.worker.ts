import { Worker } from "bullmq";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { queueConnection } from "../queues/queue.connection";
import { SIGNAL_QUEUE_NAME, type SignalJobData } from "../queues/signal.queue";
import { signalService } from "../services/signal.service";
import { metricsService } from "../services/metrics.service";

export const createSignalWorker = (): Worker<SignalJobData> => {
  const worker = new Worker<SignalJobData>(
    SIGNAL_QUEUE_NAME,
    async (job) => {
      await signalService.processSignalJob(job.data, String(job.id));
    },
    {
      connection: queueConnection,
      concurrency: env.QUEUE_CONCURRENCY
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "Signal job completed");
  });

  worker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, error }, "Signal job failed");
  });

  return worker;
};

export const startThroughputLogger = (): NodeJS.Timeout =>
  setInterval(() => {
    void metricsService
      .getRuntimeMetrics()
      .then((metrics) => {
        logger.info(
          {
            queue: metrics.queue,
            acceptedSignalsPerSecond: Number(metrics.acceptedSignalsPerSecond.toFixed(2)),
            processedSignalsPerSecond: Number(metrics.processedSignalsPerSecond.toFixed(2)),
            debounceHits: metrics.debounceHits,
            debounceMisses: metrics.debounceMisses,
            incidentsCreated: metrics.incidentsCreated,
            rawSignalsStored: metrics.rawSignalsStored
          },
          "Worker metrics"
        );
      })
      .catch((error: unknown) => {
        logger.warn({ error }, "Unable to collect worker metrics");
      });
  }, 5000);

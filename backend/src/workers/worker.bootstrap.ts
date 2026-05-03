import { closeMongo, connectMongo } from "../config/mongo";
import { closePostgres, connectPostgres } from "../config/postgres";
import { closeRedis, connectRedis } from "../config/redis";
import { logger } from "../config/logger";
import { signalQueue } from "../queues/signal.queue";
import { createSignalWorker, startThroughputLogger } from "./signal.worker";

const bootstrap = async (): Promise<void> => {
  await connectPostgres();
  await connectMongo();
  await connectRedis();
  const worker = createSignalWorker();
  const throughputTimer = startThroughputLogger();

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, "Worker shutdown started");
    clearInterval(throughputTimer);
    await worker.close();
    await signalQueue.close();
    await closeMongo();
    await closePostgres();
    await closeRedis();
    logger.info("Worker shutdown complete");
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
};

process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "Unhandled promise rejection");
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  logger.fatal({ error }, "Uncaught exception");
  process.exit(1);
});

void bootstrap();

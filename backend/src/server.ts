import { createServer } from "node:http";
import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { connectMongo, closeMongo } from "./config/mongo";
import { closePostgres, connectPostgres } from "./config/postgres";
import { closeRedis, connectRedis } from "./config/redis";
import { signalQueue } from "./queues/signal.queue";

const server = createServer(app);

const bootstrap = async (): Promise<void> => {
  await connectPostgres();
  await connectMongo();
  await connectRedis();

  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "Backend API listening");
  });
};

const shutdown = async (signal: string): Promise<void> => {
  logger.info({ signal }, "API shutdown started");

  server.close(async () => {
    await signalQueue.close();
    await closeMongo();
    await closePostgres();
    await closeRedis();
    logger.info("API shutdown complete");
    process.exit(0);
  });
};

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "Unhandled promise rejection");
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  logger.fatal({ error }, "Uncaught exception");
  process.exit(1);
});

void bootstrap();

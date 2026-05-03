import IORedis from "ioredis";
import { env } from "./env";

export const redisConnection = new IORedis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  db: env.REDIS_DB,
  maxRetriesPerRequest: null,
  enableReadyCheck: false
});

export const connectRedis = async (): Promise<void> => {
  await redisConnection.ping();
};

export const closeRedis = async (): Promise<void> => {
  await redisConnection.quit();
};

import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "./logger";

mongoose.set("bufferCommands", false);
mongoose.set("strictQuery", true);

export const connectMongo = async (): Promise<void> => {
  await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    socketTimeoutMS: 45_000,
    maxPoolSize: 20,
    retryWrites: true
  });
  logger.info("MongoDB connected");
};

export const closeMongo = async (): Promise<void> => {
  await mongoose.disconnect();
};

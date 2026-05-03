import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { errorMiddleware } from "./middlewares/error.middleware";
import { requestLogger } from "./middlewares/requestLogger.middleware";
import { apiRouter } from "./routes";
import { healthRouter } from "./routes/health.routes";
import { ApiError } from "./utils/apiError";
import { docsRouter } from "./routes/docs.routes";
import { metricsController } from "./controllers/metrics.controller";
import { asyncHandler } from "./utils/asyncHandler";

export const app = express();

const allowedOrigins = env.CORS_ORIGIN.split(",").map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new ApiError(403, "Origin not allowed by CORS"));
    }
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

app.use("/health", healthRouter);
app.use("/api", docsRouter);
app.use("/api", apiRouter);
app.get("/metrics", asyncHandler(metricsController.getPrometheus.bind(metricsController)));

app.use((_req, _res, next) => {
  next(new ApiError(404, "Route not found"));
});

app.use(errorMiddleware);

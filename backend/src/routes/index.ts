import { Router } from "express";
import { incidentRouter } from "./incident.routes";
import { signalRouter } from "./signal.routes";
import { metricsController } from "../controllers/metrics.controller";
import { asyncHandler } from "../utils/asyncHandler";
import { queueRouter } from "./queue.routes";
import { sseController } from "../controllers/sse.controller";

export const apiRouter = Router();

apiRouter.use("/signals", signalRouter);
apiRouter.use("/incidents", incidentRouter);
apiRouter.use("/queue", queueRouter);
apiRouter.get("/events", sseController.subscribe.bind(sseController));
apiRouter.get("/metrics", asyncHandler(metricsController.get.bind(metricsController)));
apiRouter.get("/metrics/system", asyncHandler(metricsController.getSystem.bind(metricsController)));
apiRouter.get("/metrics/timeseries", asyncHandler(metricsController.getTimeseries.bind(metricsController)));

import { Router } from "express";
import { queueController } from "../controllers/queue.controller";
import { asyncHandler } from "../utils/asyncHandler";

export const queueRouter = Router();

queueRouter.get("/failed", asyncHandler(queueController.getFailed.bind(queueController)));
queueRouter.post("/failed/:jobId/retry", asyncHandler(queueController.retryFailed.bind(queueController)));

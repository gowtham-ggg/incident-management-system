import { Router } from "express";
import { signalController } from "../controllers/signal.controller";
import { ingestionRateLimiter } from "../middlewares/rateLimit.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/asyncHandler";
import { signalSchema } from "../validators/signal.validator";

export const signalRouter = Router();

signalRouter.post(
  "/",
  ingestionRateLimiter,
  validate(signalSchema),
  asyncHandler(signalController.ingest.bind(signalController))
);

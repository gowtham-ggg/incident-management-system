import { Router } from "express";
import { incidentController } from "../controllers/incident.controller";
import { rcaController } from "../controllers/rca.controller";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/asyncHandler";
import { updateIncidentStatusSchema } from "../validators/incident.validator";
import { rcaSchema } from "../validators/rca.validator";

export const incidentRouter = Router();

incidentRouter.get("/", asyncHandler(incidentController.list.bind(incidentController)));
incidentRouter.get("/:id", asyncHandler(incidentController.getById.bind(incidentController)));
incidentRouter.get("/:id/signals", asyncHandler(incidentController.getSignals.bind(incidentController)));
incidentRouter.get("/:id/audit-logs", asyncHandler(incidentController.getAuditLogs.bind(incidentController)));
incidentRouter.patch(
  "/:id/status",
  validate(updateIncidentStatusSchema),
  asyncHandler(incidentController.updateStatus.bind(incidentController))
);
incidentRouter.post("/:id/rca", validate(rcaSchema), asyncHandler(rcaController.create.bind(rcaController)));

import type { Request, Response } from "express";
import { INCIDENT_STATUSES, type IncidentStatus } from "../constants/incident.constants";
import { incidentService } from "../services/incident.service";
import { ApiError } from "../utils/apiError";
import { apiResponse } from "../utils/apiResponse";
import type { UpdateIncidentStatusInput } from "../validators/incident.validator";
import { broadcastIncidentUpdate } from "./sse.controller";

const parsePageNumber = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
};

const parseStatus = (value: unknown): IncidentStatus | undefined => {
  if (typeof value === "undefined") {
    return undefined;
  }

  if (typeof value !== "string" || !INCIDENT_STATUSES.includes(value as IncidentStatus)) {
    throw new ApiError(400, "Invalid status filter");
  }

  return value as IncidentStatus;
};

export class IncidentController {
  async list(req: Request, res: Response): Promise<void> {
    const page = parsePageNumber(req.query.page, 1);
    const limit = Math.min(parsePageNumber(req.query.limit, 20), 100);
    const status = parseStatus(req.query.status);

    const result = await incidentService.listIncidents({ status, page, limit });
    res.json(apiResponse("Incidents fetched", { ...result, page, limit }));
  }

  async getById(req: Request, res: Response): Promise<void> {
    const incident = await incidentService.getIncident(String(req.params.id));
    res.json(apiResponse("Incident fetched", incident));
  }

  async getSignals(req: Request, res: Response): Promise<void> {
    const signals = await incidentService.getIncidentSignals(String(req.params.id));
    res.json(apiResponse("Incident signals fetched", signals));
  }

  async getAuditLogs(req: Request, res: Response): Promise<void> {
    const logs = await incidentService.getIncidentAuditLogs(String(req.params.id));
    res.json(apiResponse("Incident audit logs fetched", logs));
  }

  async updateStatus(req: Request, res: Response): Promise<void> {
    const { status } = req.body as UpdateIncidentStatusInput;
    const incident = await incidentService.updateStatus(String(req.params.id), status);
    broadcastIncidentUpdate({
      type: "INCIDENT_UPDATED",
      incidentId: incident.id,
      status: incident.status,
      timestamp: new Date().toISOString()
    });
    res.json(apiResponse("Incident status updated", incident));
  }
}

export const incidentController = new IncidentController();

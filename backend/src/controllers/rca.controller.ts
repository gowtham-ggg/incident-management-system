import type { Request, Response } from "express";
import { rcaService } from "../services/rca.service";
import { apiResponse } from "../utils/apiResponse";
import type { RcaInput } from "../validators/rca.validator";
import { broadcastIncidentUpdate } from "./sse.controller";

export class RcaController {
  async create(req: Request, res: Response): Promise<void> {
    const rca = await rcaService.createOrUpdate(String(req.params.id), req.body as RcaInput);
    broadcastIncidentUpdate({
      type: "INCIDENT_RCA_UPDATED",
      incidentId: String(req.params.id),
      timestamp: new Date().toISOString()
    });
    res.status(201).json(apiResponse("RCA saved", rca));
  }
}

export const rcaController = new RcaController();

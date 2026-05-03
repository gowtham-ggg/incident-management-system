import { IncidentRepository } from "../repositories/incident.repository";
import { RcaRepository } from "../repositories/rca.repository";
import type { RcaInput } from "../validators/rca.validator";
import { ApiError } from "../utils/apiError";
import { calculateMttrMinutes } from "../utils/mttr";
import { dashboardService } from "./dashboard.service";
import { incidentAuditService } from "./incidentAudit.service";

export class RcaService {
  constructor(
    private readonly rcaRepository = new RcaRepository(),
    private readonly incidentRepository = new IncidentRepository()
  ) {}

  async createOrUpdate(incidentId: string, input: RcaInput) {
    const incident = await this.incidentRepository.findById(incidentId);
    if (!incident) {
      throw new ApiError(404, "Incident not found");
    }

    const mttrMinutes = calculateMttrMinutes(input.incidentStartTime, input.incidentEndTime);
    const rca = await this.rcaRepository.upsert({
      incidentId,
      incidentStartTime: input.incidentStartTime,
      incidentEndTime: input.incidentEndTime,
      rootCauseCategory: input.rootCauseCategory,
      fixApplied: input.fixApplied,
      preventionSteps: input.preventionSteps,
      mttrMinutes
    });

    await incidentAuditService.logEvent({
      incidentId,
      action: "RCA_SUBMITTED",
      message: "RCA submitted or updated",
      metadata: {
        rootCauseCategory: input.rootCauseCategory,
        mttrMinutes
      }
    });

    await dashboardService.updateCache();
    return rca;
  }
}

export const rcaService = new RcaService();

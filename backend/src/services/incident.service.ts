import type { IncidentStatus } from "../constants/incident.constants";
import { IncidentRepository } from "../repositories/incident.repository";
import { SignalRepository } from "../repositories/signal.repository";
import { IncidentStateFactory } from "../states/incident/IncidentStateFactory";
import { ApiError } from "../utils/apiError";
import { dashboardService } from "./dashboard.service";
import { incidentAuditService } from "./incidentAudit.service";

export interface ListIncidentsQuery {
  status?: IncidentStatus;
  page: number;
  limit: number;
}

export class IncidentService {
  constructor(
    private readonly incidentRepository = new IncidentRepository(),
    private readonly signalRepository = new SignalRepository()
  ) {}

  async listIncidents(query: ListIncidentsQuery) {
    return this.incidentRepository.list(query);
  }

  async getIncident(id: string) {
    const incident = await this.incidentRepository.findById(id);
    if (!incident) {
      throw new ApiError(404, "Incident not found");
    }
    return incident;
  }

  async getIncidentSignals(id: string) {
    await this.getIncident(id);
    return this.signalRepository.findByIncidentId(id);
  }

  async getIncidentAuditLogs(id: string) {
    await this.getIncident(id);
    return incidentAuditService.listIncidentEvents(id);
  }

  async updateStatus(id: string, targetStatus: IncidentStatus) {
    const incident = await this.getIncident(id);
    const state = IncidentStateFactory.create(incident.status);

    try {
      state.transitionTo(targetStatus, { incident });
    } catch (error) {
      if (
        error instanceof ApiError &&
        targetStatus === "CLOSED" &&
        error.message === "RCA is mandatory before closing incident"
      ) {
        await incidentAuditService.logEvent({
          incidentId: incident.id,
          action: "INVALID_CLOSE_WITHOUT_RCA",
          fromStatus: incident.status,
          toStatus: targetStatus,
          message: error.message
        });
      }
      throw error;
    }

    const updatedIncident = await this.incidentRepository.updateStatus(id, targetStatus);
    await incidentAuditService.logEvent({
      incidentId: updatedIncident.id,
      action: targetStatus === "CLOSED" ? "INCIDENT_CLOSED" : "STATUS_TRANSITION",
      fromStatus: incident.status,
      toStatus: targetStatus,
      message:
        targetStatus === "CLOSED"
          ? "Incident closed after successful workflow checks"
          : `Incident status changed from ${incident.status} to ${targetStatus}`
    });
    await dashboardService.updateCache();
    return updatedIncident;
  }
}

export const incidentService = new IncidentService();

import { redisConnection } from "../config/redis";
import { env } from "../config/env";
import { IncidentRepository } from "../repositories/incident.repository";

export interface DashboardSummary {
  totalActive: number;
  p0Count: number;
  investigatingCount: number;
  resolvedCount: number;
}

const DASHBOARD_CACHE_KEY = "dashboard:summary";

export class DashboardService {
  constructor(private readonly incidentRepository = new IncidentRepository()) {}

  async updateCache(): Promise<DashboardSummary> {
    const summary = await this.incidentRepository.getDashboardCounts();
    await redisConnection.set(
      DASHBOARD_CACHE_KEY,
      JSON.stringify(summary),
      "EX",
      env.DASHBOARD_CACHE_TTL_SECONDS
    );
    return summary;
  }

  async getSummary(): Promise<DashboardSummary> {
    const cached = await redisConnection.get(DASHBOARD_CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as DashboardSummary;
    }
    return this.updateCache();
  }
}

export const dashboardService = new DashboardService();

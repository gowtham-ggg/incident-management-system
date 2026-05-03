import type {
  ComponentType as PrismaComponentType,
  Incident,
  IncidentStatus as PrismaIncidentStatus,
  Prisma,
  RcaRecord,
  Severity as PrismaSeverity
} from "@prisma/client";
import { prisma } from "../config/postgres";
import { ACTIVE_INCIDENT_STATUSES, type IncidentStatus } from "../constants/incident.constants";

export type IncidentWithRca = Incident & { rcaRecord: RcaRecord | null };

export interface CreateIncidentInput {
  id?: string;
  componentId: string;
  componentType: PrismaComponentType;
  severity: PrismaSeverity;
  title: string;
  firstSignalAt: Date;
  lastSignalAt: Date;
}

export interface ListIncidentsOptions {
  status?: IncidentStatus;
  page: number;
  limit: number;
}

export class IncidentRepository {
  async create(input: CreateIncidentInput): Promise<Incident> {
    return prisma.incident.create({
      data: {
        id: input.id,
        componentId: input.componentId,
        componentType: input.componentType,
        severity: input.severity,
        title: input.title,
        firstSignalAt: input.firstSignalAt,
        lastSignalAt: input.lastSignalAt
      }
    });
  }

  async incrementSignalCount(id: string, lastSignalAt: Date): Promise<Incident> {
    return prisma.incident.update({
      where: { id },
      data: {
        signalCount: { increment: 1 },
        lastSignalAt
      }
    });
  }

  async findById(id: string): Promise<IncidentWithRca | null> {
    return prisma.incident.findUnique({
      where: { id },
      include: { rcaRecord: true }
    });
  }

  async list(options: ListIncidentsOptions): Promise<{ incidents: IncidentWithRca[]; total: number }> {
    const where: Prisma.IncidentWhereInput = options.status
      ? { status: options.status }
      : { status: { in: ACTIVE_INCIDENT_STATUSES } };

    const [incidents, total] = await prisma.$transaction([
      prisma.incident.findMany({
        where,
        include: { rcaRecord: true },
        orderBy: [{ severity: "asc" }, { createdAt: "desc" }],
        skip: (options.page - 1) * options.limit,
        take: options.limit
      }),
      prisma.incident.count({ where })
    ]);

    return { incidents, total };
  }

  async updateStatus(id: string, status: PrismaIncidentStatus): Promise<Incident> {
    return prisma.incident.update({
      where: { id },
      data: { status }
    });
  }

  async getDashboardCounts(): Promise<{
    totalActive: number;
    p0Count: number;
    investigatingCount: number;
    resolvedCount: number;
  }> {
    const [totalActive, p0Count, investigatingCount, resolvedCount] = await prisma.$transaction([
      prisma.incident.count({ where: { status: { in: ACTIVE_INCIDENT_STATUSES } } }),
      prisma.incident.count({ where: { severity: "P0", status: { in: ACTIVE_INCIDENT_STATUSES } } }),
      prisma.incident.count({ where: { status: "INVESTIGATING" } }),
      prisma.incident.count({ where: { status: "RESOLVED" } })
    ]);

    return {
      totalActive,
      p0Count,
      investigatingCount,
      resolvedCount
    };
  }
}

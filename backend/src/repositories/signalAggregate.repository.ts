import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/postgres";

export interface SignalAggregateRow {
  id: string;
  bucketStart: Date;
  bucketSize: string;
  componentType: string;
  severity: string;
  signalCount: number;
  incidentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IncrementSignalAggregateInput {
  bucketStart: Date;
  bucketSize: string;
  componentType: string;
  severity: string;
  incrementSignalCountBy: number;
  incrementIncidentCountBy: number;
}

export interface SignalAggregateQuery {
  from?: Date;
  to?: Date;
  componentType?: string;
  severity?: string;
}

export class SignalAggregateRepository {
  async increment(input: IncrementSignalAggregateInput): Promise<SignalAggregateRow> {
    await prisma.$executeRaw`
      INSERT INTO "signal_aggregates"
      ("id", "bucketStart", "bucketSize", "componentType", "severity", "signalCount", "incidentCount", "createdAt", "updatedAt")
      VALUES (${randomUUID()}, ${input.bucketStart}, ${input.bucketSize}, ${input.componentType}, ${input.severity}, ${input.incrementSignalCountBy}, ${input.incrementIncidentCountBy}, NOW(), NOW())
      ON CONFLICT ("bucketStart", "bucketSize", "componentType", "severity")
      DO UPDATE SET
        "signalCount" = "signal_aggregates"."signalCount" + ${input.incrementSignalCountBy},
        "incidentCount" = "signal_aggregates"."incidentCount" + ${input.incrementIncidentCountBy},
        "updatedAt" = NOW()
    `;

    const rows = await prisma.$queryRaw<SignalAggregateRow[]>`
      SELECT *
      FROM "signal_aggregates"
      WHERE "bucketStart" = ${input.bucketStart}
        AND "bucketSize" = ${input.bucketSize}
        AND "componentType" = ${input.componentType}
        AND "severity" = ${input.severity}
      LIMIT 1
    `;

    return rows[0];
  }

  async list(query: SignalAggregateQuery): Promise<SignalAggregateRow[]> {
    const conditions: Prisma.Sql[] = [Prisma.sql`1 = 1`];

    if (query.from) {
      conditions.push(Prisma.sql`"bucketStart" >= ${query.from}`);
    }

    if (query.to) {
      conditions.push(Prisma.sql`"bucketStart" <= ${query.to}`);
    }

    if (query.componentType) {
      conditions.push(Prisma.sql`"componentType" = ${query.componentType}`);
    }

    if (query.severity) {
      conditions.push(Prisma.sql`"severity" = ${query.severity}`);
    }

    return prisma.$queryRaw<SignalAggregateRow[]>(Prisma.sql`
      SELECT *
      FROM "signal_aggregates"
      WHERE ${Prisma.join(conditions, " AND ")}
      ORDER BY "bucketStart" ASC
    `);
  }
}

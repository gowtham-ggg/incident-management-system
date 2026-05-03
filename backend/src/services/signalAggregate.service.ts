import { prisma } from "../config/postgres";
import { ApiError } from "../utils/apiError";
import { SignalAggregateRepository } from "../repositories/signalAggregate.repository";

export interface TimeseriesFilters {
  from?: string;
  to?: string;
  componentType?: string;
  severity?: string;
}

export interface SignalAggregateBucket {
  bucketStart: Date;
  bucketSize: string;
  componentType: string;
  severity: string;
  signalCount: number;
  incidentCount: number;
}

const BUCKET_SIZE = "1m";

const toBucketStart = (time: Date): Date => {
  const bucket = new Date(time);
  bucket.setUTCSeconds(0, 0);
  return bucket;
};

const parseOptionalDate = (value: string | undefined, fieldName: string): Date | undefined => {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, `Invalid ${fieldName} date`);
  }
  return parsed;
};

export class SignalAggregateService {
  constructor(private readonly signalAggregateRepository = new SignalAggregateRepository()) {}

  async recordSignal(params: {
    timestamp: Date;
    componentType: string;
    severity: string;
    incidentCreated: boolean;
  }): Promise<void> {
    const bucketStart = toBucketStart(params.timestamp);

    await prisma.signalAggregate.upsert({
      where: {
        bucketStart_bucketSize_componentType_severity: {
          bucketStart,
          bucketSize: BUCKET_SIZE,
          componentType: params.componentType,
          severity: params.severity
        }
      },
      create: {
        bucketStart,
        bucketSize: BUCKET_SIZE,
        componentType: params.componentType,
        severity: params.severity,
        signalCount: 1,
        incidentCount: params.incidentCreated ? 1 : 0
      },
      update: {
        signalCount: { increment: 1 },
        incidentCount: { increment: params.incidentCreated ? 1 : 0 }
      }
    });
  }

  async getTimeseries(filters: TimeseriesFilters) {
    const from = parseOptionalDate(filters.from, "from");
    const to = parseOptionalDate(filters.to, "to");

    const rows = await this.signalAggregateRepository.list({
      from,
      to,
      componentType: filters.componentType,
      severity: filters.severity
    });

    return rows.map((row) => ({
      bucketStart: row.bucketStart,
      bucketSize: row.bucketSize,
      componentType: row.componentType,
      severity: row.severity,
      signalCount: row.signalCount,
      incidentCount: row.incidentCount
    }));
  }
}

export const signalAggregateService = new SignalAggregateService();

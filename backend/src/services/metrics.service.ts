import { signalQueue } from "../queues/signal.queue";
import { redisConnection } from "../config/redis";
import { logger } from "../config/logger";
import { RawSignalModel } from "../models/rawSignal.model";
import { dashboardService, type DashboardSummary } from "./dashboard.service";

const METRIC_BUCKET_TTL_SECONDS = 120;
const METRIC_RATE_WINDOW_SECONDS = 5;

const metricKeys = {
  acceptedTotal: "metrics:signals:accepted:total",
  acceptedBucketPrefix: "metrics:signals:accepted:sec",
  processedTotal: "metrics:signals:processed:total",
  processedBucketPrefix: "metrics:signals:processed:sec",
  debounceHits: "metrics:signals:debounce:hits",
  debounceMisses: "metrics:signals:debounce:misses",
  incidentsCreated: "metrics:incidents:created"
};

export interface RuntimeMetrics {
  dashboard: DashboardSummary;
  queue: {
    waiting: number;
    active: number;
    delayed: number;
    failed: number;
    completed: number;
  };
  acceptedSignalsPerSecond: number;
  processedSignalsPerSecond: number;
  debounceHits: number;
  debounceMisses: number;
  incidentsCreated: number;
  rawSignalsStored: number;
}

export interface RuntimeTimeseries {
  acceptedSignalsPerSecond: number;
  processedSignalsPerSecond: number;
  debounceHits: number;
  debounceMisses: number;
  incidentsCreated: number;
}

export class MetricsService {
  recordAcceptedSignal(): void {
    this.recordMeteredEvent(metricKeys.acceptedTotal, metricKeys.acceptedBucketPrefix);
  }

  recordProcessedSignal(): void {
    this.recordMeteredEvent(metricKeys.processedTotal, metricKeys.processedBucketPrefix);
  }

  recordDebounceHit(): void {
    this.incrementCounter(metricKeys.debounceHits);
  }

  recordDebounceMiss(): void {
    this.incrementCounter(metricKeys.debounceMisses);
  }

  recordIncidentCreated(): void {
    this.incrementCounter(metricKeys.incidentsCreated);
  }

  async getRuntimeMetrics(): Promise<RuntimeMetrics> {
    const [
      dashboard,
      counts,
      acceptedSignalsPerSecond,
      processedSignalsPerSecond,
      debounceHits,
      debounceMisses,
      incidentsCreated,
      rawSignalsStored
    ] = await Promise.all([
      dashboardService.getSummary(),
      signalQueue.getJobCounts("waiting", "active", "delayed", "failed", "completed"),
      this.getRatePerSecond(metricKeys.acceptedBucketPrefix),
      this.getRatePerSecond(metricKeys.processedBucketPrefix),
      this.getCounter(metricKeys.debounceHits),
      this.getCounter(metricKeys.debounceMisses),
      this.getCounter(metricKeys.incidentsCreated),
      RawSignalModel.countDocuments().exec()
    ]);

    return {
      dashboard,
      queue: {
        waiting: counts.waiting ?? 0,
        active: counts.active ?? 0,
        delayed: counts.delayed ?? 0,
        failed: counts.failed ?? 0,
        completed: counts.completed ?? 0
      },
      acceptedSignalsPerSecond,
      processedSignalsPerSecond,
      debounceHits,
      debounceMisses,
      incidentsCreated,
      rawSignalsStored
    };
  }

  async getRuntimeTimeseries(): Promise<RuntimeTimeseries> {
    const [acceptedSignalsPerSecond, processedSignalsPerSecond, debounceHits, debounceMisses, incidentsCreated] =
      await Promise.all([
        this.getRatePerSecond(metricKeys.acceptedBucketPrefix),
        this.getRatePerSecond(metricKeys.processedBucketPrefix),
        this.getCounter(metricKeys.debounceHits),
        this.getCounter(metricKeys.debounceMisses),
        this.getCounter(metricKeys.incidentsCreated)
      ]);

    return {
      acceptedSignalsPerSecond,
      processedSignalsPerSecond,
      debounceHits,
      debounceMisses,
      incidentsCreated
    };
  }

  async getPrometheusSnapshot(): Promise<{
    acceptedTotal: number;
    processedTotal: number;
    incidentsCreated: number;
    debounceHits: number;
    debounceMisses: number;
    queue: { waiting: number; active: number; failed: number; completed: number };
  }> {
    const [counts, acceptedTotal, processedTotal, debounceHits, debounceMisses, incidentsCreated] = await Promise.all([
      signalQueue.getJobCounts("waiting", "active", "failed", "completed"),
      this.getCounter(metricKeys.acceptedTotal),
      this.getCounter(metricKeys.processedTotal),
      this.getCounter(metricKeys.debounceHits),
      this.getCounter(metricKeys.debounceMisses),
      this.getCounter(metricKeys.incidentsCreated)
    ]);

    return {
      acceptedTotal,
      processedTotal,
      incidentsCreated,
      debounceHits,
      debounceMisses,
      queue: {
        waiting: counts.waiting ?? 0,
        active: counts.active ?? 0,
        failed: counts.failed ?? 0,
        completed: counts.completed ?? 0
      }
    };
  }

  private recordMeteredEvent(totalKey: string, bucketPrefix: string): void {
    const bucketKey = this.bucketKey(bucketPrefix, Math.floor(Date.now() / 1000));

    void redisConnection
      .multi()
      .incr(totalKey)
      .incr(bucketKey)
      .expire(bucketKey, METRIC_BUCKET_TTL_SECONDS)
      .exec()
      .catch((error: unknown) => {
        logger.warn({ error, totalKey }, "Unable to record metered event");
      });
  }

  private incrementCounter(key: string): void {
    void redisConnection.incr(key).catch((error: unknown) => {
      logger.warn({ error, key }, "Unable to increment metric counter");
    });
  }

  private async getCounter(key: string): Promise<number> {
    const value = await redisConnection.get(key);
    return value ? Number(value) : 0;
  }

  private async getRatePerSecond(
    bucketPrefix: string,
    windowSeconds = METRIC_RATE_WINDOW_SECONDS
  ): Promise<number> {
    const nowSeconds = Math.floor(Date.now() / 1000);
    const keys = Array.from({ length: windowSeconds }, (_value, index) =>
      this.bucketKey(bucketPrefix, nowSeconds - index)
    );
    const values = await redisConnection.mget(keys);
    const total = values.reduce((sum, value) => sum + (value ? Number(value) : 0), 0);
    return total / windowSeconds;
  }

  private bucketKey(bucketPrefix: string, second: number): string {
    return `${bucketPrefix}:${second}`;
  }
}

export const metricsService = new MetricsService();

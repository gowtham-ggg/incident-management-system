import type { HttpResult } from "./httpClient";

interface MetricsSnapshot {
  totalSent: number;
  successCount: number;
  failedCount: number;
  acceptedPerSecond: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  durationSeconds: number;
}

export class Metrics {
  private readonly startedAt = Date.now();
  private totalSent = 0;
  private successCount = 0;
  private failedCount = 0;
  private readonly latenciesMs: number[] = [];

  constructor(private readonly targetApiUrl: string) {}

  record(result: HttpResult): void {
    this.totalSent += 1;
    this.latenciesMs.push(result.latencyMs);

    if (result.ok) {
      this.successCount += 1;
      return;
    }

    this.failedCount += 1;
    if (this.failedCount <= 5) {
      console.warn(
        JSON.stringify({
          event: "request_failed",
          status: result.status,
          latencyMs: Number(result.latencyMs.toFixed(2)),
          error: result.error
        })
      );
    }
  }

  printLive(): void {
    const snapshot = this.snapshot();
    console.log(
      JSON.stringify({
        event: "simulator_metrics",
        totalSent: snapshot.totalSent,
        successCount: snapshot.successCount,
        failedCount: snapshot.failedCount,
        acceptedPerSecond: Number(snapshot.acceptedPerSecond.toFixed(2)),
        p95LatencyMs: Number(snapshot.p95LatencyMs.toFixed(2)),
        durationSeconds: Number(snapshot.durationSeconds.toFixed(1)),
        targetApiUrl: this.targetApiUrl
      })
    );
  }

  printSummary(): void {
    const snapshot = this.snapshot();
    console.log(
      JSON.stringify(
        {
          event: "simulator_summary",
          totalSent: snapshot.totalSent,
          successCount: snapshot.successCount,
          failedCount: snapshot.failedCount,
          acceptedPerSecond: Number(snapshot.acceptedPerSecond.toFixed(2)),
          p50LatencyMs: Number(snapshot.p50LatencyMs.toFixed(2)),
          p95LatencyMs: Number(snapshot.p95LatencyMs.toFixed(2)),
          p99LatencyMs: Number(snapshot.p99LatencyMs.toFixed(2)),
          durationSeconds: Number(snapshot.durationSeconds.toFixed(2)),
          targetApiUrl: this.targetApiUrl
        },
        null,
        2
      )
    );
  }

  private snapshot(): MetricsSnapshot {
    const durationSeconds = Math.max((Date.now() - this.startedAt) / 1000, 0.001);

    return {
      totalSent: this.totalSent,
      successCount: this.successCount,
      failedCount: this.failedCount,
      acceptedPerSecond: this.successCount / durationSeconds,
      p50LatencyMs: this.percentile(50),
      p95LatencyMs: this.percentile(95),
      p99LatencyMs: this.percentile(99),
      durationSeconds
    };
  }

  private percentile(percentile: number): number {
    if (this.latenciesMs.length === 0) return 0;

    const sorted = [...this.latenciesMs].sort((left, right) => left - right);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
  }
}

import { useCallback, useEffect, useState } from "react";
import { incidentApi } from "../api/incidentApi";
import { ErrorState } from "../components/common/ErrorState";
import { Loading } from "../components/common/Loading";
import { IncidentTable } from "../components/incidents/IncidentTable";
import { FailedJobsPanel } from "../components/dashboard/FailedJobsPanel";
import { useIncidents } from "../hooks/useIncidents";
import { useLiveIncidents } from "../hooks/useLiveIncidents";
import type { DashboardMetrics } from "../types/incident.types";
import type { FailedQueueJob } from "../types/queue.types";
import type { SignalAggregateBucket } from "../types/incident.types";
import { formatDate } from "../utils/formatDate";

const formatCount = (value: number | null | undefined): string =>
  value === null || value === undefined ? "--" : value.toLocaleString();

const formatRate = (value: number | null | undefined): string =>
  value === null || value === undefined ? "--" : `${value.toFixed(1)}/sec`;

export function DashboardPage() {
  const { incidents, total, loading, error, refetch } = useIncidents();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [failedJobs, setFailedJobs] = useState<FailedQueueJob[]>([]);
  const [timeseries, setTimeseries] = useState<SignalAggregateBucket[]>([]);
  const [totalIncidentsInDb, setTotalIncidentsInDb] = useState<number | null>(null);

  const loadMetrics = useCallback(async () => {
    try {
      const [runtimeMetrics, failed, open, investigating, resolved, closed] = await Promise.all([
        incidentApi.metrics(),
        incidentApi.failedJobs(),
        incidentApi.list({ status: "OPEN", page: 1, limit: 1 }),
        incidentApi.list({ status: "INVESTIGATING", page: 1, limit: 1 }),
        incidentApi.list({ status: "RESOLVED", page: 1, limit: 1 }),
        incidentApi.list({ status: "CLOSED", page: 1, limit: 1 })
      ]);
      setMetrics(runtimeMetrics);
      const from = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      setTimeseries(await incidentApi.metricsTimeseries({ from }));
      setFailedJobs(failed.jobs);
      setTotalIncidentsInDb(open.total + investigating.total + resolved.total + closed.total);
      setMetricsError(null);
    } catch (err) {
      setMetrics(null);
      setTotalIncidentsInDb(null);
      setMetricsError(err instanceof Error ? err.message : "Unable to load system metrics");
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  useLiveIncidents(() => {
    refetch();
    void loadMetrics();
  });

  if (loading) {
    return (
      <section className="page-stack dashboard-page">
        <Loading />
      </section>
    );
  }

  if (error) {
    return (
      <section className="page-stack dashboard-page">
        <ErrorState message={error} />
      </section>
    );
  }

  const dashboard = metrics?.dashboard;
  const debounceTotal = (metrics?.debounceHits ?? 0) + (metrics?.debounceMisses ?? 0);
  const debounceRatioValue = metrics && debounceTotal > 0 ? (metrics.debounceHits / debounceTotal) * 100 : null;
  const debounceHitRatio =
    debounceRatioValue === null || Number.isNaN(debounceRatioValue) ? "--" : `${debounceRatioValue.toFixed(1)}%`;
  const acceptedRate = formatRate(metrics?.acceptedSignalsPerSecond);
  const processedRate = formatRate(metrics?.processedSignalsPerSecond);

  const metricCards = [
    {
      label: "Active incidents",
      value: formatCount(dashboard?.totalActive ?? total),
      helper: "DB-driven active count"
    },
    {
      label: "Total incidents in DB",
      value: formatCount(totalIncidentsInDb),
      helper: "All statuses"
    },
    {
      label: "P0 incidents",
      value: formatCount(dashboard?.p0Count ?? incidents.filter((item) => item.severity === "P0").length),
      helper: "Highest priority",
      tone: "critical"
    },
    {
      label: "Queue waiting",
      value: formatCount(metrics?.queue.waiting),
      helper: "Signals pending"
    },
    {
      label: "Queue failed",
      value: formatCount(metrics?.queue.failed),
      helper: "DLQ candidates",
      tone: "critical"
    },
    {
      label: "Signals/sec",
      value: acceptedRate,
      helper: "Accepted throughput"
    }
  ];

  return (
    <section className="page-stack dashboard-page">
      <div className="dashboard-hero">
        <div>
          <p className="eyebrow">Live operations</p>
          <h2>Incident Operations Dashboard</h2>
          <p>Real-time view of active incidents, queue pressure, and signal throughput</p>
        </div>
        <span className="refresh-note">Live feed enabled (SSE)</span>
      </div>

      <div className="metric-grid">
        {metricCards.map((metric) => (
          <article className={`metric-card ${metric.tone === "critical" ? "metric-critical" : ""}`} key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.helper}</small>
          </article>
        ))}
      </div>

      {metricsError ? <div className="inline-error">System metrics unavailable: {metricsError}</div> : null}

      <section className="system-load-section">
        <div className="section-heading compact-heading">
          <div>
            <p className="eyebrow">System load metrics</p>
            <h3>Queue and ingestion behavior</h3>
          </div>
        </div>

        <div className="system-metric-grid">
          <article className="metric-card">
            <span>Queue waiting</span>
            <strong>{formatCount(metrics?.queue.waiting)}</strong>
          </article>
          <article className="metric-card">
            <span>Queue active</span>
            <strong>{formatCount(metrics?.queue.active)}</strong>
          </article>
          <article className="metric-card">
            <span>Queue delayed</span>
            <strong>{formatCount(metrics?.queue.delayed)}</strong>
          </article>
          <article className="metric-card metric-critical">
            <span>Queue failed</span>
            <strong>{formatCount(metrics?.queue.failed)}</strong>
          </article>
          <article className="metric-card">
            <span>Accepted</span>
            <strong>{acceptedRate}</strong>
          </article>
          <article className="metric-card">
            <span>Processed</span>
            <strong>{processedRate}</strong>
          </article>
          <article className="metric-card">
            <span>Debounce hit ratio</span>
            <strong>{debounceHitRatio}</strong>
            <small>{debounceTotal > 0 ? "Signals merged by debounce" : "No debounce data yet"}</small>
          </article>
          <article className="metric-card">
            <span>Raw signals stored</span>
            <strong>{formatCount(metrics?.rawSignalsStored)}</strong>
          </article>
          <article className="metric-card">
            <span>Incidents Created Since Start</span>
            <strong>{formatCount(metrics?.incidentsCreated)}</strong>
            <small>Runtime worker counter</small>
          </article>
        </div>
      </section>

      <section className="dashboard-table-section">
        <div className="section-heading compact-heading">
          <div>
            <p className="eyebrow">Timeseries Aggregation</p>
            <h3>Recent signal buckets</h3>
          </div>
          <span className="muted">{formatCount(timeseries.length)} buckets</span>
        </div>
        {timeseries.length === 0 ? (
          <div className="state-box">No timeseries data yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Bucket Start</th>
                  <th>Component Type</th>
                  <th>Severity</th>
                  <th>Signal Count</th>
                  <th>Incident Count</th>
                </tr>
              </thead>
              <tbody>
                {[...timeseries].reverse().slice(0, 20).map((bucket) => (
                  <tr key={`${bucket.bucketStart}-${bucket.componentType}-${bucket.severity}`}>
                    <td>{formatDate(bucket.bucketStart)}</td>
                    <td>{bucket.componentType}</td>
                    <td>{bucket.severity}</td>
                    <td>{bucket.signalCount}</td>
                    <td>{bucket.incidentCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="dashboard-table-section">
        <div className="section-heading compact-heading">
          <div>
            <p className="eyebrow">Active incidents</p>
            <h3>Current response queue</h3>
          </div>
          <span className="muted">{formatCount(incidents.length)} visible records</span>
        </div>
        <IncidentTable incidents={incidents} />
      </section>

      <FailedJobsPanel
        jobs={failedJobs}
        onRetry={async (jobId) => {
          await incidentApi.retryFailedJob(jobId);
          const refreshed = await incidentApi.failedJobs();
          setFailedJobs(refreshed.jobs);
          setMetrics(await incidentApi.metrics());
        }}
      />
    </section>
  );
}

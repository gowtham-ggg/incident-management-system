import { useState } from "react";
import type { FailedQueueJob } from "../../types/queue.types";
import { formatDate } from "../../utils/formatDate";

interface FailedJobsPanelProps {
  jobs: FailedQueueJob[];
  onRetry: (jobId: string) => Promise<void>;
}

export function FailedJobsPanel({ jobs, onRetry }: FailedJobsPanelProps) {
  const [retryingJobId, setRetryingJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const retry = async (jobId: string) => {
    setRetryingJobId(jobId);
    setError(null);
    try {
      await onRetry(jobId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Retry failed");
    } finally {
      setRetryingJobId(null);
    }
  };

  return (
    <section className="panel">
      <div className="panel-heading">
        <h3>Failed Jobs / DLQ</h3>
        <span className="muted">{jobs.length} failed</span>
      </div>
      {error ? <div className="inline-error">{error}</div> : null}
      {jobs.length === 0 ? (
        <p className="muted">No failed jobs currently.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Reason</th>
                <th>Attempts</th>
                <th>When</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.jobId}>
                  <td className="mono">{job.jobId}</td>
                  <td>{job.failedReason}</td>
                  <td>{job.attemptsMade}</td>
                  <td>{formatDate(job.timestamp)}</td>
                  <td>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => void retry(job.jobId)}
                      disabled={retryingJobId === job.jobId}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

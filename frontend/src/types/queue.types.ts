export interface FailedQueueJob {
  jobId: string;
  failedReason: string;
  attemptsMade: number;
  timestamp: string;
  dataSummary: string;
}

export interface FailedQueueJobsResponse {
  count: number;
  jobs: FailedQueueJob[];
}

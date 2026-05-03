import type { Request, Response } from "express";
import { signalQueue } from "../queues/signal.queue";
import { apiResponse } from "../utils/apiResponse";
import { ApiError } from "../utils/apiError";

const summarizeData = (data: unknown): string => {
  if (!data || typeof data !== "object") {
    return "No payload";
  }

  const payload = data as Record<string, unknown>;
  const componentId = String(payload.componentId ?? "unknown");
  const componentType = String(payload.componentType ?? "unknown");
  const severity = String(payload.severity ?? "unknown");
  const message = String(payload.message ?? "");
  return `${componentType}/${componentId} ${severity} ${message}`.trim();
};

export class QueueController {
  async getFailed(_req: Request, res: Response): Promise<void> {
    const jobs = await signalQueue.getFailed(0, 100);
    const result = jobs.map((job) => ({
      jobId: String(job.id),
      failedReason: job.failedReason ?? "Unknown failure",
      attemptsMade: job.attemptsMade,
      timestamp: new Date(job.timestamp).toISOString(),
      dataSummary: summarizeData(job.data)
    }));

    res.json(apiResponse("Failed jobs fetched", { count: result.length, jobs: result }));
  }

  async retryFailed(req: Request, res: Response): Promise<void> {
    const jobId = String(req.params.jobId);
    const job = await signalQueue.getJob(jobId);

    if (!job) {
      throw new ApiError(404, "Failed job not found");
    }

    if (!(await job.isFailed())) {
      throw new ApiError(400, "Only failed jobs can be retried");
    }

    await job.retry();
    res.json(apiResponse("Failed job retried", { jobId }));
  }
}

export const queueController = new QueueController();

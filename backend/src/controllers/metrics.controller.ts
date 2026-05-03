import type { Request, Response } from "express";
import { metricsService } from "../services/metrics.service";
import { apiResponse } from "../utils/apiResponse";
import { signalAggregateService } from "../services/signalAggregate.service";

export class MetricsController {
  async get(_req: Request, res: Response): Promise<void> {
    const metrics = await metricsService.getRuntimeMetrics();
    res.json(apiResponse("Metrics fetched", metrics));
  }

  async getSystem(_req: Request, res: Response): Promise<void> {
    const metrics = await metricsService.getRuntimeMetrics();
    res.json(apiResponse("System metrics fetched", metrics));
  }

  async getTimeseries(req: Request, res: Response): Promise<void> {
    const timeseries = await signalAggregateService.getTimeseries({
      from: typeof req.query.from === "string" ? req.query.from : undefined,
      to: typeof req.query.to === "string" ? req.query.to : undefined,
      componentType: typeof req.query.componentType === "string" ? req.query.componentType : undefined,
      severity: typeof req.query.severity === "string" ? req.query.severity : undefined
    });
    res.json(apiResponse("Timeseries metrics fetched", timeseries));
  }

  async getPrometheus(_req: Request, res: Response): Promise<void> {
    const snapshot = await metricsService.getPrometheusSnapshot();
    const lines = [
      "# HELP ims_signals_accepted_total Total signals accepted by ingestion API",
      "# TYPE ims_signals_accepted_total counter",
      `ims_signals_accepted_total ${snapshot.acceptedTotal}`,
      "# HELP ims_signals_processed_total Total signals processed by worker",
      "# TYPE ims_signals_processed_total counter",
      `ims_signals_processed_total ${snapshot.processedTotal}`,
      "# HELP ims_incidents_created_total Total incidents created by debounce misses",
      "# TYPE ims_incidents_created_total counter",
      `ims_incidents_created_total ${snapshot.incidentsCreated}`,
      "# HELP ims_debounce_hits_total Total debounce hits",
      "# TYPE ims_debounce_hits_total counter",
      `ims_debounce_hits_total ${snapshot.debounceHits}`,
      "# HELP ims_debounce_misses_total Total debounce misses",
      "# TYPE ims_debounce_misses_total counter",
      `ims_debounce_misses_total ${snapshot.debounceMisses}`,
      "# HELP ims_queue_waiting Current BullMQ waiting jobs",
      "# TYPE ims_queue_waiting gauge",
      `ims_queue_waiting ${snapshot.queue.waiting}`,
      "# HELP ims_queue_active Current BullMQ active jobs",
      "# TYPE ims_queue_active gauge",
      `ims_queue_active ${snapshot.queue.active}`,
      "# HELP ims_queue_failed Current BullMQ failed jobs",
      "# TYPE ims_queue_failed gauge",
      `ims_queue_failed ${snapshot.queue.failed}`,
      "# HELP ims_queue_completed Current BullMQ completed jobs",
      "# TYPE ims_queue_completed gauge",
      `ims_queue_completed ${snapshot.queue.completed}`
    ];

    res.type("text/plain").send(`${lines.join("\n")}\n`);
  }
}

export const metricsController = new MetricsController();

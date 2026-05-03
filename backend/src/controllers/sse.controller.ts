import type { Request, Response } from "express";
import { logger } from "../config/logger";

const clients = new Set<Response>();

export function broadcastIncidentUpdate(payload: unknown): void {
  const data = `data: ${JSON.stringify(payload)}\n\n`;

  for (const res of clients) {
    try {
      res.write(data);
    } catch {
      clients.delete(res);
    }
  }
}

export class SseController {
  subscribe(req: Request, res: Response): void {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    clients.add(res);
    logger.info({ totalClients: clients.size }, "SSE client connected");

    const heartbeat = setInterval(() => {
      try {
        res.write(": heartbeat\n\n");
      } catch {
        clearInterval(heartbeat);
      }
    }, 20_000);

    req.on("close", () => {
      clearInterval(heartbeat);
      clients.delete(res);
      logger.info({ totalClients: clients.size }, "SSE client disconnected");
    });
  }
}

export const sseController = new SseController();


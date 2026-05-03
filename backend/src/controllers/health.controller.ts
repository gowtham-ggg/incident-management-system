import mongoose from "mongoose";
import type { Request, Response } from "express";
import { prisma } from "../config/postgres";
import { redisConnection } from "../config/redis";

export class HealthController {
  async check(_req: Request, res: Response): Promise<void> {
    const checks = {
      postgres: false,
      mongodb: false,
      redis: false
    };

    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.postgres = true;
    } catch {
      checks.postgres = false;
    }

    checks.mongodb = mongoose.connection.readyState === 1;

    try {
      checks.redis = (await redisConnection.ping()) === "PONG";
    } catch {
      checks.redis = false;
    }

    const healthy = Object.values(checks).every(Boolean);
    res.status(healthy ? 200 : 503).json({
      success: healthy,
      message: healthy ? "Healthy" : "Unhealthy",
      data: checks
    });
  }
}

export const healthController = new HealthController();

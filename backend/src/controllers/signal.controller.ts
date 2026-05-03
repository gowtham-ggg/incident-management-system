import type { Request, Response } from "express";
import { signalService } from "../services/signal.service";
import type { SignalInput } from "../validators/signal.validator";
import { apiResponse } from "../utils/apiResponse";

export class SignalController {
  async ingest(req: Request, res: Response): Promise<void> {
    await signalService.acceptSignal(req.body as SignalInput);
    res.status(202).json(apiResponse("Signal accepted for async processing"));
  }
}

export const signalController = new SignalController();

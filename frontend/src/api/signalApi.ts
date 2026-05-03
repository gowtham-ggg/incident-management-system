import { request } from "./client";
import type { SignalRequest } from "../types/signal.types";

export const signalApi = {
  ingest: (signal: SignalRequest) =>
    request<undefined>("/signals", {
      method: "POST",
      body: JSON.stringify(signal)
    })
};

import { performance } from "node:perf_hooks";

export type ComponentType = "RDBMS" | "QUEUE" | "MCP" | "API" | "CACHE" | "NOSQL";
export type Severity = "P0" | "P1" | "P2" | "P3";

export interface SignalRequest {
  componentId: string;
  componentType: ComponentType;
  severity: Severity;
  message: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface HttpResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  error?: string;
}

export class HttpClient {
  constructor(
    private readonly targetUrl: string,
    private readonly timeoutMs: number
  ) {}

  async postSignal(signal: SignalRequest): Promise<HttpResult> {
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(this.targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(signal),
        signal: controller.signal
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        return {
          ok: false,
          status: response.status,
          latencyMs: performance.now() - startedAt,
          error: body.slice(0, 500)
        };
      }

      return {
        ok: true,
        status: response.status,
        latencyMs: performance.now() - startedAt
      };
    } catch (error) {
      return {
        ok: false,
        status: 0,
        latencyMs: performance.now() - startedAt,
        error: error instanceof Error ? error.message : "Unknown request error"
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

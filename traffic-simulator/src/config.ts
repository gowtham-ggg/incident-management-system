export const SCENARIOS = [
  "cache-burst",
  "rdbms-outage",
  "mcp-failure",
  "mixed-load",
  "backpressure"
] as const;

export type ScenarioName = (typeof SCENARIOS)[number];

export interface SimulatorConfig {
  scenario: ScenarioName;
  targetApiUrl: string;
  requestTimeoutMs: number;
  maxInFlight: number;
  cacheBurstTotal: number;
  cacheBurstDurationSeconds: number;
  rdbmsTotal: number;
  rdbmsDurationSeconds: number;
  mcpTotal: number;
  mcpDurationSeconds: number;
  mixedDurationSeconds: number;
  mixedRps: number;
  backpressureDurationSeconds: number;
  backpressureRps: number;
}

const parseNumber = (name: string, fallback: number, minimum = 1): number => {
  const raw = process.env[name];
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isFinite(value) || value < minimum) {
    throw new Error(`${name} must be a number >= ${minimum}`);
  }

  return value;
};

const parseScenario = (): ScenarioName => {
  const raw = process.env.SCENARIO ?? process.argv[2] ?? "mixed-load";
  if (SCENARIOS.includes(raw as ScenarioName)) {
    return raw as ScenarioName;
  }

  throw new Error(`Unknown scenario "${raw}". Expected one of: ${SCENARIOS.join(", ")}`);
};

const normalizeTargetUrl = (): string => {
  const rawTarget =
    process.env.TARGET_API_URL ??
    process.env.API_BASE_URL ??
    "http://localhost:4000/api/signals";

  const withoutTrailingSlash = rawTarget.replace(/\/+$/, "");
  if (withoutTrailingSlash.endsWith("/api/signals")) {
    return withoutTrailingSlash;
  }

  if (withoutTrailingSlash.endsWith("/api")) {
    return `${withoutTrailingSlash}/signals`;
  }

  return `${withoutTrailingSlash}/api/signals`;
};

export const config: SimulatorConfig = {
  scenario: parseScenario(),
  targetApiUrl: normalizeTargetUrl(),
  requestTimeoutMs: parseNumber("REQUEST_TIMEOUT_MS", 5000),
  maxInFlight: parseNumber("MAX_IN_FLIGHT", 500),
  cacheBurstTotal: parseNumber("CACHE_BURST_TOTAL", 100),
  cacheBurstDurationSeconds: parseNumber("CACHE_BURST_DURATION_SECONDS", 10),
  rdbmsTotal: parseNumber("RDBMS_TOTAL", 2000),
  rdbmsDurationSeconds: parseNumber("RDBMS_DURATION_SECONDS", 60),
  mcpTotal: parseNumber("MCP_TOTAL", 300),
  mcpDurationSeconds: parseNumber("MCP_DURATION_SECONDS", 60),
  mixedDurationSeconds: parseNumber("SIM_DURATION_SECONDS", 60),
  mixedRps: parseNumber("SIM_RPS", 20),
  backpressureDurationSeconds: parseNumber("BACKPRESSURE_DURATION_SECONDS", 30),
  backpressureRps: parseNumber("BACKPRESSURE_RPS", 150)
};

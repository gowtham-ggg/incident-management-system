import type { Severity } from "../types/incident.types";

const rank: Record<Severity, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3
};

export const compareSeverity = (a: Severity, b: Severity) => rank[a] - rank[b];

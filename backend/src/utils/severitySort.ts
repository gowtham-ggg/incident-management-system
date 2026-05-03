import type { Severity } from "../constants/severity.constants";
import { SEVERITY_RANK } from "../constants/severity.constants";

export const compareSeverity = (a: Severity, b: Severity): number => SEVERITY_RANK[a] - SEVERITY_RANK[b];

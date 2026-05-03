import type { Severity } from "../../types/incident.types";

interface SeverityBadgeProps {
  severity: Severity;
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return <span className={`badge severity severity-${severity.toLowerCase()}`}>{severity}</span>;
}

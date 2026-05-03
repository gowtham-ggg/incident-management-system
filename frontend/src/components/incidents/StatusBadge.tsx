import type { IncidentStatus } from "../../types/incident.types";

interface StatusBadgeProps {
  status: IncidentStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`badge status status-${status.toLowerCase()}`}>{status}</span>;
}

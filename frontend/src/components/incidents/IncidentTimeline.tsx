import type { IncidentAuditLog } from "../../types/audit.types";
import { formatDate } from "../../utils/formatDate";

interface IncidentTimelineProps {
  auditLogs: IncidentAuditLog[];
}

export function IncidentTimeline({ auditLogs }: IncidentTimelineProps) {
  if (auditLogs.length === 0) {
    return <p className="muted">No audit events recorded yet.</p>;
  }

  return (
    <ol className="timeline">
      {auditLogs.map((entry) => (
        <li key={entry.id}>
          <span />
          <div>
            <strong>{entry.message}</strong>
            <p>{formatDate(entry.createdAt)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

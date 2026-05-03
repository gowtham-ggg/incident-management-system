import { Link } from "react-router-dom";
import type { Incident } from "../../types/incident.types";
import { formatDate } from "../../utils/formatDate";
import { EmptyState } from "../common/EmptyState";
import { SeverityBadge } from "./SeverityBadge";
import { StatusBadge } from "./StatusBadge";

interface IncidentTableProps {
  incidents: Incident[];
}

export function IncidentTable({ incidents }: IncidentTableProps) {
  if (incidents.length === 0) {
    return <EmptyState message="No active incidents found." />;
  }

  return (
    <div className="table-wrap incident-table-wrap">
      <table className="incident-table">
        <thead>
          <tr>
            <th>Incident ID</th>
            <th>Component ID</th>
            <th>Component Type</th>
            <th>Severity</th>
            <th>Status</th>
            <th>MTTR</th>
            <th>Signal Count</th>
            <th>Created Time</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident.id}>
              <td className="mono">{incident.id.slice(0, 8)}</td>
              <td className="component-id-cell" title={incident.componentId}>
                {incident.componentId}
              </td>
              <td>{incident.componentType}</td>
              <td>
                <SeverityBadge severity={incident.severity} />
              </td>
              <td>
                <StatusBadge status={incident.status} />
              </td>
              <td>
                {incident.status === "CLOSED" && incident.rcaRecord?.mttrMinutes != null
                  ? `${incident.rcaRecord.mttrMinutes} min`
                  : "—"}
              </td>
              <td>{incident.signalCount}</td>
              <td>{formatDate(incident.createdAt)}</td>
              <td>
                <Link className="link-button" to={`/incidents/${incident.id}`}>
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

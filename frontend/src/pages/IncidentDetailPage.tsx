import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { incidentApi } from "../api/incidentApi";
import { ApiClientError } from "../api/client";
import { ErrorState } from "../components/common/ErrorState";
import { Loading } from "../components/common/Loading";
import { IncidentTimeline } from "../components/incidents/IncidentTimeline";
import { SeverityBadge } from "../components/incidents/SeverityBadge";
import { SignalList } from "../components/incidents/SignalList";
import { StatusBadge } from "../components/incidents/StatusBadge";
import { RcaForm } from "../components/rca/RcaForm";
import { useIncidentDetail } from "../hooks/useIncidentDetail";
import type { IncidentStatus } from "../types/incident.types";
import type { IncidentAuditLog } from "../types/audit.types";
import { formatDate } from "../utils/formatDate";

export function IncidentDetailPage() {
  const { id } = useParams();
  const { incident, signals, loading, error, reload } = useIncidentDetail(id);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [auditLogs, setAuditLogs] = useState<IncidentAuditLog[]>([]);

  useEffect(() => {
    if (!id) return;
    incidentApi
      .auditLogs(id)
      .then((logs) => setAuditLogs(logs))
      .catch(() => setAuditLogs([]));
  }, [id, incident?.updatedAt]);

  const moveStatus = async (status: IncidentStatus) => {
    if (!incident) return;
    setUpdating(true);
    setActionError(null);
    try {
      await incidentApi.updateStatus(incident.id, status);
      await reload();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setActionError(err.message);
      } else {
        setActionError(err instanceof Error ? err.message : "Unable to update status");
      }
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!incident) return <ErrorState message="Incident not found" />;

  const actions: Array<{ label: string; status: IncidentStatus; enabled: boolean }> = [
    { label: "Start Investigation", status: "INVESTIGATING", enabled: incident.status === "OPEN" },
    { label: "Mark Resolved", status: "RESOLVED", enabled: incident.status === "INVESTIGATING" },
    { label: "Close Incident", status: "CLOSED", enabled: incident.status === "RESOLVED" }
  ];

  return (
    <section className="page-stack incident-detail-page">
      <Link className="back-link" to="/dashboard">
        Back to dashboard
      </Link>

      <div className="detail-header">
        <div>
          <p className="eyebrow">Incident {incident.id.slice(0, 8)}</p>
          <h2>{incident.title}</h2>
          <p>
            {incident.componentId} · {incident.componentType} · created {formatDate(incident.createdAt)}
          </p>
        </div>
        <div className="badge-row">
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          {incident.status === "CLOSED" && incident.rcaRecord?.mttrMinutes != null ? (
            <span className="badge badge-info" title="Mean Time To Repair">
              MTTR: {incident.rcaRecord.mttrMinutes} min
            </span>
          ) : null}
        </div>
      </div>

      <div className="action-bar">
        {actions.map((action) => (
          <button
            key={action.status}
            className="secondary-button"
            type="button"
            disabled={!action.enabled || updating}
            onClick={() => void moveStatus(action.status)}
          >
            {action.label}
          </button>
        ))}
      </div>
      {actionError ? <div className="inline-error">{actionError}</div> : null}

      <div className="detail-grid">
        <section className="panel">
          <div className="panel-heading">
            <h3>Summary</h3>
          </div>
          <dl className="summary-grid">
            <div className="summary-card">
              <dt>Signal Count</dt>
              <dd>{incident.signalCount}</dd>
            </div>
            <div className="summary-card">
              <dt>First Signal</dt>
              <dd>{incident.firstSignalAt ? formatDate(incident.firstSignalAt) : "Not available"}</dd>
            </div>
            <div className="summary-card">
              <dt>Last Signal</dt>
              <dd>{incident.lastSignalAt ? formatDate(incident.lastSignalAt) : "Not available"}</dd>
            </div>
            <div className="summary-card">
              <dt>MTTR</dt>
              <dd>{incident.rcaRecord ? `${incident.rcaRecord.mttrMinutes} min` : "Pending RCA"}</dd>
            </div>
            <div className="summary-card">
              <dt>Status</dt>
              <dd>{incident.status}</dd>
            </div>
            <div className="summary-card">
              <dt>Severity</dt>
              <dd>{incident.severity}</dd>
            </div>
            <div className="summary-card">
              <dt>Component Type</dt>
              <dd>{incident.componentType}</dd>
            </div>
          </dl>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h3>Incident Timeline</h3>
          </div>
          <IncidentTimeline auditLogs={auditLogs} />
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <h3>Root Cause Analysis</h3>
          {incident.rcaRecord ? <span className="muted">MTTR {incident.rcaRecord.mttrMinutes} minutes</span> : null}
        </div>
        {incident.rcaRecord ? (
          <div className="summary-list">
            <div>
              <dt>Incident Start</dt>
              <dd>{formatDate(incident.rcaRecord.incidentStartTime)}</dd>
            </div>
            <div>
              <dt>Incident End</dt>
              <dd>{formatDate(incident.rcaRecord.incidentEndTime)}</dd>
            </div>
            <div>
              <dt>Root Cause Category</dt>
              <dd>{incident.rcaRecord.rootCauseCategory}</dd>
            </div>
            <div>
              <dt>Fix Applied</dt>
              <dd>{incident.rcaRecord.fixApplied}</dd>
            </div>
            <div>
              <dt>Prevention Steps</dt>
              <dd>{incident.rcaRecord.preventionSteps}</dd>
            </div>
          </div>
        ) : (
          <RcaForm incidentId={incident.id} incident={incident} onSaved={() => void reload()} />
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <h3>Linked raw signals</h3>
          <span className="muted">{signals.length} records</span>
        </div>
        <SignalList signals={signals} />
      </section>
    </section>
  );
}

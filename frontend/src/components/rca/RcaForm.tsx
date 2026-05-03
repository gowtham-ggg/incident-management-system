import { useState, type FormEvent } from "react";
import type { RcaRecord, RcaRequest } from "../../types/rca.types";
import { incidentApi } from "../../api/incidentApi";
import { ApiClientError } from "../../api/client";
import type { ComponentType, Incident } from "../../types/incident.types";

interface RcaFormProps {
  incidentId: string;
  incident: Incident;
  onSaved: (rca: RcaRecord) => void;
}

const toLocalInputValue = (date: Date): string => date.toISOString().slice(0, 16);
type RcaField = keyof RcaRequest;
type FieldErrors = Partial<Record<RcaField, string>>;

const humanizeFieldMessage = (field: RcaField, message: string): string => {
  if (field === "incidentEndTime" && message.toLowerCase().includes("after")) {
    return "Incident end time must be after incident start time.";
  }
  if (field === "fixApplied" && message.toLowerCase().includes("at least 5")) {
    return "Fix Applied must be at least 5 characters.";
  }
  if (field === "preventionSteps" && message.toLowerCase().includes("at least 5")) {
    return "Prevention Steps must be at least 5 characters.";
  }
  return message;
};

const parseFieldErrors = (details: unknown): FieldErrors => {
  if (!details || typeof details !== "object") return {};
  const candidate = details as { fieldErrors?: Record<string, string[] | undefined> };
  if (!candidate.fieldErrors || typeof candidate.fieldErrors !== "object") return {};

  const result: FieldErrors = {};
  const allowedFields: RcaField[] = [
    "incidentStartTime",
    "incidentEndTime",
    "rootCauseCategory",
    "fixApplied",
    "preventionSteps"
  ];

  for (const field of allowedFields) {
    const messages = candidate.fieldErrors[field];
    if (Array.isArray(messages) && messages.length > 0) {
      result[field] = humanizeFieldMessage(field, messages[0]);
    }
  }

  return result;
};

const defaultRootCauseByComponentType: Record<ComponentType, string> = {
  RDBMS: "Database outage",
  CACHE: "Cache latency",
  API: "API dependency failure",
  MCP: "MCP host failure",
  QUEUE: "Queue backlog",
  NOSQL: "NoSQL store issue"
};

const getDefaultStart = (incident: Incident): Date => {
  const candidate = incident.firstSignalAt ? new Date(incident.firstSignalAt) : new Date();
  return Number.isNaN(candidate.getTime()) ? new Date() : candidate;
};

const getDefaultEnd = (incident: Incident, start: Date): Date => {
  const candidate = incident.lastSignalAt ? new Date(incident.lastSignalAt) : null;
  if (candidate && !Number.isNaN(candidate.getTime()) && candidate > start) {
    return candidate;
  }
  return new Date(start.getTime() + 30 * 60 * 1000);
};

export function RcaForm({ incidentId, incident, onSaved }: RcaFormProps) {
  const start = getDefaultStart(incident);
  const end = getDefaultEnd(incident, start);

  const [form, setForm] = useState<RcaRequest>({
    incidentStartTime: toLocalInputValue(start),
    incidentEndTime: toLocalInputValue(end),
    rootCauseCategory: defaultRootCauseByComponentType[incident.componentType] ?? "Operational failure",
    fixApplied: "",
    preventionSteps: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const updateField = (field: keyof RcaRequest, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setSaveNotice(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSaveNotice(null);

    const nextFieldErrors: FieldErrors = {};
    const parsedStart = new Date(form.incidentStartTime);
    const parsedEnd = new Date(form.incidentEndTime);

    if (Number.isNaN(parsedStart.getTime())) {
      nextFieldErrors.incidentStartTime = "Incident start time is required.";
    }
    if (Number.isNaN(parsedEnd.getTime())) {
      nextFieldErrors.incidentEndTime = "Incident end time is required.";
    } else if (!Number.isNaN(parsedStart.getTime()) && parsedEnd <= parsedStart) {
      nextFieldErrors.incidentEndTime = "Incident end time must be after incident start time.";
    }
    if (!form.rootCauseCategory.trim()) {
      nextFieldErrors.rootCauseCategory = "Root cause category is required.";
    }
    if (!form.fixApplied.trim()) {
      nextFieldErrors.fixApplied = "Fix Applied is required.";
    }
    if (!form.preventionSteps.trim()) {
      nextFieldErrors.preventionSteps = "Prevention Steps is required.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError("Please fix the highlighted fields.");
      setSaving(false);
      return;
    }

    try {
      const rca = await incidentApi.saveRca(incidentId, {
        ...form,
        incidentStartTime: new Date(form.incidentStartTime).toISOString(),
        incidentEndTime: new Date(form.incidentEndTime).toISOString()
      });
      onSaved(rca);
      setSaveNotice("RCA saved successfully.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        const parsedFieldErrors = parseFieldErrors(err.details);
        if (Object.keys(parsedFieldErrors).length > 0) {
          setFieldErrors(parsedFieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(err.message);
        }
      } else {
        setError(err instanceof Error ? err.message : "Unable to save RCA");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="rca-form" onSubmit={submit}>
      <div className="form-grid">
        <label>
          Incident Start
          <input
            className={fieldErrors.incidentStartTime ? "field-invalid" : ""}
            type="datetime-local"
            value={form.incidentStartTime}
            onChange={(event) => updateField("incidentStartTime", event.target.value)}
            required
          />
          {fieldErrors.incidentStartTime ? <small className="field-error">{fieldErrors.incidentStartTime}</small> : null}
        </label>
        <label>
          Incident End
          <input
            className={fieldErrors.incidentEndTime ? "field-invalid" : ""}
            type="datetime-local"
            value={form.incidentEndTime}
            onChange={(event) => updateField("incidentEndTime", event.target.value)}
            required
          />
          {fieldErrors.incidentEndTime ? <small className="field-error">{fieldErrors.incidentEndTime}</small> : null}
        </label>
      </div>
      <label>
        Root Cause Category
        <select
          className={fieldErrors.rootCauseCategory ? "field-invalid" : ""}
          value={form.rootCauseCategory}
          onChange={(event) => updateField("rootCauseCategory", event.target.value)}
        >
          <option value="Database outage">Database outage</option>
          <option value="Cache latency">Cache latency / cache failure</option>
          <option value="Queue backlog">Queue backlog</option>
          <option value="API dependency failure">API dependency failure</option>
          <option value="MCP host failure">MCP host failure</option>
          <option value="NoSQL store issue">NoSQL store issue</option>
          <option value="Operational failure">Operational failure</option>
        </select>
        {fieldErrors.rootCauseCategory ? <small className="field-error">{fieldErrors.rootCauseCategory}</small> : null}
      </label>
      <label>
        Fix Applied
        <textarea
          className={fieldErrors.fixApplied ? "field-invalid" : ""}
          rows={4}
          value={form.fixApplied}
          onChange={(event) => updateField("fixApplied", event.target.value)}
          required
        />
        {fieldErrors.fixApplied ? <small className="field-error">{fieldErrors.fixApplied}</small> : null}
      </label>
      <label>
        Prevention Steps
        <textarea
          className={fieldErrors.preventionSteps ? "field-invalid" : ""}
          rows={4}
          value={form.preventionSteps}
          onChange={(event) => updateField("preventionSteps", event.target.value)}
          required
        />
        {fieldErrors.preventionSteps ? <small className="field-error">{fieldErrors.preventionSteps}</small> : null}
      </label>
      {error ? <div className="inline-error">{error}</div> : null}
      {saveNotice ? <div className="inline-success">{saveNotice}</div> : null}
      <button className="primary-button" type="submit" disabled={saving}>
        {saving ? "Saving..." : "Submit RCA"}
      </button>
    </form>
  );
}

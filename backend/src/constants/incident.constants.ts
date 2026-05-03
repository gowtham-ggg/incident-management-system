export const INCIDENT_STATUSES = ["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"] as const;

export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const COMPONENT_TYPES = ["RDBMS", "QUEUE", "MCP", "API", "CACHE", "NOSQL"] as const;

export type ComponentType = (typeof COMPONENT_TYPES)[number];

export const ACTIVE_INCIDENT_STATUSES: IncidentStatus[] = ["OPEN", "INVESTIGATING", "RESOLVED"];

export const ALLOWED_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  OPEN: ["INVESTIGATING"],
  INVESTIGATING: ["RESOLVED"],
  RESOLVED: ["CLOSED"],
  CLOSED: []
};

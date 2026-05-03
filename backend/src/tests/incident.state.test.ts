import { IncidentStateFactory } from "../states/incident/IncidentStateFactory";
import type { IncidentWithRca } from "../repositories/incident.repository";

const baseIncident = (overrides: Partial<IncidentWithRca> = {}): IncidentWithRca => ({
  id: "incident-1",
  componentId: "CACHE_CLUSTER_01",
  componentType: "CACHE",
  severity: "P2",
  status: "OPEN",
  title: "Cache incident",
  signalCount: 1,
  firstSignalAt: new Date("2026-04-30T10:00:00Z"),
  lastSignalAt: new Date("2026-04-30T10:00:00Z"),
  createdAt: new Date("2026-04-30T10:00:00Z"),
  updatedAt: new Date("2026-04-30T10:00:00Z"),
  rcaRecord: null,
  ...overrides
});

describe("incident state transitions", () => {
  it("allows the expected incident workflow", () => {
    expect(() =>
      IncidentStateFactory.create("OPEN").transitionTo("INVESTIGATING", {
        incident: baseIncident({ status: "OPEN" })
      })
    ).not.toThrow();

    expect(() =>
      IncidentStateFactory.create("INVESTIGATING").transitionTo("RESOLVED", {
        incident: baseIncident({ status: "INVESTIGATING" })
      })
    ).not.toThrow();
  });

  it("rejects invalid transitions", () => {
    expect(() =>
      IncidentStateFactory.create("OPEN").transitionTo("RESOLVED", {
        incident: baseIncident({ status: "OPEN" })
      })
    ).toThrow("Invalid incident status transition");
  });

  it("rejects closing an incident without RCA", () => {
    expect(() =>
      IncidentStateFactory.create("RESOLVED").transitionTo("CLOSED", {
        incident: baseIncident({ status: "RESOLVED", rcaRecord: null })
      })
    ).toThrow("RCA is mandatory before closing incident");
  });

  it("allows closing a resolved incident with a complete RCA", () => {
    expect(() =>
      IncidentStateFactory.create("RESOLVED").transitionTo("CLOSED", {
        incident: baseIncident({
          status: "RESOLVED",
          rcaRecord: {
            id: "rca-1",
            incidentId: "incident-1",
            incidentStartTime: new Date("2026-04-30T10:00:00Z"),
            incidentEndTime: new Date("2026-04-30T10:45:00Z"),
            rootCauseCategory: "CACHE_LATENCY",
            fixApplied: "Restarted saturated Redis node",
            preventionSteps: "Add latency SLO alerts",
            mttrMinutes: 45,
            createdAt: new Date("2026-04-30T10:45:00Z"),
            updatedAt: new Date("2026-04-30T10:45:00Z")
          }
        })
      })
    ).not.toThrow();
  });
});

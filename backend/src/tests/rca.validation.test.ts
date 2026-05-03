import { rcaSchema } from "../validators/rca.validator";
import { calculateMttrMinutes } from "../utils/mttr";

describe("RCA validation and MTTR", () => {
  it("accepts a complete RCA and calculates positive MTTR", () => {
    const rca = rcaSchema.parse({
      incidentStartTime: "2026-04-30T10:00:00Z",
      incidentEndTime: "2026-04-30T10:45:00Z",
      rootCauseCategory: "DATABASE_OUTAGE",
      fixApplied: "Restarted primary database and failed over to replica",
      preventionSteps: "Add automated failover and DB connection pool alerts"
    });

    expect(calculateMttrMinutes(rca.incidentStartTime, rca.incidentEndTime)).toBe(45);
  });

  it("rejects an RCA whose end time is before the start time", () => {
    expect(() =>
      rcaSchema.parse({
        incidentStartTime: "2026-04-30T10:45:00Z",
        incidentEndTime: "2026-04-30T10:00:00Z",
        rootCauseCategory: "DATABASE_OUTAGE",
        fixApplied: "Restarted primary database and failed over to replica",
        preventionSteps: "Add automated failover and DB connection pool alerts"
      })
    ).toThrow("Incident end time must be after incident start time");
  });

  it("rejects non-positive MTTR", () => {
    expect(() =>
      calculateMttrMinutes(new Date("2026-04-30T10:00:00Z"), new Date("2026-04-30T10:00:00Z"))
    ).toThrow("Incident end time must be after incident start time");
  });
});

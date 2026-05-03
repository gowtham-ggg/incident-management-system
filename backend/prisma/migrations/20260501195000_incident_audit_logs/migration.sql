CREATE TABLE "incident_audit_logs" (
  "id" TEXT NOT NULL,
  "incidentId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "fromStatus" TEXT,
  "toStatus" TEXT,
  "message" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "incident_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "incident_audit_logs_incidentId_createdAt_idx"
ON "incident_audit_logs"("incidentId", "createdAt");

ALTER TABLE "incident_audit_logs"
ADD CONSTRAINT "incident_audit_logs_incidentId_fkey"
FOREIGN KEY ("incidentId") REFERENCES "incidents"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

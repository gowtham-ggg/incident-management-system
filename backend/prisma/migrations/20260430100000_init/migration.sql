CREATE TYPE "Severity" AS ENUM ('P0', 'P1', 'P2', 'P3');

CREATE TYPE "IncidentStatus" AS ENUM ('OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED');

CREATE TYPE "ComponentType" AS ENUM ('RDBMS', 'QUEUE', 'MCP', 'API', 'CACHE', 'NOSQL');

CREATE TABLE "incidents" (
  "id" TEXT NOT NULL,
  "componentId" TEXT NOT NULL,
  "componentType" "ComponentType" NOT NULL,
  "severity" "Severity" NOT NULL,
  "status" "IncidentStatus" NOT NULL DEFAULT 'OPEN',
  "title" TEXT NOT NULL,
  "signalCount" INTEGER NOT NULL DEFAULT 1,
  "firstSignalAt" TIMESTAMP(3) NOT NULL,
  "lastSignalAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "incidents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "rca_records" (
  "id" TEXT NOT NULL,
  "incidentId" TEXT NOT NULL,
  "incidentStartTime" TIMESTAMP(3) NOT NULL,
  "incidentEndTime" TIMESTAMP(3) NOT NULL,
  "rootCauseCategory" TEXT NOT NULL,
  "fixApplied" TEXT NOT NULL,
  "preventionSteps" TEXT NOT NULL,
  "mttrMinutes" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "rca_records_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "rca_records_incidentId_key" ON "rca_records"("incidentId");
CREATE INDEX "incidents_componentId_idx" ON "incidents"("componentId");
CREATE INDEX "incidents_status_idx" ON "incidents"("status");
CREATE INDEX "incidents_severity_idx" ON "incidents"("severity");

ALTER TABLE "rca_records"
  ADD CONSTRAINT "rca_records_incidentId_fkey"
  FOREIGN KEY ("incidentId") REFERENCES "incidents"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

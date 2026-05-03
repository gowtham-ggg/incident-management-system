CREATE TABLE "signal_aggregates" (
  "id" TEXT NOT NULL,
  "bucketStart" TIMESTAMP(3) NOT NULL,
  "bucketSize" TEXT NOT NULL DEFAULT '1m',
  "componentType" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "signalCount" INTEGER NOT NULL DEFAULT 0,
  "incidentCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "signal_aggregates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "signal_aggregates_bucketStart_bucketSize_componentType_severity_key"
ON "signal_aggregates"("bucketStart", "bucketSize", "componentType", "severity");

CREATE INDEX "signal_aggregates_bucketStart_idx"
ON "signal_aggregates"("bucketStart");

CREATE INDEX "signal_aggregates_componentType_idx"
ON "signal_aggregates"("componentType");

CREATE INDEX "signal_aggregates_severity_idx"
ON "signal_aggregates"("severity");

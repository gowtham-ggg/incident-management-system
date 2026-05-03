# API

Base URL: `http://localhost:4000`

## Health

`GET /health`

Checks PostgreSQL, MongoDB, and Redis.

## Signals

`POST /api/signals`

Returns `202 Accepted` after enqueueing the signal.

```json
{
  "componentId": "CACHE_CLUSTER_01",
  "componentType": "CACHE",
  "severity": "P2",
  "message": "Redis latency spike",
  "payload": {
    "latency": "900ms",
    "host": "redis-01"
  },
  "timestamp": "2026-04-30T10:00:00Z"
}
```

Response:

```json
{
  "success": true,
  "message": "Signal accepted for async processing"
}
```

## Incidents

`GET /api/incidents?status=OPEN&page=1&limit=20`

Returns active incidents by default, sorted by severity `P0, P1, P2, P3`.

`GET /api/incidents/:id`

Returns one incident with optional RCA.

`GET /api/incidents/:id/signals`

Returns linked raw MongoDB signals.

`PATCH /api/incidents/:id/status`

```json
{
  "status": "INVESTIGATING"
}
```

Allowed transitions:

- `OPEN -> INVESTIGATING`
- `INVESTIGATING -> RESOLVED`
- `RESOLVED -> CLOSED`

Closing without RCA returns HTTP `400`.

## RCA

`POST /api/incidents/:id/rca`

```json
{
  "incidentStartTime": "2026-04-30T10:00:00Z",
  "incidentEndTime": "2026-04-30T10:45:00Z",
  "rootCauseCategory": "DATABASE_OUTAGE",
  "fixApplied": "Restarted primary database and failed over to replica",
  "preventionSteps": "Add automated failover and DB connection pool alerts"
}
```

## Metrics

`GET /api/metrics`

Returns dashboard counters and BullMQ job counts.

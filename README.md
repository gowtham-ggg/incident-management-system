# Zeotap Assignment IMS
## Incident Management System for Noisy Production Signals

This project ingests noisy operational signals, correlates repeated events into incidents, and supports an operator workflow from investigation to RCA-backed closure.

## What This Project Does

- Accepts signals through `POST /api/signals` and immediately returns `202 Accepted`
- Processes signals asynchronously through BullMQ workers
- Debounces repeated component signals into one active incident inside a time window
- Stores incident workflow data in PostgreSQL, raw signal payloads in MongoDB, and runtime counters/queue state in Redis
- Enforces RCA before an incident can be closed
- Exposes dashboard, API docs, and metrics endpoints for validation
- Streams live incident updates to the dashboard over SSE (`/api/events`)

## Architecture Diagram

```mermaid
flowchart LR
  Producers[Signal Producers\nTraffic Simulator + Example Service + URL Monitor] -->|POST /api/signals| API[IMS API\nExpress + TypeScript]
  API -->|enqueue| Queue[BullMQ Queue]
  Queue --> Worker[Signal Worker]
  Worker --> PG[(PostgreSQL\nIncidents, RCA, Audit, Timeseries)]
  Worker --> MG[(MongoDB\nRaw Signals)]
  Worker --> Redis[(Redis\nQueue + Debounce + Runtime Metrics)]
  UI[React Dashboard] -->|REST| API
```

## Tech Stack

- Backend: Node.js, Express, TypeScript, Prisma
- Frontend: React, Vite, TypeScript
- Queue/Cache: Redis + BullMQ
- Databases: PostgreSQL and MongoDB
- Docs/Observability: Swagger UI + OpenAPI, Prometheus metrics endpoint
- Runtime: Docker Compose

## How The Pipeline Works

1. Client sends signal to `POST /api/signals`.
2. API validates payload and enqueues a queue job.
3. Worker consumes the job and checks debounce key by component.
4. On debounce miss, worker creates a new incident.
5. On debounce hit, worker links signal to existing open incident and increments `signalCount`.
6. Worker stores raw signal payload in MongoDB and updates runtime counters.

## Storage Design

- PostgreSQL: incident records, status transitions, RCA, audit logs, aggregate timeseries buckets
- MongoDB: immutable raw signal documents linked to incident IDs
- Redis: queue state, debounce windows, accepted/processed counters

## Async Processing And Backpressure

- Ingestion endpoint is non-blocking and returns `202` after queueing.
- Worker throughput is controlled by `QUEUE_CONCURRENCY`.
- Under pressure, queue waiting count can rise while API still accepts validated signals.
- Failed jobs are inspectable and retryable via queue endpoints.

## Debouncing (100-Signal Example)

Signals are grouped by component ID within `DEBOUNCE_WINDOW_SECONDS`.

Expected cache-burst result:
- 100 signals are sent for CACHE_CLUSTER_01 within the debounce window.
- IMS should create 1 incident.
- signalCount should become 100.
- MongoDB should contain 100 linked raw signals.
- Debounce hit ratio should increase.

## Incident Lifecycle And RCA Rule

- Allowed operational flow: `OPEN -> INVESTIGATING -> RESOLVED -> CLOSED`
- Attempting to close without RCA is rejected with `400`
- RCA is posted to `POST /api/incidents/{id}/rca` before final closure

## MTTR Calculation

MTTR is calculated from RCA timestamps:

- `MTTR (minutes) = ceil((incidentEndTime - incidentStartTime) / 60000)`

## Real Service Integration

The repository includes a real example Node.js service (`examples/node-service`) with endpoints that trigger API/slow/cache/db related incidents against IMS.

## Traffic Simulator Commands

From Docker profile:

```bash
docker compose --profile tools run --rm traffic-simulator npm run scenario:cache-burst
docker compose --profile tools run --rm traffic-simulator npm run scenario:backpressure
docker compose --profile tools run --rm traffic-simulator npm run scenario:rdbms-outage
docker compose --profile tools run --rm traffic-simulator npm run scenario:mcp-failure
```

## URL Monitor

`url-monitor-service` periodically checks configured target URLs and reports threshold breaches/failures to IMS. Targets are set in `url-monitor-service/.env.example` for deterministic Docker networking.

## API Docs And Metrics

- Swagger UI: `http://localhost:4000/api/docs`
- OpenAPI JSON: `http://localhost:4000/api/openapi.json`
- SSE live feed: `http://localhost:4000/api/events`
- System metrics JSON: `http://localhost:4000/api/metrics/system`
- Timeseries metrics JSON: `http://localhost:4000/api/metrics/timeseries`
- Prometheus scrape: `http://localhost:4000/metrics`

## Quick Start

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173/dashboard`
- Backend health: `http://localhost:4000/health`

## Clean Demo Reset

```bash
docker compose down -v
docker compose up --build
```

## Expected Demo Results

- Example service failures create corresponding API/slow/db/cache incidents
- Cache burst scenario creates one incident with `signalCount=100`
- Incident detail shows linked raw signals
- Closing without RCA returns `400`
- Closing after RCA succeeds and MTTR is populated
- Resilience run (backpressure + 5s postgres pause) recovers automatically; queue waiting drains back to `0` after resume with no failed ingestions

Detailed flow: `docs/demo-guide.md`
Measured scenario data: `docs/load-test-report.md`

## Testing Commands

```bash
cd backend && npm install && npm run build && npm test
cd frontend && npm install && npm run build
cd traffic-simulator && npm install && npm run build
docker compose config
```

## Screenshots

### Dashboard Overview

![Dashboard Overview](./screenshots/01-dashboard-overview.png)

### Dashboard Incident Table

![Dashboard Incident Table](./screenshots/02-dashboard-incident-table.png)

### Incident Detail, RCA, and Raw Signals

![Incident Detail RCA Raw Signals](./screenshots/03-incident-detail-rca-raw-signals.png)

## Clean Zip Command

```bash
zip -r incident-management-system-final.zip incident-management-system \
  -x "*/node_modules/*" \
  -x "*/dist/*" \
  -x "*/build/*" \
  -x "*/coverage/*" \
  -x "*/.env" \
  -x "*/.DS_Store" \
  -x "incident-management-system/.codex"
```

Verification:

```bash
unzip -l incident-management-system-final.zip | grep -E "node_modules|dist|build|\\.env|\\.codex"
```

Expected result: no output means the zip is clean.

## Known Limitations

- No authentication/RBAC (out of assignment scope)
- Single-node local deployment only
- Alerting integrations (PagerDuty/Slack/email) are not implemented

## Future Improvements

- CI pipeline for lint/build/test and container checks
- Horizontal worker scaling with partitioned queues
- SLO-driven alerting and notification integrations
- Historical analytics views for incident trends

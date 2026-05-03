# Demo Guide

## Demo 1: Start a clean system

Commands:

```bash
docker compose down -v
docker compose up --build
```

Verify:

```bash
curl http://localhost:4000/health
```

Open:

- `http://localhost:5173/dashboard`

## Demo 2: Trigger a real Node.js service failure

Command:

```bash
docker compose --profile examples up --build
curl http://localhost:5001/api/fail
curl http://localhost:5001/api/slow
curl http://localhost:5001/api/db-fail
curl http://localhost:5001/api/cache-fail
```

Expected:

- API incident appears.
- Slow API incident appears.
- RDBMS/P0 incident appears.
- CACHE/P2 incident appears.
- Raw signal payloads are visible in incident detail.

## Demo 3: Cache-burst debounce proof

Command:

```bash
docker compose --profile tools run --rm traffic-simulator npm run scenario:cache-burst
```

Expected:

- 100 signals sent for CACHE_CLUSTER_01.
- Only 1 incident created for that component within the debounce window.
- `signalCount` reaches 100.
- Linked raw signals are visible.
- Debounce hit ratio increases.

## Demo 4: Backpressure

Command:

```bash
docker compose --profile tools run --rm traffic-simulator npm run scenario:backpressure
```

Expected:

- Queue waiting count may increase.
- Worker processes jobs gradually.
- API still returns `202` for accepted signals.
- Metrics show accepted/sec and processed/sec.

## Demo 5: RCA workflow

Steps:

- Open an incident.
- Move `OPEN -> INVESTIGATING`.
- Move `INVESTIGATING -> RESOLVED`.
- Try to close without RCA.
- Expected: backend rejects with `400`.
- Fill RCA.
- Close incident.
- MTTR is calculated.

## Demo 6: Observability endpoints

Commands:

```bash
curl http://localhost:4000/api/metrics/system
curl http://localhost:4000/api/metrics/timeseries
curl http://localhost:4000/metrics
```

Open:

- `http://localhost:4000/api/docs`

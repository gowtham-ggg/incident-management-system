# Load Test Report

All tests run on: Local Linux workstation (8 vCPU, 7.6 GiB RAM, Docker Compose)
Date: 2026-05-03
Docker Compose `QUEUE_CONCURRENCY`: 3

## Results

| Scenario | RPS sent | Duration | Total sent | Accepted (202) | Failed | Peak queue waiting | Incidents created | Debounce hit ratio | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cache-burst | 10.09 | 9.91s | 100 | 100 | 0 | 0 | 1 | 99.0% | Expected behavior: 100 signals merged into one incident |
| backpressure | 150.00 | 30.00s | 4500 | 4500 | 0 | 28 | 12 | 99.7% | Queue depth rose under load, ingestion still accepted all requests |
| backpressure (postgres paused 5s) | 150.00 | ~35s | ~4500 | 4500 | 0 | 747 | 12 | 99.7% | Postgres pause/recovery run: queue drained to 0 in ~17s after resume; `queue.failed` remained 0 |
| rdbms-outage | 33.34 | 59.98s | 2000 | 2000 | 0 | 0 | 6 | 99.7% | Scenario payload emphasizes RDBMS failures; pipeline remained stable |
| mcp-failure | 5.02 | 59.81s | 300 | 300 | 0 | 0 | 12 | 96.0% | Lower debounce ratio due to wider component key distribution (~25 signals/incident avg); 300 × 4% ≈ 12 misses = 12 incidents |

## Observations

- **Backpressure**: At 150 RPS for 30s, queue waiting peaked at 28 jobs; API continued returning 202 for accepted signals.
- **Backpressure debounce ratio**: The 12 incidents across 4500 signals reflects the mixed-load scenario's component pool (~12-15 unique component IDs). Each debounce window correctly collapsed hundreds of signals per component into a single incident.
- **Debounce correctness**: Cache burst created exactly 1 incident from 100 signals with ~99% debounce hit ratio.
- **MCP failure debounce ratio**: The 96% hit ratio (vs 99%+ in other scenarios) reflects ~25 unique component IDs in the MCP failure payload set - each gets its own debounce key, so 12 independent incidents were correctly created rather than all 300 signals collapsing to one.
- **Retry validation**: During a dedicated backpressure run, the postgres container was paused for ~5s and resumed. Queue waiting peaked at 747 and drained back to 0 in ~17s after resume; `queue.failed` remained 0, indicating retry/backpressure recovery without signal loss.
- **Processing stability**: No failed ingestions observed across the four simulator scenarios.
- **Metrics sampling method**: Metrics sampled every 2s via `watch -n 2 curl .../api/metrics/system` during each scenario run. Peak queue waiting recorded from the `queue.waiting` field in the JSON response.

## Commands used

```bash
docker compose up --build -d
docker compose --profile tools run --rm traffic-simulator npm run scenario:cache-burst
docker compose --profile tools run --rm traffic-simulator npm run scenario:backpressure
docker compose --profile tools run --rm traffic-simulator npm run scenario:rdbms-outage
docker compose --profile tools run --rm traffic-simulator npm run scenario:mcp-failure
```

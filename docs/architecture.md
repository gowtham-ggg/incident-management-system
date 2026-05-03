# Architecture

The system separates fast ingestion from durable processing. The Express API validates incoming signals with Zod and writes jobs to BullMQ in Redis. This keeps the request path short and prevents PostgreSQL from becoming a synchronous bottleneck during traffic bursts.

The worker runs as its own Docker Compose service. It consumes BullMQ jobs, writes every raw signal to MongoDB, applies Redis-based debouncing, creates or updates the PostgreSQL incident record, links the raw signal back to the incident ID, refreshes Redis dashboard cache, and logs throughput every five seconds.

PostgreSQL is the source of truth for workflow entities:

- `incidents`
- `rca_records`

MongoDB stores raw operational telemetry:

- `raw_signals`

Redis serves three roles:

- BullMQ queue storage
- `debounce:component:{componentId}` keys
- `dashboard:summary` cache

The frontend reads structured incident data from PostgreSQL-backed API endpoints and raw signal data from MongoDB-backed endpoints.

The API service runs Prisma migrations before listening. The worker waits for the API health check so it does not start consuming jobs before PostgreSQL, MongoDB, Redis, and migrations are ready.

## Resilience tradeoffs

### Redis as single node

Redis serves three roles: BullMQ queue storage, debounce key store, and dashboard cache.
A single Redis node is a SPOF for all three. In production this would be mitigated by:

- Redis Sentinel (automatic failover, no data loss for queue jobs with AOF persistence)
- Redis Cluster (horizontal sharding for queue throughput beyond one node)
- BullMQ natively supports both topologies via the `ioredis` `Cluster` client.

For this local assignment deployment, a single node is acceptable because:

- BullMQ jobs are durable (AOF could be enabled with `appendonly yes` in redis.conf)
- Debounce keys have short TTLs; a restart just starts a new debounce window
- Dashboard cache is reconstructed on the next worker update

### PostgreSQL transactions

All incident status transitions go through Prisma, which wraps each mutation in an implicit transaction.
`IncidentAuditLog` entries are written in the same request scope so audit records stay consistent with state changes.

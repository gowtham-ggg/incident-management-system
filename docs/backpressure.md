# Backpressure

The ingestion API pushes jobs to BullMQ instead of writing directly to databases. This means request latency is tied mainly to validation and Redis enqueue time, not PostgreSQL or MongoDB write speed.

Redis absorbs bursts when databases are slow. The separate worker service processes queued jobs asynchronously with controlled concurrency via `QUEUE_CONCURRENCY`. BullMQ retry attempts and exponential backoff handle transient failures without dropping signals immediately.

Raw signal writes are idempotent by BullMQ job ID, so a retry after partial success does not create duplicate raw signal records or double-increment an incident.

The API rate limiter protects the service from cascading overload. If callers exceed the configured ingestion rate, the API returns `429` before Redis and workers are overwhelmed.

The worker logs:

```text
Throughput: X signals/sec
```

every five seconds so operators can compare arrival rate and processing rate.

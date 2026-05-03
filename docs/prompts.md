# Prompts and Specification Notes

This document records the AI prompts and design decisions used during development, as required by the submission guidelines (§4).

## Initial system design prompt

> Design a resilient Incident Management System in Node.js + TypeScript that:
> - Ingests signals at high volume via REST (POST /api/signals)
> - Uses BullMQ on Redis as an async queue to decouple ingestion from persistence
> - Debounces repeated signals for the same componentId within a configurable window into one incident
> - Stores raw signal payloads in MongoDB and structured incident workflow state in PostgreSQL
> - Implements the Strategy pattern for per-component alert priorities (P0/P1/P2)
> - Implements the State pattern for the incident lifecycle (OPEN -> INVESTIGATING -> RESOLVED -> CLOSED)
> - Enforces mandatory RCA with MTTR calculation before closure
> - Exposes a React dashboard with live incident feed, detail view, and RCA form

## Key design decisions

| Decision | Rationale |
| --- | --- |
| BullMQ over direct DB writes on ingestion | Redis enqueue is O(1) and non-blocking; absorbs bursts when PG/Mongo are slow |
| Redis SET NX for debounce | Atomic operation prevents concurrent workers from creating duplicate incidents |
| Prisma upsert for SignalAggregate | Single round-trip, atomic increment avoids read-then-write races |
| MongoDB for raw signals | Schema-flexible append-only store, robust to payload changes |
| 90-day TTL on raw signals | Keeps telemetry storage bounded while preserving short-term auditability |
| Port/Adapter interfaces in SignalService | Enables unit/integration tests using in-memory fakes |
| State objects own transition guards | Invalid transitions are centralized and testable |

## Iterative fix prompts

- Submission hardening: `.env.example` consistency, cleanup, and evaluator-focused docs.
- UX compactness pass for incident detail to remove horizontal overflow and improve readability.
- SSE live feed addition to replace frontend polling.
- Data handling hardening: MongoDB TTL and atomic SignalAggregate upsert.

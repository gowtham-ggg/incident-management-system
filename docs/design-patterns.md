# Design Patterns

## Strategy Pattern

Alert behavior is selected by component type in `src/strategies/alert`.

Mappings:

- `RDBMS -> P0`
- `QUEUE -> P1`
- `MCP -> P1`
- `API -> P1`
- `CACHE -> P2`
- `NOSQL -> P2`

Each concrete strategy currently logs through Pino. The interface can later be extended to send PagerDuty, Slack, or email notifications without changing ingestion or worker orchestration code.

## State Pattern

Incident workflow rules live in `src/states/incident`.

Each state object owns its valid transition:

- `OpenState` allows only `INVESTIGATING`
- `InvestigatingState` allows only `RESOLVED`
- `ResolvedState` allows only `CLOSED` and requires complete RCA
- `ClosedState` rejects further transitions

This keeps transition rules out of controllers and makes invalid workflow behavior easy to test.

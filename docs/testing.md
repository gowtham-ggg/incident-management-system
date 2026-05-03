# Testing

Jest tests cover the core business rules:

- RCA input validation
- MTTR calculation
- Valid and invalid incident state transitions
- Rejecting close without RCA
- Debouncing repeated component signals into one incident

Run:

```bash
cd backend
npm install
npm test
```

The debounce test uses in-memory fakes for repositories and debounce storage, so it proves the business rule without needing PostgreSQL, MongoDB, or Redis.

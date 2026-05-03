const stackItems = [
  "API Gateway",
  "MCP Hosts",
  "Redis Cache",
  "PostgreSQL",
  "MongoDB",
  "Async Queues",
  "RDBMS",
  "NoSQL Stores"
];

export function TrustStrip() {
  return (
    <section className="trust-strip" aria-labelledby="distributed-systems-title">
      <p id="distributed-systems-title">Designed for distributed systems like</p>
      <div className="trust-chip-row">
        {stackItems.map((item) => (
          <span className="trust-chip" key={item}>
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}

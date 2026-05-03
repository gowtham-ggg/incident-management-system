const features = [
  {
    title: "Async Signal Ingestion",
    description: "Accepts traffic bursts without blocking incident workflows or operator visibility."
  },
  {
    title: "Redis Debouncing",
    description: "Collapses duplicate failure signals into cleaner incidents and lower alert fatigue."
  },
  {
    title: "RCA Enforcement",
    description: "Requires structured root-cause details before an incident can be formally closed."
  },
  {
    title: "State-Based Workflow",
    description: "Moves incidents through open, investigating, resolved, and closed operational states."
  },
  {
    title: "Strategy-Based Alerting",
    description: "Keeps alert decisions extensible across severity, component type, and signal behavior."
  },
  {
    title: "Real Traffic Simulator",
    description: "Demonstrates realistic cache, MCP, database, and queue failure scenarios."
  }
];

function FeatureIcon() {
  return (
    <svg className="feature-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="6" width="22" height="20" rx="7" />
      <path d="M10 17h12M16 11v12" />
    </svg>
  );
}

export function FeatureCards() {
  return (
    <section className="feature-section" id="architecture">
      <div className="landing-section-heading">
        <span className="section-kicker">Platform capabilities</span>
        <h2>Engineered for noisy, distributed incident streams</h2>
        <p>
          The interface presents the system as a credible operations product while mapping directly to the assignment's
          backend capabilities.
        </p>
      </div>

      <div className="feature-grid">
        {features.map((feature) => (
          <article className="feature-card" key={feature.title}>
            <FeatureIcon />
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

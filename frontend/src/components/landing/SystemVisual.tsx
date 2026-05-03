const nodes = [
  { label: "API Signals", className: "system-node api" },
  { label: "Redis Queue", className: "system-node redis" },
  { label: "Debounce Engine", className: "system-node debounce" },
  { label: "PostgreSQL Incidents", className: "system-node postgres" },
  { label: "MongoDB Raw Logs", className: "system-node mongo" },
  { label: "RCA Workflow", className: "system-node rca" },
  { label: "MTTR Metrics", className: "system-node mttr" },
  { label: "Live Dashboard", className: "system-node live" }
];

export function SystemVisual() {
  return (
    <div className="system-visual-card" aria-label="Incident Management System architecture visual">
      <div className="visual-header">
        <div>
          <span className="window-dot blue" />
          <span className="window-dot cyan" />
          <span className="window-dot green" />
        </div>
        <span>Signal Control Plane</span>
      </div>

      <div className="visual-canvas">
        <svg className="system-lines" viewBox="0 0 620 440" aria-hidden="true">
          <path d="M310 218 L130 88" />
          <path d="M310 218 L310 72" />
          <path d="M310 218 L492 94" />
          <path d="M310 218 L502 226" />
          <path d="M310 218 L472 358" />
          <path d="M310 218 L310 374" />
          <path d="M310 218 L126 354" />
          <path d="M310 218 L102 224" />
        </svg>

        <div className="core-node">
          <span className="core-pulse" />
          <strong>IMS Core</strong>
          <small>Policy, state, RCA</small>
        </div>

        {nodes.map((node) => (
          <div className={node.className} key={node.label}>
            <span className="status-dot" />
            <span>{node.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

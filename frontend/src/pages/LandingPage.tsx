import { useState } from "react";
import { Link } from "react-router-dom";
import { FeatureCards } from "../components/landing/FeatureCards";
import { HeroSection } from "../components/landing/HeroSection";
import { TrustStrip } from "../components/landing/TrustStrip";
import { runTrafficDemo } from "../utils/trafficDemo";

const previewMetrics = [
  { label: "Active Incidents", value: "18", helper: "+4 in review" },
  { label: "Queue Waiting", value: "1,248", helper: "Redis-backed" },
  { label: "Signals/sec", value: "342.8", helper: "Accepted rate" },
  { label: "Debounce Hit Ratio", value: "72.4%", helper: "Noise reduced" }
];

const previewRows = [
  { id: "IMS-1024", service: "mcp-host-eu-02", severity: "P0", status: "INVESTIGATING", signals: "186" },
  { id: "IMS-1017", service: "redis-cache-primary", severity: "P1", status: "OPEN", signals: "94" },
  { id: "IMS-1009", service: "payments-postgres", severity: "P2", status: "RESOLVED", signals: "41" }
];

export function LandingPage() {
  const [runningDemo, setRunningDemo] = useState(false);
  const [demoMessage, setDemoMessage] = useState("Ready to send a live cache-burst scenario into the backend.");
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleRunPreviewDemo = async () => {
    if (runningDemo) return;

    setRunningDemo(true);
    setDemoError(null);
    setDemoMessage("Sending live demo signals 0/36");

    try {
      const result = await runTrafficDemo((sent, total) => {
        setDemoMessage(`Sending live demo signals ${sent}/${total}`);
      });
      setDemoMessage(
        `${result.sent} signals accepted. Open the dashboard to watch Redis queue pressure, debounce ratio, and incidents update.`
      );
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : "Unable to run traffic demo");
      setDemoMessage("Traffic demo failed before all signals were accepted.");
    } finally {
      setRunningDemo(false);
    }
  };

  return (
    <div className="landing-page">
      <HeroSection />
      <TrustStrip />
      <FeatureCards />

      <section className="preview-section" id="demo">
        <div className="landing-section-heading">
          <span className="section-kicker">Dashboard preview</span>
          <h2>Operations-ready signal clarity</h2>
          <p>
            A recruiter-friendly preview of live incident health, queue pressure, throughput, and debounce efficiency.
          </p>
        </div>

        <div className="preview-grid">
          {previewMetrics.map((metric) => (
            <article className="preview-metric" key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
              <small>{metric.helper}</small>
            </article>
          ))}
        </div>

        <div className="preview-table-wrap">
          <div className="preview-table-heading">
            <div>
              <span className="section-kicker">Live queue sample</span>
              <h3>Incident intake preview</h3>
            </div>
            <div className="preview-actions">
              <button
                className="primary-button"
                type="button"
                disabled={runningDemo}
                onClick={() => void handleRunPreviewDemo()}
              >
                {runningDemo ? "Running Demo" : "Run Live Demo"}
              </button>
              <Link className="secondary-button" to="/dashboard">
                Open Dashboard
              </Link>
            </div>
          </div>

          <div className={`demo-status-panel ${demoError ? "demo-status-error" : ""}`}>
            <span className="status-dot" />
            <p>{demoMessage}</p>
            {demoError ? <small>{demoError}</small> : null}
          </div>

          <div className="table-wrap landing-table">
            <table>
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Component</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Signals</th>
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row) => (
                  <tr key={row.id}>
                    <td className="mono">{row.id}</td>
                    <td>{row.service}</td>
                    <td>
                      <span className={`badge severity-${row.severity.toLowerCase()}`}>{row.severity}</span>
                    </td>
                    <td>
                      <span className={`badge status-${row.status.toLowerCase()}`}>{row.status}</span>
                    </td>
                    <td>{row.signals}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="documentation-section" id="documentation">
        <div>
          <span className="section-kicker">Documentation</span>
          <h2>Built to explain the engineering decisions quickly</h2>
          <p>
            The landing page frames the IMS around distributed signal ingestion, debounce behavior, durable storage, RCA
            enforcement, and real dashboard operations.
          </p>
        </div>
        <div className="documentation-actions" id="github">
          <a className="secondary-button" href="#architecture">
            Review Architecture
          </a>
          <Link className="primary-button" to="/dashboard">
            View Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}

import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { runTrafficDemo } from "../../utils/trafficDemo";

type DemoStatus = "idle" | "running" | "success" | "error";

export function Navbar() {
  const [demoStatus, setDemoStatus] = useState<DemoStatus>("idle");
  const [demoMessage, setDemoMessage] = useState<string | null>(null);

  const handleRunTrafficDemo = async () => {
    if (demoStatus === "running") return;

    setDemoStatus("running");
    setDemoMessage("Sending demo signals...");

    try {
      const result = await runTrafficDemo((sent, total) => {
        setDemoMessage(`Sending demo signals ${sent}/${total}`);
      });
      setDemoStatus("success");
      setDemoMessage(`${result.sent} live signals accepted for ${result.componentId}`);
      window.setTimeout(() => {
        setDemoStatus("idle");
        setDemoMessage(null);
      }, 6500);
    } catch (err) {
      setDemoStatus("error");
      setDemoMessage(err instanceof Error ? err.message : "Unable to run traffic demo");
    }
  };

  return (
    <header className="navbar">
      <Link className="brand-lockup" to="/" aria-label="Zeotap Assignment IMS home">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <strong>Zeotap Assignment IMS</strong>
      </Link>

      <nav className="nav-menu" aria-label="Primary navigation">
        <a href="/#platform">Platform</a>
        <a href="/#architecture">Architecture</a>
        <a href="/#demo">Demo</a>
        <a href="/#documentation">Documentation</a>
        <a href="/#github">GitHub</a>
      </nav>

      <div className="nav-actions">
        <NavLink className="secondary-button nav-button" to="/dashboard">
          View Dashboard
        </NavLink>
        <button
          className="primary-button nav-button"
          type="button"
          disabled={demoStatus === "running"}
          onClick={() => void handleRunTrafficDemo()}
        >
          Run Traffic Demo
        </button>
      </div>

      {demoMessage ? <div className={`demo-toast demo-toast-${demoStatus}`}>{demoMessage}</div> : null}
    </header>
  );
}

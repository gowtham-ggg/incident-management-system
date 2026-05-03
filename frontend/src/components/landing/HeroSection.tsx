import { Link } from "react-router-dom";
import { SystemVisual } from "./SystemVisual";

export function HeroSection() {
  return (
    <section className="hero-section" id="platform">
      <div className="hero-copy">
        <div className="hero-badge">
          <span className="badge-dot" />
          Built for Zeotap Engineering Challenge
        </div>

        <h1>
          AI-Assisted
          <span>Resilient</span>
          Incident Management
        </h1>

        <p>
          A production-style incident management platform built for Zeotap's engineering challenge - designed to
          ingest high-volume failure signals, debounce noisy alerts, manage incident workflows, and enforce RCA before
          closure.
        </p>

        <div className="hero-actions">
          <Link className="primary-button hero-button" to="/dashboard">
            View Live Dashboard
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7.5 4.5 13 10l-5.5 5.5" />
            </svg>
          </Link>
          <a className="secondary-button hero-button" href="#architecture">
            Explore Architecture
          </a>
        </div>
      </div>

      <SystemVisual />
    </section>
  );
}

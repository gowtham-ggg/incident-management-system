import type { RawSignal } from "../../types/signal.types";
import { formatDate } from "../../utils/formatDate";
import { EmptyState } from "../common/EmptyState";
import { SeverityBadge } from "./SeverityBadge";

interface SignalListProps {
  signals: RawSignal[];
}

export function SignalList({ signals }: SignalListProps) {
  if (signals.length === 0) {
    return <EmptyState message="No raw signals linked to this incident yet." />;
  }

  return (
    <div className="signal-list">
      {signals.map((signal) => (
        <article className="signal-item" key={signal.id}>
          <div className="signal-row">
            <div>
              <strong>{signal.message}</strong>
              <p>{formatDate(signal.timestamp)}</p>
            </div>
            <SeverityBadge severity={signal.severity} />
          </div>
          <pre>{JSON.stringify(signal.payload, null, 2)}</pre>
        </article>
      ))}
    </div>
  );
}

import { useEffect, useRef } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

export function useLiveIncidents(onUpdate: () => void): void {
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    const es = new EventSource(`${API_BASE}/events`);

    es.onmessage = () => {
      onUpdateRef.current();
    };

    es.onerror = () => {
      // Browser auto-reconnects for SSE
    };

    return () => es.close();
  }, []);
}


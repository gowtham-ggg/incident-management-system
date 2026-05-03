import { useCallback, useEffect, useState } from "react";
import { incidentApi } from "../api/incidentApi";
import type { Incident } from "../types/incident.types";
import type { RawSignal } from "../types/signal.types";

export const useIncidentDetail = (id: string | undefined) => {
  const [incident, setIncident] = useState<Incident | null>(null);
  const [signals, setSignals] = useState<RawSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [incidentResult, signalResult] = await Promise.all([
        incidentApi.get(id),
        incidentApi.signals(id)
      ]);
      setIncident(incidentResult);
      setSignals(signalResult);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load incident");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  return { incident, signals, loading, error, reload: load };
};

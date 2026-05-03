import { useCallback, useEffect, useState } from "react";
import { incidentApi } from "../api/incidentApi";
import type { Incident, IncidentStatus } from "../types/incident.types";
import { compareSeverity } from "../utils/severitySort";

export const useIncidents = (status?: IncidentStatus) => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await incidentApi.list({ status, page: 1, limit: 50 });
      setIncidents([...result.incidents].sort((a, b) => compareSeverity(a.severity, b.severity)));
      setTotal(result.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load incidents");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const refetch = useCallback(() => {
    void load();
  }, [load]);

  return { incidents, total, loading, error, refetch, reload: load };
};

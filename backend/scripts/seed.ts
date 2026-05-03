const API_URL = process.env.API_URL ?? "http://localhost:4000";

const signals = [
  {
    componentId: "POSTGRES_PRIMARY_01",
    componentType: "RDBMS",
    severity: "P0",
    message: "Primary database unavailable",
    payload: { errorRate: "97%", host: "postgres-primary-01" }
  },
  {
    componentId: "PAYMENTS_API_01",
    componentType: "API",
    severity: "P1",
    message: "Payments API dependency timeout",
    payload: { dependency: "bank-gateway", timeoutMs: 3000 }
  },
  {
    componentId: "CACHE_CLUSTER_01",
    componentType: "CACHE",
    severity: "P2",
    message: "Redis latency spike",
    payload: { latency: "900ms", host: "redis-01" }
  }
] as const;

const run = async (): Promise<void> => {
  for (const signal of signals) {
    const response = await fetch(`${API_URL}/api/signals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...signal, timestamp: new Date().toISOString() })
    });

    if (!response.ok) {
      throw new Error(`Seed signal failed with status ${response.status}`);
    }
  }

  console.log("Seed signals accepted.");
};

void run().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};

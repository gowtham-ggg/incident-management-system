const API_URL = process.env.API_URL ?? "http://localhost:4000";

const sendSignal = async (index: number): Promise<void> => {
  const response = await fetch(`${API_URL}/api/signals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      componentId: "CACHE_CLUSTER_01",
      componentType: "CACHE",
      severity: "P2",
      message: `Redis latency spike ${index + 1}`,
      payload: {
        latency: "900ms",
        host: `redis-${String((index % 3) + 1).padStart(2, "0")}`
      },
      timestamp: new Date().toISOString()
    })
  });

  if (!response.ok) {
    throw new Error(`Signal ${index + 1} failed with status ${response.status}`);
  }
};

const run = async (): Promise<void> => {
  await Promise.all(Array.from({ length: 100 }, (_, index) => sendSignal(index)));
  console.log("Sent 100 cache signals for CACHE_CLUSTER_01. Expected: one incident, 100 raw signals.");
};

void run().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};

const API_URL = process.env.API_URL ?? "http://localhost:4000";

const run = async (): Promise<void> => {
  const requests = Array.from({ length: 25 }, (_, index) =>
    fetch(`${API_URL}/api/signals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        componentId: "POSTGRES_PRIMARY_01",
        componentType: "RDBMS",
        severity: "P0",
        message: `Primary database connection failure ${index + 1}`,
        payload: {
          errorRate: "97%",
          host: "postgres-primary-01",
          region: "us-east-1"
        },
        timestamp: new Date().toISOString()
      })
    })
  );

  const responses = await Promise.all(requests);
  const failed = responses.filter((response) => !response.ok);
  if (failed.length > 0) {
    throw new Error(`${failed.length} RDBMS signals failed`);
  }

  console.log("Sent RDBMS outage signals for POSTGRES_PRIMARY_01.");
};

void run().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};

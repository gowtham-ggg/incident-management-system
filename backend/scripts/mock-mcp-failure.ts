const API_URL = process.env.API_URL ?? "http://localhost:4000";

const run = async (): Promise<void> => {
  const requests = Array.from({ length: 40 }, (_, index) =>
    fetch(`${API_URL}/api/signals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        componentId: "MCP_GATEWAY_01",
        componentType: "MCP",
        severity: "P1",
        message: `MCP tool execution failure ${index + 1}`,
        payload: {
          timeoutMs: 5000,
          tool: "catalog.search",
          traceId: `trace-${index + 1}`
        },
        timestamp: new Date().toISOString()
      })
    })
  );

  const responses = await Promise.all(requests);
  const failed = responses.filter((response) => !response.ok);
  if (failed.length > 0) {
    throw new Error(`${failed.length} MCP signals failed`);
  }

  console.log("Sent MCP failure signals for MCP_GATEWAY_01.");
};

void run().catch((error) => {
  console.error(error);
  process.exit(1);
});

export {};

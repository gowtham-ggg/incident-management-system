const express = require("express");
const { sendIncidentSignal } = require("./imsClient");
const { latencyMonitor } = require("./latencyMonitor");
const { errorHandler } = require("./errorHandler");

const app = express();
const PORT = Number(process.env.PORT || 5001);
const SERVICE_NAME = process.env.SERVICE_NAME || "EXAMPLE_NODE_SERVICE";

app.use(express.json());
app.use(latencyMonitor);

app.get("/health", (_req, res) => {
  res.json({ success: true, service: SERVICE_NAME, status: "ok" });
});

app.get("/api/success", (_req, res) => {
  res.json({ success: true, message: "success endpoint ok" });
});

app.get("/api/fail", (_req, _res) => {
  throw new Error("Simulated unhandled API failure");
});

app.get("/api/slow", async (_req, res) => {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  res.json({ success: true, message: "slow endpoint response" });
});

app.get("/api/db-fail", (_req, res) => {
  sendIncidentSignal({
    componentId: "EXAMPLE_NODE_SERVICE_POSTGRES",
    componentType: "RDBMS",
    severity: "P0",
    message: "Simulated database outage detected",
    payload: {
      serviceName: SERVICE_NAME,
      subsystem: "postgres"
    }
  });

  res.status(202).json({ success: true, message: "RDBMS incident signal sent" });
});

app.get("/api/cache-fail", (_req, res) => {
  sendIncidentSignal({
    componentId: "EXAMPLE_NODE_SERVICE_REDIS",
    componentType: "CACHE",
    severity: "P2",
    message: "Simulated cache degradation detected",
    payload: {
      serviceName: SERVICE_NAME,
      subsystem: "redis"
    }
  });

  res.status(202).json({ success: true, message: "CACHE incident signal sent" });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`${SERVICE_NAME} listening on port ${PORT}`);
});

const { sendIncidentSignal } = require("./imsClient");

const SERVICE_NAME = process.env.SERVICE_NAME || "EXAMPLE_NODE_SERVICE";

function latencyMonitor(req, res, next) {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const end = process.hrtime.bigint();
    const durationMs = Math.round(Number(end - start) / 1_000_000);

    if (durationMs > 1000) {
      sendIncidentSignal({
        componentId: `${SERVICE_NAME}_API`,
        componentType: "API",
        severity: durationMs > 3000 ? "P1" : "P2",
        message: "API latency spike detected",
        payload: {
          route: req.originalUrl,
          method: req.method,
          statusCode: res.statusCode,
          durationMs
        }
      });
    }
  });

  next();
}

module.exports = { latencyMonitor };

const axios = require("axios");
const { sendIncidentSignal } = require("./imsClient");

const monitorIntervalMs = Number(process.env.MONITOR_INTERVAL_MS || 10000);
const latencyThresholdMs = Number(process.env.LATENCY_THRESHOLD_MS || 1000);
const targetUrls = (process.env.TARGET_URLS || "")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);

function toComponentId(url) {
  const safe = url.replace(/^https?:\/\//, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return `URL_MONITOR_${safe}`.toUpperCase();
}

async function checkUrl(url) {
  const startedAt = Date.now();
  try {
    const response = await axios.get(url, { timeout: Math.max(latencyThresholdMs * 2, 2000) });
    const durationMs = Date.now() - startedAt;

    if (durationMs > latencyThresholdMs) {
      sendIncidentSignal({
        componentId: toComponentId(url),
        componentType: "API",
        severity: "P2",
        message: "URL latency threshold breached",
        payload: {
          url,
          statusCode: response.status,
          durationMs,
          thresholdMs: latencyThresholdMs
        }
      });
      return;
    }

    console.log(`[url-monitor] Healthy: ${url} status=${response.status} durationMs=${durationMs}`);
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    const errorMessage = error.response?.data?.message || error.message;

    sendIncidentSignal({
      componentId: toComponentId(url),
      componentType: "API",
      severity: "P1",
      message: "URL check failed",
      payload: {
        url,
        errorMessage,
        durationMs
      }
    });
  }
}

async function runMonitorCycle() {
  await Promise.all(targetUrls.map((url) => checkUrl(url)));
}

function startMonitor() {
  if (targetUrls.length === 0) {
    console.warn("[url-monitor] No TARGET_URLS configured; monitor loop is idle.");
    return;
  }

  console.log(`[url-monitor] Monitoring ${targetUrls.length} URLs every ${monitorIntervalMs}ms`);
  runMonitorCycle();
  setInterval(runMonitorCycle, monitorIntervalMs);
}

module.exports = { startMonitor };

const axios = require("axios");

const IMS_URL = process.env.IMS_URL || "http://backend:4000";

const imsClient = axios.create({
  baseURL: IMS_URL,
  timeout: 3000
});

function sendIncidentSignal({ componentId, componentType, severity, message, payload = {} }) {
  const body = {
    componentId,
    componentType,
    severity,
    message,
    payload,
    timestamp: new Date().toISOString()
  };

  imsClient.post("/api/signals", body).catch((error) => {
    const reason = error.response?.data?.message || error.message;
    console.error("[url-monitor imsClient] Failed to send signal:", reason);
  });
}

module.exports = { sendIncidentSignal };

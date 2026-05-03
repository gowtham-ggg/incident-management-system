const { sendIncidentSignal } = require("./imsClient");

const SERVICE_NAME = process.env.SERVICE_NAME || "EXAMPLE_NODE_SERVICE";

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;

  sendIncidentSignal({
    componentId: `${SERVICE_NAME}_API`,
    componentType: "API",
    severity: "P1",
    message: "Unhandled API error detected",
    payload: {
      route: req.originalUrl,
      method: req.method,
      statusCode,
      errorMessage: err.message,
      stack: err.stack || null
    }
  });

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
}

module.exports = { errorHandler };

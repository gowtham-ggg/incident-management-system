import type { Request, Response } from "express";

const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Zeotap Assignment IMS API",
    version: "1.0.0",
    description: "Incident Management System API"
  },
  servers: [{ url: "http://localhost:4000" }],
  tags: [
    { name: "Signals", description: "Signal ingestion" },
    { name: "Incidents", description: "Incident lifecycle and RCA" },
    { name: "Metrics", description: "Runtime and timeseries metrics" },
    { name: "Queue", description: "Failed job inspection and retry" },
    { name: "Health", description: "Service health and Prometheus metrics" }
  ],
  components: {
    schemas: {
      ApiEnvelope: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string", example: "Request successful" },
          data: { type: "object", nullable: true }
        }
      },
      SignalIngestRequest: {
        type: "object",
        required: ["componentId", "componentType", "severity", "message", "timestamp"],
        properties: {
          componentId: { type: "string", example: "CACHE_CLUSTER_01" },
          componentType: { type: "string", enum: ["RDBMS", "CACHE", "API", "QUEUE", "MCP"], example: "CACHE" },
          severity: { type: "string", enum: ["P0", "P1", "P2", "P3"], example: "P2" },
          message: { type: "string", example: "Redis latency spike" },
          payload: {
            type: "object",
            additionalProperties: true,
            example: {
              host: "redis-01",
              latencyMs: 900
            }
          },
          timestamp: { type: "string", format: "date-time", example: "2026-05-01T10:00:00Z" }
        }
      },
      UpdateIncidentStatusRequest: {
        type: "object",
        required: ["status"],
        properties: {
          status: {
            type: "string",
            enum: ["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"],
            example: "INVESTIGATING"
          }
        }
      },
      RcaRequest: {
        type: "object",
        required: ["incidentStartTime", "incidentEndTime", "rootCauseCategory", "fixApplied", "preventionSteps"],
        properties: {
          incidentStartTime: { type: "string", format: "date-time", example: "2026-05-01T10:00:00Z" },
          incidentEndTime: { type: "string", format: "date-time", example: "2026-05-01T10:30:00Z" },
          rootCauseCategory: { type: "string", example: "Cache latency" },
          fixApplied: {
            type: "string",
            example: "Restarted the affected Redis node and shifted traffic to healthy replicas."
          },
          preventionSteps: {
            type: "string",
            example: "Add cache latency alerting and connection pool saturation checks."
          }
        }
      }
    }
  },
  paths: {
    "/api/signals": {
      post: {
        tags: ["Signals"],
        summary: "Ingest signal",
        description: "Validates and queues a signal for asynchronous processing.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SignalIngestRequest" },
              example: {
                componentId: "CACHE_CLUSTER_01",
                componentType: "CACHE",
                severity: "P2",
                message: "Redis latency spike",
                payload: {
                  host: "redis-01",
                  latencyMs: 900
                },
                timestamp: "2026-05-01T10:00:00Z"
              }
            }
          }
        },
        responses: {
          202: {
            description: "Signal accepted",
            content: {
              "application/json": {
                example: { success: true, message: "Signal accepted for async processing", data: null }
              }
            }
          },
          400: { description: "Validation error" },
          429: { description: "Rate limit exceeded" }
        }
      }
    },
    "/api/incidents": {
      get: {
        tags: ["Incidents"],
        summary: "List incidents",
        description: "Returns paginated incidents with optional status filter.",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"] }
          }
        ],
        responses: {
          200: {
            description: "Incident page",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Incidents fetched",
                  data: {
                    incidents: [
                      {
                        id: "inc_01",
                        componentId: "CACHE_CLUSTER_01",
                        componentType: "CACHE",
                        severity: "P2",
                        status: "OPEN",
                        signalCount: 100
                      }
                    ],
                    total: 1,
                    page: 1,
                    limit: 20
                  }
                }
              }
            }
          },
          400: { description: "Invalid query parameter" }
        }
      }
    },
    "/api/incidents/{id}": {
      get: {
        tags: ["Incidents"],
        summary: "Get incident",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: {
            description: "Incident details",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Incident fetched",
                  data: {
                    id: "inc_01",
                    componentId: "CACHE_CLUSTER_01",
                    componentType: "CACHE",
                    severity: "P2",
                    status: "OPEN",
                    signalCount: 100
                  }
                }
              }
            }
          },
          404: { description: "Incident not found" }
        }
      }
    },
    "/api/incidents/{id}/signals": {
      get: {
        tags: ["Incidents"],
        summary: "Get linked signals",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: {
            description: "Signals linked to the incident",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Incident signals fetched",
                  data: [
                    {
                      id: "raw_01",
                      incidentId: "inc_01",
                      componentId: "CACHE_CLUSTER_01",
                      message: "Redis latency spike",
                      timestamp: "2026-05-01T10:00:00.000Z"
                    }
                  ]
                }
              }
            }
          },
          404: { description: "Incident not found" }
        }
      }
    },
    "/api/incidents/{id}/status": {
      patch: {
        tags: ["Incidents"],
        summary: "Update incident status",
        description: "Transitions an incident through OPEN, INVESTIGATING, RESOLVED, and CLOSED.",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateIncidentStatusRequest" },
              example: { status: "RESOLVED" }
            }
          }
        },
        responses: {
          200: {
            description: "Incident status updated",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Incident status updated",
                  data: {
                    id: "inc_01",
                    status: "RESOLVED"
                  }
                }
              }
            }
          },
          400: { description: "Invalid transition or invalid payload" },
          404: { description: "Incident not found" }
        }
      }
    },
    "/api/incidents/{id}/rca": {
      post: {
        tags: ["Incidents"],
        summary: "Create or update RCA",
        description: "Stores RCA details and enables valid closure flow.",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RcaRequest" },
              example: {
                incidentStartTime: "2026-05-01T10:00:00Z",
                incidentEndTime: "2026-05-01T10:30:00Z",
                rootCauseCategory: "Cache latency",
                fixApplied: "Restarted the affected Redis node and shifted traffic to healthy replicas.",
                preventionSteps: "Add cache latency alerting and connection pool saturation checks."
              }
            }
          }
        },
        responses: {
          200: {
            description: "RCA saved",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "RCA saved",
                  data: {
                    incidentId: "inc_01",
                    mttrMinutes: 30
                  }
                }
              }
            }
          },
          400: { description: "Validation error" },
          404: { description: "Incident not found" }
        }
      }
    },
    "/api/metrics/system": {
      get: {
        tags: ["Metrics"],
        summary: "Get JSON runtime metrics",
        responses: {
          200: {
            description: "Runtime counters and queue summary",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "System metrics fetched",
                  data: {
                    acceptedTotal: 1200,
                    processedTotal: 1180,
                    incidentsCreated: 32,
                    debounceHits: 500,
                    debounceMisses: 32,
                    queue: { waiting: 3, active: 5, failed: 0, completed: 1180 }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/metrics/timeseries": {
      get: {
        tags: ["Metrics"],
        summary: "Get PostgreSQL signal aggregate buckets",
        parameters: [
          { name: "from", in: "query", schema: { type: "string", format: "date-time" } },
          { name: "to", in: "query", schema: { type: "string", format: "date-time" } },
          { name: "componentType", in: "query", schema: { type: "string" } },
          { name: "severity", in: "query", schema: { type: "string" } }
        ],
        responses: {
          200: {
            description: "Timeseries buckets",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Timeseries metrics fetched",
                  data: [
                    {
                      bucketStart: "2026-05-01T10:00:00.000Z",
                      componentType: "CACHE",
                      severity: "P2",
                      totalSignals: 100
                    }
                  ]
                }
              }
            }
          }
        }
      }
    },
    "/api/queue/failed": {
      get: {
        tags: ["Queue"],
        summary: "List failed queue jobs",
        responses: {
          200: {
            description: "Failed jobs",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Failed jobs fetched",
                  data: {
                    count: 1,
                    jobs: [
                      {
                        jobId: "42",
                        failedReason: "Mongo write timeout",
                        attemptsMade: 3,
                        timestamp: "2026-05-01T10:05:00.000Z",
                        dataSummary: "CACHE/CACHE_CLUSTER_01 P2 Redis latency spike"
                      }
                    ]
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/queue/failed/{jobId}/retry": {
      post: {
        tags: ["Queue"],
        summary: "Retry failed queue job",
        parameters: [{ name: "jobId", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          200: {
            description: "Retry accepted",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Failed job retried",
                  data: { jobId: "42" }
                }
              }
            }
          },
          400: { description: "Job is not in failed state" },
          404: { description: "Failed job not found" }
        }
      }
    },
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        responses: {
          200: {
            description: "All dependencies healthy",
            content: {
              "application/json": {
                example: {
                  success: true,
                  message: "Healthy",
                  data: { postgres: true, mongodb: true, redis: true }
                }
              }
            }
          },
          503: {
            description: "At least one dependency unhealthy",
            content: {
              "application/json": {
                example: {
                  success: false,
                  message: "Unhealthy",
                  data: { postgres: true, mongodb: false, redis: true }
                }
              }
            }
          }
        }
      }
    },
    "/metrics": {
      get: {
        tags: ["Health"],
        summary: "Prometheus metrics",
        description: "Prometheus exposition format for counters and queue gauges.",
        responses: {
          200: {
            description: "Text metrics",
            content: {
              "text/plain": {
                example:
                  "# HELP ims_signals_accepted_total Total signals accepted by ingestion API\\n# TYPE ims_signals_accepted_total counter\\nims_signals_accepted_total 1200"
              }
            }
          }
        }
      }
    }
  }
};

const docsHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>IMS API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: '/api/openapi.json',
      dom_id: '#swagger-ui'
    });
  </script>
</body>
</html>`;

export class DocsController {
  openApi(_req: Request, res: Response): void {
    res.json(openApiDocument);
  }

  docs(_req: Request, res: Response): void {
    res.type("html").send(docsHtml);
  }
}

export const docsController = new DocsController();

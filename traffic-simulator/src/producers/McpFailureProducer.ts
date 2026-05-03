import { BaseProducer } from "./BaseProducer";
import { pickOne, randomInt, traceId } from "../utils/random";
import type { SignalRequest } from "../utils/httpClient";

const MCP_HOSTS = ["MCP_HOST_01", "MCP_HOST_02"] as const;
const MCP_TOOLS = ["catalog.search", "ticket.create", "knowledge.lookup", "workflow.run"] as const;

export class McpFailureProducer extends BaseProducer {
  readonly name = "mcp-failure";

  run(): Promise<void> {
    return this.runAtRate(
      this.config.mcpTotal,
      this.config.mcpDurationSeconds * 1000,
      (index) => this.buildSignal(index)
    );
  }

  private buildSignal(index: number): SignalRequest {
    const hardFailure = Math.floor(index / 12) % 3 !== 1;
    const host = MCP_HOSTS[index % MCP_HOSTS.length];

    return {
      componentId: host,
      componentType: "MCP",
      severity: hardFailure ? "P1" : "P2",
      message: hardFailure ? "MCP tool execution timeout" : "MCP tool latency degradation",
      payload: {
        host,
        tool: pickOne(MCP_TOOLS),
        timeoutMs: hardFailure ? randomInt(4500, 9000) : randomInt(1500, 3500),
        failureMode: hardFailure ? "TIMEOUT" : "SLOW_RESPONSE",
        upstreamStatus: hardFailure ? 504 : 200,
        traceId: traceId("mcp", index)
      },
      timestamp: this.timestamp()
    };
  }
}

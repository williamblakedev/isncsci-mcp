import { createRequire } from "node:module";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ExamError, NOTICE, classify, examInput, resultOutput } from "./classify.js";

const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

export function createServer() {
  const server = new McpServer({ name: "isncsci-mcp", version });

  server.registerTool(
    "classify_exam",
    {
      title: "Classify an ISNCSCI exam",
      description:
        "Classify a complete ISNCSCI spinal cord injury exam: neurological levels, level of injury, " +
        "completeness, ASIA Impairment Scale grade, zones of partial preservation and score totals. " +
        "Every level needs a score on both sides. Never guess a missing one: ask the user, or use " +
        '"NT" only if they say it was not tested. A trailing * or ** marks impairment not caused by the ' +
        "spinal cord injury (* = treat as not normal, ** = treat as normal). Do not send names or other " +
        `identifying details. ${NOTICE}`,
      inputSchema: examInput,
      outputSchema: resultOutput,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async (input) => {
      try {
        const result = classify(input);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
          structuredContent: result,
        };
      } catch (error) {
        if (!(error instanceof ExamError)) throw error;
        return { isError: true, content: [{ type: "text", text: error.message }] };
      }
    },
  );

  return server;
}

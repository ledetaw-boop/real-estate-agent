import Anthropic from "@anthropic-ai/sdk";
import { searchWeb, fetchPage } from "./search";

// ─── Tool definitions ─────────────────────────────────────────────────────────

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_web",
    description:
      "Search the web for real estate listings, market data, tax records, comps, or local information. Use specific queries: include location, price range, property type, and the platform. Returns URLs and snippets.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Specific search query. Examples: 'Zillow 2BR rental Austin TX under $2500', '123 Main St Chicago property tax Cook County assessor', 'comparable sales Lincoln Park Chicago 2BR condo closed 2024'",
        },
        num_results: {
          type: "number",
          description: "Number of results to return (default 6, max 10).",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "fetch_page",
    description:
      "Fetch and read the full text content of a URL — listing page, tax record page, Walk Score, market data page, etc. Strips ads and boilerplate. Returns clean text for analysis.",
    input_schema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "Full URL to fetch.",
        },
      },
      required: ["url"],
    },
  },
];

export const TOOL_LABELS: Record<string, { label: string; icon: string }> = {
  search_web: { label: "Searching listings", icon: "search" },
  fetch_page: { label: "Reading page details", icon: "page" },
};

// ─── Tool execution ───────────────────────────────────────────────────────────

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export async function executeTool(tool: ToolCall): Promise<string> {
  if (tool.name === "search_web") {
    const query = tool.input.query as string;
    const num = Math.min((tool.input.num_results as number) || 6, 10);
    return searchWeb(query, num);
  }

  if (tool.name === "fetch_page") {
    const url = tool.input.url as string;
    return fetchPage(url);
  }

  return `Unknown tool: ${tool.name}`;
}

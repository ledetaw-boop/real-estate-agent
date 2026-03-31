import Anthropic from "@anthropic-ai/sdk";
import { searchWeb, fetchPage } from "./search";

// ─── Tool definitions (sent to Claude) ───────────────────────────────────────

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_web",
    description:
      "Search the web for real estate listings or market data. Use specific queries like 'Zillow 2BR 2BA rental Chicago IL 60614 under $3500'. Returns a list of URLs and snippets.",
    input_schema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query. Be specific: include location, price, beds/baths, and the platform (Zillow, Redfin, Apartments.com).",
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
      "Fetch and read the content of a specific URL (listing page, market trends page, etc.). Strips ads and boilerplate — returns clean text. Use this to get full listing details after finding URLs via search_web.",
    input_schema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The full URL to fetch.",
        },
      },
      required: ["url"],
    },
  },
];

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

import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import { buildSystemPrompt, type SearchConfig } from "@/lib/prompts";
import { TOOLS, executeTool } from "@/lib/tools";

export const runtime = "nodejs";
export const maxDuration = 120; // 2-minute timeout for deep searches

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = process.env.CLAUDE_MODEL || "claude-haiku-4-5-20251001";
const MAX_TOOL_ROUNDS = 6; // prevents runaway loops

// ─── SSE helpers ─────────────────────────────────────────────────────────────

function sseEvent(data: object): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    messages,
    config,
    isFollowUp = false,
  }: {
    messages: Anthropic.MessageParam[];
    config: SearchConfig;
    isFollowUp?: boolean;
  } = body;

  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      sseEvent({ type: "error", message: "ANTHROPIC_API_KEY is not configured on the server." }),
      { status: 500, headers: { "Content-Type": "text/event-stream" } }
    );
  }

  const systemPrompt = buildSystemPrompt(config);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const enqueue = (data: object) => {
        controller.enqueue(encoder.encode(sseEvent(data)));
      };

      try {
        // Agentic loop: Claude → tool calls → results → Claude → ...
        const conversationMessages: Anthropic.MessageParam[] = [...messages];
        let round = 0;

        while (round < MAX_TOOL_ROUNDS) {
          round++;

          // ── Stream this Claude turn ──
          const claudeStream = client.messages.stream({
            model: MODEL,
            max_tokens: 2048,
            system: systemPrompt,
            messages: conversationMessages,
            tools: TOOLS,
          });

          let fullText = "";

          // Stream text deltas in real time
          claudeStream.on("text", (text) => {
            fullText += text;
            enqueue({ type: "text_delta", text });
          });

          // Wait for the full response
          const response = await claudeStream.finalMessage();

          // ── End of turn: check stop reason ──
          if (response.stop_reason === "end_turn") {
            enqueue({ type: "done" });
            break;
          }

          if (response.stop_reason === "tool_use") {
            // Add Claude's response (which includes tool_use blocks) to history
            conversationMessages.push({
              role: "assistant",
              content: response.content,
            });

            // Execute all tool calls in this turn
            const toolResults: Anthropic.ToolResultBlockParam[] = [];

            for (const block of response.content) {
              if (block.type !== "tool_use") continue;

              // Tell the client which tool is running
              enqueue({
                type: "tool_call",
                toolName: block.name,
                input: block.input,
              });

              const result = await executeTool({
                id: block.id,
                name: block.name,
                input: block.input as Record<string, unknown>,
              });

              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                content: result,
              });

              enqueue({ type: "tool_done", toolName: block.name });
            }

            // Feed tool results back to Claude
            conversationMessages.push({
              role: "user",
              content: toolResults,
            });

            continue; // next round
          }

          // Unexpected stop reason
          enqueue({ type: "done" });
          break;
        }

        if (round >= MAX_TOOL_ROUNDS) {
          enqueue({
            type: "error",
            message: "Maximum search depth reached. Results above reflect what was found.",
          });
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        enqueue({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

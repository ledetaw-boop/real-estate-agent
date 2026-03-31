import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import { SearchConfig } from "@/lib/prompts";
import { TOOLS, executeTool } from "@/lib/tools";
import { StageId, getStage, MODEL_IDS } from "@/lib/stages";
import {
  scoutPrompt,
  researchPrompt,
  designerPrompt,
  inspectorPrompt,
  appraisalPrompt,
} from "@/lib/personas";

export const runtime = "nodejs";
export const maxDuration = 120;

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── System prompt selector ───────────────────────────────────────────────────

function buildSystemPrompt(stage: StageId, config: SearchConfig): string {
  switch (stage) {
    case 1: return scoutPrompt(config);
    case 2: return researchPrompt(config);
    case 3: return designerPrompt(config);
    case 4: return inspectorPrompt(config);
    case 5: return appraisalPrompt(config);
  }
}

// ─── SSE helpers ──────────────────────────────────────────────────────────────

function sseEvent(data: object): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface ImageBlock {
  type: "image";
  source: {
    type: "base64";
    media_type: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
    data: string;
  };
}

interface ApiMessage {
  role: "user" | "assistant";
  content: string | Array<ImageBlock | { type: "text"; text: string }>;
}

// ─── Route handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    messages,
    config,
    stage = 1,
    images = [],
  }: {
    messages: ApiMessage[];
    config: SearchConfig;
    stage: StageId;
    images?: string[]; // base64 data URLs
    isFollowUp?: boolean;
  } = body;

  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response(
      sseEvent({ type: "error", message: "ANTHROPIC_API_KEY is not configured on the server." }),
      { status: 500, headers: { "Content-Type": "text/event-stream" } }
    );
  }

  const stageConfig = getStage(stage);
  const modelKey = stageConfig.model;
  const modelId = (process.env.CLAUDE_MODEL && stage === 1)
    ? process.env.CLAUDE_MODEL
    : MODEL_IDS[modelKey];
  const maxToolRounds = stageConfig.toolRounds;
  const systemPrompt = buildSystemPrompt(stage, config);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const enqueue = (data: object) => {
        controller.enqueue(encoder.encode(sseEvent(data)));
      };

      try {
        // Build conversation messages — inject images into the last user message if provided
        const conversationMessages: Anthropic.MessageParam[] = messages.map((m, idx) => {
          const isLastUser = m.role === "user" && idx === messages.length - 1;

          if (isLastUser && images.length > 0) {
            // Build content array with images + text
            const imageBlocks: Anthropic.ImageBlockParam[] = images.map((dataUrl) => {
              const [meta, data] = dataUrl.split(",");
              const mediaType = (meta.match(/data:(.*?);/)?.[1] ?? "image/jpeg") as
                | "image/jpeg"
                | "image/png"
                | "image/webp"
                | "image/gif";
              return {
                type: "image" as const,
                source: { type: "base64" as const, media_type: mediaType, data },
              };
            });

            const textContent = typeof m.content === "string" ? m.content : "";
            return {
              role: "user" as const,
              content: [
                ...imageBlocks,
                { type: "text" as const, text: textContent },
              ],
            };
          }

          return {
            role: m.role,
            content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
          };
        });

        let round = 0;

        while (round < maxToolRounds) {
          round++;

          const claudeStream = client.messages.stream({
            model: modelId,
            max_tokens: 4096,
            system: systemPrompt,
            messages: conversationMessages,
            tools: TOOLS,
          });

          claudeStream.on("text", (text) => {
            enqueue({ type: "text_delta", text });
          });

          const response = await claudeStream.finalMessage();

          if (response.stop_reason === "end_turn") {
            enqueue({ type: "done" });
            break;
          }

          if (response.stop_reason === "tool_use") {
            conversationMessages.push({
              role: "assistant",
              content: response.content,
            });

            const toolResults: Anthropic.ToolResultBlockParam[] = [];

            for (const block of response.content) {
              if (block.type !== "tool_use") continue;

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

            conversationMessages.push({
              role: "user",
              content: toolResults,
            });

            continue;
          }

          enqueue({ type: "done" });
          break;
        }

        if (round >= maxToolRounds) {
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

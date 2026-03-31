"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import MessageBubble, { Message, ToolCallInfo } from "./MessageBubble";
import PhotoUpload from "./PhotoUpload";
import { SearchConfig } from "@/lib/prompts";
import { StageId, STAGES } from "@/lib/stages";

interface Props {
  config: SearchConfig;
  stage: StageId;
  onStageComplete: (stage: StageId) => void;
}

let msgCounter = 0;
const uid = () => `msg-${++msgCounter}`;

export default function ChatInterface({ config, stage, onStageComplete }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Reset chat when stage changes
  useEffect(() => {
    setMessages([]);
    setPhotos([]);
    setInput("");
  }, [stage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 140) + "px";
  }, [input]);

  const sendMessage = useCallback(
    async (text: string, attachedPhotos?: string[]) => {
      const effectivePhotos = attachedPhotos ?? photos;
      if (!text.trim() || isLoading) return;

      const userMsg: Message = {
        id: uid(),
        role: "user",
        content: text,
        photos: effectivePhotos.length > 0 ? effectivePhotos : undefined,
      };
      const assistantId = uid();
      const assistantMsg: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
        toolCalls: [],
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setInput("");
      setPhotos([]);
      setIsLoading(true);

      const apiMessages = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: apiMessages,
            config,
            stage,
            images: effectivePhotos,
            isFollowUp: messages.length > 0,
          }),
        });

        if (!res.body) throw new Error("No response body");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";

          for (const part of parts) {
            const line = part.replace(/^data: /, "").trim();
            if (!line || line === "[DONE]") continue;
            try {
              const event = JSON.parse(line);
              handleSSEEvent(event, assistantId);
              if (event.type === "done") {
                onStageComplete(stage);
              }
            } catch {
              // ignore partial chunks
            }
          }
        }
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: `Error: ${err instanceof Error ? err.message : String(err)}`, isStreaming: false }
              : m
          )
        );
      } finally {
        setIsLoading(false);
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m))
        );
      }
    },
    [messages, config, stage, photos, isLoading, onStageComplete]
  );

  function handleSSEEvent(event: Record<string, unknown>, assistantId: string) {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== assistantId) return m;
        if (event.type === "text_delta") return { ...m, content: m.content + (event.text as string) };
        if (event.type === "tool_call") {
          const newTool: ToolCallInfo = { name: event.toolName as string, done: false };
          return { ...m, toolCalls: [...(m.toolCalls ?? []), newTool] };
        }
        if (event.type === "tool_done") {
          const updated = (m.toolCalls ?? []).map((tc) =>
            tc.name === event.toolName && !tc.done ? { ...tc, done: true } : tc
          );
          return { ...m, toolCalls: updated };
        }
        if (event.type === "error") {
          return { ...m, content: m.content + `\n\n⚠️ ${event.message}`, isStreaming: false };
        }
        return m;
      })
    );
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const stageInfo = STAGES.find((s) => s.id === stage)!;
  const isEmpty = messages.length === 0;
  const showPhotoUpload = stage === 3;

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-stone-50">
      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {isEmpty ? (
          <EmptyState stage={stage} config={config} onSuggest={(s) => sendMessage(s)} />
        ) : (
          <>
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-gray-200 bg-white px-4 py-3">
        {/* Photo strip (Stage 3) */}
        {showPhotoUpload && (
          <div className="mb-2.5 max-w-3xl mx-auto">
            <PhotoUpload
              photos={photos}
              onAdd={(newPhotos) => setPhotos((p) => [...p, ...newPhotos].slice(0, 8))}
              onRemove={(i) => setPhotos((p) => p.filter((_, idx) => idx !== i))}
              disabled={isLoading}
            />
          </div>
        )}

        <div className="flex items-end gap-2 max-w-3xl mx-auto">
          {/* Photo button for Stage 3 (when no photos yet, show inline) */}
          {!showPhotoUpload && stage === 3 && (
            <PhotoUpload
              photos={photos}
              onAdd={(newPhotos) => setPhotos((p) => [...p, ...newPhotos].slice(0, 8))}
              onRemove={(i) => setPhotos((p) => p.filter((_, idx) => idx !== i))}
              disabled={isLoading}
            />
          )}

          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={stageInfo.suggestions[0] + "…"}
            rows={1}
            className="flex-1 resize-none border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy-400 min-h-[42px] max-h-[140px] bg-gray-50 focus:bg-white transition-colors"
            disabled={isLoading}
          />

          <button
            onClick={() => sendMessage(input)}
            disabled={isLoading || (!input.trim() && photos.length === 0)}
            className="w-10 h-10 rounded-xl bg-navy-700 text-white flex items-center justify-center shrink-0 hover:bg-navy-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            )}
          </button>
        </div>

        <p className="text-center text-[10px] text-gray-400 mt-2">
          Enter to send · Shift+Enter for new line
          {showPhotoUpload && " · Attach photos for visual analysis"}
        </p>
      </div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({
  stage,
  config,
  onSuggest,
}: {
  stage: StageId;
  config: SearchConfig;
  onSuggest: (s: string) => void;
}) {
  const stageInfo = STAGES.find((s) => s.id === stage)!;

  const stageIcons: Record<StageId, React.ReactNode> = {
    1: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
    2: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
    3: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    4: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    5: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  };

  const stageColors: Record<StageId, string> = {
    1: "bg-blue-50 text-blue-600 border-blue-100",
    2: "bg-amber-50 text-amber-600 border-amber-100",
    3: "bg-purple-50 text-purple-600 border-purple-100",
    4: "bg-red-50 text-red-600 border-red-100",
    5: "bg-green-50 text-green-600 border-green-100",
  };

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-16 max-w-xl mx-auto">
      <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-5 ${stageColors[stage]}`}>
        {stageIcons[stage]}
      </div>

      <h2 className="text-lg font-semibold text-gray-900 mb-1">
        {stage === 1 && config.location
          ? `Search ${config.location}`
          : stage === 1
          ? "Set a location to start"
          : stageInfo.label}
      </h2>
      <p className="text-sm text-gray-500 mb-8 leading-relaxed">{stageInfo.description}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
        {stageInfo.suggestions.map((s) => (
          <button
            key={s}
            onClick={() => onSuggest(s)}
            className="text-left text-xs px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm transition-all text-gray-600 leading-relaxed"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

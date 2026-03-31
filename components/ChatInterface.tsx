"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import MessageBubble, { Message, ToolCallInfo } from "./MessageBubble";
import { SearchConfig } from "@/lib/prompts";

interface Props {
  config: SearchConfig;
}

// Quick-start suggestions shown on empty state
const SUGGESTIONS = [
  "Find me 2BR/2BA rentals under $3,000/mo in this area",
  "What's the current rental market like here?",
  "Show me 3-bedroom homes for sale under $600K",
  "Find condos with parking near transit",
];

let msgCounter = 0;
const uid = () => `msg-${++msgCounter}`;

export default function ChatInterface({ config }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 140) + "px";
  }, [input]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      const userMsg: Message = { id: uid(), role: "user", content: text };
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
      setIsLoading(true);

      // Build message history for the API (exclude the blank assistant placeholder)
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

          // Process complete SSE events
          const parts = buffer.split("\n\n");
          buffer = parts.pop() ?? "";

          for (const part of parts) {
            const line = part.replace(/^data: /, "").trim();
            if (!line || line === "[DONE]") continue;

            try {
              const event = JSON.parse(line);
              handleSSEEvent(event, assistantId);
            } catch {
              // Ignore parse errors on partial chunks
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
    [messages, config, isLoading]
  );

  function handleSSEEvent(event: Record<string, unknown>, assistantId: string) {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== assistantId) return m;

        if (event.type === "text_delta") {
          return { ...m, content: m.content + (event.text as string) };
        }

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

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {isEmpty ? (
          <EmptyState config={config} onSuggest={sendMessage} />
        ) : (
          <>
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-gray-200 bg-white px-4 py-3">
        <div className="flex items-end gap-2 max-w-3xl mx-auto">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Ask about ${config.mode === "rent" ? "rentals" : "homes for sale"} in ${config.location || "your target area"}…`}
            rows={1}
            className="flex-1 resize-none border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 min-h-[42px] max-h-[140px]"
            disabled={isLoading}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={isLoading || !input.trim()}
            className="w-10 h-10 rounded-xl bg-brand-500 text-white flex items-center justify-center shrink-0 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
        <p className="text-center text-[11px] text-gray-400 mt-2">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

function EmptyState({ config, onSuggest }: { config: SearchConfig; onSuggest: (s: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-12">
      <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center mb-4">
        <svg className="w-7 h-7 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-800 mb-1">
        {config.location ? `Searching in ${config.location}` : "Set a location to get started"}
      </h2>
      <p className="text-sm text-gray-500 mb-6 max-w-sm">
        I'll search live listings, apply your criteria, and return a scored shortlist with commentary.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSuggest(s)}
            className="text-left text-sm px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:border-brand-300 hover:bg-brand-50 transition-colors text-gray-600"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

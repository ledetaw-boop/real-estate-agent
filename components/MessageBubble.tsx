"use client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export type MessageRole = "user" | "assistant";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  photos?: string[];
  toolCalls?: ToolCallInfo[];
  isStreaming?: boolean;
}

export interface ToolCallInfo {
  name: string;
  done: boolean;
}

const TOOL_LABELS: Record<string, { label: string }> = {
  search_web: { label: "Searching listings" },
  fetch_page: { label: "Reading page" },
};

export default function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end mb-5 gap-2">
        <div className="max-w-[78%]">
          {/* Photo attachments */}
          {message.photos && message.photos.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-end mb-2">
              {message.photos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt={`Photo ${i + 1}`}
                  className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-sm"
                />
              ))}
            </div>
          )}
          {message.content && (
            <div className="bg-navy-700 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm shadow-sm">
              {message.content}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-5 gap-2.5">
      {/* Avatar */}
      <div className="w-7 h-7 rounded-full bg-navy-100 border border-navy-200 flex items-center justify-center shrink-0 mt-0.5">
        <svg className="w-3.5 h-3.5 text-navy-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      </div>

      <div className="flex-1 max-w-[88%]">
        {/* Tool call pills */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {message.toolCalls.map((tc, i) => {
              const label = TOOL_LABELS[tc.name]?.label ?? tc.name;
              return (
                <span
                  key={i}
                  className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                    tc.done
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  {tc.done ? (
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  )}
                  {label}
                </span>
              );
            })}
          </div>
        )}

        {/* Message body */}
        {(message.content || message.isStreaming) && (
          <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-100 text-sm">
            {message.content ? (
              <div className="prose prose-sm max-w-none prose-table:text-xs prose-th:bg-gray-50 prose-th:font-semibold prose-td:py-1.5 prose-a:text-navy-600 prose-a:no-underline hover:prose-a:underline">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
            ) : (
              <span className="flex gap-1 py-0.5">
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-gray-300 animate-bounce" style={{ animationDelay: "300ms" }} />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

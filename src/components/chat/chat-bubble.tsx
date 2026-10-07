import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { cn } from "@/lib/utils";

export function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function TitikMengetik() {
  return (
    <div className="flex items-center gap-2.5 py-1 px-1" aria-label="Hana sedang mengetik">
      <div className="flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden
            className="size-2 rounded-full bg-primary-500 animate-typing-dot"
            style={{ animationDelay: `${i * 180}ms` }}
          />
        ))}
      </div>
      <span className="b4 font-medium shimmer-text select-none">
        Hana sedang merangkai jawaban…
      </span>
    </div>
  );
}

export function ChatBubble({
  message,
  streaming,
}: {
  message: Message;
  streaming?: boolean;
}) {
  const isTyping = message.role === "model" && !message.content;

  if (message.role === "user") {
    return (
      <div className="flex justify-end animate-message-enter">
        <div className="max-w-[80%] rounded-[24px_24px_6px_24px] bg-primary-500 px-4 py-3 b2 whitespace-pre-wrap text-white shadow-sm transition-all selection:bg-white/30 selection:text-white">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 animate-message-enter">
      <div className="relative shrink-0 mt-0.5">
        <Avatar
          className={cn(
            "size-8 shrink-0 transition-transform duration-300",
            (streaming || isTyping) && "scale-105"
          )}
        />
        {(streaming || isTyping) && (
          <span className="absolute -inset-1 rounded-full animate-ai-glow pointer-events-none" />
        )}
      </div>
      <div className="max-w-[80%] rounded-[24px_24px_24px_6px] border border-line bg-surface-alt px-4 py-3 b2 text-ink shadow-sm transition-all">
        {message.content ? (
          <div className="[&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_a]:text-primary-600 [&_a]:underline [&_pre]:mb-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-ink [&_pre]:p-4 [&_pre]:text-white [&_code]:rounded [&_code]:bg-primary-10 [&_code]:px-1 [&_code]:text-primary-700 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        ) : (
          <TitikMengetik />
        )}
        {streaming && message.content ? (
          <span
            aria-hidden
            className="inline-block h-4 w-1.5 ml-1.5 align-middle rounded-full bg-primary-500 shadow-[0_0_8px_rgba(52,102,255,0.7)] animate-stream-cursor"
          />
        ) : null}
        {!streaming && !isTyping && (
          <p className="b5 mt-1 text-ink-muted/80">{formatWaktu(message.created_at)}</p>
        )}
      </div>
    </div>
  );
}


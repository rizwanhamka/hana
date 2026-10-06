import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/types";
import { Avatar } from "../ui/avatar";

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
    <span className="flex items-center gap-1 py-1" aria-label="Hana sedang mengetik">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden
          className="size-2 animate-bounce rounded-full bg-primary-300"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </span>
  );
}

export function ChatBubble({
  message,
  streaming,
}: {
  message: Message;
  streaming?: boolean;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-[24px_24px_6px_24px] bg-primary-500 px-4 py-3 b2 whitespace-pre-wrap text-white">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2">
      <Avatar className="size-8 shrink-0" />
      <div className="max-w-[80%] rounded-[24px_24px_24px_6px] border border-line bg-surface-alt px-4 py-3 b2 text-ink">
        {message.content ? (
          <div className="[&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_a]:text-primary-600 [&_a]:underline [&_pre]:mb-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-ink [&_pre]:p-4 [&_pre]:text-white [&_code]:rounded [&_code]:bg-primary-10 [&_code]:px-1 [&_code]:text-primary-700 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        ) : (
          <TitikMengetik />
        )}
        {streaming && message.content ? (
          <span aria-hidden className="animate-pulse text-primary-500">
            ▍
          </span>
        ) : null}
        {!streaming && (
          <p className="b4 mt-1 text-ink-muted">{formatWaktu(message.created_at)}</p>
        )}
      </div>
    </div>
  );
}

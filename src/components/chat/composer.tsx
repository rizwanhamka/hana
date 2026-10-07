"use client";

import { useEffect, useRef, useState } from "react";
import { Paperclip2Icon, Plane2Icon, StopIcon } from "@solar-icons/react/linear";
import { Button } from "../ui/button";

export function Composer({
  onSend,
  onStop,
  sending,
}: {
  onSend: (text: string) => void;
  onStop: () => void;
  sending: boolean;
}) {
  const [teks, setTeks] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [teks]);

  function kirim() {
    const bersih = teks.trim();
    if (!bersih || sending) return;
    setTeks("");
    onSend(bersih);
  }

  return (
    <div
      className={[
        "rounded-xl border bg-surface transition-all duration-150",
        "border-line focus-within:border-primary-300",
        "focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-primary-500)_12%,transparent)]",
      ].join(" ")}
    >
      <div className="flex items-end gap-1 px-2 py-1.5">
        {/* Attachment — disabled */}
        <button
          disabled
          title="Lampiran segera hadir"
          aria-label="Lampirkan berkas (segera hadir)"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-muted/50 cursor-not-allowed"
        >
          <Paperclip2Icon className="size-[17px]" aria-hidden />
        </button>

        {/* Textarea */}
        <textarea
          ref={ref}
          rows={1}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              kirim();
            }
          }}
          placeholder="Tulis pesan untuk Hana…"
          aria-label="Tulis pesan untuk Hana"
          className="max-h-40 min-h-[28px] flex-1 resize-none bg-transparent px-1 py-1.5 b3 text-ink outline-none placeholder:text-ink-muted/60 leading-snug"
        />

        {/* Send / Stop */}
        {sending ? (
          <Button
            size="icon"
            variant="danger"
            onClick={onStop}
            aria-label="Hentikan respons"
            className="size-8 shrink-0 rounded-lg"
          >
            <StopIcon className="size-3.5 shrink-0" aria-hidden />
          </Button>
        ) : (
          <button
            onClick={kirim}
            disabled={!teks.trim()}
            aria-label="Kirim pesan"
            className={[
              "flex size-8 shrink-0 items-center justify-center rounded-lg transition-all duration-150",
              teks.trim()
                ? "bg-primary-500 text-white hover:bg-primary-400 active:scale-95"
                : "bg-surface-alt text-ink-muted cursor-not-allowed",
            ].join(" ")}
          >
            <Plane2Icon className="size-4 shrink-0" aria-hidden />
          </button>
        )}
      </div>

      {/* Helper text */}
      <p className="b5 px-3 pb-2 text-ink-muted/50 select-none">
        Enter kirim · Shift+Enter baris baru
      </p>
    </div>
  );
}

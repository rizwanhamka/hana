"use client";

import { useEffect, useRef, useState } from "react";
import { Paperclip, Send, Square } from "lucide-react";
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
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [teks]);

  function kirim() {
    const bersih = teks.trim();
    if (!bersih || sending) return;
    setTeks("");
    onSend(bersih);
  }

  return (
    <div className="sticky bottom-16 rounded-xl border border-line bg-surface p-2 shadow-lift lg:bottom-4">
      <div className="flex items-end gap-2">
        <Button
          variant="ghost"
          size="icon"
          disabled
          title="Lampiran segera hadir"
          aria-label="Lampirkan berkas (segera hadir)"
        >
          <Paperclip className="size-4" aria-hidden />
        </Button>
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
          className="max-h-36 flex-1 resize-none bg-transparent px-2 py-2.5 b2 text-ink outline-none placeholder:text-ink-muted"
        />
        {sending ? (
          <Button size="icon" variant="danger" onClick={onStop} aria-label="Hentikan respons">
            <Square className="size-4" aria-hidden />
          </Button>
        ) : (
          <Button size="icon" onClick={kirim} disabled={!teks.trim()} aria-label="Kirim pesan">
            <Send className="size-4" aria-hidden />
          </Button>
        )}
      </div>
      <p className="b5 px-3 pt-1 pb-0.5 text-ink-muted">Enter = kirim · Shift+Enter = baris baru</p>
    </div>
  );
}

"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive } from "lucide-react";
import type { Conversation, Message } from "@/lib/types";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { Composer } from "@/components/chat/composer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Detail = { conversation: Conversation; messages: Message[] };

async function muatDetail(id: string): Promise<Detail> {
  const r = await fetch(`/api/conversations/${id}`);
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

// Ambil pesan error ramah dari respons API (JSON {error} atau teks pendek).
async function bacaPesanError(r: Response): Promise<string> {
  const bawaan = "Hana lagi tidak bisa menjawab. Coba lagi sebentar ya.";
  try {
    const teks = await r.text();
    if (!teks) return bawaan;
    try {
      const j = JSON.parse(teks) as { error?: unknown };
      if (typeof j.error === "string" && j.error) return j.error;
    } catch {
      if (teks.length < 200) return teks;
    }
  } catch {
    // abaikan, pakai pesan bawaan
  }
  return bawaan;
}

export default function ChatPage({
  params,
}: {
  params: Promise<{ id?: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4" aria-hidden>
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-4/5" />
        </div>
      }
    >
      <ChatView params={params} />
    </Suspense>
  );
}

// key me-reset state tiap pindah percakapan.
function ChatView({ params }: { params: Promise<{ id?: string[] }> }) {
  const { id } = use(params);
  return <ChatThread key={id?.[0] ?? "baru"} convId={id?.[0]} />;
}

function ChatThread({ convId }: { convId: string | undefined }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [overlay, setOverlay] = useState<Message[]>([]);
  const [potongan, setPotongan] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [pemberitahuan, setPemberitahuan] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const daftarRef = useRef<HTMLDivElement>(null);

  const { data, isError: gagalMuat } = useQuery({
    queryKey: ["conversation", convId],
    queryFn: () => muatDetail(convId!),
    enabled: !!convId,
    retry: false,
  });

  const tampil: Message[] = [
    ...(convId ? (data?.messages ?? []) : []),
    ...overlay,
    ...(potongan
      ? [
          {
            id: "stream",
            role: "model",
            content: potongan,
            created_at: new Date().toISOString(),
          } as Message,
        ]
      : []),
  ];

  useEffect(() => {
    const el = daftarRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [tampil.length, potongan]);

  async function kirim(teks: string) {
    if (mengirim) return;
    setMengirim(true);
    setPemberitahuan(null);
    const pesanUser: Message = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: teks,
      created_at: new Date().toISOString(),
    };
    setOverlay((o) => [...o, pesanUser]);
    setPotongan("");

    const abort = new AbortController();
    abortRef.current = abort;
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: convId, message: teks }),
        signal: abort.signal,
      });
      if (!r.ok || !r.body) {
        throw new Error(await bacaPesanError(r));
      }
      const idBaru = r.headers.get("X-Conversation-Id");
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let semua = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        semua += decoder.decode(value, { stream: true });
        setPotongan(semua);
      }
      const selesaiId = idBaru ?? convId;
      setOverlay([]);
      setPotongan("");
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (selesaiId) {
        await queryClient.invalidateQueries({
          queryKey: ["conversation", selesaiId],
        });
      }
      if (!convId && idBaru) {
        router.replace(`/chat/${idBaru}`);
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setOverlay([]);
        setPotongan("");
        setPemberitahuan("Respons dihentikan.");
      } else {
        setOverlay([]);
        setPotongan("");
        setPemberitahuan(
          e instanceof Error && e.message ? e.message : "Hana lagi tidak bisa menjawab. Coba lagi sebentar ya."
        );
      }
    } finally {
      setMengirim(false);
      abortRef.current = null;
    }
  }

  function hentikan() {
    abortRef.current?.abort();
  }

  async function arsipkan() {
    if (!convId) return;
    await fetch(`/api/conversations/${convId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_archived: true }),
    });
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
    router.push("/chat");
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-7rem)] w-full max-w-3xl flex-col lg:h-[calc(100dvh-3rem)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="h4 truncate text-ink">
          {convId ? (data?.conversation.title ?? "Memuat…") : "Obrolan baru"}
        </p>
        {convId && (
          <Button variant="ghost" size="sm" onClick={arsipkan} aria-label="Arsipkan obrolan">
            <Archive className="size-4" aria-hidden /> Arsipkan
          </Button>
        )}
      </div>

      <div ref={daftarRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4">
        {convId && gagalMuat && (
          <p role="alert" className="b4 rounded-md bg-danger-soft px-4 py-2 text-center text-ink">
            Obrolan tidak ditemukan atau tidak bisa dimuat.{" "}
            <button type="button" className="underline" onClick={() => router.push("/chat")}>
              Mulai obrolan baru
            </button>
          </p>
        )}
        {tampil.length === 0 && !mengirim && (
          <div className="m-auto max-w-sm px-6 py-10 text-center">
            <span aria-hidden className="text-5xl">
              🌸
            </span>
            <p className="h4 mt-2 text-ink">Halo! Mau ngobrol apa hari ini?</p>
            <p className="b3 mt-1 text-ink-muted">
              Tanya jadwal, titip ingatan, atau sekadar cerita.
            </p>
          </div>
        )}
        {tampil.map((m) => (
          <ChatBubble key={m.id} message={m} streaming={m.id === "stream"} />
        ))}
        {mengirim && !potongan && tampil.length > 0 && (
          <ChatBubble
            message={{
              id: "typing",
              role: "model",
              content: "",
              created_at: new Date().toISOString(),
            }}
          />
        )}
        {pemberitahuan && (
          <p role="alert" className="b4 rounded-md bg-danger-soft px-4 py-2 text-center text-ink">
            {pemberitahuan}
          </p>
        )}
      </div>

      <Composer onSend={kirim} onStop={hentikan} sending={mengirim} />
    </div>
  );
}

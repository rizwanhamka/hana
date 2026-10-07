"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArchiveDownIcon, CalendarDateIcon, NotesIcon, Wallet2Icon } from "@solar-icons/react/linear";
import type { Conversation, Message } from "@/lib/types";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { Composer } from "@/components/chat/composer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Detail = { conversation: Conversation; messages: Message[] };

// Contoh pembuka — satu per kemampuan utama Hana (jadwal, memory, pengeluaran).
const SUGESTI = [
  { ikon: CalendarDateIcon, teks: "Besok kuliah apa aja?" },
  { ikon: NotesIcon, teks: "Apa yang kamu ingat tentangku?" },
  { ikon: Wallet2Icon, teks: "Bulan ini jajan berapa?" },
];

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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(id?: string | null): boolean {
  return Boolean(id && UUID_REGEX.test(id.trim()));
}

// key me-reset state tiap pindah percakapan.
function ChatView({ params }: { params: Promise<{ id?: string[] }> }) {
  const { id } = use(params);
  const rawId = id?.[0];
  const convId = isUuid(rawId) ? rawId : undefined;
  return <ChatThread key={convId ?? "baru"} convId={convId} />;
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
    enabled: !!convId && isUuid(convId),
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
      const aktifConvId = convId && isUuid(convId) ? convId : undefined;
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: aktifConvId,
          message: teks,
        }),
        signal: abort.signal,
      });
      if (!r.ok || !r.body) {
        throw new Error(await bacaPesanError(r));
      }
      const idBaru = r.headers.get("X-Conversation-Id");
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      let semua = "";
      for (; ;) {
        const { done, value } = await reader.read();
        if (done) break;
        semua += decoder.decode(value, { stream: true });
        setPotongan(semua);
      }
      const selesaiId = (idBaru && isUuid(idBaru) ? idBaru : undefined) ?? convId;
      setOverlay([]);
      setPotongan("");
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (selesaiId) {
        await queryClient.invalidateQueries({
          queryKey: ["conversation", selesaiId],
        });
      }
      if (!convId && idBaru && isUuid(idBaru)) {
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
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="h4 min-w-0 flex-1 truncate text-ink">
          {convId ? (data?.conversation.title ?? "Memuat…") : "Obrolan baru"}
        </p>
        {convId && (
          <Button variant="ghost" size="sm" onClick={arsipkan} aria-label="Arsipkan obrolan" className="shrink-0">
            <ArchiveDownIcon className="size-4 shrink-0" aria-hidden /> Arsipkan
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
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGESTI.map(({ ikon: Ikon, teks }) => (
                <Button
                  key={teks}
                  variant="outline"
                  size="sm"
                  onClick={() => kirim(teks)}
                >
                  <Ikon className="size-4 shrink-0" aria-hidden />
                  {teks}
                </Button>
              ))}
            </div>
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

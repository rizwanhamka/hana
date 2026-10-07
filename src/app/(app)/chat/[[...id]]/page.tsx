"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArchiveDownIcon,
  CalendarDateIcon,
  NotesIcon,
  Wallet2Icon,
} from "@solar-icons/react/linear";
import type { Conversation, Message } from "@/lib/types";
import { ChatBubble } from "@/components/chat/chat-bubble";
import { Composer } from "@/components/chat/composer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Detail = { conversation: Conversation; messages: Message[] };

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
    // abaikan
  }
  return bawaan;
}

function ChatPageSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col animate-smooth-in" aria-hidden>
      <div className="flex h-11 shrink-0 items-center mb-1">
        <Skeleton className="h-4 w-32 rounded-md" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bento-scroll">
        <ChatThreadSkeleton />
      </div>
      <div className="shrink-0 pt-2 pb-1">
        <div className="mx-auto w-full max-w-2xl">
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function ChatThreadSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-2xl flex flex-col gap-4 px-1 py-3 animate-smooth-in"
      aria-label="Memuat pesan obrolan…"
    >
      {/* 1. Model message */}
      <div className="flex items-start gap-2.5">
        <Skeleton className="size-8 rounded-full shrink-0" />
        <div className="space-y-2 rounded-[24px_24px_24px_6px] bg-surface-alt/70 p-4 w-[65%] border border-line/60">
          <Skeleton className="h-3.5 w-4/5 rounded-md" />
          <Skeleton className="h-3.5 w-3/5 rounded-md" />
        </div>
      </div>

      {/* 2. User message */}
      <div className="flex justify-end">
        <div className="rounded-[24px_24px_6px_24px] bg-primary-100/50 p-4 w-[48%] border border-primary-200/40">
          <Skeleton className="h-3.5 w-full rounded-md bg-primary-200/60" />
        </div>
      </div>

      {/* 3. Model message longer */}
      <div className="flex items-start gap-2.5">
        <Skeleton className="size-8 rounded-full shrink-0" />
        <div className="space-y-2 rounded-[24px_24px_24px_6px] bg-surface-alt/70 p-4 w-[78%] border border-line/60">
          <Skeleton className="h-3.5 w-full rounded-md" />
          <Skeleton className="h-3.5 w-5/6 rounded-md" />
          <Skeleton className="h-3.5 w-2/5 rounded-md" />
        </div>
      </div>
    </div>
  );
}

export default function ChatPage({
  params,
}: {
  params: Promise<{ id?: string[] }>;
}) {
  return (
    <Suspense fallback={<ChatPageSkeleton />}>
      <ChatView params={params} />
    </Suspense>
  );
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(id?: string | null): boolean {
  return Boolean(id && UUID_REGEX.test(id.trim()));
}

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

  const {
    data,
    isError: gagalMuat,
    isLoading: sedangMemuat,
  } = useQuery({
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
    if (el) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: potongan ? "instant" : "smooth",
      });
    }
  }, [tampil.length, potongan, sedangMemuat]);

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
        body: JSON.stringify({ conversationId: aktifConvId, message: teks }),
        signal: abort.signal,
      });
      if (!r.ok || !r.body) throw new Error(await bacaPesanError(r));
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
      const selesaiId = (idBaru && isUuid(idBaru) ? idBaru : undefined) ?? convId;

      if (selesaiId) {
        // Pre-populate react-query cache so switching to ID has ZERO flicker
        const pesanAi: Message = {
          id: `msg-${Date.now()}`,
          role: "model",
          content: semua,
          created_at: new Date().toISOString(),
          conversation_id: selesaiId,
        };

        queryClient.setQueryData(["conversation", selesaiId], (lama: Detail | undefined) => {
          const listLama = lama?.messages ?? (convId ? (data?.messages ?? []) : []);
          return {
            conversation: lama?.conversation ?? {
              id: selesaiId,
              title: teks.slice(0, 32),
              created_at: pesanUser.created_at,
              updated_at: new Date().toISOString(),
              is_archived: false,
            },
            messages: [...listLama, pesanUser, pesanAi],
          };
        });
      }

      setOverlay([]);
      setPotongan("");
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (selesaiId) {
        await queryClient.invalidateQueries({ queryKey: ["conversation", selesaiId] });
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
          e instanceof Error && e.message
            ? e.message
            : "Hana lagi tidak bisa menjawab. Coba lagi sebentar ya."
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

  const isEmptyState = !convId && tampil.length === 0 && !mengirim;

  return (
    <div className="flex h-full min-h-0 flex-col animate-smooth-in">
      {/* ── Chat header — compact, no border dominance ── */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 mb-1">
        {convId && sedangMemuat ? (
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-36 rounded-md" />
          </div>
        ) : (
          <p className="b4 min-w-0 flex-1 truncate font-semibold text-ink-muted">
            {convId ? (data?.conversation.title ?? "Obrolan") : "Obrolan baru"}
          </p>
        )}
        {convId && !sedangMemuat && (
          <Button
            variant="ghost"
            size="sm"
            onClick={arsipkan}
            aria-label="Arsipkan obrolan"
            className="shrink-0 h-7 px-2 rounded-lg gap-1.5 transition-colors hover:bg-surface-alt"
          >
            <ArchiveDownIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="b5 font-semibold">Arsipkan</span>
          </Button>
        )}
      </div>

      {/* ── Message area — scrollable ── */}
      <div
        ref={daftarRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto bento-scroll"
      >
        {/* Loading existing conversation skeleton */}
        {convId && sedangMemuat && <ChatThreadSkeleton />}

        {/* Inner container: max-width for readability, auto margin */}
        {!sedangMemuat && (
          <div className="mx-auto w-full max-w-2xl flex flex-col gap-4 px-1 py-2">
            {convId && gagalMuat && (
              <p
                role="alert"
                className="b4 rounded-xl bg-danger-soft px-4 py-3 text-center text-ink animate-smooth-in"
              >
                Obrolan tidak ditemukan.{" "}
                <button
                  type="button"
                  className="underline font-semibold hover:text-danger transition-colors"
                  onClick={() => router.push("/chat")}
                >
                  Mulai baru
                </button>
              </p>
            )}

            {/* Empty state (new chat) */}
            {isEmptyState && (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center animate-smooth-in">
                <span
                  aria-hidden
                  className="text-[48px] leading-none select-none transition-transform hover:scale-110 duration-200"
                >
                  🌸
                </span>
                <h1 className="h4 mt-4 text-ink font-semibold">Halo! Mau ngobrol apa?</h1>
                <p className="b3 mt-1.5 text-ink-muted max-w-[280px]">
                  Tanya jadwal, titip ingatan, atau sekadar cerita.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SUGESTI.map(({ ikon: Ikon, teks }) => (
                    <button
                      key={teks}
                      onClick={() => kirim(teks)}
                      className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 b3 text-ink shadow-2xs hover:bg-primary-10 hover:border-primary-200 hover:text-primary-700 hover:-translate-y-0.5 active:translate-y-0 active:scale-98 transition-all duration-200"
                    >
                      <Ikon className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
                      {teks}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Messages */}
            {tampil.map((m) => (
              <ChatBubble key={m.id} message={m} streaming={m.id === "stream"} />
            ))}

            {/* Typing indicator */}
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

            {/* Error notification */}
            {pemberitahuan && (
              <p
                role="alert"
                className="b4 rounded-xl bg-danger-soft px-4 py-3 text-center text-ink animate-smooth-in"
              >
                {pemberitahuan}
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Composer — anchored bottom, same max-width as messages ── */}
      <div className="shrink-0 pt-2 pb-1">
        <div className="mx-auto w-full max-w-2xl">
          <Composer onSend={kirim} onStop={hentikan} sending={mengirim} />
        </div>
      </div>
    </div>
  );
}

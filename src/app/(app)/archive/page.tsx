"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MagnifierIcon, RestartIcon, TrashBinTrashIcon } from "@solar-icons/react/linear";
import type { Conversation } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

async function muatArsip(): Promise<Conversation[]> {
  const r = await fetch("/api/conversations?archived=true");
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

export default function ArchivePage() {
  const queryClient = useQueryClient();
  const [cari, setCari] = useState("");
  const [hapusId, setHapusId] = useState<string | null>(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["conversations", "archived"],
    queryFn: muatArsip,
  });

  const tampil = (data ?? []).filter((c) =>
    c.title.toLowerCase().includes(cari.trim().toLowerCase())
  );

  async function segarkan() {
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }

  async function pulihkan(id: string) {
    await fetch(`/api/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_archived: false }),
    });
    await segarkan();
  }

  async function hapus() {
    if (!hapusId) return;
    await fetch(`/api/conversations/${hapusId}`, { method: "DELETE" });
    setHapusId(null);
    await segarkan();
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="h2 text-ink">Arsip</p>
        <p className="b3 mt-1 text-ink-muted">
          Obrolan lama tersimpan rapi di sini. Bisa dicari, dipulihkan, atau dihapus.
        </p>
      </div>

      <div className="relative">
        <MagnifierIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
        />
        <Input
          type="search"
          placeholder="Cari arsip…"
          aria-label="Cari arsip"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className="pl-9.5"
        />
      </div>

      {isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : isError ? (
        <Card className="p-5">
          <p className="b3 text-ink">Gagal memuat arsip. Coba muat ulang halaman ya.</p>
        </Card>
      ) : tampil.length === 0 ? (
        <EmptyState
          emoji="📦"
          title={cari ? "Tidak ketemu" : "Arsip masih kosong"}
          description={
            cari
              ? "Coba kata kunci lain."
              : "Obrolan yang kamu arsipkan akan tersimpan rapi di sini."
          }
        />
      ) : (
        tampil.map((c) => (
          <Card key={c.id} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <Link href={`/chat/${c.id}`} className="h5 truncate text-ink hover:text-primary-600">
                {c.title}
              </Link>
              <p className="b4 mt-0.5 text-ink-muted">
                Diarsipkan{" "}
                {c.archived_at
                  ? new Date(c.archived_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </p>
            </div>
            <Badge variant="neutral" className="hidden shrink-0 sm:inline-flex">Arsip</Badge>
            <Button variant="soft" size="sm" onClick={() => pulihkan(c.id)}>
              <RestartIcon className="size-4 shrink-0" aria-hidden /> Pulihkan
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setHapusId(c.id)}
              aria-label={`Hapus ${c.title}`}
              className="size-8 rounded-lg text-ink-muted hover:text-danger"
            >
              <TrashBinTrashIcon className="size-4 shrink-0" aria-hidden />
            </Button>
          </Card>
        ))
      )}

      <Modal
        open={hapusId !== null}
        onClose={() => setHapusId(null)}
        title="Hapus obrolan?"
        footer={
          <>
            <Button variant="outline" onClick={() => setHapusId(null)}>
              Batal
            </Button>
            <Button variant="danger" onClick={hapus}>
              Hapus
            </Button>
          </>
        }
      >
        Obrolan ini akan dihapus permanen beserta semua pesannya. Tindakan ini tidak
        bisa dibatalkan.
      </Modal>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AddCircleIcon, Pen2Icon, TrashBinTrashIcon } from "@solar-icons/react/linear";
import { KATEGORI } from "@/lib/hana/tools";
import type { Memory } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/input";

const LABEL_KATEGORI: Record<string, string> = {
  umum: "Umum",
  kuliah: "Kuliah",
  preferensi: "Preferensi",
  orang: "Orang",
  keuangan: "Keuangan",
  tugas: "Tugas",
};

const BADGE_KATEGORI: Record<string, "neutral" | "secondary" | "primary" | "success" | "warning" | "info"> = {
  umum: "neutral",
  kuliah: "secondary",
  preferensi: "primary",
  orang: "success",
  keuangan: "warning",
  tugas: "info",
};

async function muatMemories(): Promise<Memory[]> {
  const r = await fetch("/api/memories");
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

function TitikPenting({ nilai }: { nilai: number }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`Penting ${nilai} dari 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          aria-hidden
          className={cn("size-2 rounded-full", n <= nilai ? "bg-primary-500" : "bg-line")}
        />
      ))}
    </span>
  );
}

function PilihPenting({ nilai, onUbah }: { nilai: number; onUbah: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Tingkat kepentingan">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={nilai === n}
          aria-label={`${n} dari 5`}
          onClick={() => onUbah(n)}
          className={cn(
            "size-6 rounded-full transition-all duration-200",
            n <= nilai ? "bg-primary-500" : "bg-line hover:bg-primary-200"
          )}
        />
      ))}
    </div>
  );
}

function Saklar({
  aktif,
  onUbah,
  label,
}: {
  aktif: boolean;
  onUbah: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      aria-label={label}
      onClick={() => onUbah(!aktif)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200",
        aktif ? "bg-primary-500" : "bg-line"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0.5 size-5 rounded-full bg-surface shadow-sm transition-transform duration-200",
          aktif && "translate-x-5"
        )}
      />
    </button>
  );
}

const selectKelas =
  "h-11 w-full rounded-md border border-line bg-surface px-4 b2 text-ink outline-none transition-colors duration-200 focus:border-primary-500 focus:ring-[3px] focus:ring-primary-200";

export default function MemoryPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string>("semua");
  const [isiBaru, setIsiBaru] = useState("");
  const [katBaru, setKatBaru] = useState<string>("umum");
  const [pentingBaru, setPentingBaru] = useState(3);
  const [menyimpan, setMenyimpan] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editIsi, setEditIsi] = useState("");
  const [editKat, setEditKat] = useState<string>("umum");
  const [editPenting, setEditPenting] = useState(3);
  const [hapusId, setHapusId] = useState<string | null>(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["memories"],
    queryFn: muatMemories,
  });

  const tampil = (data ?? []).filter(
    (m) => filter === "semua" || m.category === filter
  );

  async function segarkan() {
    await queryClient.invalidateQueries({ queryKey: ["memories"] });
  }

  async function tambah() {
    const isi = isiBaru.trim();
    if (!isi || menyimpan) return;
    setMenyimpan(true);
    await fetch("/api/memories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: isi, category: katBaru, importance: pentingBaru }),
    });
    setIsiBaru("");
    setKatBaru("umum");
    setPentingBaru(3);
    setMenyimpan(false);
    await segarkan();
  }

  function mulaiEdit(m: Memory) {
    setEditId(m.id);
    setEditIsi(m.content);
    setEditKat(m.category);
    setEditPenting(m.importance);
  }

  async function simpanEdit() {
    if (!editId || !editIsi.trim()) return;
    await fetch(`/api/memories/${editId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: editIsi.trim(),
        category: editKat,
        importance: editPenting,
      }),
    });
    setEditId(null);
    await segarkan();
  }

  async function toggleAktif(m: Memory) {
    await fetch(`/api/memories/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !m.is_active }),
    });
    await segarkan();
  }

  async function hapus() {
    if (!hapusId) return;
    await fetch(`/api/memories/${hapusId}`, { method: "DELETE" });
    setHapusId(null);
    await segarkan();
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="h2 text-ink">Memory</p>
        <p className="b3 mt-1 text-ink-muted">
          Hal-hal penting yang Hana ingat tentangmu. Dipakai otomatis di setiap obrolan.
        </p>
      </div>

      <Card>
        <p className="h5 mb-3 text-ink">Titip ingatan baru</p>
        <div className="flex flex-col gap-3">
          <Textarea
            placeholder="cth. Dosen PBO suka kuis dadakan…"
            aria-label="Isi memory baru"
            value={isiBaru}
            onChange={(e) => setIsiBaru(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Kategori memory baru"
              value={katBaru}
              onChange={(e) => setKatBaru(e.target.value)}
              className={cn(selectKelas, "w-auto")}
            >
              {KATEGORI.map((k) => (
                <option key={k} value={k}>
                  {LABEL_KATEGORI[k]}
                </option>
              ))}
            </select>
            <PilihPenting nilai={pentingBaru} onUbah={setPentingBaru} />
            <Button size="sm" onClick={tambah} loading={menyimpan} disabled={!isiBaru.trim()}>
              <AddCircleIcon className="size-4 shrink-0" aria-hidden /> Simpan
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
        {["semua", ...KATEGORI].map((k) => (
          <Button
            key={k}
            size="sm"
            variant={filter === k ? "soft" : "ghost"}
            onClick={() => setFilter(k)}
          >
            {k === "semua" ? "Semua" : LABEL_KATEGORI[k]}
          </Button>
        ))}
      </div>

      {isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : isError ? (
        <Card className="p-5">
          <p className="b3 text-ink">Gagal memuat memory. Coba muat ulang halaman ya.</p>
        </Card>
      ) : tampil.length === 0 ? (
        <EmptyState
          emoji="🧠"
          title={filter === "semua" ? "Hana belum mengingat apa pun" : "Tidak ada memory kategori ini"}
          description="Coba bilang ke Hana, mis. “ingat ya, …”, atau titip manual di atas."
        />
      ) : (
        tampil.map((m) => (
          <Card key={m.id} className={cn("p-4", !m.is_active && "opacity-70")}>
            <p className="b2 text-ink">{m.content}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Badge variant={BADGE_KATEGORI[m.category] ?? "neutral"}>
                {LABEL_KATEGORI[m.category] ?? m.category}
              </Badge>
              <TitikPenting nilai={m.importance} />
              <span className="flex-1" />
              <Saklar
                aktif={m.is_active}
                onUbah={() => toggleAktif(m)}
                label={m.is_active ? `Nonaktifkan: ${m.content}` : `Aktifkan: ${m.content}`}
              />
              <Button variant="ghost" size="icon" onClick={() => mulaiEdit(m)} aria-label="Ubah memory" className="size-8 rounded-lg text-ink-muted hover:text-ink">
                <Pen2Icon className="size-4 shrink-0" aria-hidden />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setHapusId(m.id)} aria-label="Hapus memory" className="size-8 rounded-lg text-ink-muted hover:text-danger-600">
                <TrashBinTrashIcon className="size-4 shrink-0" aria-hidden />
              </Button>
            </div>
          </Card>
        ))
      )}

      <Modal
        open={editId !== null}
        onClose={() => setEditId(null)}
        title="Ubah memory"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditId(null)}>
              Batal
            </Button>
            <Button onClick={simpanEdit} disabled={!editIsi.trim()}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Textarea
            aria-label="Isi memory"
            value={editIsi}
            onChange={(e) => setEditIsi(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Kategori memory"
              value={editKat}
              onChange={(e) => setEditKat(e.target.value)}
              className={cn(selectKelas, "w-auto")}
            >
              {KATEGORI.map((k) => (
                <option key={k} value={k}>
                  {LABEL_KATEGORI[k]}
                </option>
              ))}
            </select>
            <PilihPenting nilai={editPenting} onUbah={setEditPenting} />
          </div>
        </div>
      </Modal>

      <Modal
        open={hapusId !== null}
        onClose={() => setHapusId(null)}
        title="Hapus memory?"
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
        Hana akan melupakan hal ini dan tidak memakainya di obrolan berikutnya.
      </Modal>
    </div>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ExportIcon,
  LetterIcon,
  LetterOpenedIcon,
  LoaderIcon,
  RefreshCircleIcon,
  TrashBinTrashIcon,
} from "@solar-icons/react/linear";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

type StatusGmail = { connected: boolean; last_synced_at: string | null };

async function muatStatus(): Promise<StatusGmail> {
  const r = await fetch("/api/gmail/status");
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

const PESAN_GMAIL: Record<string, string> = {
  ok: "Gmail berhasil terhubung! Memulai sinkronisasi transaksi...",
  gagal: "Menghubungkan Gmail gagal. Coba lagi ya.",
  "tanpa-token":
    "Google tidak memberikan izin akses offline. Klik Putuskan (jika terhubung), lalu Hubungkan ulang.",
};

function KartuGmail() {
  const queryClient = useQueryClient();
  const hasil = useSearchParams().get("gmail");
  const [sinkron, setSinkron] = useState(false);
  const [hasilSync, setHasilSync] = useState<string | null>(null);
  const [putus, setPutus] = useState(false);
  const autoSyncRef = useRef(false);

  const { data, isPending } = useQuery({
    queryKey: ["gmail-status"],
    queryFn: muatStatus,
  });

  const sinkronkan = useCallback(async () => {
    setSinkron(true);
    setHasilSync(null);
    const r = await fetch("/api/gmail/sync", { method: "POST" });
    const j = await r.json().catch(() => null);
    setSinkron(false);
    if (!r.ok) {
      setHasilSync(j?.error ?? "Gagal menyinkronkan.");
      return;
    }
    setHasilSync(
      `Selesai: ${j.diperiksa} email diperiksa, ${j.disimpan} transaksi baru tersimpan.`
    );
    await queryClient.invalidateQueries({ queryKey: ["gmail-status"] });
    await queryClient.invalidateQueries({ queryKey: ["transactions"] });
  }, [queryClient]);

  useEffect(() => {
    if (hasil === "ok" && data?.connected && !autoSyncRef.current) {
      autoSyncRef.current = true;
      void sinkronkan();
    }
  }, [hasil, data?.connected, sinkronkan]);
  async function putuskan() {
    await fetch("/api/gmail/status", { method: "DELETE" });
    setPutus(false);
    setHasilSync(null);
    await queryClient.invalidateQueries({ queryKey: ["gmail-status"] });
  }

  function hubungkan() {
    // Navigasi penuh ke route handler OAuth (bukan halaman Next).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/api/gmail/connect";
  }

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-secondary-10">
          {data?.connected ? (
            <LetterOpenedIcon className="size-5 text-secondary-500 shrink-0" aria-hidden />
          ) : (
            <LetterIcon className="size-5 text-ink-muted shrink-0" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="h4 text-ink">Gmail</p>
          <p className="b3 text-ink-muted">
            Hana membaca notifikasi transaksi (hanya baca, tidak pernah mengirim).
          </p>
        </div>
        {isPending ? (
          <Skeleton className="h-6 w-20" />
        ) : (
          <Badge variant={data?.connected ? "success" : "neutral"}>
            {data?.connected ? "Terhubung" : "Belum terhubung"}
          </Badge>
        )}
      </div>

      {hasil && PESAN_GMAIL[hasil] && (
        <p
          role={hasil === "ok" ? "status" : "alert"}
          className="b3 mt-3 rounded-md bg-info-soft px-4 py-3 text-ink"
        >
          {PESAN_GMAIL[hasil]}
        </p>
      )}
      {hasilSync && (
        <p role="status" className="b3 mt-3 rounded-md bg-success-soft px-4 py-3 text-ink">
          {hasilSync}
        </p>
      )}

      {data?.last_synced_at && (
        <p className="b4 mt-3 text-ink-muted">
          Terakhir disinkronkan{" "}
          {new Date(data.last_synced_at).toLocaleString("id-ID", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {data?.connected ? (
          <>
            <Button size="sm" variant="soft" onClick={sinkronkan} loading={sinkron}>
              {sinkron ? (
                <LoaderIcon className="size-4 animate-spin shrink-0" aria-hidden />
              ) : (
                <RefreshCircleIcon className="size-4 shrink-0" aria-hidden />
              )}
              Sinkronkan sekarang
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPutus(true)}>
              Putuskan Gmail
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={hubungkan}>
            <LetterOpenedIcon className="size-4 shrink-0" aria-hidden />
            Hubungkan Gmail
          </Button>
        )}
      </div>

      <Modal
        open={putus}
        onClose={() => setPutus(false)}
        title="Putuskan Gmail?"
        footer={
          <>
            <Button variant="outline" onClick={() => setPutus(false)}>
              Batal
            </Button>
            <Button variant="danger" onClick={putuskan}>
              Putuskan
            </Button>
          </>
        }
      >
        Token akses akan dihapus. Data transaksi yang sudah tercatat tetap ada.
      </Modal>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="h2 text-ink">Pengaturan</p>
        <p className="b3 mt-1 text-ink-muted">Koneksi dan preferensi Hana.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <KartuGmail />
      </Suspense>
      <KartuData />
    </div>
  );
}

function KartuData() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [hapusBuka, setHapusBuka] = useState(false);
  const [ketik, setKetik] = useState("");
  const [menghapus, setMenghapus] = useState(false);

  async function ekspor() {
    const r = await fetch("/api/data");
    if (!r.ok) return;
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hana-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function hapusSemua() {
    if (ketik !== "HAPUS" || menghapus) return;
    setMenghapus(true);
    await fetch("/api/data", { method: "DELETE" });
    setMenghapus(false);
    setHapusBuka(false);
    setKetik("");
    await queryClient.invalidateQueries();
    router.push("/chat");
    router.refresh();
  }

  return (
    <Card>
      <p className="h4 text-ink">Datamu</p>
      <p className="b3 mt-1 text-ink-muted">
        Unduh seluruh data (obrolan, memory, jadwal, transaksi) atau hapus semuanya.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={ekspor}>
          <ExportIcon className="size-4 shrink-0" aria-hidden /> Ekspor data
        </Button>
        <Button size="sm" variant="danger" onClick={() => setHapusBuka(true)}>
          <TrashBinTrashIcon className="size-4 shrink-0" aria-hidden /> Hapus semua data
        </Button>
      </div>

      <Modal
        open={hapusBuka}
        onClose={() => {
          setHapusBuka(false);
          setKetik("");
        }}
        title="Hapus semua data?"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setHapusBuka(false);
                setKetik("");
              }}
            >
              Batal
            </Button>
            <Button variant="danger" onClick={hapusSemua} loading={menghapus} disabled={ketik !== "HAPUS"}>
              Ya, hapus semuanya
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p>
            Semua obrolan, memory, berkas, jadwal, transaksi, dan koneksi Gmail akan
            dihapus permanen. Tindakan ini tidak bisa dibatalkan.
          </p>
          <label className="b3 font-medium">
            Ketik HAPUS untuk melanjutkan
            <input
              value={ketik}
              onChange={(e) => setKetik(e.target.value)}
              placeholder="HAPUS"
              autoComplete="off"
              className="mt-1.5 h-11 w-full rounded-md border border-line bg-surface px-4 b2 text-ink outline-none placeholder:text-ink-muted focus:border-primary-500 focus:ring-[3px] focus:ring-primary-200"
            />
          </label>
        </div>
      </Modal>
    </Card>
  );
}

"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, MailCheck, MailX } from "lucide-react";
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
  ok: "Gmail berhasil terhubung! Sinkronisasi pertama akan berjalan otomatis.",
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

  const { data, isPending } = useQuery({
    queryKey: ["gmail-status"],
    queryFn: muatStatus,
  });

  async function sinkronkan() {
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
      `Selesai: ${j.diperiksa} email diperiksa, ${j.disimpan} transaksi baru.`
    );
    await queryClient.invalidateQueries({ queryKey: ["gmail-status"] });
    await queryClient.invalidateQueries({ queryKey: ["transactions"] });
  }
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
        <span className="flex size-10 items-center justify-center rounded-full bg-secondary-10">
          {data?.connected ? (
            <MailCheck className="size-5 text-secondary-500" aria-hidden />
          ) : (
            <MailX className="size-5 text-ink-muted" aria-hidden />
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
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : null}
              Sinkronkan sekarang
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPutus(true)}>
              Putuskan Gmail
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={hubungkan}>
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
      <Card variant="tinted-primary">
        <p className="h4 text-ink">Segera hadir</p>
        <p className="b3 mt-1 text-ink-muted">
          Persona Hana, ekspor data, dan hapus semua data akan diatur dari sini.
        </p>
      </Card>
    </div>
  );
}

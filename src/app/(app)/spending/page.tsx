"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { Transaction } from "@/lib/types";
import { formatRp, formatRpPenuh } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const fmtTanggalWib = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const tanggalWib = (iso: string) => fmtTanggalWib.format(new Date(iso));

async function muatTransaksi(): Promise<Transaction[]> {
  const dari = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  const r = await fetch(`/api/transactions?from=${dari}`);
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

function Stat({ label, nilai }: { label: string; nilai: number }) {
  return (
    <Card className="min-w-0 p-4">
      <p className="h4 tabular-nums break-words text-ink" title={formatRpPenuh(nilai)}>
        {formatRp(nilai)}
      </p>
      <p className="b4 mt-1 text-ink-muted">{label}</p>
    </Card>
  );
}

function JudulSeksi({ judul, meta }: { judul: string; meta?: string }) {
  return (
    <div className="mb-2 flex items-baseline gap-2">
      <p className="h4 text-ink">{judul}</p>
      {meta && <span className="b4 text-ink-muted">{meta}</span>}
    </div>
  );
}

export default function SpendingPage() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["transactions"],
    queryFn: muatTransaksi,
  });

  if (isPending) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-5">
        <p className="b3 text-ink">Gagal memuat pengeluaran. Coba muat ulang halaman ya.</p>
      </Card>
    );
  }

  const semua = (data ?? []).map((t) => ({ ...t, amount: Number(t.amount) }));
  if (semua.length === 0) {
    return (
      <EmptyState
        emoji="💸"
        title="Belum ada pengeluaran tercatat"
        description="Hubungkan Gmail di Pengaturan, lalu sinkronkan — Hana mencatat otomatis dari notifikasi transaksi."
        action={
          <Link href="/settings">
            <Button size="sm">Buka Pengaturan</Button>
          </Link>
        }
      />
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <IsiBerwaktu semua={semua} />
    </Suspense>
  );
}

function IsiBerwaktu({ semua }: { semua: (Transaction & { amount: number })[] }) {
  // Potret waktu sekali per mount agar render tetap murni.
  const [kini] = useState(() => Date.now());
  const hariIni = tanggalWib(new Date(kini).toISOString());
  const batas7 = kini - 7 * 864e5;
  const batas30 = kini - 30 * 864e5;
  const jumlahSejak = (batas: number) =>
    semua
      .filter((t) => Date.parse(t.occurred_at) >= batas)
      .reduce((s, t) => s + t.amount, 0);

  const perKategori = new Map<string, { total: number; count: number }>();
  for (const t of semua.filter((t) => Date.parse(t.occurred_at) >= batas30)) {
    const k = t.category ?? "lainnya";
    const ada = perKategori.get(k) ?? { total: 0, count: 0 };
    ada.total += t.amount;
    ada.count += 1;
    perKategori.set(k, ada);
  }
  const kategori = [...perKategori.entries()]
    .map(([nama, v]) => ({ nama, ...v }))
    .sort((a, b) => b.total - a.total);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="h2 text-ink">Pengeluaran</p>
        <p className="b3 mt-1 text-ink-muted">
          Tercatat otomatis dari Gmail. Tanya Hana juga bisa!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat
          label="Hari ini"
          nilai={semua
            .filter((t) => tanggalWib(t.occurred_at) === hariIni)
            .reduce((s, t) => s + t.amount, 0)}
        />
        <Stat label="7 hari terakhir" nilai={jumlahSejak(batas7)} />
        <Stat label="30 hari terakhir" nilai={jumlahSejak(batas30)} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section aria-label="Per kategori (30 hari)">
          <JudulSeksi judul="Per kategori" meta="30 hari" />
          <Card className="p-4">
            {kategori.length === 0 ? (
              <p className="b3 text-ink-muted">Belum ada data 30 hari terakhir.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {kategori.map((k) => (
                  <div key={k.nama} className="flex items-center gap-2">
                    <Badge variant="neutral" className="shrink-0">
                      {k.nama}
                    </Badge>
                    <span className="b4 shrink-0 text-ink-muted">{k.count}×</span>
                    <span className="min-w-2 flex-1" />
                    <span className="h5 shrink-0 tabular-nums text-ink" title={rupiah.format(k.total)}>
                      {formatRp(k.total)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        <section aria-label="Transaksi terbaru">
          <JudulSeksi judul="Terbaru" meta={`${Math.min(semua.length, 30)} transaksi`} />
          <div className="flex flex-col gap-3">
            {semua.slice(0, 30).map((t) => (
              <Card key={t.id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="h5 truncate text-ink">{t.merchant ?? t.source ?? "Transaksi"}</p>
                  <p className="b4 mt-0.5 text-ink-muted">
                    {new Date(t.occurred_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                {t.source && (
                  <Badge variant="secondary" className="hidden shrink-0 sm:inline-flex">
                    {t.source}
                  </Badge>
                )}
                <p className="h5 shrink-0 tabular-nums text-ink" title={rupiah.format(t.amount)}>
                  {formatRp(t.amount)}
                </p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

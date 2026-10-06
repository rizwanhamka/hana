"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { Transaction } from "@/lib/types";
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
    <Card className="p-4">
      <p className="h3 text-ink">{rupiah.format(nilai)}</p>
      <p className="b4 mt-1 text-ink-muted">{label}</p>
    </Card>
  );
}

export default function SpendingPage() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["transactions"],
    queryFn: muatTransaksi,
  });

  if (isPending) {
    return (
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-3">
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
  const jumlah = (batas: number | null) =>
    semua
      .filter((t) => (batas == null ? true : Date.parse(t.occurred_at) >= batas))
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
    <div className="flex flex-col gap-5">
      <div>
        <p className="h2 text-ink">Pengeluaran</p>
        <p className="b3 mt-1 text-ink-muted">
          Tercatat otomatis dari Gmail. Tanya Hana juga bisa!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Hari ini" nilai={semua.filter((t) => tanggalWib(t.occurred_at) === hariIni).reduce((s, t) => s + t.amount, 0)} />
        <Stat label="7 hari terakhir" nilai={jumlah(batas7)} />
        <Stat label="30 hari terakhir" nilai={jumlah(batas30)} />
      </div>

      <section aria-label="Per kategori (30 hari)">
        <p className="h4 mb-2 text-ink">Per kategori</p>
        <Card className="p-4">
          {kategori.length === 0 ? (
            <p className="b3 text-ink-muted">Belum ada data 30 hari terakhir.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {kategori.map((k) => (
                <div key={k.nama} className="flex items-center gap-2">
                  <Badge variant="neutral">{k.nama}</Badge>
                  <span className="b4 text-ink-muted">{k.count}×</span>
                  <span className="flex-1" />
                  <span className="h5 text-ink">{rupiah.format(k.total)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      <section aria-label="Transaksi terbaru">
        <p className="h4 mb-2 text-ink">Terbaru</p>
        <div className="flex flex-col gap-2">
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
              {t.source && <Badge variant="secondary">{t.source}</Badge>}
              <p className="h5 text-ink">{rupiah.format(t.amount)}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

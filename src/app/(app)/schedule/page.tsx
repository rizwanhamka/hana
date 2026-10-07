"use client";

import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Schedule } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

async function muatJadwal(): Promise<Schedule[]> {
  const r = await fetch("/api/schedules");
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

function jam(mulai: string | null, selesai: string | null) {
  if (!mulai) return "—";
  return selesai ? `${mulai.slice(0, 5)}–${selesai.slice(0, 5)}` : mulai.slice(0, 5);
}

function JudulSeksi({ judul, meta }: { judul: string; meta?: string }) {
  return (
    <div className="mb-2 flex items-baseline gap-2">
      <p className="h4 text-ink">{judul}</p>
      {meta && <span className="b4 text-ink-muted">{meta}</span>}
    </div>
  );
}

function KartuJadwal({ s, tampilTanggal }: { s: Schedule; tampilTanggal?: boolean }) {
  const tempat = [s.room, s.lecturer].filter(Boolean).join(" · ");
  return (
    <div className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2.5">
      <p className="h5 w-24 shrink-0 tabular-nums text-primary-600">
        {jam(s.start_time, s.end_time)}
      </p>
      <div className="min-w-0 flex-1">
        <p className="h4 truncate text-ink">{s.title}</p>
        {tempat && <p className="b3 truncate text-ink-muted">{tempat}</p>}
      </div>
      {tampilTanggal && s.event_date && (
        <Badge variant="warning" className="shrink-0">
          {new Date(`${s.event_date}T00:00:00`).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
          })}
        </Badge>
      )}
    </div>
  );
}

export default function SchedulePage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="h2 text-ink">Jadwal</p>
        <p className="b3 mt-1 text-ink-muted">
          Jadwal kuliah mingguan dan ujian terdekatmu. Tanya Hana juga bisa!
        </p>
      </div>
      <Suspense
        fallback={
          <div className="flex flex-col gap-3" aria-hidden>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        }
      >
        <JadwalIsi />
      </Suspense>
    </div>
  );
}

function JadwalIsi() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["schedules"],
    queryFn: muatJadwal,
  });

  if (isPending) {
    return (
      <div className="flex flex-col gap-3" aria-hidden>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-5">
        <p className="b3 text-ink">Gagal memuat jadwal. Coba muat ulang halaman ya.</p>
      </Card>
    );
  }

  const semua = data ?? [];
  if (semua.length === 0) {
    return (
      <EmptyState
        emoji="🗓️"
        title="Jadwal masih kosong"
        description="Unggah berkas jadwal di halaman Berkas, lalu simpan hasil bacaannya."
      />
    );
  }

  const kuliah = semua
    .filter((s) => s.type === "kuliah")
    .sort((a, b) => (a.day_of_week ?? 8) - (b.day_of_week ?? 8));
  const hariIni = new Date().toISOString().slice(0, 10);
  const ujian = semua
    .filter((s) => s.type === "ujian" && (s.event_date ?? "") >= hariIni)
    .sort((a, b) => (a.event_date ?? "").localeCompare(b.event_date ?? ""));
  const lainnya = semua.filter((s) => s.type !== "kuliah" && s.type !== "ujian");

  const hariAda = HARI.map((h, i) => ({
    nama: h,
    isi: kuliah.filter((s) => s.day_of_week === i + 1),
  })).filter((h) => h.isi.length > 0);

  return (
    <>
      <section aria-label="Jadwal kuliah mingguan">
        <JudulSeksi
          judul="Kuliah mingguan"
          meta={kuliah.length > 0 ? `${kuliah.length} sesi` : undefined}
        />
        {hariAda.length === 0 ? (
          <Card className="p-4">
            <p className="b3 text-ink-muted">Belum ada jadwal kuliah rutin.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
            {hariAda.map((h) => (
              <Card key={h.nama} className="p-4">
                <p className="h5 mb-2 text-ink">{h.nama}</p>
                <div className="flex flex-col gap-2">
                  {h.isi.map((s) => (
                    <KartuJadwal key={s.id} s={s} />
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className={lainnya.length > 0 ? "grid items-start gap-4 lg:grid-cols-2" : "flex flex-col"}>
      <section aria-label="Ujian terdekat">
        <JudulSeksi
          judul="Ujian terdekat"
          meta={ujian.length > 0 ? `${ujian.length} ujian` : undefined}
        />
        {ujian.length === 0 ? (
          <Card className="p-4">
            <p className="b3 text-ink-muted">Tidak ada ujian terjadwal. Aman! 🌸</p>
          </Card>
        ) : (
          <Card className="p-4">
            <div className="flex flex-col gap-2">
              {ujian.map((s) => (
                <KartuJadwal key={s.id} s={s} tampilTanggal />
              ))}
            </div>
          </Card>
        )}
      </section>

      {lainnya.length > 0 && (
        <section aria-label="Agenda lain">
          <JudulSeksi judul="Lainnya" meta={`${lainnya.length} agenda`} />
          <Card className="p-4">
            <div className="flex flex-col gap-2">
              {lainnya.map((s) => (
                <KartuJadwal key={s.id} s={s} tampilTanggal />
              ))}
            </div>
          </Card>
        </section>
      )}
      </div>
    </>
  );
}

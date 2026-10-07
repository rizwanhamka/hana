"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AddIcon,
  CloseIcon,
  CloudUploadIcon,
  FileTextIcon,
  GalleryIcon,
  LoaderIcon,
  ScannerIcon,
  TrashBinTrashIcon,
} from "@solar-icons/react/linear";
import type { JadwalBaris } from "@/lib/hana/schedule";
import type { HanaDocument } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

const LABEL_KAT: Record<string, string> = {
  jadwal_kuliah: "Jadwal kuliah",
  jadwal_ujian: "Jadwal ujian",
  tugas: "Tugas",
  lainnya: "Lainnya",
};

const STATUS_BADGE: Record<HanaDocument["status"], { variant: "neutral" | "info" | "success" | "danger"; label: string }> = {
  uploaded: { variant: "neutral", label: "Diunggah" },
  extracting: { variant: "info", label: "Mengekstrak…" },
  extracted: { variant: "success", label: "Terekstrak" },
  failed: { variant: "danger", label: "Gagal" },
};

const TIPE_OK = ["application/pdf", "image/jpeg", "image/png"];
const BATAS_BYTE = 10 * 1024 * 1024;

const inputKecil =
  "h-10 w-full rounded-md border border-line bg-surface px-3 b3 text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-primary-500 focus:ring-[3px] focus:ring-primary-200";

function formatUkuran(b: number | null) {
  if (b == null) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

async function muatDokumen(): Promise<HanaDocument[]> {
  const r = await fetch("/api/files");
  if (!r.ok) throw new Error("gagal");
  return r.json();
}

const BARIS_KOSONG: JadwalBaris = {
  type: "kuliah",
  title: "",
  day_of_week: null,
  event_date: null,
  start_time: null,
  end_time: null,
  room: null,
  lecturer: null,
  notes: null,
};

export default function FilesPage() {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [katUpload, setKatUpload] = useState("jadwal_kuliah");
  const [seret, setSeret] = useState(false);
  const [mengunggah, setMengunggah] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const [hapusId, setHapusId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    docId: string;
    docName: string;
    rows: JadwalBaris[];
  } | null>(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["documents"],
    queryFn: muatDokumen,
  });

  async function segarkan() {
    await queryClient.invalidateQueries({ queryKey: ["documents"] });
  }

  async function unggah(f: File | undefined) {
    if (!f || mengunggah) return;
    setGalat(null);
    setInfo(null);
    if (!TIPE_OK.includes(f.type)) {
      setGalat("Format berkas harus PDF, JPG, atau PNG.");
      return;
    }
    if (f.size > BATAS_BYTE || f.size === 0) {
      setGalat("Ukuran berkas maksimal 10 MB.");
      return;
    }
    setMengunggah(true);
    const fd = new FormData();
    fd.append("file", f);
    fd.append("category", katUpload);
    const r = await fetch("/api/files", { method: "POST", body: fd });
    if (!r.ok) {
      const j = await r.json().catch(() => null);
      setGalat(j?.error ?? "Gagal mengunggah berkas.");
    } else {
      setInfo(`“${f.name}” terunggah. Klik Ekstrak untuk membaca jadwalnya.`);
      await segarkan();
    }
    setMengunggah(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function ekstrak(doc: HanaDocument) {
    setGalat(null);
    setInfo(null);
    setExtractingId(doc.id);
    const r = await fetch("/api/files/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: doc.id }),
    });
    const j = await r.json().catch(() => null);
    setExtractingId(null);
    await segarkan();
    if (!r.ok) {
      setGalat(j?.error ?? "Gagal mengekstrak jadwal.");
      return;
    }
    if (!j?.schedules?.length) {
      setGalat("Tidak ada jadwal yang terbaca dari berkas ini.");
      return;
    }
    setPreview({ docId: doc.id, docName: doc.name, rows: j.schedules });
  }

  function ubahBaris(idx: number, kunci: keyof JadwalBaris, nilai: string | number | null) {
    if (!preview) return;
    setPreview({
      ...preview,
      rows: preview.rows.map((rw, i) => (i === idx ? { ...rw, [kunci]: nilai } : rw)),
    });
  }

  async function simpanJadwal() {
    if (!preview) return;
    const rows = preview.rows.filter((rw) => rw.title.trim());
    if (rows.length === 0) {
      setGalat("Isi dulu judul jadwalnya ya.");
      return;
    }
    const r = await fetch("/api/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: preview.docId, schedules: rows }),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) {
      setGalat(j?.error ?? "Gagal menyimpan jadwal.");
      return;
    }
    setPreview(null);
    setInfo(`${j.count} jadwal tersimpan. Hana sudah bisa menjawab dari jadwal ini. 🌸`);
    await queryClient.invalidateQueries({ queryKey: ["schedules"] });
  }

  async function hapus() {
    if (!hapusId) return;
    await fetch(`/api/files/${hapusId}`, { method: "DELETE" });
    setHapusId(null);
    await segarkan();
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="h2 text-ink">Berkas</p>
        <p className="b3 mt-1 text-ink-muted">
          Unggah jadwal kuliah atau ujian (PDF/JPG/PNG, maks 10 MB). Hana akan membacakannya
          untukmu.
        </p>
      </div>

      <Card
        className={cn(
          "cursor-pointer border-2 border-dashed border-primary-200 text-center transition-colors",
          seret && "border-primary-500 bg-surface-alt"
        )}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setSeret(true);
        }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSeret(false);
          unggah(e.dataTransfer.files?.[0]);
        }}
        role="button"
        tabIndex={0}
        aria-label="Unggah berkas jadwal"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="hidden"
          aria-hidden
          tabIndex={-1}
          onChange={(e) => unggah(e.target.files?.[0])}
        />
        {mengunggah ? (
          <span className="flex items-center justify-center gap-2 b2 text-ink py-2">
            <LoaderIcon className="size-5 animate-spin text-primary-500 shrink-0" aria-hidden />
            Mengunggah…
          </span>
        ) : (
          <div className="flex flex-col items-center py-2">
            <CloudUploadIcon className="size-8 text-primary-400 mb-2" aria-hidden />
            <p className="h4 text-ink">Tarik berkas ke sini, atau klik untuk memilih</p>
            <p className="b3 mt-1 text-ink-muted">PDF, JPG, PNG · maks 10 MB</p>
          </div>
        )}
      </Card>

      <div className="flex items-center gap-2">
        <label htmlFor="kat-upload" className="b3 font-medium text-ink">
          Kategori:
        </label>
        <select
          id="kat-upload"
          value={katUpload}
          onChange={(e) => setKatUpload(e.target.value)}
          className={cn(inputKecil, "h-10 w-auto")}
        >
          {Object.entries(LABEL_KAT).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {galat && (
        <p role="alert" className="b3 rounded-md bg-danger-soft px-4 py-3 text-ink">
          {galat}
        </p>
      )}
      {info && (
        <p role="status" className="b3 rounded-md bg-success-soft px-4 py-3 text-ink">
          {info}
        </p>
      )}

      {isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : isError ? (
        <Card className="p-5">
          <p className="b3 text-ink">Gagal memuat berkas. Coba muat ulang halaman ya.</p>
        </Card>
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          emoji="📄"
          title="Belum ada berkas"
          description="Unggah jadwal kuliah atau ujianmu lewat kartu di atas."
        />
      ) : (
        (data ?? []).map((d) => {
          const st = STATUS_BADGE[d.status];
          const Ikon = d.mime_type === "application/pdf" ? FileTextIcon : GalleryIcon;
          const sibuk = extractingId === d.id;
          return (
            <Card key={d.id} className="flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary-10">
                <Ikon className="size-5 text-secondary-500" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="h5 truncate text-ink">{d.name}</p>
                <p className="b4 mt-0.5 text-ink-muted">
                  {LABEL_KAT[d.category] ?? d.category} · {formatUkuran(d.size_bytes)} ·{" "}
                  {new Date(d.created_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                  })}
                </p>
              </div>
              <Badge variant={st.variant} className="hidden shrink-0 sm:inline-flex">{st.label}</Badge>
              {d.status === "extracted" ? (
                <Button size="sm" variant="outline" onClick={() => ekstrak(d)} loading={sibuk}>
                  <ScannerIcon className="size-4 shrink-0" aria-hidden /> Ekstrak ulang
                </Button>
              ) : (d.status === "uploaded" || d.status === "failed") ? (
                <Button size="sm" variant="soft" onClick={() => ekstrak(d)} loading={sibuk}>
                  <ScannerIcon className="size-4 shrink-0" aria-hidden /> Ekstrak
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setHapusId(d.id)}
                aria-label={`Hapus ${d.name}`}
                className="size-8 rounded-lg text-ink-muted hover:text-danger"
              >
                <TrashBinTrashIcon className="size-4 shrink-0" aria-hidden />
              </Button>
            </Card>
          );
        })
      )}

      {preview && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="h4 text-ink">Periksa hasil bacaan</p>
              <p className="b3 mt-1 text-ink-muted">
                {preview.docName} — {preview.rows.length} jadwal terdeteksi. Koreksi dulu sebelum
                disimpan agar Hana menjawab dengan akurat.
              </p>
            </div>
            <Badge variant="info">
              {preview.rows.filter((r) => r.end_time).length}/{preview.rows.length} jam selesai terisi
            </Badge>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {preview.rows.map((rw, i) => (
              <div key={i} className="rounded-md border border-line bg-surface p-3.5 shadow-xs">
                <div className="mb-2 flex items-center justify-between gap-2 border-b border-line pb-2">
                  <span className="b4 font-medium text-ink-muted">
                    Baris #{i + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setPreview({
                        ...preview,
                        rows: preview.rows.filter((_, j) => j !== i),
                      })
                    }
                    aria-label={`Buang baris ${i + 1}`}
                    className="size-8 rounded-lg text-ink-muted hover:text-danger-500"
                  >
                    <CloseIcon className="size-4 shrink-0" aria-hidden />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="col-span-2">
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Nama mata kuliah / acara
                    </label>
                    <input
                      aria-label={`Judul baris ${i + 1}`}
                      placeholder="Nama mata kuliah / acara"
                      value={rw.title}
                      onChange={(e) => ubahBaris(i, "title", e.target.value)}
                      className={inputKecil}
                    />
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Tipe
                    </label>
                    <select
                      aria-label={`Tipe baris ${i + 1}`}
                      value={rw.type}
                      onChange={(e) => ubahBaris(i, "type", e.target.value)}
                      className={inputKecil}
                    >
                      <option value="kuliah">Kuliah</option>
                      <option value="ujian">Ujian</option>
                      <option value="lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Hari rutin
                    </label>
                    <select
                      aria-label={`Hari baris ${i + 1}`}
                      value={rw.day_of_week ?? ""}
                      onChange={(e) =>
                        ubahBaris(i, "day_of_week", e.target.value ? Number(e.target.value) : null)
                      }
                      className={inputKecil}
                    >
                      <option value="">Hari —</option>
                      {HARI.map((h, hIdx) => (
                        <option key={h} value={hIdx + 1}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Tanggal (Ujian/Event)
                    </label>
                    <input
                      type="date"
                      aria-label={`Tanggal baris ${i + 1}`}
                      value={rw.event_date ?? ""}
                      onChange={(e) => ubahBaris(i, "event_date", e.target.value || null)}
                      className={inputKecil}
                    />
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Jam Mulai
                    </label>
                    <input
                      type="time"
                      aria-label={`Mulai baris ${i + 1}`}
                      value={rw.start_time ?? ""}
                      onChange={(e) => ubahBaris(i, "start_time", e.target.value || null)}
                      className={inputKecil}
                    />
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Jam Selesai
                    </label>
                    <input
                      type="time"
                      aria-label={`Selesai baris ${i + 1}`}
                      value={rw.end_time ?? ""}
                      onChange={(e) => ubahBaris(i, "end_time", e.target.value || null)}
                      className={inputKecil}
                    />
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Ruangan
                    </label>
                    <input
                      aria-label={`Ruang baris ${i + 1}`}
                      placeholder="Ruang / Lab"
                      value={rw.room ?? ""}
                      onChange={(e) => ubahBaris(i, "room", e.target.value || null)}
                      className={inputKecil}
                    />
                  </div>
                  <div>
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Dosen pengampu
                    </label>
                    <input
                      aria-label={`Dosen baris ${i + 1}`}
                      placeholder="Nama dosen"
                      value={rw.lecturer ?? ""}
                      onChange={(e) => ubahBaris(i, "lecturer", e.target.value || null)}
                      className={inputKecil}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <label className="b4 mb-1 block font-medium text-ink-muted">
                      Catatan (kode matkul, SKS, dll)
                    </label>
                    <input
                      aria-label={`Catatan baris ${i + 1}`}
                      placeholder="Catatan tambahan"
                      value={rw.notes ?? ""}
                      onChange={(e) => ubahBaris(i, "notes", e.target.value || null)}
                      className={inputKecil}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreview({ ...preview, rows: [...preview.rows, { ...BARIS_KOSONG }] })}
            >
              <AddIcon className="size-4 shrink-0" aria-hidden /> Tambah baris
            </Button>
            <span className="flex-1" />
            <Button variant="outline" size="sm" onClick={() => setPreview(null)}>
              Tutup
            </Button>
            <Button size="sm" onClick={simpanJadwal}>
              Simpan jadwal
            </Button>
          </div>
        </Card>
      )}

      <Modal
        open={hapusId !== null}
        onClose={() => setHapusId(null)}
        title="Hapus berkas?"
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
        Berkas dan jadwal yang tersimpan dari berkas ini akan ikut terhapus.
      </Modal>
    </div>
  );
}

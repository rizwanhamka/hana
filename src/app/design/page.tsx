"use client";

import { useState } from "react";
import { notFound } from "next/navigation";
import { Archive, MessageCircleHeart, Plus, Search, Send } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Toast } from "@/components/ui/toast";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <p className="h4 text-ink">{title}</p>
      </CardHeader>
      <CardBody className="flex flex-col gap-4">
        {description && <p className="b3 text-ink-muted">{description}</p>}
        {children}
      </CardBody>
    </Card>
  );
}

const primaryScale = [
  ["primary-10", "bg-primary-10"],
  ["primary-100", "bg-primary-100"],
  ["primary-200", "bg-primary-200"],
  ["primary-300", "bg-primary-300"],
  ["primary-400", "bg-primary-400"],
  ["primary-500", "bg-primary-500"],
  ["primary-600", "bg-primary-600"],
  ["primary-700", "bg-primary-700"],
] as const;

const secondaryScale = [
  ["secondary-10", "bg-secondary-10"],
  ["secondary-100", "bg-secondary-100"],
  ["secondary-200", "bg-secondary-200"],
  ["secondary-300", "bg-secondary-300"],
  ["secondary-400", "bg-secondary-400"],
  ["secondary-500", "bg-secondary-500"],
  ["secondary-600", "bg-secondary-600"],
  ["secondary-700", "bg-secondary-700"],
] as const;

export default function DesignPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [showToast, setShowToast] = useState(true);

  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <div>
        <p className="h1 text-ink">Design System Hana 🌸</p>
        <p className="b2 mt-1 text-ink-muted">
          Showcase token & komponen. Halaman ini hanya ada di development.
        </p>
      </div>

      <Section title="Tipografi">
        <p className="h1">H1 — Judul halaman utama</p>
        <p className="h2">H2 — Judul section</p>
        <p className="h3">H3 — Judul kartu besar</p>
        <p className="h4">H4 — Judul kartu</p>
        <p className="h5">H5 — Sub-judul</p>
        <p className="b1">B1 — Body besar, intro</p>
        <p className="b2">B2 — Body default, pesan chat</p>
        <p className="b3">B3 — Body kecil, deskripsi</p>
        <p className="b4">B4 — Caption, metadata</p>
        <p className="b5 uppercase">B5 — Label mini</p>
      </Section>

      <Section title="Warna">
        <p className="h5">Primary</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {primaryScale.map(([name, bg]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <span className={`${bg} h-12 w-full rounded-md border border-line`} />
              <span className="b5 text-ink-muted">{name}</span>
            </div>
          ))}
        </div>
        <p className="h5">Secondary</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {secondaryScale.map(([name, bg]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <span className={`${bg} h-12 w-full rounded-md border border-line`} />
              <span className="b5 text-ink-muted">{name}</span>
            </div>
          ))}
        </div>
        <p className="h5">Semantik & netral</p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="success">Berhasil</Badge>
          <Badge variant="info">Info</Badge>
          <Badge variant="warning">Peringatan</Badge>
          <Badge variant="danger">Gagal</Badge>
          <Badge variant="primary">Primary</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="neutral">Netral</Badge>
        </div>
      </Section>

      <Section title="Button" description="Satu tombol primary yang dominan per area.">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Kirim</Button>
          <Button variant="secondary">Simpan draf</Button>
          <Button variant="soft">Lihat arsip</Button>
          <Button variant="outline">Batal</Button>
          <Button variant="ghost">Lewati</Button>
          <Button variant="danger">Hapus</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Kecil</Button>
          <Button size="md">Sedang</Button>
          <Button size="lg">Besar</Button>
          <Button size="icon" aria-label="Kirim pesan">
            <Send className="size-4" aria-hidden />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button loading>Menyimpan…</Button>
          <Button disabled>Nonaktif</Button>
          <Button variant="outline" disabled>
            Nonaktif
          </Button>
        </div>
      </Section>

      <Section title="Card">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card variant="interactive">
            <CardHeader>
              <p className="h4">Interaktif</p>
              <Badge variant="primary">Baru</Badge>
            </CardHeader>
            <CardBody>
              <p className="b3 text-ink-muted">Arahkan kursor untuk efek naik.</p>
            </CardBody>
            <CardFooter>
              <Button size="sm">Lihat</Button>
            </CardFooter>
          </Card>
          <Card variant="tinted-primary">
            <p className="h4">Tinted primary</p>
            <p className="b3 mt-1 text-ink-muted">Untuk sorotan lembut.</p>
          </Card>
          <Card variant="tinted-secondary">
            <p className="h4">Tinted secondary</p>
            <p className="b3 mt-1 text-ink-muted">Untuk info sekunder.</p>
          </Card>
          <Card>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-success-soft">
                <MessageCircleHeart className="size-5 text-success" aria-hidden />
              </span>
              <div>
                <p className="h3">12</p>
                <p className="b4 text-ink-muted">Obrolan minggu ini</p>
              </div>
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Input & Textarea">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nama panggilan" placeholder="cth. Dinda" hint="Hana akan memanggilmu dengan nama ini." />
          <Input
            label="Email"
            type="email"
            placeholder="kamu@contoh.id"
            error="Alamat email tidak valid. Coba periksa lagi ya."
          />
          <Input label="Nonaktif" placeholder="Tidak bisa diisi" disabled />
          <Textarea label="Catatan" placeholder="Tulis sesuatu…" hint="Maks 500 karakter." />
        </div>
      </Section>

      <Section title="Avatar, Skeleton & Empty state">
        <div className="flex items-center gap-3">
          <Avatar name="Hana" />
          <Avatar name="Dinda Prameswari" />
          <Avatar />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-20 w-full" />
        </div>
        <EmptyState
          title="Belum ada obrolan"
          description="Yuk, mulai ngobrol sama Hana! 🌸"
          action={
            <Button size="sm">
              <Plus className="size-4" aria-hidden /> Obrolan baru
            </Button>
          }
        />
      </Section>

      <Section title="Toast">
        <div className="flex flex-col gap-2">
          {showToast && (
            <Toast
              variant="success"
              title="Berhasil disimpan"
              description="Memory baru sudah masuk ke halaman Memory."
              onClose={() => setShowToast(false)}
            />
          )}
          <Toast variant="info" title="Gmail terhubung" description="Sinkronisasi berikutnya 15 menit lagi." />
          <Toast variant="warning" title="Kuota hampir habis" description="Sisa 10 pesan hari ini." />
          <Toast variant="danger" title="Gagal mengunggah" description="Ukuran berkas melebihi 10 MB." />
        </div>
      </Section>

      <Section title="Modal">
        <div>
          <Button variant="outline" onClick={() => setModalOpen(true)}>
            Buka modal
          </Button>
          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Arsipkan obrolan?"
            footer={
              <>
                <Button variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button onClick={() => setModalOpen(false)}>Arsipkan</Button>
              </>
            }
          >
            Obrolan akan dipindah ke Arsip dan tidak muncul di daftar aktif. Kamu bisa
            memulihkannya kapan saja.
          </Modal>
        </div>
      </Section>

      <Section title="Contoh pola: daftar obrolan & pencarian">
        <Input
          type="search"
          placeholder="Cari obrolan…"
          aria-label="Cari obrolan"
        />
        <div className="flex flex-col gap-2">
          <Card variant="interactive" className="flex items-center gap-3 p-4">
            <Search className="size-4 text-ink-muted" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="h5 truncate">Rencana belajar UAS</p>
              <p className="b4 text-ink-muted">Terakhir dibuka 2 jam lalu</p>
            </div>
            <Badge variant="secondary">12 pesan</Badge>
          </Card>
          <Card className="flex items-center gap-3 border-primary-200 bg-primary-10 p-4">
            <Archive className="size-4 text-primary-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="h5 truncate">Item aktif contoh</p>
              <p className="b4 text-ink-muted">Status aktif di sidebar</p>
            </div>
          </Card>
        </div>
      </Section>
    </main>
  );
}

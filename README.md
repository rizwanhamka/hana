# 🌸 Hana — Asisten Pribadi

Chatbot asisten pribadi single-user. Next.js 16 + Tailwind v4 + Supabase + Gemini.

## Setup lokal

```bash
npm install
cp .env.example .env.local   # lalu isi (lihat checklist di bawah)
npm run dev                  # buka http://localhost:3000
```

Halaman `/design` (showcase komponen) hanya aktif di development dan butuh login.

## Yang harus disiapkan manual (Supabase + Gemini)

1. **Buat project** di [supabase.com](https://supabase.com) (region terdekat,
   mis. Singapore).
2. **SQL Editor** → jalankan `supabase/migrations/0001_init.sql`
   (tabel, indeks, trigger, RLS, bucket `hana-files` + policy).
3. **Authentication → Sign In / Providers → Email**: aktifkan, lalu **matikan
   "Allow new users to sign up"**.
4. **Authentication → Users → Add user**: buat satu akun (email + password kuat,
   centang auto-confirm).
5. **Project Settings → API**: salin `Project URL`, `anon key`,
   dan `service_role key` ke `.env.local`.
6. **Gemini**: buat key di [Google AI Studio](https://aistudio.google.com) →
   isi `GEMINI_API_KEY` (belum dipakai sampai Fase 1).
7. Isi juga `GEMINI_MODEL` (mis. `gemini-3.5-flash`).

## Perintah

```bash
npm run lint       # wajib bersih
npx tsc --noEmit   # wajib bersih
npm run build      # wajib bersih
```

## Catatan fitur

- **PWA**: manifest + ikon + service worker minimal (passthrough, tanpa cache
  offline). Install: buka di Chrome Android/desktop → "Install Hana".
- **Ekspor data**: Pengaturan → Ekspor data (unduh JSON).
- **Hapus semua data**: Pengaturan → Hapus semua data (ketik `HAPUS` untuk
  konfirmasi). Menghapus obrolan, memory, berkas + file Storage, jadwal,
  transaksi, dan koneksi Gmail.
- **Dark mode**: sengaja tidak dibuat (opsional di PRD).

Detail arsitektur & roadmap: `docs/HANA-PRD.md`.

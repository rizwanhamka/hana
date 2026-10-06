# CLAUDE.md — Aturan Proyek Hana

Ringkasan: **Hana** adalah chatbot asisten pribadi single-user (satu pemilik).
Sumber kebenaran fitur & arsitektur: `docs/HANA-PRD.md`.
Sumber kebenaran UI: `docs/hana-design-system.md` (+ skill `hana-design-system`).
Jika instruksi chat konflik dengan kedua dokumen itu, ikuti dokumen dan beri tahu pemilik.

## Stack

Next.js 16 (App Router, TypeScript, `src/`) · React 19 · Tailwind CSS v4 ·
Supabase (Auth + Postgres + Storage via `@supabase/ssr`) ·
Gemini via `@google/genai` (server-side saja) · Zod · TanStack Query ·
lucide-react · shadcn/ui sebagai basis (di-restyle token Hana) · Deploy Vercel.

## Perintah

```bash
npm run dev          # development
npm run lint         # ESLint (wajib bersih)
npx tsc --noEmit     # typecheck (wajib bersih)
npm run build        # production build (wajib bersih)
```

## Aturan penting

1. Semua UI wajib mengikuti hana-design-system: hanya token (`bg-primary-500`,
   `.h4`, `.b3`, `rounded-lg`, `shadow-card`), TANPA hex / ukuran font / radius
   mentah. Bahasa UI Indonesia, font hanya Plus Jakarta Sans.
2. Secret (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dsb.) hanya di server:
   tanpa prefix `NEXT_PUBLIC`, tanpa `console.log`, tanpa commit. Gunakan
   placeholder di `.env.example`; `.env.local` tidak pernah di-commit.
3. Semua tabel Supabase memakai RLS; file Storage di `hana-files/{user_id}/…`.
   Klien admin (`src/lib/supabase/admin.ts`, ada `import "server-only"`)
   tidak boleh diimpor dari Client Component.
4. Validasi semua input dengan Zod (form + API route).
5. Auth: `src/proxy.ts` me-refresh sesi; semua rute selain `/login` butuh sesi
   (`/api/*` → 401, kecuali `/api/cron/*` yang memakai `CRON_SECRET`).
   Tidak ada halaman signup.
6. Jangan mengandalkan ingatan untuk API yang sering berubah (Next.js, Supabase
   SSR, `@google/genai`): cek versi terpasang & `node_modules/next/dist/docs/`
   atau dokumentasi terbaru.

## Struktur folder (ringkas)

```
src/app/(auth)/login      src/app/(app)/{chat,archive,memory,files,schedule,spending,settings}
src/app/api/{chat,files,gmail,cron}   src/app/design (dev saja)
src/components/ui|chat|memory|files|spending
src/lib/{supabase,hana,gmail}   src/proxy.ts
supabase/migrations   docs   .claude/skills
```

## Alur kerja

1. Baca `docs/HANA-PRD.md` sebelum mengerjakan fitur baru.
2. Kerjakan per fase roadmap PRD §13; jangan loncat fase.
3. Tampilkan rencana singkat (langkah + file) lalu kerjakan tanpa menunggu
   persetujuan, kecuali ada keputusan besar.
4. Setelah tiap langkah besar: `npm run lint`, `npx tsc --noEmit`,
   `npm run build`; perbaiki error sebelum lanjut.
5. Commit kecil per langkah dengan Conventional Commits (`feat:`, `chore:`, `docs:`).

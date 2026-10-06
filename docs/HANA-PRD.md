# 🌸 Hana — Personal AI Assistant

**PRD + Design System + Setup Guide** · Versi 1.0 · Oktober 2026

---

## 1. Ringkasan

**Hana** adalah chatbot asisten pribadi (single-user) yang hanya bisa diakses oleh pemiliknya. Hana punya kepribadian khusus (dibentuk dari prompt di Google AI Studio), mengingat hal-hal penting, mengerti jadwal kuliah/ujian dari berkas yang di-upload, dan otomatis mencatat pengeluaran dari email Gmail (notifikasi QRIS, e-wallet, bank).

### Tujuan
1. Ngobrol dengan Hana kapan saja dengan kepribadian yang konsisten.
2. Hana "kenal" kamu lewat **memory** jangka panjang.
3. Hana tahu jadwal kuliah/ujian kamu tanpa input manual.
4. Pengeluaran tercatat otomatis dari Gmail.
5. Aman: hanya kamu yang bisa masuk, semua data privat.

### Non-goals (v1)
- Multi-user / registrasi publik.
- Fine-tuning model sungguhan (lihat catatan di §6).
- Aplikasi mobile native (cukup PWA).

---

## 2. Fitur & Requirement

| # | Fitur | Prioritas | Ringkasan |
|---|-------|-----------|-----------|
| F1 | Autentikasi | P0 | Login email + password, signup dimatikan. Hanya 1 akun. |
| F2 | Chat | P0 | Streaming, Markdown, multi-percakapan, auto-judul. |
| F3 | Arsip chat | P0 | Arsipkan / pulihkan / hapus / cari percakapan. |
| F4 | Memory | P1 | Hana menyimpan fakta penting; bisa dilihat, diedit, dihapus. |
| F5 | Upload berkas | P1 | Jadwal kuliah, jadwal ujian, dll. → diekstrak jadi data terstruktur. |
| F6 | Integrasi Gmail | P2 | Sinkronisasi berkala, parsing transaksi QRIS/e-wallet. |
| F7 | Dashboard pengeluaran | P2 | Ringkasan per hari/minggu/bulan, kategori. |
| F8 | Persona Hana | P0 | System prompt + contoh percakapan dari AI Studio. |

### User stories (inti)
- *Sebagai pemilik*, aku login dengan password agar orang lain tidak bisa membuka Hana.
- *Sebagai pemilik*, aku bertanya "besok kuliah apa aja?" dan Hana menjawab dari jadwal yang kuupload.
- *Sebagai pemilik*, aku bilang "ingat ya, dosen PBO suka kuis dadakan" dan Hana menyimpannya.
- *Sebagai pemilik*, aku bertanya "bulan ini jajan berapa?" dan Hana menjawab dari data Gmail.
- *Sebagai pemilik*, aku mengarsipkan chat lama supaya sidebar rapi tapi tidak hilang.

### Acceptance criteria utama
- **F1**: Tanpa sesi valid, semua halaman & API redirect/401. Signup publik nonaktif.
- **F2**: Token pertama muncul < 2 detik; respons di-stream; riwayat tersimpan.
- **F3**: Chat terarsip tidak muncul di daftar aktif, tetap bisa dicari & dipulihkan.
- **F4**: Memory baru muncul di halaman Memory; bisa dinonaktifkan; dipakai di chat berikutnya.
- **F5**: PDF/gambar ≤ 10 MB terupload, diekstrak, hasil bisa dikoreksi manual sebelum disimpan.
- **F6**: Transaksi duplikat tidak pernah tersimpan dua kali (unik per `gmail_message_id`).

---

## 3. Arsitektur

```
 Browser (Next.js App Router, PWA)
        │
        ▼
 Next.js Route Handlers (server)  ──►  Gemini API (@google/genai)
        │                                   ▲
        ├──►  Supabase (Postgres + Auth + Storage, RLS)
        │
        └──►  Gmail API (OAuth, read-only)  ◄── Cron (tiap 15 menit)
```

**Stack**
- **Frontend/Backend**: Next.js (App Router, TypeScript) — deploy di Vercel
- **Styling**: Tailwind CSS v4 + token design system (§8)
- **Komponen**: shadcn/ui sebagai basis, di-restyle dengan token Hana
- **AI**: Gemini via `@google/genai` (server-side saja, key tidak pernah ke browser)
- **DB/Auth/Storage**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Validasi**: Zod · **State server**: TanStack Query · **Ikon**: lucide-react

### Keputusan penting
1. **Auth pakai Supabase Auth (email + password), bukan password custom.** Lebih aman (hash, rate-limit, sesi) dan membuat Row Level Security (RLS) bisa memakai `auth.uid()`. Signup dimatikan, akun dibuat manual sekali.
2. **Semua panggilan Gemini lewat Route Handler** agar API key aman.
3. **Gmail pakai `gmail.readonly`** — Hana hanya membaca, tidak pernah mengirim/menghapus email.
4. **Model Gemini lewat env var** (`GEMINI_MODEL`), karena nama model sering berganti.

---

## 4. Skema Database (Supabase)

Jalankan di **SQL Editor** Supabase.

```sql
-- ========== EXTENSIONS ==========
create extension if not exists "pgcrypto";

-- ========== HELPER: updated_at ==========
create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

-- ========== CONVERSATIONS ==========
create table conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null default 'Obrolan baru',
  is_archived boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on conversations (user_id, is_archived, updated_at desc);
create trigger trg_conv_updated before update on conversations
  for each row execute function set_updated_at();

-- ========== MESSAGES ==========
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  role text not null check (role in ('user','model')),
  content text not null,
  created_at timestamptz not null default now()
);
create index on messages (conversation_id, created_at);

-- ========== MEMORIES ==========
create table memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  content text not null,
  category text not null default 'umum'
    check (category in ('umum','kuliah','preferensi','orang','keuangan','tugas')),
  importance smallint not null default 3 check (importance between 1 and 5),
  is_active boolean not null default true,
  source_conversation_id uuid references conversations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on memories (user_id, is_active, importance desc);
create trigger trg_mem_updated before update on memories
  for each row execute function set_updated_at();

-- ========== DOCUMENTS (berkas upload) ==========
create table documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  category text not null default 'lainnya'
    check (category in ('jadwal_kuliah','jadwal_ujian','tugas','lainnya')),
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint,
  status text not null default 'uploaded'
    check (status in ('uploaded','extracting','extracted','failed')),
  extracted_text text,
  created_at timestamptz not null default now()
);

-- ========== SCHEDULES (hasil ekstraksi) ==========
create table schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  document_id uuid references documents(id) on delete cascade,
  type text not null check (type in ('kuliah','ujian','lainnya')),
  title text not null,              -- mis. "Pemrograman Berorientasi Objek"
  day_of_week smallint check (day_of_week between 1 and 7), -- 1=Senin (jadwal rutin)
  event_date date,                  -- untuk ujian / event sekali
  start_time time,
  end_time time,
  room text,
  lecturer text,
  notes text,
  created_at timestamptz not null default now()
);
create index on schedules (user_id, type, day_of_week, event_date);

-- ========== TRANSACTIONS (dari Gmail) ==========
create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  gmail_message_id text not null,
  source text,                      -- mis. "GoPay", "BCA", "QRIS"
  merchant text,
  amount numeric(14,2) not null,
  currency text not null default 'IDR',
  category text default 'lainnya',
  occurred_at timestamptz not null,
  snippet text,
  created_at timestamptz not null default now(),
  unique (user_id, gmail_message_id)
);
create index on transactions (user_id, occurred_at desc);

-- ========== INTEGRATIONS (token Gmail) ==========
create table integrations (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  provider text not null default 'gmail',
  refresh_token_enc text not null,  -- dienkripsi di aplikasi (AES-256-GCM)
  last_synced_at timestamptz,
  created_at timestamptz not null default now()
);

-- ========== ROW LEVEL SECURITY ==========
alter table conversations enable row level security;
alter table messages      enable row level security;
alter table memories      enable row level security;
alter table documents     enable row level security;
alter table schedules     enable row level security;
alter table transactions  enable row level security;
alter table integrations  enable row level security;

do $$
declare t text;
begin
  foreach t in array array['conversations','messages','memories','documents','schedules','transactions','integrations']
  loop
    execute format(
      'create policy "owner_all" on %I for all to authenticated
       using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ========== STORAGE ==========
insert into storage.buckets (id, name, public)
values ('hana-files', 'hana-files', false)
on conflict do nothing;

create policy "owner_files" on storage.objects for all to authenticated
  using (bucket_id = 'hana-files' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'hana-files' and (storage.foldername(name))[1] = auth.uid()::text);
```

> Path file di Storage: `{user_id}/{uuid}-{namafile}` supaya cocok dengan policy di atas.

### Setup Supabase (langkah)
1. Buat project di [supabase.com](https://supabase.com) → pilih region terdekat (mis. Singapore).
2. **SQL Editor** → tempel & jalankan skema di atas.
3. **Authentication → Sign In / Providers → Email**: aktifkan, lalu **nonaktifkan "Allow new users to sign up"**.
4. **Authentication → Users → Add user**: buat akun kamu (email + password kuat, centang auto-confirm).
5. **Project Settings → API**: salin `Project URL`, `anon/publishable key`, dan `service_role key` (rahasia, hanya server).
6. (Opsional v2) aktifkan `vector` extension untuk memory semantik.

---

## 5. Autentikasi

- Halaman `/login` (email + password) → `supabase.auth.signInWithPassword`.
- Middleware/proxy Next.js memanggil `supabase.auth.getUser()` dan redirect ke `/login` jika belum login. Semua route `/api/*` juga mengecek user (kecuali cron yang memakai `CRON_SECRET`).
- Gunakan `@supabase/ssr` agar sesi tersimpan di cookie httpOnly.
- Tambahan: rate-limit percobaan login (bawaan Supabase sudah ada), dan aktifkan **MFA (TOTP)** jika mau ekstra aman.

---

## 6. Setup Gemini + Persona Hana

### 6.1 API key
1. Buka [Google AI Studio](https://aistudio.google.com) → **Get API key** → buat key.
2. Simpan sebagai `GEMINI_API_KEY` (hanya di `.env.local` dan env Vercel).
3. Cek daftar model terbaru di dokumentasi Gemini API. Saat PRD ini ditulis, keluarga Flash terbaru meliputi seri 3.x (mis. `gemini-3.5-flash`); `gemini-flash-latest` selalu menunjuk ke Flash terbaru tapi bisa berubah sewaktu-waktu. **Pakai env var `GEMINI_MODEL` supaya mudah diganti.**

### 6.2 "Training" persona dari chat kamu
Catatan jujur: di AI Studio kamu **tidak melatih ulang model**, melainkan membentuk perilaku lewat:
- **System instructions** → kepribadian, gaya bicara, aturan Hana.
- **Few-shot examples** → pasangan input/output contoh dari chat kamu.

Langkah:
1. Di AI Studio, buat prompt baru → isi **System instructions**.
2. Masukkan 10–30 contoh percakapan terbaik sebagai few-shot (bagian Structured/Freeform prompt).
3. Uji sampai gaya Hana pas, lalu **Get code** / salin teks system instruction.
4. Simpan di repo: `src/lib/hana/persona.ts` (system instruction) dan `src/lib/hana/examples.ts` (few-shot).

**Template system instruction:**
```
Kamu adalah Hana, asisten pribadi {nama_kamu}.
Gaya bicara: {santai/hangat/dll}. Panggil pengguna "{panggilan}".
Bahasa utama: Indonesia.
Aturan:
- Jawab ringkas kecuali diminta detail.
- Gunakan MEMORY dan JADWAL yang diberikan; jangan mengarang fakta pribadi.
- Jika tidak tahu, katakan tidak tahu.
- Jika pengguna meminta mengingat sesuatu, panggil tool save_memory.
Konteks dinamis di bawah ini diisi otomatis oleh aplikasi.
```

> ⚠️ **Privasi**: jangan menempelkan isi chat orang lain mentah-mentah ke repo/prompt tanpa menyamarkan identitas mereka (nama, nomor, alamat). Ambil gayanya saja. Cek juga kebijakan penggunaan data untuk tier gratis Gemini API — untuk data sensitif seperti email & keuangan, pertimbangkan tier berbayar.

### 6.3 Cara Hana memakai data (prompt assembly)
Setiap request chat, server menyusun:
1. `persona` (system instruction tetap)
2. **Memory aktif** teratas (urut importance, maks ±30 item)
3. **Jadwal relevan** (jadwal kuliah minggu ini + ujian 30 hari ke depan)
4. **Ringkasan keuangan** *hanya jika* pertanyaan menyangkut uang (atau pakai function calling `get_spending`)
5. Riwayat pesan (±20 terakhir)

### 6.4 Function calling (tools untuk Hana)
| Tool | Fungsi |
|------|--------|
| `save_memory(content, category, importance)` | Simpan fakta baru ke `memories` |
| `get_schedule(from, to, type)` | Ambil jadwal dari `schedules` |
| `get_spending(from, to, group_by)` | Agregasi dari `transactions` |

### 6.5 Contoh kode inti (Route Handler)
```ts
// src/app/api/chat/route.ts
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import { buildSystemInstruction } from "@/lib/hana/context";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { conversationId, message } = await req.json();

  // 1. simpan pesan user, 2. ambil riwayat, 3. susun konteks
  const systemInstruction = await buildSystemInstruction(supabase, user.id);
  const history = await loadHistory(supabase, conversationId); // -> [{role, parts:[{text}]}]

  const stream = await ai.models.generateContentStream({
    model: process.env.GEMINI_MODEL ?? "gemini-3.5-flash",
    contents: [...history, { role: "user", parts: [{ text: message }] }],
    config: { systemInstruction /*, tools: [{ functionDeclarations }] */ },
  });

  const encoder = new TextEncoder();
  let full = "";
  return new Response(
    new ReadableStream({
      async start(controller) {
        for await (const chunk of stream) {
          const t = chunk.text ?? "";
          full += t;
          controller.enqueue(encoder.encode(t));
        }
        await saveModelMessage(supabase, conversationId, user.id, full);
        controller.close();
      },
    }),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  );
}
```

---

## 7. Upload Berkas & Ekstraksi

**Alur**
1. User upload PDF/JPG/PNG (≤ 10 MB) → Supabase Storage `hana-files/{user_id}/...` + baris di `documents`.
2. Server mengirim file ke Gemini (multimodal) dengan **structured output** (JSON schema Zod) untuk mengekstrak jadwal.
3. Hasil ditampilkan sebagai **kartu preview yang bisa diedit** → user klik "Simpan" → masuk tabel `schedules`.
4. Chat otomatis bisa menjawab dari tabel `schedules`.

**Prompt ekstraksi (contoh)**
```
Ekstrak semua jadwal dari dokumen ini. Kembalikan JSON array berisi:
type (kuliah|ujian|lainnya), title, day_of_week (1-7, Senin=1) ATAU event_date (YYYY-MM-DD),
start_time (HH:mm), end_time (HH:mm), room, lecturer, notes.
Jangan mengarang; isi null jika tidak ada.
```

Berkas non-jadwal ("lainnya") disimpan dengan `extracted_text` untuk dicari/dirujuk Hana.

---

## 8. Integrasi Gmail → Pengeluaran

### 8.1 Setup Google Cloud
1. [console.cloud.google.com](https://console.cloud.google.com) → buat project "Hana".
2. **APIs & Services → Library** → aktifkan **Gmail API**.
3. **OAuth consent screen**: tipe *External*, isi nama app & email kamu.
4. Scope: `https://www.googleapis.com/auth/gmail.readonly`.
5. **Credentials → Create OAuth client ID → Web application**. Redirect URI:
   - `http://localhost:3000/api/gmail/callback`
   - `https://domain-kamu.vercel.app/api/gmail/callback`
6. Simpan `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`.

> ⚠️ **Jebakan penting**: untuk app berstatus **Testing**, refresh token Google **kedaluwarsa dalam 7 hari**. Untuk pemakaian pribadi, ubah status ke **In production** (akan muncul layar "app belum diverifikasi" saat login — wajar untuk app milik sendiri, klik *Advanced → Continue*). Jangan lupa tambahkan akun kamu sebagai test user selama masih Testing.

### 8.2 Alur sinkronisasi
1. Halaman Settings → tombol **Hubungkan Gmail** → OAuth (`access_type=offline`, `prompt=consent`).
2. Refresh token dienkripsi (AES-256-GCM, kunci `TOKEN_ENCRYPTION_KEY`) → `integrations`.
3. **Cron tiap 15 menit** memanggil `/api/cron/gmail-sync` (header `Authorization: Bearer CRON_SECRET`).
4. Sync mencari email dengan query, contoh:
   `from:(gopay OR ovo OR dana OR shopeepay OR bca OR bri OR mandiri OR jago) newer_than:2d`
5. Tiap email → Gemini **structured output** → `{merchant, amount, currency, source, occurred_at, is_transaction}`. Abaikan jika `is_transaction=false` (promo, OTP).
6. `upsert` ke `transactions` dengan unik `(user_id, gmail_message_id)`.

> Vercel Hobby membatasi cron (frekuensi rendah). Alternatif gratis: **Supabase `pg_cron` + `pg_net`** yang memanggil endpoint kamu, atau GitHub Actions terjadwal.

### 8.3 Privasi
Hanya `snippet` dan data hasil ekstraksi yang disimpan; body email penuh tidak disimpan. Sediakan tombol **Putuskan Gmail** yang menghapus token.

---

## 9. Design System

### 9.1 Prinsip: *Minimal, Card-first, Fun*
- Putih bersih `#FFFFFF`, ruang napas lega, **semuanya kartu** bersudut besar.
- Fun lewat: radius besar, bayangan lembut berwarna pink, micro-interaction (hover naik, tombol "mengempis" saat ditekan), emoji/ilustrasi kecil, empty-state ramah.
- Maksimal 1 warna aksen dominan per layar (primary), secondary untuk aksi sekunder/info.

### 9.2 Tipografi — Plus Jakarta Sans
```ts
// src/app/layout.tsx
import { Plus_Jakarta_Sans } from "next/font/google";
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400","500","600","700","800"], variable: "--font-jakarta" });
```

| Token | Ukuran / Line-height | Weight | Pemakaian |
|-------|---------------------|--------|-----------|
| **H1** | 40 / 48 | 800 | Judul halaman utama |
| **H2** | 32 / 40 | 700 | Judul section |
| **H3** | 24 / 32 | 700 | Judul kartu besar |
| **H4** | 20 / 28 | 600 | Judul kartu |
| **H5** | 16 / 24 | 600 | Sub-judul / label kuat |
| **B1** | 18 / 28 | 400 | Body besar, intro |
| **B2** | 16 / 24 | 400 | Body default, pesan chat |
| **B3** | 14 / 20 | 400 | Body kecil, deskripsi |
| **B4** | 12 / 16 | 500 | Caption, metadata |
| **B5** | 10 / 14 | 500 | Badge/label mini (uppercase opsional) |

*(Mobile: H1→32, H2→28, H3→22.)*

### 9.3 Warna

**Primary — Pink `#EC2D82`** (500 = warna dasar)

| Token | Hex | Catatan |
|-------|-----|---------|
| primary-10 | `#FEF2F8` | Background tipis |
| primary-100 | `#FCDDEB` | Hover soft / badge bg |
| primary-200 | `#F9B8D4` | Border aksen |
| primary-300 | `#F58CBA` | |
| primary-400 | `#F05B9E` | Hover |
| **primary-500** | **`#EC2D82`** | **Default** |
| primary-600 | `#C9266E` | Pressed |
| primary-700 | `#A01F58` | Teks aksen di bg terang |

**Secondary — Biru `#3466FF`**

| Token | Hex | Catatan |
|-------|-----|---------|
| secondary-10 | `#F3F6FF` | |
| secondary-100 | `#DFE7FF` | |
| secondary-200 | `#BACBFF` | |
| secondary-300 | `#8FABFF` | |
| secondary-400 | `#6188FF` | Hover |
| **secondary-500** | **`#3466FF`** | **Default** |
| secondary-600 | `#2C57D9` | Pressed |
| secondary-700 | `#2345AD` | |

**Semantik**

| Token | Hex | Soft bg (≈12%) |
|-------|-----|---------------|
| success | `#4AE24D` | `#EAFBEA` |
| info | `#3AC0FF` | `#E8F8FF` |
| warning | `#FFA035` | `#FFF3E4` |
| danger | `#FF3838` | `#FFEBEB` |

**Netral**: background `#FFFFFF`, surface-alt `#FAFAFB`, border `#EEEEF2`, text `#1B1B25`, text-muted `#6B6B7B`.

> ♿ **Kontras**: putih di atas success/info/warning **tidak lolos WCAG AA**. Untuk tombol success/info/warning, pakai **teks gelap `#1B1B25`**, atau pakai varian *soft* (bg soft + teks gelap/ikon berwarna). Putih di atas primary-500 (~4.0:1) cukup untuk teks besar/tebal; untuk teks kecil gunakan primary-600.

### 9.4 Token CSS (Tailwind v4)
```css
/* src/app/globals.css */
@import "tailwindcss";

@theme {
  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;

  --color-primary-10: #fef2f8;  --color-primary-100: #fcddeb;
  --color-primary-200: #f9b8d4; --color-primary-300: #f58cba;
  --color-primary-400: #f05b9e; --color-primary-500: #ec2d82;
  --color-primary-600: #c9266e; --color-primary-700: #a01f58;

  --color-secondary-10: #f3f6ff;  --color-secondary-100: #dfe7ff;
  --color-secondary-200: #bacbff; --color-secondary-300: #8fabff;
  --color-secondary-400: #6188ff; --color-secondary-500: #3466ff;
  --color-secondary-600: #2c57d9; --color-secondary-700: #2345ad;

  --color-success: #4ae24d; --color-success-soft: #eafbea;
  --color-info:    #3ac0ff; --color-info-soft:    #e8f8ff;
  --color-warning: #ffa035; --color-warning-soft: #fff3e4;
  --color-danger:  #ff3838; --color-danger-soft:  #ffebeb;

  --color-ink: #1b1b25;  --color-ink-muted: #6b6b7b;
  --color-line: #eeeef2; --color-surface: #ffffff; --color-surface-alt: #fafafb;

  --radius-sm: 10px; --radius-md: 16px; --radius-lg: 24px; --radius-xl: 32px;

  --shadow-card:  0 2px 8px rgba(236,45,130,.06), 0 8px 24px rgba(27,27,37,.05);
  --shadow-lift:  0 6px 16px rgba(236,45,130,.12), 0 16px 40px rgba(27,27,37,.08);
  --shadow-pop:   0 4px 0 var(--color-primary-600);  /* efek tombol "3D" fun */

  --ease-bounce: cubic-bezier(.34,1.56,.64,1);
}

body { background: var(--color-surface); color: var(--color-ink); font-family: var(--font-sans); }

/* Typography utilities */
.h1{font-size:40px;line-height:48px;font-weight:800}
.h2{font-size:32px;line-height:40px;font-weight:700}
.h3{font-size:24px;line-height:32px;font-weight:700}
.h4{font-size:20px;line-height:28px;font-weight:600}
.h5{font-size:16px;line-height:24px;font-weight:600}
.b1{font-size:18px;line-height:28px}
.b2{font-size:16px;line-height:24px}
.b3{font-size:14px;line-height:20px}
.b4{font-size:12px;line-height:16px;font-weight:500}
.b5{font-size:10px;line-height:14px;font-weight:500}
```

### 9.5 Spesifikasi komponen

**Button**
| Varian | Tampilan | Pemakaian |
|--------|----------|-----------|
| `primary` | bg primary-500, teks putih, shadow-pop | Aksi utama (Kirim, Simpan) |
| `secondary` | bg secondary-500, teks putih | Aksi sekunder |
| `soft` | bg primary-100, teks primary-700 | Aksi ringan |
| `outline` | border line, teks ink, hover bg primary-10 | Batal, netral |
| `ghost` | transparan, hover bg surface-alt | Ikon toolbar |
| `danger` | bg danger, teks putih | Hapus |
- Ukuran: `sm` 32px · `md` 40px · `lg` 48px · `icon` persegi. Radius `full` (pill) atau `md`.
- State: hover → naik 1px + warna -400; active → `translateY(2px)` & shadow-pop hilang (efek ditekan); focus → ring 3px primary-200; disabled → opacity 50%; loading → spinner.

**Card**
| Varian | Style |
|--------|-------|
| `default` | bg putih, border line, radius-lg, shadow-card |
| `interactive` | + hover: naik 2px, shadow-lift, transisi bounce |
| `tinted` | bg primary-10 / secondary-10, tanpa shadow |
| `stat` | angka H3 + label B4 + ikon berwarna di lingkaran soft |
| `feature` | emoji besar + judul H4 + deskripsi B3 |

**Komponen lain**
- **Input/Textarea**: tinggi 44, radius-md, border line → focus border primary-500 + ring primary-200. Error: border danger + pesan B4 danger.
- **Chat bubble**: user = bg primary-500 teks putih, radius `24 24 6 24`; Hana = bg surface-alt border line, radius `24 24 24 6`; avatar Hana bulat dengan ikon bunga 🌸.
- **Chat composer**: kartu mengambang di bawah, textarea auto-grow, tombol kirim bulat primary, tombol lampiran ghost.
- **Badge/Chip**: pill, B4, varian soft untuk semantik (success/info/warning/danger) + primary/secondary.
- **Toast**: kartu di kanan-atas, border-left 4px sesuai semantik.
- **Modal/Drawer**: radius-xl, overlay `ink/30` + blur.
- **Sidebar**: daftar percakapan sebagai kartu kecil; item aktif bg primary-10 + border primary-200; bagian "Arsip" collapsible.
- **Skeleton**: bg surface-alt dengan shimmer.
- **Empty state**: emoji/ilustrasi + H4 + B3 + tombol aksi.
- **Motion**: durasi 150–250ms; hover pakai `--ease-bounce`; hormati `prefers-reduced-motion`.

### 9.6 Layout halaman
```
┌ Sidebar (280px) ┬────────────── Konten ──────────────┐
│ 🌸 Hana          │  Chat / Arsip / Memory / Berkas /   │
│ + Obrolan baru   │  Pengeluaran / Pengaturan           │
│ Cari…            │                                     │
│ Obrolan          │  Mobile: sidebar → drawer,          │
│ Arsip ▸          │  bottom-nav 5 ikon                  │
│ ──────────       │                                     │
│ Memory           │                                     │
│ Berkas           │                                     │
│ Pengeluaran      │                                     │
│ Pengaturan       │                                     │
└──────────────────┴─────────────────────────────────────┘
```

| Route | Isi |
|-------|-----|
| `/login` | Kartu login di tengah, maskot Hana |
| `/chat` , `/chat/[id]` | Chat utama |
| `/archive` | Daftar chat terarsip + pencarian |
| `/memory` | Kartu memory, filter kategori, edit/nonaktifkan |
| `/files` | Upload, daftar berkas, preview hasil ekstraksi |
| `/schedule` | Tampilan jadwal mingguan & ujian |
| `/spending` | Kartu statistik + grafik + daftar transaksi |
| `/settings` | Gmail, persona, ekspor data, logout |

---

## 10. Struktur Proyek

```
hana/
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/page.tsx
│  │  ├─ (app)/
│  │  │  ├─ layout.tsx            # sidebar + guard
│  │  │  ├─ chat/[[...id]]/page.tsx
│  │  │  ├─ archive/ memory/ files/ schedule/ spending/ settings/
│  │  ├─ api/
│  │  │  ├─ chat/route.ts
│  │  │  ├─ files/extract/route.ts
│  │  │  ├─ gmail/{connect,callback}/route.ts
│  │  │  └─ cron/gmail-sync/route.ts
│  │  ├─ globals.css
│  │  └─ layout.tsx
│  ├─ components/ui/              # Button, Card, Input, Badge, Toast, ...
│  ├─ components/chat/ memory/ files/ spending/
│  ├─ lib/
│  │  ├─ supabase/{server,client,admin}.ts
│  │  ├─ hana/{persona,examples,context,tools}.ts
│  │  ├─ gmail/{oauth,parse,sync}.ts
│  │  └─ crypto.ts                # AES-256-GCM untuk token
│  └─ middleware.ts (atau proxy.ts di Next terbaru)
├─ supabase/migrations/           # simpan SQL §4
├─ CLAUDE.md                      # aturan proyek untuk AI coding assistant
└─ .env.local
```

---

## 11. Setup Next.js (langkah)

```bash
# 1. Buat proyek
npx create-next-app@latest hana --typescript --tailwind --eslint --app --src-dir
cd hana

# 2. Dependensi
npm i @supabase/supabase-js @supabase/ssr @google/genai googleapis zod \
      @tanstack/react-query lucide-react react-markdown remark-gfm \
      clsx tailwind-merge class-variance-authority
npm i -D supabase

# 3. shadcn/ui (opsional tapi disarankan sebagai basis komponen)
npx shadcn@latest init

# 4. Env
cp .env.example .env.local   # isi sesuai di bawah

# 5. Jalankan
npm run dev
```

**`.env.local`**
```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=        # atau publishable key
SUPABASE_SERVICE_ROLE_KEY=            # server only, JANGAN prefix NEXT_PUBLIC

GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/gmail/callback

TOKEN_ENCRYPTION_KEY=                 # openssl rand -base64 32
CRON_SECRET=                          # openssl rand -hex 32
```

**Deploy ke Vercel**: import repo → isi semua env → update redirect URI Google ke domain produksi → atur cron (lihat §8.2).

---

## 12. Keamanan & Privasi (checklist)

- [ ] Signup Supabase dimatikan; hanya 1 user.
- [ ] RLS aktif di semua tabel + policy Storage.
- [ ] `SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_SECRET` hanya di server.
- [ ] Refresh token Gmail dienkripsi; scope hanya `gmail.readonly`.
- [ ] Endpoint cron dilindungi `CRON_SECRET`.
- [ ] Validasi input dengan Zod; batasi ukuran & tipe file upload.
- [ ] Tidak ada data pribadi pihak ketiga mentah di repo (repo private).
- [ ] Fitur **Ekspor** & **Hapus semua data** di Settings.

---

## 13. Roadmap

| Fase | Isi | Estimasi |
|------|-----|----------|
| **0 — Fondasi** | Next.js, Tailwind token, komponen UI dasar, Supabase + skema, login | 2–3 hari |
| **1 — Chat** | Persona Hana, streaming, riwayat, judul otomatis, arsip | 3–4 hari |
| **2 — Memory** | Tool `save_memory`, halaman Memory, injeksi ke prompt | 2 hari |
| **3 — Berkas** | Upload, ekstraksi jadwal, preview/edit, tool `get_schedule` | 3–4 hari |
| **4 — Gmail** | OAuth, sync, parsing, dashboard pengeluaran, tool `get_spending` | 4–5 hari |
| **5 — Polish** | PWA, animasi, empty state, dark mode (opsional), ekspor data | 2–3 hari |

**Ide v2**: memory semantik (pgvector + `gemini-embedding`), pengingat jadwal via push notification, input suara, widget "Hari ini" di beranda.

---

## 14. Risiko & Mitigasi

| Risiko | Mitigasi |
|--------|----------|
| Refresh token Gmail kedaluwarsa (mode Testing) | Publish ke "In production" |
| Ekstraksi jadwal salah | Selalu tampilkan preview editable sebelum disimpan |
| Parsing email gagal / format bank berubah | Simpan `snippet`, izinkan edit manual, log email yang gagal |
| Nama model Gemini berubah | `GEMINI_MODEL` via env |
| Hana mengarang fakta pribadi | Aturan eksplisit di system prompt + hanya jawab dari memory/jadwal |
| Kuota/biaya API | Batasi panjang riwayat, pakai model Flash/Flash-Lite untuk parsing |
| Kebocoran data | RLS, enkripsi token, repo private, tier berbayar untuk data sensitif |

---

## 15. Definisi Selesai (MVP)

Login berfungsi · chat streaming dengan persona Hana · arsip chat · memory tersimpan & terpakai · jadwal dari berkas terjawab di chat · transaksi Gmail masuk otomatis tanpa duplikat · UI mengikuti design system di §9 · semua checklist §12 terpenuhi.

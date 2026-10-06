---
name: hana-design-system
description: Design system untuk proyek Hana (chatbot pribadi, Next.js + Tailwind v4). Gunakan setiap kali membuat atau mengubah UI, komponen, halaman, warna, tipografi, atau animasi di proyek Hana. Memuat token warna, tipografi H1-H5/B1-B5 (Plus Jakarta Sans), resep komponen (Button, Card, Input, Badge, Chat bubble, dll), aturan kontras, dan checklist review.
---

# Hana Design System

Gaya: **minimalis, card-first, fun**. Latar putih bersih, semua konten dalam kartu bersudut besar, aksen pink, interaksi kecil yang menyenangkan. Jangan menambah gaya di luar dokumen ini tanpa diminta.

## 1. Aturan emas

1. **Hanya pakai token.** Jangan menulis hex, ukuran font, radius, atau shadow langsung di komponen. Semua lewat token di §2-§5.
2. **Semuanya kartu.** Konten dikelompokkan dalam `Card`; hindari section polos tanpa wadah.
3. **Satu aksen dominan per layar:** primary (pink). Secondary (biru) untuk aksi sekunder/info.
4. **Fun tapi tenang:** radius besar, shadow lembut berwarna pink, hover naik, tombol "ditekan". Tidak lebih dari satu animasi menonjol per layar.
5. **Font hanya Plus Jakarta Sans.** Gunakan kelas `.h1`-`.h5` dan `.b1`-`.b5`, bukan `text-xl`/`font-bold` acak.
6. **Aksesibel:** kontras, focus ring, target sentuh minimal 40px, hormati `prefers-reduced-motion`.
7. **Bahasa UI: Indonesia**, nada hangat dan singkat.

## 2. Tipografi

Font: Plus Jakarta Sans (Google Fonts, via `next/font/google`), weight 400/500/600/700/800.

| Token | Size / Line-height | Weight | Pemakaian |
|-------|-------------------|--------|-----------|
| `.h1` | 40 / 48 | 800 | Judul halaman utama |
| `.h2` | 32 / 40 | 700 | Judul section |
| `.h3` | 24 / 32 | 700 | Judul kartu besar, angka statistik |
| `.h4` | 20 / 28 | 600 | Judul kartu |
| `.h5` | 16 / 24 | 600 | Sub-judul, label tebal |
| `.b1` | 18 / 28 | 400 | Intro, body besar |
| `.b2` | 16 / 24 | 400 | Body default, isi chat |
| `.b3` | 14 / 20 | 400 | Deskripsi, body kecil |
| `.b4` | 12 / 16 | 500 | Caption, metadata |
| `.b5` | 10 / 14 | 500 | Label mini (boleh uppercase) |

Mobile (< 640px): `.h1` 32/40, `.h2` 28/36, `.h3` 22/30.

```tsx
// src/app/layout.tsx
import { Plus_Jakarta_Sans } from "next/font/google";
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});
// <body className={jakarta.variable}>
```

## 3. Warna

Latar halaman: `#FFFFFF`. Skala 10 dan 100-700 dibuat dari warna dasar (500) dengan mencampur putih (terang) dan hitam (gelap).

### Primary `#EC2D82`
| Token | Hex | Pakai untuk |
|-------|-----|-------------|
| `primary-10` | `#FEF2F8` | Background tipis, item aktif sidebar |
| `primary-100` | `#FCDDEB` | Hover soft, badge bg |
| `primary-200` | `#F9B8D4` | Border aksen, focus ring |
| `primary-300` | `#F58CBA` | Dekorasi, ilustrasi |
| `primary-400` | `#F05B9E` | Hover tombol |
| **`primary-500`** | **`#EC2D82`** | **Default: tombol utama, link, aksen** |
| `primary-600` | `#C9266E` | Pressed, teks kecil di atas putih |
| `primary-700` | `#A01F58` | Teks aksen di background terang |

### Secondary `#3466FF`
| Token | Hex |
|-------|-----|
| `secondary-10` | `#F3F6FF` |
| `secondary-100` | `#DFE7FF` |
| `secondary-200` | `#BACBFF` |
| `secondary-300` | `#8FABFF` |
| `secondary-400` | `#6188FF` |
| **`secondary-500`** | **`#3466FF`** |
| `secondary-600` | `#2C57D9` |
| `secondary-700` | `#2345AD` |

### Semantik
| Token | Hex | Soft bg |
|-------|-----|---------|
| `success` | `#4AE24D` | `success-soft` `#EAFBEA` |
| `info` | `#3AC0FF` | `info-soft` `#E8F8FF` |
| `warning` | `#FFA035` | `warning-soft` `#FFF3E4` |
| `danger` | `#FF3838` | `danger-soft` `#FFEBEB` |

### Netral
`surface` `#FFFFFF` · `surface-alt` `#FAFAFB` · `line` `#EEEEF2` · `ink` `#1B1B25` · `ink-muted` `#6B6B7B`

### Aturan kontras (penting)
- **Teks putih hanya di atas:** `primary-500` (hanya teks besar/tebal ≥ 16px semibold), `primary-600/700`, `secondary-500/600/700`, `danger`.
- **Di atas `success`, `info`, `warning`: pakai teks `ink` (gelap)**, atau pakai varian soft (bg `*-soft`, teks `ink`, ikon berwarna).
- Teks kecil (< 16px) berwarna aksen di atas putih: pakai `primary-600/700`, bukan `primary-500`.
- Jangan menyampaikan status hanya dengan warna; sertakan ikon atau label.

## 4. Token CSS (Tailwind v4)

Tempel di `src/app/globals.css`.

```css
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

  --color-ink: #1b1b25;       --color-ink-muted: #6b6b7b;
  --color-line: #eeeef2;      --color-surface: #ffffff;
  --color-surface-alt: #fafafb;

  --radius-sm: 10px; --radius-md: 16px; --radius-lg: 24px; --radius-xl: 32px;

  --shadow-card: 0 2px 8px rgba(236,45,130,.06), 0 8px 24px rgba(27,27,37,.05);
  --shadow-lift: 0 6px 16px rgba(236,45,130,.12), 0 16px 40px rgba(27,27,37,.08);

  --ease-bounce: cubic-bezier(.34, 1.56, .64, 1);
}

body { background: var(--color-surface); color: var(--color-ink); font-family: var(--font-sans); }

.h1{font-size:40px;line-height:48px;font-weight:800}
.h2{font-size:32px;line-height:40px;font-weight:700}
.h3{font-size:24px;line-height:32px;font-weight:700}
.h4{font-size:20px;line-height:28px;font-weight:600}
.h5{font-size:16px;line-height:24px;font-weight:600}
.b1{font-size:18px;line-height:28px;font-weight:400}
.b2{font-size:16px;line-height:24px;font-weight:400}
.b3{font-size:14px;line-height:20px;font-weight:400}
.b4{font-size:12px;line-height:16px;font-weight:500}
.b5{font-size:10px;line-height:14px;font-weight:500}

@media (max-width: 639px) {
  .h1{font-size:32px;line-height:40px}
  .h2{font-size:28px;line-height:36px}
  .h3{font-size:22px;line-height:30px}
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

## 5. Spacing, radius, shadow, motion

- **Spacing:** kelipatan 4px. Padding kartu `p-5` (20px) default, `p-6` untuk kartu besar. Jarak antar kartu `gap-4` (mobile) / `gap-5` (desktop). Lebar konten maks `max-w-5xl`; area chat `max-w-3xl`.
- **Radius:** kartu `rounded-lg` (24px) · tombol/chip `rounded-full` · input `rounded-md` (16px) · modal `rounded-xl` (32px).
- **Shadow:** kartu diam `shadow-card`; hover/interaktif `shadow-lift`. Tidak ada shadow hitam pekat.
- **Motion:** durasi 150-250ms. Hover/pressed pakai `--ease-bounce`. Properti yang dianimasikan: `transform`, `box-shadow`, `background-color`, `opacity`.

## 6. Komponen

Semua komponen di `src/components/ui/`, memakai `cva` + `cn()` (clsx + tailwind-merge).

### 6.1 Button

| Varian | Class inti | Pemakaian |
|--------|-----------|-----------|
| `primary` | `bg-primary-500 text-white hover:bg-primary-400 active:bg-primary-600` + efek tekan | Aksi utama (Kirim, Simpan) |
| `secondary` | `bg-secondary-500 text-white hover:bg-secondary-400 active:bg-secondary-600` | Aksi sekunder |
| `soft` | `bg-primary-100 text-primary-700 hover:bg-primary-200` | Aksi ringan |
| `outline` | `border border-line text-ink hover:bg-primary-10` | Batal, netral |
| `ghost` | `text-ink-muted hover:bg-surface-alt` | Ikon toolbar |
| `danger` | `bg-danger text-white hover:brightness-95` | Hapus (selalu dengan konfirmasi) |

Ukuran: `sm` h-8 px-3 `.b3` · `md` h-10 px-5 `.b3` semibold · `lg` h-12 px-6 `.b2` semibold · `icon` h-10 w-10.

Efek "fun" tombol primary/secondary: bayangan bawah solid (`shadow-[0_4px_0_var(--color-primary-600)]`), saat `:active` turun `translate-y-[2px]` dan bayangan jadi `0_2px_0`. Hover: `-translate-y-px`.

States wajib: hover, active, `focus-visible` (ring 3px `primary-200`), disabled (`opacity-50 pointer-events-none`), loading (spinner + `aria-busy`).

```tsx
// src/components/ui/button.tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold select-none " +
  "transition-all duration-200 [transition-timing-function:var(--ease-bounce)] " +
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-200 " +
  "disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        primary:
          "bg-primary-500 text-white hover:bg-primary-400 hover:-translate-y-px " +
          "shadow-[0_4px_0_var(--color-primary-600)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-primary-600)]",
        secondary:
          "bg-secondary-500 text-white hover:bg-secondary-400 hover:-translate-y-px " +
          "shadow-[0_4px_0_var(--color-secondary-600)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-secondary-600)]",
        soft: "bg-primary-100 text-primary-700 hover:bg-primary-200",
        outline: "border border-line bg-surface text-ink hover:bg-primary-10",
        ghost: "text-ink-muted hover:bg-surface-alt",
        danger: "bg-danger text-white hover:brightness-95",
      },
      size: {
        sm: "h-8 px-3 b3",
        md: "h-10 px-5 b3",
        lg: "h-12 px-6 b2",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof button> & { loading?: boolean };

export function Button({ className, variant, size, loading, children, ...props }: ButtonProps) {
  return (
    <button className={cn(button({ variant, size }), className)} aria-busy={loading} disabled={loading || props.disabled} {...props}>
      {children}
    </button>
  );
}
```

### 6.2 Card

Dasar: `bg-surface border border-line rounded-lg shadow-card p-5`.

| Varian | Tambahan |
|--------|----------|
| `default` | Dasar saja |
| `interactive` | `hover:-translate-y-0.5 hover:shadow-lift transition-all duration-200 [transition-timing-function:var(--ease-bounce)] cursor-pointer` |
| `tinted-primary` | `bg-primary-10 border-primary-100 shadow-none` |
| `tinted-secondary` | `bg-secondary-10 border-secondary-100 shadow-none` |
| `stat` | Ikon dalam lingkaran `*-soft` (40px) + angka `.h3` + label `.b4 text-ink-muted` |
| `feature` | Emoji 32px + judul `.h4` + deskripsi `.b3 text-ink-muted` |

Struktur: `CardHeader` (judul `.h4` + aksi) → `CardBody` → `CardFooter` (opsional, `border-t border-line pt-4`).

### 6.3 Input / Textarea / Select

`h-11 rounded-md border border-line bg-surface px-4 .b2 placeholder:text-ink-muted` · focus: `border-primary-500 ring-[3px] ring-primary-200` · error: `border-danger ring-danger-soft` + pesan `.b4 text-danger` di bawah · label `.b3 font-medium` di atas · hint `.b4 text-ink-muted`.

### 6.4 Badge / Chip

Pill `rounded-full px-2.5 py-0.5 .b4`. Varian soft: `primary` (bg `primary-100`, teks `primary-700`), `secondary`, `success`/`info`/`warning`/`danger` (bg `*-soft`, teks `ink`, titik/ikon berwarna), `neutral` (bg `surface-alt`, teks `ink-muted`).

### 6.5 Chat

- **Bubble user:** `bg-primary-500 text-white rounded-[24px_24px_6px_24px] px-4 py-3 .b2`, rata kanan, maks lebar 80%.
- **Bubble Hana:** `bg-surface-alt border border-line rounded-[24px_24px_24px_6px] px-4 py-3 .b2`, rata kiri, dengan avatar bulat 32px (🌸 di atas `primary-100`).
- **Markdown di bubble:** `code` inline `bg-primary-10 text-primary-700 rounded px-1`; blok kode `bg-ink text-white rounded-md p-4 overflow-x-auto`.
- **Typing indicator:** tiga titik `primary-300` memantul bergantian.
- **Composer:** kartu mengambang (`sticky bottom-4`, `rounded-xl shadow-lift`), textarea auto-grow (maks 6 baris), tombol lampiran `ghost icon`, tombol kirim `primary icon` bulat. Enter = kirim, Shift+Enter = baris baru.
- **Metadata** waktu: `.b4 text-ink-muted`.

### 6.6 Navigasi

- **Sidebar (desktop, 280px):** logo 🌸 Hana `.h4`, tombol "Obrolan baru" (`primary`, lebar penuh), pencarian, daftar obrolan sebagai kartu kecil. Item aktif: `bg-primary-10 border-primary-200`. Bagian "Arsip" collapsible. Menu: Memory, Berkas, Jadwal, Pengeluaran, Pengaturan.
- **Mobile:** sidebar menjadi drawer; bottom-nav 5 ikon (Chat, Memory, Berkas, Pengeluaran, Pengaturan) dengan item aktif `primary-500` + titik indikator.

### 6.7 Komponen lain

| Komponen | Spesifikasi |
|----------|-------------|
| **Toast** | Kartu kanan-atas, `border-l-4` warna semantik, ikon, auto-dismiss 4 dtk |
| **Modal / Drawer** | `rounded-xl`, overlay `bg-ink/30 backdrop-blur-sm`, tombol tutup `ghost icon`, fokus terperangkap |
| **Dropdown / Menu** | Kartu kecil `shadow-lift rounded-md`, item `h-10 px-3 hover:bg-primary-10` |
| **Tabs** | Pill; aktif `bg-primary-500 text-white`, non-aktif `text-ink-muted` |
| **Switch / Checkbox** | Aktif `primary-500`, radius penuh / `rounded-md` |
| **Skeleton** | `bg-surface-alt` + shimmer lembut, bentuk mengikuti konten |
| **Progress** | Track `primary-100`, isi `primary-500`, `rounded-full` |
| **Empty state** | Emoji/ilustrasi 48-64px + `.h4` + `.b3 text-ink-muted` + tombol aksi |
| **Avatar** | Bulat, fallback inisial di atas `primary-100` |
| **Tooltip** | `bg-ink text-white .b4 rounded-sm px-2 py-1` |

### 6.8 Pola khusus fitur

- **Kartu Memory:** teks memory `.b2`, badge kategori, bintang/titik importance 1-5, switch aktif/nonaktif, tombol edit & hapus (ghost).
- **Kartu Jadwal:** jam `.h5` di kiri, judul mata kuliah `.h4`, ruang & dosen `.b3 text-ink-muted`, badge tipe (kuliah = secondary, ujian = warning).
- **Kartu Berkas:** ikon tipe file, nama, ukuran, badge status (`uploaded` neutral, `extracting` info, `extracted` success, `failed` danger).
- **Kartu Transaksi:** merchant `.h5`, sumber (badge), nominal `.h5` rata kanan (format `Rp 25.000`), tanggal `.b4`.
- **Dropzone upload:** kartu `border-2 border-dashed border-primary-200 bg-primary-10`, saat drag: `border-primary-500 bg-primary-100` + ikon bergoyang.

## 7. Konten & suara

- Nada hangat, santai, tidak lebay. Contoh: "Belum ada obrolan. Yuk, mulai ngobrol sama Hana! 🌸".
- Maksimal 1-2 emoji per elemen; jangan di pesan error serius.
- Pesan error: jelaskan apa yang terjadi + apa yang bisa dilakukan.
- Tombol berupa kata kerja: "Simpan", "Arsipkan", "Hubungkan Gmail".
- Format angka & tanggal lokal: `Rp 1.250.000`, `7 Okt 2026`, zona waktu `Asia/Jakarta`.

## 8. Responsif & aksesibilitas

- Breakpoint Tailwind default. Desain mobile-first; area chat nyaman satu tangan (composer di bawah, tidak tertutup keyboard: gunakan `100dvh`).
- Target sentuh ≥ 40px. Focus ring selalu terlihat. Semua ikon-saja punya `aria-label`.
- Dukung navigasi keyboard penuh; modal menjebak fokus dan menutup dengan `Esc`.
- `prefers-reduced-motion` mematikan animasi non-esensial.

## 9. Do & Don't

| ✅ Do | ❌ Don't |
|-------|---------|
| Pakai token (`bg-primary-500`) | Hex mentah (`bg-[#ec2d82]`) |
| Pakai `.h4` / `.b3` | `text-[17px] font-bold` |
| Kartu dengan radius 24px | Kotak tajam atau `rounded` kecil |
| Teks gelap di atas success/info/warning | Teks putih di atas warna terang |
| Satu tombol `primary` per area | Banyak tombol pink berebut perhatian |
| Soft badge + ikon untuk status | Warna saja tanpa label |
| Shadow lembut berwarna | Shadow hitam tebal |
| Animasi singkat dengan reduced-motion | Animasi panjang atau berulang tak henti |

## 10. Checklist review UI

Sebelum menyelesaikan komponen atau halaman, pastikan:

- [ ] Tidak ada hex/px/font acak; semua dari token dan kelas tipografi.
- [ ] Konten dibungkus `Card`; radius, padding, dan shadow sesuai.
- [ ] Hanya satu aksi `primary` yang dominan.
- [ ] Kontras lolos (lihat §3), status tidak hanya berwarna.
- [ ] State lengkap: hover, active, focus-visible, disabled, loading, empty, error.
- [ ] Tampil baik di 360px, 768px, dan 1280px.
- [ ] Navigasi keyboard & `aria-label` terpenuhi.
- [ ] Teks Indonesia, nada sesuai §7.
- [ ] Animasi ≤ 250ms dan menghormati reduced-motion.

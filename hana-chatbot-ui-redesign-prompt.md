# REDESIGN UI CHATBOT HANA — CLEAN, COMPACT, PROFESSIONAL

Lakukan perbaikan besar pada **UI/layout chatbot Hana**.

Project ini **SUDAH MEMILIKI DESIGN SYSTEM**. Jangan membuat design system baru dan jangan mengganti visual language yang sudah ada.

Fokus hanya pada **implementasi layout, spacing, sizing, alignment, responsiveness, component consistency, dan overall polish**.

---

## VISUAL TARGET

Saya ingin UI Hana terasa seperti **modern desktop productivity application** yang sangat rapi.

Karakter visual yang diinginkan:

- clean
- minimalist
- compact
- professional
- calm
- structured
- highly consistent
- polished
- tidak terlalu banyak whitespace kosong
- tidak terasa seperti landing page
- tidak terasa seperti dashboard template
- tidak terasa seperti kumpulan card yang ditempel-tempel

Bayangkan sebuah **professional desktop application / AI workspace**.

Layout harus terasa seperti satu workspace yang solid.

---

# 1. STRUKTUR DESKTOP UTAMA

Pada desktop, gunakan struktur **3 area utama**:

```text
┌────────────────┬──────────────────────────────────────┬──────────────────┐
│                │                                      │                  │
│   LEFT PANEL   │           CHAT WORKSPACE             │   RIGHT PANEL    │
│                │                                      │                  │
│                │                                      │                  │
│                │                                      │                  │
│                │                                      │                  │
└────────────────┴──────────────────────────────────────┴──────────────────┘
```

### LEFT PANEL

Berisi:

- profile / identity Hana
- tombol "Obrolan baru"
- search conversation
- conversation history
- navigation/menu

### CENTER

Berisi:

- chat header
- conversation area
- empty state / messages
- prompt suggestions
- message composer

### RIGHT PANEL

Berisi:

- agenda hari ini
- pengeluaran
- informasi contextual lainnya

Ketiga area tersebut harus terasa **satu workspace**, bukan tiga dashboard card yang berdiri sendiri.

---

# 2. JANGAN MEMBUAT PANEL TERLALU TERPISAH

Saat ini UI terlalu terasa seperti:

```text
[card]    [card besar]    [card]
```

Kurangi kesan "card dashboard".

Panel harus terasa seperti **application shell**.

Gunakan background, border, radius, dan spacing dari design system existing untuk membuat hierarchy yang subtle.

Jangan menambahkan shadow besar hanya untuk memisahkan panel.

---

# 3. LEFT SIDEBAR

Sidebar harus terasa seperti navigation panel aplikasi desktop.

Urutan visual:

```text
Profile
↓
New Chat
↓
Search
↓
Conversation History
↓
Navigation
```

Pastikan setiap section memiliki spacing yang jelas.

### Profile

Profile Hana harus compact.

Jangan membuat area profile terlalu tinggi.

Avatar, nama, subtitle, dan action harus memiliki alignment yang sangat rapi.

### NEW CHAT BUTTON

Tombol "Obrolan baru" harus menjadi primary action sidebar.

Pastikan:

- width konsisten
- height konsisten
- icon sejajar
- text center
- tidak terlalu tinggi
- tidak memiliki padding berlebihan

### SEARCH

Search conversation harus terasa sebagai bagian natural dari sidebar.

Jangan membuat search box terlalu besar.

### CONVERSATION LIST

Conversation history harus:

- compact
- mudah discan
- tidak terlalu banyak whitespace
- title memiliki truncation yang benar
- date/meta text subtle
- hover state jelas
- active state jelas

Setiap conversation item harus memiliki vertical rhythm yang konsisten.

Jangan membuat satu item lebih tinggi hanya karena text sedikit lebih panjang.

### SIDEBAR MENU

Menu navigation harus memiliki alignment yang sangat konsisten.

Contoh:

```text
○ Chat
○ Memory
○ Berkas
○ Pengeluaran
○ Pengaturan
○ Arsip
○ Jadwal
────────────
○ Keluar
```

Icon dan text harus memiliki jarak yang sama pada semua item.

Active state harus terlihat jelas tetapi tetap subtle.

---

# 4. CENTER CHAT WORKSPACE

Ini adalah **area paling penting**.

Jangan biarkan center area terlihat seperti halaman kosong yang sangat luas.

Pada screenshot saat ini, area chat terlalu banyak whitespace.

Chat workspace harus memiliki struktur:

```text
┌──────────────────────────────────────┐
│ Chat Header                          │
├──────────────────────────────────────┤
│                                      │
│                                      │
│        Conversation / Empty State    │
│                                      │
│                                      │
│                                      │
├──────────────────────────────────────┤
│           Message Composer           │
└──────────────────────────────────────┘
```

Namun jangan membuat garis/border berlebihan.

---

# 5. CHAT HEADER

Header chat harus compact.

Contoh hierarchy:

```text
Hana
Asisten Pribadi
```

atau informasi conversation aktif.

Jangan membuat header terlalu tinggi.

Pastikan header memiliki alignment dengan content chat.

---

# 6. EMPTY STATE

Empty state saat ini terlalu kecil dan terlalu tenggelam di tengah whitespace.

Tetap gunakan existing visual identity Hana.

Namun:

- jangan terlalu besar
- jangan terlalu kecil
- jangan terlalu jauh dari composer
- heading harus jelas
- subtitle lebih subtle
- suggestion buttons harus memiliki spacing konsisten

Empty state harus terasa sebagai **starting point conversation**, bukan dekorasi di tengah halaman.

---

# 7. SUGGESTION CHIPS

Suggestion seperti:

```text
Besok kuliah apa aja?
Apa yang kamu ingat tentangku?
Bulan ini jajan berapa?
```

harus terlihat seperti bagian dari chat interface.

Pastikan:

- width mengikuti content
- height konsisten
- spacing konsisten
- icon alignment benar
- tidak terlalu banyak padding
- hover state subtle

Jangan membuatnya terlihat seperti button dashboard.

---

# 8. MESSAGE COMPOSER

Composer adalah salah satu elemen paling penting.

Saat ini composer terlalu floating dan terlalu besar.

Buat composer terasa **solid, compact, dan integrated dengan chat workspace**.

Struktur:

```text
┌───────────────────────────────────────────────┐
│ 📎  Tulis pesan untuk Hana...            ➤   │
│     Enter = kirim · Shift+Enter = baris baru │
└───────────────────────────────────────────────┘
```

Pastikan:

- width mengikuti chat content
- tidak terlalu lebar
- tidak terlalu sempit
- tidak terlalu tinggi
- attachment icon sejajar
- send button sejajar
- helper text tidak terlalu dominan
- composer memiliki breathing room dari bottom edge

Jangan membuat composer terlihat seperti modal floating.

---

# 9. CHAT CONTENT WIDTH

Jangan menggunakan seluruh lebar center panel untuk text conversation.

Gunakan **content width yang nyaman untuk membaca chat**.

Contoh konsep:

```text
CENTER PANEL
┌──────────────────────────────────────┐
│                                      │
│       ┌──────────────────────┐       │
│       │    chat content      │       │
│       │                      │       │
│       └──────────────────────┘       │
│                                      │
└──────────────────────────────────────┘
```

Conversation content harus memiliki max-width yang konsisten.

Composer juga mengikuti alignment content tersebut.

---

# 10. RIGHT SIDEBAR

Right sidebar harus terasa seperti **contextual information panel**, bukan dashboard.

Saat ini panel "Hari ini" terlalu tinggi dan menyisakan banyak ruang kosong.

Perbaiki.

### Hari Ini

Agenda harus compact:

```text
Hari ini                         Lihat semua →

09:15   Ide Kreatif dan Ke...
        R. KULIAH CU208

12:15   Sains Data Terapan
        R. KULIAH CM201

16:00   Pancasila
        R. C202
```

Setiap agenda item harus:

- compact
- aligned
- mudah discan
- time memiliki alignment konsisten
- title memiliki truncation
- room/meta berada di bawah title
- tidak memiliki excessive padding

---

# 11. RIGHT SIDEBAR — PENGELUARAN

Pengeluaran juga harus compact.

Jangan membuat card terlalu tinggi.

Contoh hierarchy:

```text
Pengeluaran                    Detail →

Rp 0              Rp 1,7 jt
Hari ini           30 hari
```

Value adalah primary information.

Label adalah secondary information.

Jangan membuat seluruh card terlalu besar hanya untuk menampilkan dua angka.

---

# 12. PANEL HEIGHT

Ini sangat penting.

Sidebar dan panel kanan harus menggunakan **viewport-aware height**.

Jangan menggunakan fixed height yang menyebabkan:

- whitespace berlebihan
- panel tidak mengikuti viewport
- content overflow
- scroll area rusak

Desktop harus memanfaatkan tinggi layar secara efektif.

---

# 13. SCROLL BEHAVIOR

Setiap area harus memiliki scrolling yang benar.

### Left sidebar

Conversation history boleh scroll jika panjang.

Navigation tetap mudah diakses.

### Center

Hanya conversation area yang seharusnya scroll.

Header dan composer tetap berada di posisi yang stabil.

### Right sidebar

Contextual cards dapat scroll jika content melebihi viewport.

Jangan membuat seluruh halaman ikut scrolling hanya karena conversation history panjang.

---

# 14. RESPONSIVE MOBILE

Mobile **BUKAN desktop yang diperkecil**.

Pada mobile jangan mempertahankan 3-column layout.

Gunakan struktur:

```text
┌──────────────────────┐
│ Mobile Header        │
├──────────────────────┤
│                      │
│        Chat          │
│                      │
│                      │
│                      │
├──────────────────────┤
│ Message Composer     │
└──────────────────────┘
```

Sidebar dan contextual panel harus disembunyikan atau diubah menjadi drawer/sheet yang sesuai.

Prioritas mobile:

1. Chat
2. Composer
3. Navigation

---

# 15. MOBILE HEADER

Mobile header harus compact.

Jangan menampilkan seluruh sidebar desktop.

Gunakan:

```text
☰    Hana                         ⋯
```

atau equivalent existing components.

Header harus tetap konsisten dengan design system.

---

# 16. MOBILE COMPOSER

Composer harus menyesuaikan lebar viewport.

Pastikan:

- tidak overflow
- tidak terlalu tinggi
- keyboard tidak merusak layout
- send button tetap accessible
- attachment button tetap accessible
- helper text tidak menyebabkan composer terlalu tinggi

Perhatikan terutama viewport sekitar:

```text
320px
375px
390px
414px
```

---

# 17. RESPONSIVE BREAKPOINTS

Jangan membuat breakpoint random.

Gunakan breakpoint yang sudah digunakan project.

Pastikan layout diuji pada:

```text
320
375
390
414
768
1024
1280
1440
```

---

# 18. CONSISTENCY

Semua komponen harus terasa berasal dari produk yang sama.

Periksa secara khusus:

- border radius
- spacing
- gap
- padding
- icon size
- icon alignment
- typography hierarchy
- button height
- input height
- card height
- section spacing
- content width
- alignment

**Jangan memperbaiki satu komponen dengan membuat style yang bertentangan dengan komponen lainnya.**

---

# 19. PROPORTION

Perhatikan proporsi secara keseluruhan.

UI saat ini memiliki masalah:

- center terlalu kosong
- sidebar terlalu banyak card
- right sidebar terlalu tinggi
- beberapa component terlalu besar dibanding informasi yang ditampilkan

Perbaiki proporsi tersebut.

Target:

```text
Sidebar       → compact
Chat          → dominant
Right panel   → contextual + compact
```

Chat harus menjadi visual focus utama.

---

# 20. DO NOT OVERDESIGN

Jangan menambahkan:

- gradient baru
- decorative background
- floating blobs
- glassmorphism berlebihan
- shadow besar
- animasi berlebihan
- card tambahan
- separator berlebihan
- icon dekoratif yang tidak memiliki fungsi

UI harus terlihat **mahal karena spacing dan hierarchy yang bagus**, bukan karena banyak dekorasi.

---

# 21. IMPORTANT: PRESERVE FUNCTIONALITY

Jangan merusak functionality existing.

Jangan mengubah tanpa alasan:

- API
- database
- authentication
- state management
- routing
- chatbot logic
- memory
- conversation history
- spending
- schedule
- file handling

Fokus pada UI/layout.

Jika component perlu direstrukturisasi untuk responsive behavior, behavior existing harus tetap berfungsi.

---

# 22. IMPLEMENTATION STRATEGY

Sebelum coding:

1. Inspect existing layout.
2. Inspect existing components.
3. Inspect existing design system.
4. Identifikasi component yang sudah reusable.
5. Jangan membuat duplicate component.
6. Identifikasi desktop layout problems.
7. Identifikasi mobile layout problems.

Kemudian implementasikan perbaikan secara bertahap:

### Phase 1
Fix global page shell dan 3-column layout.

### Phase 2
Fix sidebar.

### Phase 3
Fix center chat workspace.

### Phase 4
Fix message composer.

### Phase 5
Fix right contextual sidebar.

### Phase 6
Fix mobile layout.

### Phase 7
Visual QA seluruh halaman.

---

# 23. FINAL ACCEPTANCE CRITERIA

Jangan anggap selesai hanya karena aplikasi berhasil compile.

UI dianggap selesai jika:

- desktop terlihat rapi
- mobile terlihat rapi
- tidak ada horizontal overflow
- tidak ada overlapping
- tidak ada whitespace absurd
- tidak ada component yang terlalu besar
- tidak ada component yang terlalu kecil
- sidebar compact
- center chat menjadi visual focus
- right sidebar compact
- spacing konsisten
- alignment konsisten
- component reuse konsisten
- existing design system tetap digunakan
- functionality tidak rusak

Target akhirnya:

> **Hana harus terasa seperti aplikasi desktop AI/productivity modern yang matang dan polished.**

Bukan dashboard.

Bukan landing page.

Bukan kumpulan card.

**Satu cohesive application shell dengan chat sebagai pusat pengalaman.**

---

## IMPORTANT

**Jangan hanya melakukan perubahan CSS secara random sampai terlihat bagus.**

Pahami terlebih dahulu struktur layout existing, kemudian perbaiki **root cause** dari masalah spacing, sizing, alignment, dan responsive behavior.

Jika harus memilih antara:

**lebih banyak dekorasi**

vs.

**layout yang lebih rapi dan konsisten**

selalu pilih **layout yang lebih rapi dan konsisten**.

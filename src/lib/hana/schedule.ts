import { Type } from "@google/genai";
import { z } from "zod";

const TIME_RANGE_SEPARATOR = /\s*(?:-|–|—|s\/d|s\.d\.|s\.d|sd|sampai|to)\s*/i;

const HARI_MAP: Record<string, number> = {
  senin: 1,
  monday: 1,
  mon: 1,
  selasa: 2,
  tuesday: 2,
  tue: 2,
  rabu: 3,
  wednesday: 3,
  wed: 3,
  kamis: 4,
  thursday: 4,
  thu: 4,
  jumat: 5,
  "jum'at": 5,
  jumaat: 5,
  friday: 5,
  fri: 5,
  sabtu: 6,
  saturday: 6,
  sat: 6,
  minggu: 7,
  ahad: 7,
  sunday: 7,
  sun: 7,
};

const BULAN_MAP: Record<string, string> = {
  januari: "01",
  jan: "01",
  februari: "02",
  feb: "02",
  maret: "03",
  mar: "03",
  april: "04",
  apr: "04",
  mei: "05",
  may: "05",
  juni: "06",
  jun: "06",
  juli: "07",
  jul: "07",
  agustus: "08",
  agu: "08",
  ags: "08",
  aug: "08",
  september: "09",
  sep: "09",
  oktober: "10",
  okt: "10",
  oct: "10",
  november: "11",
  nov: "11",
  desember: "12",
  des: "12",
  dec: "12",
};

export function cleanString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const s = val.trim();
  const lower = s.toLowerCase();
  if (
    !s ||
    lower === "-" ||
    lower === "null" ||
    lower === "none" ||
    lower === "undefined" ||
    lower === "tidak ada" ||
    lower === "n/a"
  ) {
    return null;
  }
  return s;
}

export function cleanRoom(raw: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  let s = raw.trim();
  s = s.replace(/^(?:ruang(?:an)?|room)\s*[:=-]?\s*/i, "").trim();
  return cleanString(s);
}

export function parseTime(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const s = val.trim().replace(/\s*(?:WIB|WITA|WIT|UTC|GMT)\s*/gi, "");
  const m = s.match(/^(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  const hour = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (hour < 0 || hour > 23 || min < 0 || min > 59) return null;
  return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function addMinutesToTime(time: string, minutes: number): string | null {
  const m = time.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  const total = parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + minutes;
  if (total >= 24 * 60) return null;
  const h = Math.floor(total / 60);
  const min = total % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function detectSks(text?: string | null): number | null {
  if (!text) return null;
  const m = text.match(/(?:sks\s*[:=]?\s*|\b)([1-6])\s*sks\b/i);
  if (m && m[1]) return parseInt(m[1], 10);
  const alt = text.match(/\b([1-6])\s*(?:sks|credit|s)\b/i);
  if (alt && alt[1]) return parseInt(alt[1], 10);
  return null;
}

// Mengenali format kolom gabungan: misal "Kamis, 15:30-16:45 Ruang R. KULIAH CU 206"
export function parseCombinedSchedule(
  text: string
): { day: number | null; start: string; end: string; room: string | null }[] {
  if (!text || typeof text !== "string") return [];
  const pattern =
    /(Senin|Selasa|Rabu|Kamis|Jum\'?at|Sabtu|Minggu|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)[,\s]+(\d{1,2}[:.]\d{2})\s*(?:-|–|—|s\/d|sd|s\.d\.|sampai|to)\s*(\d{1,2}[:.]\d{2})(?:[,\s]+(?:Ruang|Ruangan|Room)?\s*[:=-]?\s*([^;\n\/]+))?/gi;
  const results: { day: number | null; start: string; end: string; room: string | null }[] = [];
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    const dayName = m[1].toLowerCase();
    const day = HARI_MAP[dayName] ?? null;
    const start = m[2].replace(".", ":").padStart(5, "0");
    const end = m[3].replace(".", ":").padStart(5, "0");
    const room = cleanRoom(m[4] || null);
    results.push({ day, start, end, room });
  }
  return results;
}

export function extractTimeRange(
  rawStart: unknown,
  rawEnd: unknown,
  contextText?: string | null
): { startTime: string | null; endTime: string | null } {
  let startTime = parseTime(rawStart);
  let endTime = parseTime(rawEnd);

  // Jika rawStart berisi rentang waktu (misal "08.00 - 09.40" atau "08:00 s/d 10:30" atau "15:30-16:45")
  if (typeof rawStart === "string" && TIME_RANGE_SEPARATOR.test(rawStart)) {
    const parts = rawStart.split(TIME_RANGE_SEPARATOR);
    if (parts.length >= 2) {
      const pStart = parseTime(parts[0]);
      const pEnd = parseTime(parts[1]);
      if (pStart) startTime = pStart;
      if (pEnd && !endTime) endTime = pEnd;
    }
  }

  // Jika rawEnd berisi rentang waktu
  if (typeof rawEnd === "string" && TIME_RANGE_SEPARATOR.test(rawEnd)) {
    const parts = rawEnd.split(TIME_RANGE_SEPARATOR);
    if (parts.length >= 2) {
      const pStart = parseTime(parts[0]);
      const pEnd = parseTime(parts[1]);
      if (!startTime && pStart) startTime = pStart;
      if (pEnd) endTime = pEnd;
    }
  }

  // Jika jam mulai ada tetapi jam selesai belum ada, hitung dari jumlah SKS jika tersedia
  if (startTime && !endTime && contextText) {
    const sks = detectSks(contextText);
    if (sks) {
      // Standar 1 SKS tatap muka = 50 menit di perguruan tinggi Indonesia
      const durasiMenit = sks * 50;
      const hitungSelesai = addMinutesToTime(startTime, durasiMenit);
      if (hitungSelesai) {
        endTime = hitungSelesai;
      }
    }
  }

  return { startTime, endTime };
}

export function parseDayOfWeek(val: unknown): number | null {
  if (typeof val === "number" && Number.isInteger(val) && val >= 1 && val <= 7) {
    return val;
  }
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    const num = parseInt(s, 10);
    if (!isNaN(num) && num >= 1 && num <= 7) return num;
    if (HARI_MAP[s]) return HARI_MAP[s];
  }
  return null;
}

export function parseEventDate(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const s = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}[/.]\d{2}[/.]\d{2}$/.test(s)) return s.replace(/[/.]/g, "-");

  const dmyMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, "0");
    const m = dmyMatch[2].padStart(2, "0");
    const y = dmyMatch[3];
    return `${y}-${m}-${d}`;
  }

  const textMatch = s.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
  if (textMatch) {
    const d = textMatch[1].padStart(2, "0");
    const bKey = textMatch[2].toLowerCase();
    const m = BULAN_MAP[bKey];
    const y = textMatch[3];
    if (m) return `${y}-${m}-${d}`;
  }
  return null;
}

export function parseType(
  val: unknown,
  title?: string | null,
  notes?: string | null
): "kuliah" | "ujian" | "lainnya" {
  if (val === "kuliah" || val === "ujian" || val === "lainnya") {
    return val;
  }
  const gabung = `${val ?? ""} ${title ?? ""} ${notes ?? ""}`.toLowerCase();
  if (
    gabung.includes("ujian") ||
    gabung.includes("uts") ||
    gabung.includes("uas") ||
    gabung.includes("evaluasi") ||
    gabung.includes("midterm") ||
    gabung.includes("final exam")
  ) {
    return "ujian";
  }
  if (
    gabung.includes("kuliah") ||
    gabung.includes("praktikum") ||
    gabung.includes("responsi") ||
    gabung.includes("kelas") ||
    gabung.includes("teori")
  ) {
    return "kuliah";
  }
  return "kuliah";
}

// Satu baris jadwal hasil ekstraksi / input manual.
export const jadwalBaris = z.object({
  type: z.enum(["kuliah", "ujian", "lainnya"]).catch("kuliah"),
  title: z.string().trim().min(1).max(200),
  day_of_week: z.number().int().min(1).max(7).nullable().catch(null),
  event_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .catch(null),
  start_time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .catch(null),
  end_time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .catch(null),
  room: z.string().trim().max(120).nullable().catch(null),
  lecturer: z.string().trim().max(120).nullable().catch(null),
  notes: z.string().trim().max(500).nullable().catch(null),
});

export type JadwalBaris = z.infer<typeof jadwalBaris>;

function normalizeRawItems(
  raw: unknown,
  lastKnownDay: number | null
): { items: JadwalBaris[]; updatedDay: number | null } {
  if (!raw || typeof raw !== "object") return { items: [], updatedDay: lastKnownDay };
  const obj = raw as Record<string, unknown>;

  const titleRaw =
    obj.title ??
    obj.name ??
    obj.nama ??
    obj.mata_kuliah ??
    obj.matakuliah ??
    obj.nama_matkul ??
    obj.subject ??
    obj.course ??
    obj.acara;

  if (!titleRaw || typeof titleRaw !== "string" || !titleRaw.trim()) {
    return { items: [], updatedDay: lastKnownDay };
  }

  const title = titleRaw.trim().slice(0, 200);
  const notesRaw = obj.notes ?? obj.catatan ?? obj.keterangan ?? obj.desc ?? obj.description;
  const notesStr = typeof notesRaw === "string" ? notesRaw.trim() : null;

  const roomRaw = obj.room ?? obj.ruang ?? obj.ruangan ?? obj.tempat ?? obj.lokasi ?? obj.kelas;
  const lecturerRaw = obj.lecturer ?? obj.dosen ?? obj.pengampu ?? obj.dosen_pengampu;

  const cleanedLecturer = cleanString(lecturerRaw)?.slice(0, 120) ?? null;
  const cleanedNotes = cleanString(notesStr)?.slice(0, 500) ?? null;
  const initialRoom = cleanRoom(typeof roomRaw === "string" ? roomRaw : null)?.slice(0, 120) ?? null;

  const type = parseType(obj.type ?? obj.tipe ?? obj.kategori, title, notesStr);
  const eventDate = parseEventDate(obj.event_date ?? obj.tanggal ?? obj.date);

  // 1. Cek format gabungan seperti: "Kamis, 15:30-16:45 Ruang R. KULIAH CU 206"
  // yang sering tercantum dalam kolom 'jadwal', 'waktu_ruang', 'start_time', 'notes', dll.
  const candidateTexts: string[] = [];
  for (const k of [
    "jadwal",
    "waktu_ruang",
    "schedule",
    "waktu",
    "time",
    "start_time",
    "end_time",
    "room",
    "notes",
  ]) {
    const val = obj[k];
    if (typeof val === "string" && val.trim()) {
      candidateTexts.push(val);
    }
  }

  const combinedMatches: { day: number | null; start: string; end: string; room: string | null }[] = [];
  for (const text of candidateTexts) {
    const parsed = parseCombinedSchedule(text);
    if (parsed.length > 0) {
      combinedMatches.push(...parsed);
    }
  }

  if (combinedMatches.length > 0) {
    const items: JadwalBaris[] = [];
    for (const match of combinedMatches) {
      if (match.day !== null) {
        lastKnownDay = match.day;
      }
      const finalRoom = match.room || initialRoom;
      const parsed = jadwalBaris.safeParse({
        type,
        title,
        day_of_week: match.day ?? lastKnownDay,
        event_date: eventDate,
        start_time: match.start,
        end_time: match.end,
        room: finalRoom,
        lecturer: cleanedLecturer,
        notes: cleanedNotes,
      });
      if (parsed.success) {
        items.push(parsed.data);
      }
    }
    if (items.length > 0) {
      return { items, updatedDay: lastKnownDay };
    }
  }

  // 2. Format standar biasa (kolom jam mulai / jam selesai terpisah)
  const rawStart =
    obj.start_time ?? obj.jam_mulai ?? obj.waktu_mulai ?? obj.jam ?? obj.waktu ?? obj.time;
  const rawEnd = obj.end_time ?? obj.jam_selesai ?? obj.waktu_selesai;

  const { startTime, endTime } = extractTimeRange(
    rawStart,
    rawEnd,
    `${title} ${notesStr ?? ""}`
  );

  let dayOfWeek = parseDayOfWeek(obj.day_of_week ?? obj.hari ?? obj.day);
  if (dayOfWeek !== null) {
    lastKnownDay = dayOfWeek;
  } else if (type === "kuliah" && !eventDate && lastKnownDay !== null) {
    dayOfWeek = lastKnownDay;
  }

  const parsed = jadwalBaris.safeParse({
    type,
    title,
    day_of_week: dayOfWeek,
    event_date: eventDate,
    start_time: startTime,
    end_time: endTime,
    room: initialRoom,
    lecturer: cleanedLecturer,
    notes: cleanedNotes,
  });

  return {
    items: parsed.success ? [parsed.data] : [],
    updatedDay: lastKnownDay,
  };
}

// Ambil baris valid dari array mentah (dukung pembungkus objek & normalisasi otomatis).
export function saringBaris(masuk: unknown): JadwalBaris[] {
  let list = masuk;
  if (list && typeof list === "object" && !Array.isArray(list)) {
    for (const k of ["schedules", "jadwal", "items", "data", "rows", "events", "results"]) {
      if (Array.isArray((list as Record<string, unknown>)[k])) {
        list = (list as Record<string, unknown>)[k];
        break;
      }
    }
  }

  if (!Array.isArray(list)) return [];

  const hasil: JadwalBaris[] = [];
  let currentDay: number | null = null;

  for (const b of list) {
    const { items, updatedDay } = normalizeRawItems(b, currentDay);
    currentDay = updatedDay;
    for (const item of items) {
      hasil.push(item);
    }
  }

  return hasil;
}

export const SKEMA_EKSTRAK = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      type: {
        type: Type.STRING,
        description: "Salah satu: kuliah, ujian, lainnya.",
      },
      title: {
        type: Type.STRING,
        description: "Nama mata kuliah atau kegiatan (contoh: 'Pemrograman Web', 'Kalkulus II').",
      },
      day_of_week: {
        type: Type.INTEGER,
        description: "1-7 (Senin=1, Selasa=2, Rabu=3, Kamis=4, Jumat=5, Sabtu=6, Minggu=7) untuk hari kuliah rutin.",
        nullable: true,
      },
      event_date: {
        type: Type.STRING,
        description: "Tanggal kegiatan format YYYY-MM-DD khusus ujian / kegiatan sekali jalan. null untuk jadwal rutin mingguan.",
        nullable: true,
      },
      start_time: {
        type: Type.STRING,
        description: "Jam mulai format 24 jam HH:mm (contoh '15:30', '08:00').",
        nullable: true,
      },
      end_time: {
        type: Type.STRING,
        description: "Jam selesai format 24 jam HH:mm (contoh '16:45', '09:40'). Wajib diekstrak dari rentang waktu dokumen (misal '15:30-16:45' -> end_time='16:45').",
        nullable: true,
      },
      room: {
        type: Type.STRING,
        description: "Ruang kelas/lab/lokasi (contoh: 'R. KULIAH CU 206', 'Lab 2'). Jangan sertakan kata awalan 'Ruang'.",
        nullable: true,
      },
      lecturer: {
        type: Type.STRING,
        description: "Nama dosen pengampu beserta gelar jika ada.",
        nullable: true,
      },
      notes: {
        type: Type.STRING,
        description: "Catatan seperti kode matkul, SKS, kelas, semester.",
        nullable: true,
      },
    },
    required: ["type", "title"],
  },
};

export function buildPromptEkstrak(docInfo?: { name?: string; category?: string }): string {
  const infoTambahan = docInfo
    ? `\nInformasi berkas yang diunggah pengguna:\n- Nama berkas: "${docInfo.name ?? "berkas"}"\n- Kategori berkas: "${docInfo.category ?? "jadwal_kuliah"}"\n`
    : "";

  return `Kamu adalah asisten AI pembaca dokumen akademik yang sangat teliti dan akurat.
${infoTambahan}
TUGAS UTAMA:
Ekstrak SEMUA jadwal kuliah / ujian / agenda akademik dari dokumen ini ke dalam JSON array sesuai skema.

PANDUAN EKSTRAKSI DETAIL:

1. FORMAT GABUNGAN 'HARI, JAM-JAM RUANG' (SANGAT UMUM DI PDF KRS / JADWAL KULIAH):
Banyak jadwal kuliah mencantumkan kolom "Jadwal" atau "Waktu & Ruang" yang menggabungkan seluruh informasi ke dalam satu teks, contoh:
"Kamis, 15:30-16:45 Ruang R. KULIAH CU 206"
Wajib kamu pecah secara presisi:
- day_of_week: 4 (karena hari Kamis)
- start_time: "15:30"
- end_time: "16:45"
- room: "R. KULIAH CU 206" (jangan masukkan kata awalan 'Ruang')

Contoh lain:
"Jumat, 07.30 - 09.10 Ruang Lab Komputer 1"
Dipecah menjadi:
- day_of_week: 5 (Jumat)
- start_time: "07:30"
- end_time: "09:10"
- room: "Lab Komputer 1"

PENTING - MULTI SESI: Jika satu mata kuliah memiliki lebih dari satu jadwal (misal: kuliah teori di hari Senin dan praktikum di hari Kamis):
"Senin, 08:00-09:40 Ruang CU 101"
"Kamis, 15:30-16:45 Ruang R. KULIAH CU 206"
MAKA PISAHKAN MENJADI DUA OBJEK DALAM ARRAY dengan title yang sama, agar kedua sesi perkuliahan tersimpan!

2. WAKTU SELESAI (end_time) & WAKTU MULAI (start_time):
- Format waktu WAJIB dinormalisasi ke 24 jam 'HH:mm' (contoh: "15:30", "16:45", "08:00", "09:40"). Ubah tanda titik (.) menjadi titik dua (:).
- Pisahkan jam mulai dan jam selesai ke dua properti berbeda ('start_time' dan 'end_time').
- Jika pada dokumen tertulis rentang seperti "15:30-16:45", "08.00 - 09.40", "07.30 s/d 10.00", atau "08.00-selesai", JANGAN PERNAH menyatukan keduanya di start_time saja dan membiarkan end_time kosong!
- JIKA JAM SELESAI TIDAK TERTULIS EKSPLISIT:
  * Cari jumlah SKS atau jam perkuliahan di baris tersebut.
  * Di perguruan tinggi Indonesia, 1 SKS tatap muka = 50 menit:
    - 1 SKS = 50 menit
    - 2 SKS = 100 menit (1 jam 40 menit, misal: 08:00 -> 09:40)
    - 3 SKS = 150 menit (2 jam 30 menit, misal: 08:00 -> 10:30)
    - 4 SKS = 200 menit (3 jam 20 menit, misal: 08:00 -> 11:20)
    Tambahkan durasi tersebut ke jam mulai untuk mengisi end_time!
  * Jika dokumen memakai kode sesi / 'Jam Ke' (contoh: "Jam ke 1-2"), cek apakah ada tabel keterangan jam/sesi di dokumen (misal Jam 1 = 07.30-08.20, Jam 2 = 08.20-09.10) lalu isi jam riilnya.

3. HARI (day_of_week):
- Gunakan angka 1 sampai 7: 1=Senin, 2=Selasa, 3=Rabu, 4=Kamis, 5=Jumat, 6=Sabtu, 7=Minggu.
- TABEL DENGAN SEL TERGABUNG (MERGED CELLS): Jika nama hari hanya ditulis di baris pertama suatu kelompok hari (misal 'SENIN' di atas, lalu baris matkul berikutnya di bawahnya kosong), pastikan semua mata kuliah di blok hari tersebut tetap diisi dengan day_of_week yang sama (misal 1 untuk hari Senin).

4. TIPE (type) & TANGGAL (event_date):
- Untuk kuliah mingguan rutin: type = "kuliah", day_of_week = 1-7, event_date = null.
- Untuk UTS, UAS, Ujian Praktikum, atau agenda bertanggal spesifik: type = "ujian", event_date = "YYYY-MM-DD", dan isi juga day_of_week jika harinya diketahui.
- Untuk agenda lainnya: type = "lainnya".

5. JUDUL (title):
- Tuliskan nama mata kuliah secara bersih (contoh: "Pemrograman Web", "Struktur Data").
- Jika ada kelas (contoh: "Kelas A", "Kelas 2B"), sertakan di nama mata kuliah (contoh: "Pemrograman Web (Kelas A)").
- Simpan kode mata kuliah yang panjang di notes jika diperlukan.

6. RUANG (room) & DOSEN (lecturer):
- Ekstrak nama ruangan/lab/gedung/media (contoh: "R. KULIAH CU 206", "Lab 2", "Zoom") ke 'room'.
- Ekstrak nama dosen lengkap dengan gelar jika ada ke 'lecturer'.

7. CATATAN (notes):
- Tuliskan informasi pendukung seperti kode matkul, SKS, semester, atau pengumuman terkait.

Pastikan tidak ada jadwal yang terlewat. Kembalikan HANYA JSON array.`;
}

export const PROMPT_EKSTRAK = buildPromptEkstrak();

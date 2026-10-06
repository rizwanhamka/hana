import { Type } from "@google/genai";
import { z } from "zod";

// Satu baris jadwal hasil ekstraksi / input manual.
export const jadwalBaris = z.object({
  type: z.enum(["kuliah", "ujian", "lainnya"]).catch("lainnya"),
  title: z.string().trim().min(1).max(200),
  day_of_week: z.number().int().min(1).max(7).nullable().catch(null),
  event_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .catch(null),
  start_time: z
    .string()
    .regex(/^\d{2}:\d{2}/)
    .transform((v) => v.slice(0, 5))
    .nullable()
    .catch(null),
  end_time: z
    .string()
    .regex(/^\d{2}:\d{2}/)
    .transform((v) => v.slice(0, 5))
    .nullable()
    .catch(null),
  room: z.string().trim().max(120).nullable().catch(null),
  lecturer: z.string().trim().max(120).nullable().catch(null),
  notes: z.string().trim().max(500).nullable().catch(null),
});

export type JadwalBaris = z.infer<typeof jadwalBaris>;

// Ambil baris valid dari array mentah (baris rusak dibuang satu per satu).
export function saringBaris(masuk: unknown): JadwalBaris[] {
  if (!Array.isArray(masuk)) return [];
  const hasil: JadwalBaris[] = [];
  for (const b of masuk) {
    const p = jadwalBaris.safeParse(b);
    if (p.success) hasil.push(p.data);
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
      title: { type: Type.STRING, description: "Nama mata kuliah / acara." },
      day_of_week: {
        type: Type.INTEGER,
        description: "1-7 (Senin=1) untuk jadwal rutin. null untuk event sekali.",
      },
      event_date: {
        type: Type.STRING,
        description: "Tanggal YYYY-MM-DD untuk ujian/event sekali. null untuk rutin.",
      },
      start_time: { type: Type.STRING, description: "Jam mulai HH:mm." },
      end_time: { type: Type.STRING, description: "Jam selesai HH:mm." },
      room: { type: Type.STRING },
      lecturer: { type: Type.STRING },
      notes: { type: Type.STRING },
    },
    required: ["type", "title"],
  },
};

export const PROMPT_EKSTRAK = `Ekstrak semua jadwal dari dokumen ini. Kembalikan JSON array berisi:
type (kuliah|ujian|lainnya), title, day_of_week (1-7, Senin=1) ATAU event_date (YYYY-MM-DD),
start_time (HH:mm), end_time (HH:mm), room, lecturer, notes.
Jangan mengarang; isi null jika tidak ada.`;

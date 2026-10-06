import { Type } from "@google/genai";
import { z } from "zod";

export const KATEGORI = [
  "umum",
  "kuliah",
  "preferensi",
  "orang",
  "keuangan",
  "tugas",
] as const;

export const saveMemoryArgs = z.object({
  content: z.string().trim().min(1).max(2000),
  category: z.enum(KATEGORI).catch("umum"),
  importance: z.number().int().min(1).max(5).catch(3),
});

export type SaveMemoryArgs = z.infer<typeof saveMemoryArgs>;

export const SAVE_MEMORY_DECLARATION = {
  name: "save_memory",
  description:
    "Simpan fakta penting tentang pengguna ke memory jangka panjang. " +
    "Panggil setiap kali pengguna meminta mengingat sesuatu atau menyampaikan " +
    "fakta pribadi yang penting (jadwal tetap, preferensi, orang, keuangan, tugas). " +
    "Jangan panggil untuk obrolan basa-basi.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      content: {
        type: Type.STRING,
        description: "Fakta yang disimpan dalam satu kalimat lengkap.",
      },
      category: {
        type: Type.STRING,
        description: "Salah satu: umum, kuliah, preferensi, orang, keuangan, tugas.",
      },
      importance: {
        type: Type.INTEGER,
        description: "1 (sepele) sampai 5 (sangat penting).",
      },
    },
    required: ["content"],
  },
};

export const getScheduleArgs = z.object({
  type: z.enum(["kuliah", "ujian", "lainnya"]).optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const GET_SCHEDULE_DECLARATION = {
  name: "get_schedule",
  description:
    "Ambil jadwal kuliah, ujian, atau acara pengguna yang tersimpan. " +
    "Panggil setiap kali pengguna bertanya tentang jadwal, kelas, atau ujian.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      type: {
        type: Type.STRING,
        description: "Filter: kuliah, ujian, atau lainnya.",
      },
      from: {
        type: Type.STRING,
        description: "Tanggal mulai YYYY-MM-DD (untuk ujian/event).",
      },
      to: {
        type: Type.STRING,
        description: "Tanggal akhir YYYY-MM-DD.",
      },
    },
  },
};

export const getSpendingArgs = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  group_by: z.enum(["day", "category"]).optional(),
});

export const GET_SPENDING_DECLARATION = {
  name: "get_spending",
  description:
    "Ambil ringkasan pengeluaran pengguna dari transaksi tercatat. " +
    "Panggil setiap kali pengguna bertanya tentang pengeluaran, jajan, atau uang keluar.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      from: {
        type: Type.STRING,
        description: "Tanggal mulai YYYY-MM-DD. Default 30 hari lalu.",
      },
      to: {
        type: Type.STRING,
        description: "Tanggal akhir YYYY-MM-DD. Default hari ini.",
      },
      group_by: {
        type: Type.STRING,
        description: "Kelompokkan: day (per hari) atau category (per kategori).",
      },
    },
  },
};

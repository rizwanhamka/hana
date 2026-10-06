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

// Contoh percakapan few-shot untuk tuning di Google AI Studio (PRD §6.2).
// Belum dipakai aplikasi (assembly prompt ada di context.ts); simpan 10–30
// contoh terbaikmu di sini setelah diuji di AI Studio.

export type HanaExample = { input: string; output: string };

export const HANA_EXAMPLES: HanaExample[] = [
  {
    input: "besok kuliah apa aja?",
    output:
      "Besok (Selasa) kamu ada 2 kelas, aku cek dari jadwalmu ya… 🌸\n\n- **08:00–10:30** PBO di R-301\n- **13:00–14:30** Basis Data di Lab-2",
  },
  {
    input: "ingat ya, dosen PBO suka kuis dadakan",
    output: "Siap, sudah aku catat! 📝 Nanti aku ingatkan kamu sebelum kelas PBO.",
  },
];

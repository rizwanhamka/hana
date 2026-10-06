import type { SupabaseClient } from "@supabase/supabase-js";
import { HANA_PERSONA } from "./persona";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

type MemoryRow = { content: string; category: string; importance: number };
type ScheduleRow = {
  type: string;
  title: string;
  day_of_week: number | null;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  room: string | null;
  lecturer: string | null;
};

const jam = (t: string | null) => (t ? t.slice(0, 5) : null);

/** Susun system instruction: persona + memory aktif + jadwal relevan (PRD §6.3). */
export async function buildSystemInstruction(
  supabase: SupabaseClient,
  userId: string
): Promise<string> {
  const bagian = [HANA_PERSONA];

  const { data: memories } = await supabase
    .from("memories")
    .select("content, category, importance")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("importance", { ascending: false })
    .limit(30);

  const daftar = (memories ?? []) as MemoryRow[];
  bagian.push(
    daftar.length > 0
      ? `MEMORY tentang pengguna:\n${daftar
          .map((m) => `- [${m.category}] ${m.content}`)
          .join("\n")}`
      : "MEMORY tentang pengguna: (belum ada)"
  );

  const { data: schedules } = await supabase
    .from("schedules")
    .select(
      "type, title, day_of_week, event_date, start_time, end_time, room, lecturer"
    )
    .eq("user_id", userId)
    .or("type.eq.kuliah,event_date.gte." + new Date().toISOString().slice(0, 10))
    .limit(100);

  const jadwal = (schedules ?? []) as ScheduleRow[];
  if (jadwal.length > 0) {
    const baris = jadwal.map((s) => {
      const kapan =
        s.day_of_week != null
          ? `setiap ${HARI[s.day_of_week - 1] ?? "?"}`
          : s.event_date ?? "";
      const waktu =
        jam(s.start_time) != null ? `${jam(s.start_time)}–${jam(s.end_time) ?? "?"}` : "";
      const tempat = [s.room, s.lecturer ? `(${s.lecturer})` : null]
        .filter(Boolean)
        .join(" ");
      return `- [${s.type}] ${s.title} ${kapan} ${waktu} ${tempat}`.trim();
    });
    bagian.push(`JADWAL pengguna:\n${baris.join("\n")}`);
  } else {
    bagian.push("JADWAL pengguna: (belum ada)");
  }

  return bagian.join("\n\n");
}

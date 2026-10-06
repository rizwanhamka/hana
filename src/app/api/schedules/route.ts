import { NextResponse } from "next/server";
import { z } from "zod";
import { jadwalBaris } from "@/lib/hana/schedule";
import { createClient } from "@/lib/supabase/server";

const KOLOM =
  "id, type, title, day_of_week, event_date, start_time, end_time, room, lecturer, notes";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("schedules")
    .select(KOLOM)
    .eq("user_id", user.id)
    .order("type")
    .order("day_of_week", { ascending: true, nullsFirst: false })
    .order("event_date", { ascending: true, nullsFirst: false })
    .limit(500);

  if (error)
    return NextResponse.json({ error: "Gagal memuat jadwal." }, { status: 500 });
  return NextResponse.json(data);
}

const simpanBody = z.object({
  documentId: z.string().uuid(),
  schedules: z.array(jadwalBaris).min(1).max(200),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = simpanBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const { data: doc } = await supabase
    .from("documents")
    .select("id")
    .eq("id", parsed.data.documentId)
    .eq("user_id", user.id)
    .single();
  if (!doc)
    return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });

  // Simpan ulang: hapus hasil lama dokumen ini, masukkan yang baru.
  await supabase.from("schedules").delete().eq("document_id", doc.id);
  const { error } = await supabase.from("schedules").insert(
    parsed.data.schedules.map((s) => ({
      user_id: user.id,
      document_id: doc.id,
      ...s,
    }))
  );
  if (error)
    return NextResponse.json({ error: "Gagal menyimpan jadwal." }, { status: 500 });
  return NextResponse.json({ count: parsed.data.schedules.length });
}

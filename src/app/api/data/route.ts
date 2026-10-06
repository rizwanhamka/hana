import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [conversations, messages, memories, documents, schedules, transactions] =
    await Promise.all([
      supabase.from("conversations").select("*").eq("user_id", user.id),
      supabase.from("messages").select("*").eq("user_id", user.id),
      supabase.from("memories").select("*").eq("user_id", user.id),
      supabase.from("documents").select("*").eq("user_id", user.id),
      supabase.from("schedules").select("*").eq("user_id", user.id),
      supabase.from("transactions").select("*").eq("user_id", user.id),
    ]);

  const body = JSON.stringify(
    {
      diekspor_pada: new Date().toISOString(),
      conversations: conversations.data ?? [],
      messages: messages.data ?? [],
      memories: memories.data ?? [],
      documents: documents.data ?? [],
      schedules: schedules.data ?? [],
      transactions: transactions.data ?? [],
    },
    null,
    2
  );
  const tanggal = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="hana-export-${tanggal}.json"`,
    },
  });
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Hapus file Storage dulu.
  const { data: files } = await supabase.storage
    .from("hana-files")
    .list(user.id, { limit: 1000 });
  if (files && files.length > 0) {
    await supabase.storage
      .from("hana-files")
      .remove(files.map((f) => `${user.id}/${f.name}`));
  }

  // Hapus baris (urutan anak → induk; cascade jadi pengaman).
  for (const tabel of [
    "transactions",
    "schedules",
    "documents",
    "memories",
    "messages",
    "conversations",
    "integrations",
  ]) {
    const { error } = await supabase.from(tabel).delete().eq("user_id", user.id);
    if (error) {
      return NextResponse.json({ error: "Gagal menghapus semua data." }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true });
}

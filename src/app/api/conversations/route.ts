import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const listQuery = z.object({
  archived: z.enum(["true", "false"]).default("false"),
});

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const parsed = listQuery.safeParse({
    archived: searchParams.get("archived") ?? "false",
  });
  const archived = parsed.success ? parsed.data.archived === "true" : false;

  const { data, error } = await supabase
    .from("conversations")
    .select("id, title, is_archived, archived_at, created_at, updated_at")
    .eq("user_id", user.id)
    .eq("is_archived", archived)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error)
    return NextResponse.json({ error: "Gagal memuat obrolan." }, { status: 500 });
  return NextResponse.json(data);
}

const createBody = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = createBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: user.id, title: parsed.data.title ?? "Obrolan baru" })
    .select("id, title, is_archived, archived_at, created_at, updated_at")
    .single();

  if (error || !data)
    return NextResponse.json({ error: "Gagal membuat obrolan." }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

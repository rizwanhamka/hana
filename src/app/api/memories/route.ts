import { NextResponse } from "next/server";
import { z } from "zod";
import { KATEGORI } from "@/lib/hana/tools";
import { createClient } from "@/lib/supabase/server";

const listQuery = z.object({
  active: z.enum(["true", "false", "all"]).default("all"),
});

const createBody = z.object({
  content: z.string().trim().min(1).max(2000),
  category: z.enum(KATEGORI).default("umum"),
  importance: z.number().int().min(1).max(5).default(3),
});

const KOLOM = "id, content, category, importance, is_active, created_at, updated_at";

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const parsed = listQuery.safeParse({ active: searchParams.get("active") ?? "all" });
  const active = parsed.success ? parsed.data.active : "all";

  let q = supabase
    .from("memories")
    .select(KOLOM)
    .eq("user_id", user.id)
    .order("importance", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(200);
  if (active !== "all") q = q.eq("is_active", active === "true");

  const { data, error } = await q;
  if (error)
    return NextResponse.json({ error: "Gagal memuat memory." }, { status: 500 });
  return NextResponse.json(data);
}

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
    .from("memories")
    .insert({ user_id: user.id, ...parsed.data })
    .select(KOLOM)
    .single();

  if (error || !data)
    return NextResponse.json({ error: "Gagal menyimpan memory." }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

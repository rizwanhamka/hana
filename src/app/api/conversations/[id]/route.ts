import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid();

const patchBody = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    is_archived: z.boolean().optional(),
  })
  .refine((v) => v.title !== undefined || v.is_archived !== undefined, {
    message: "Tidak ada yang diubah.",
  });

async function milikSaya(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, id: string) {
  const { data } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .single();
  return !!data;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success)
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await milikSaya(supabase, user.id, id)))
    return NextResponse.json({ error: "Obrolan tidak ditemukan." }, { status: 404 });

  const [{ data: conversation }, { data: messages }] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, title, is_archived, archived_at, created_at, updated_at")
      .eq("id", id)
      .single(),
    supabase
      .from("messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true })
      .limit(500),
  ]);

  return NextResponse.json({ conversation, messages: messages ?? [] });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success)
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await milikSaya(supabase, user.id, id)))
    return NextResponse.json({ error: "Obrolan tidak ditemukan." }, { status: 404 });

  const parsed = patchBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const patch: { title?: string; is_archived?: boolean; archived_at?: string | null } = {};
  if (parsed.data.title !== undefined) patch.title = parsed.data.title;
  if (parsed.data.is_archived !== undefined) {
    patch.is_archived = parsed.data.is_archived;
    patch.archived_at = parsed.data.is_archived ? new Date().toISOString() : null;
  }

  const { data, error } = await supabase
    .from("conversations")
    .update(patch)
    .eq("id", id)
    .select("id, title, is_archived, archived_at, created_at, updated_at")
    .single();

  if (error || !data)
    return NextResponse.json({ error: "Gagal menyimpan perubahan." }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success)
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await milikSaya(supabase, user.id, id)))
    return NextResponse.json({ error: "Obrolan tidak ditemukan." }, { status: 404 });

  const { error } = await supabase.from("conversations").delete().eq("id", id);
  if (error)
    return NextResponse.json({ error: "Gagal menghapus obrolan." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

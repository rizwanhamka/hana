import { NextResponse } from "next/server";
import { z } from "zod";
import { KATEGORI } from "@/lib/hana/tools";
import { createClient } from "@/lib/supabase/server";

const idSchema = z.string().uuid();

const patchBody = z
  .object({
    content: z.string().trim().min(1).max(2000).optional(),
    category: z.enum(KATEGORI).optional(),
    importance: z.number().int().min(1).max(5).optional(),
    is_active: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "Tidak ada yang diubah.",
  });

const KOLOM = "id, content, category, importance, is_active, created_at, updated_at";

async function milikSaya(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  id: string
) {
  const { data } = await supabase
    .from("memories")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .single();
  return !!data;
}

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success)
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await milikSaya(supabase, user.id, id)))
    return NextResponse.json({ error: "Memory tidak ditemukan." }, { status: 404 });

  const parsed = patchBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const { data, error } = await supabase
    .from("memories")
    .update(parsed.data)
    .eq("id", id)
    .select(KOLOM)
    .single();

  if (error || !data)
    return NextResponse.json({ error: "Gagal menyimpan perubahan." }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success)
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await milikSaya(supabase, user.id, id)))
    return NextResponse.json({ error: "Memory tidak ditemukan." }, { status: 404 });

  const { error } = await supabase.from("memories").delete().eq("id", id);
  if (error)
    return NextResponse.json({ error: "Gagal menghapus memory." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const BATAS_BYTE = 10 * 1024 * 1024;
const TIPE_OK = ["application/pdf", "image/jpeg", "image/png"];
const KATEGORI_BERKAS = ["jadwal_kuliah", "jadwal_ujian", "tugas", "lainnya"];

const KOLOM =
  "id, name, category, mime_type, size_bytes, status, created_at";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("documents")
    .select(KOLOM)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error)
    return NextResponse.json({ error: "Gagal memuat berkas." }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File))
    return NextResponse.json({ error: "Tidak ada berkas yang diunggah." }, { status: 400 });
  if (!TIPE_OK.includes(file.type))
    return NextResponse.json(
      { error: "Format berkas harus PDF, JPG, atau PNG." },
      { status: 400 }
    );
  if (file.size > BATAS_BYTE || file.size === 0)
    return NextResponse.json(
      { error: "Ukuran berkas maksimal 10 MB." },
      { status: 400 }
    );

  const kat = z.enum(KATEGORI_BERKAS).catch("lainnya").parse(form?.get("category"));

  const aman =
    file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "berkas";
  const path = `${user.id}/${randomUUID()}-${aman}`;

  const { error: upErr } = await supabase.storage
    .from("hana-files")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: false,
    });
  if (upErr)
    return NextResponse.json({ error: "Gagal mengunggah berkas." }, { status: 500 });

  const { data, error } = await supabase
    .from("documents")
    .insert({
      user_id: user.id,
      name: file.name.slice(0, 200),
      category: kat,
      storage_path: path,
      mime_type: file.type,
      size_bytes: file.size,
    })
    .select(KOLOM)
    .single();

  if (error || !data) {
    await supabase.storage.from("hana-files").remove([path]);
    return NextResponse.json({ error: "Gagal menyimpan data berkas." }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}

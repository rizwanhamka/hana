import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const tanggal = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional();

const KOLOM =
  "id, source, merchant, amount, currency, category, occurred_at, snippet";

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const kini = new Date();
  const to =
    tanggal.safeParse(searchParams.get("to") ?? undefined).data ??
    kini.toISOString().slice(0, 10);
  const from =
    tanggal.safeParse(searchParams.get("from") ?? undefined).data ??
    new Date(kini.getTime() - 30 * 864e5).toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("transactions")
    .select(KOLOM)
    .eq("user_id", user.id)
    .gte("occurred_at", from)
    .lt("occurred_at", `${to}T23:59:59.999Z`)
    .order("occurred_at", { ascending: false })
    .limit(500);

  if (error)
    return NextResponse.json({ error: "Gagal memuat transaksi." }, { status: 500 });
  return NextResponse.json(data);
}

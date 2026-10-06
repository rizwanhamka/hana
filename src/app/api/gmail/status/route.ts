import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await supabase
    .from("integrations")
    .select("last_synced_at")
    .eq("user_id", user.id)
    .eq("provider", "gmail")
    .single();

  return NextResponse.json({
    connected: !!data,
    last_synced_at: data?.last_synced_at ?? null,
  });
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await supabase
    .from("integrations")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", "gmail");
  return NextResponse.json({ ok: true });
}

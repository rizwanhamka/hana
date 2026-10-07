import { NextResponse } from "next/server";
import { syncGmailUntukUser } from "@/lib/gmail/sync";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "GEMINI_API_KEY belum diisi." }, { status: 500 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: integ } = await supabase
    .from("integrations")
    .select("refresh_token_enc")
    .eq("user_id", user.id)
    .eq("provider", "gmail")
    .single();
  if (!integ)
    return NextResponse.json({ error: "Gmail belum terhubung." }, { status: 400 });

  try {
    const hasil = await syncGmailUntukUser(supabase, user.id, integ.refresh_token_enc);
    return NextResponse.json(hasil);
  } catch (err) {
    console.error("[api/gmail/sync] Gagal sinkronisasi Gmail:", err);
    return NextResponse.json(
      { error: "Gagal menyinkronkan Gmail. Coba hubungkan ulang." },
      { status: 502 }
    );
  }
}

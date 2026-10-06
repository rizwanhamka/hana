import { NextResponse } from "next/server";
import { syncGmailUntukUser } from "@/lib/gmail/sync";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET belum diisi." }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "GEMINI_API_KEY belum diisi." }, { status: 500 });
  }

  const admin = createAdminClient();
  const { data: semua } = await admin
    .from("integrations")
    .select("user_id, refresh_token_enc")
    .eq("provider", "gmail");

  const hasil: Record<string, unknown> = {};
  for (const integ of semua ?? []) {
    try {
      hasil[integ.user_id] = await syncGmailUntukUser(
        admin,
        integ.user_id,
        integ.refresh_token_enc
      );
    } catch {
      hasil[integ.user_id] = { error: "gagal" };
    }
  }
  return NextResponse.json(hasil);
}

import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { gmailAuthUrl } from "@/lib/gmail/oauth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const state = randomBytes(16).toString("hex");
    const res = NextResponse.redirect(gmailAuthUrl(state));
    res.cookies.set("gmail_state", state, {
      httpOnly: true,
      maxAge: 600,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Konfigurasi Gmail belum lengkap. Isi GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI." },
      { status: 500 }
    );
  }
}

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { encrypt } from "@/lib/crypto";
import { tukarKode } from "@/lib/gmail/oauth";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const ke = (q: string) => {
    const res = NextResponse.redirect(`${url.origin}/settings?gmail=${q}`);
    res.cookies.set("gmail_state", "", { maxAge: 0, path: "/" });
    return res;
  };

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = (await cookies()).get("gmail_state")?.value;

  if (url.searchParams.get("error") || !code || !state || state !== cookieState) {
    return ke("gagal");
  }

  try {
    const token = await tukarKode(code);
    if (!token.refresh_token) return ke("tanpa-token");
    await supabase.from("integrations").upsert(
      {
        user_id: user.id,
        provider: "gmail",
        refresh_token_enc: encrypt(token.refresh_token),
      },
      { onConflict: "user_id" }
    );
    return ke("ok");
  } catch {
    return ke("gagal");
  }
}

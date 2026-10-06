import "server-only";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/gmail.readonly";

function env() {
  const client_id = process.env.GOOGLE_CLIENT_ID;
  const client_secret = process.env.GOOGLE_CLIENT_SECRET;
  const redirect_uri = process.env.GOOGLE_REDIRECT_URI;
  if (!client_id || !client_secret || !redirect_uri) {
    throw new Error("GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI belum diisi.");
  }
  return { client_id, client_secret, redirect_uri };
}

export function gmailAuthUrl(state: string): string {
  const { client_id, redirect_uri } = env();
  const p = new URLSearchParams({
    client_id,
    redirect_uri,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
  });
  p.set("state", state);
  return `${AUTH_URL}?${p.toString()}`;
}

type TokenRes = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

async function tukar(body: Record<string, string>): Promise<TokenRes> {
  const { client_id, client_secret } = env();
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id, client_secret, ...body }),
  });
  const j = (await r.json().catch(() => ({}))) as TokenRes;
  if (!r.ok || j.error) {
    throw new Error(j.error_description ?? j.error ?? "Gagal tukar token Gmail.");
  }
  return j;
}

export function tukarKode(code: string) {
  const { redirect_uri } = env();
  return tukar({
    code,
    redirect_uri,
    grant_type: "authorization_code",
  });
}

export function segarkanToken(refreshToken: string) {
  return tukar({ refresh_token: refreshToken, grant_type: "refresh_token" });
}

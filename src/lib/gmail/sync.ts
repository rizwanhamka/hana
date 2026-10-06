import "server-only";

import { GoogleGenAI, Type } from "@google/genai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { decrypt } from "@/lib/crypto";
import { segarkanToken } from "./oauth";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
const QUERY =
  "from:(gopay OR ovo OR dana OR shopeepay OR bca OR bri OR mandiri OR jago) newer_than:2d";
const MAKS_PESAN = 20;

const hasilParse = z.object({
  merchant: z.string().trim().max(200).nullable().catch(null),
  amount: z.number().positive().max(1e12),
  currency: z.string().trim().max(8).catch("IDR"),
  source: z.string().trim().max(60).nullable().catch(null),
  occurred_at: z.string().trim().min(1).max(40),
  is_transaction: z.boolean(),
});

const SKEMA_PARSE = {
  type: Type.OBJECT,
  properties: {
    merchant: { type: Type.STRING },
    amount: { type: Type.NUMBER },
    currency: { type: Type.STRING },
    source: { type: Type.STRING },
    occurred_at: { type: Type.STRING },
    is_transaction: { type: Type.BOOLEAN },
  },
  required: ["amount", "is_transaction"],
};

type GmailList = { messages?: { id: string }[] };
type GmailPesan = {
  id: string;
  snippet?: string;
  internalDate?: string;
  payload?: { headers?: { name: string; value: string }[] };
};

async function gmail<T>(
  path: string,
  access: string,
  params: Record<string, string | string[]> = {}
): Promise<T> {
  const url = new URL(`https://gmail.googleapis.com/gmail/v1${path}`);
  for (const [k, v] of Object.entries(params)) {
    for (const nilai of Array.isArray(v) ? v : [v]) url.searchParams.append(k, nilai);
  }
  const r = await fetch(url, { headers: { Authorization: `Bearer ${access}` } });
  if (!r.ok) throw new Error(`gmail ${r.status}`);
  return (await r.json()) as T;
}

export type HasilSync = { diperiksa: number; disimpan: number; dilewati: number };

export async function syncGmailUntukUser(
  supabase: SupabaseClient,
  userId: string,
  refreshTokenEnc: string
): Promise<HasilSync> {
  const { access_token } = await segarkanToken(decrypt(refreshTokenEnc));
  if (!access_token) throw new Error("Gagal menyegarkan token Gmail.");

  const daftar = await gmail<GmailList>("/users/me/messages", access_token, {
    q: QUERY,
    maxResults: String(MAKS_PESAN),
  });
  const ids = (daftar.messages ?? []).map((m) => m.id);
  if (ids.length === 0) return { diperiksa: 0, disimpan: 0, dilewati: 0 };

  // Lewati yang sudah tersimpan — hemat kuota Gemini.
  const { data: sudah } = await supabase
    .from("transactions")
    .select("gmail_message_id")
    .eq("user_id", userId)
    .in("gmail_message_id", ids);
  const ada = new Set((sudah ?? []).map((t) => t.gmail_message_id as string));
  const baru = ids.filter((id) => !ada.has(id));

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  let disimpan = 0;
  let dilewati = 0;

  for (const id of baru) {
    try {
      const msg = await gmail<GmailPesan>(`/users/me/messages/${id}`, access_token, {
        format: "metadata",
        metadataHeaders: ["From", "Subject", "Date"],
      });
      const header = (n: string) =>
        msg.payload?.headers?.find((h) => h.name.toLowerCase() === n)?.value ?? "";
      const teks = `Dari: ${header("from")}\nSubjek: ${header("subject")}\nTanggal: ${header("date")}\nIsi: ${msg.snippet ?? ""}`;
      const hasil = await ai.models.generateContent({
        model: MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  "Ekstrak notifikasi transaksi keuangan dari email berikut. Kembalikan JSON: " +
                  "merchant (nama merchant/penerima), amount (nominal sebagai angka), currency (default IDR), " +
                  "source (e-wallet/bank mis. GoPay/BCA/QRIS), occurred_at (waktu transaksi ISO), " +
                  "is_transaction (true hanya untuk notifikasi uang keluar/masuk beneran; false untuk promo, OTP, atau email lain).\n\n" +
                  teks,
              },
            ],
          },
        ],
        config: { responseMimeType: "application/json", responseSchema: SKEMA_PARSE },
      });
      const p = hasilParse.safeParse(JSON.parse(hasil.text ?? "{}"));
      if (!p.success || !p.data.is_transaction) {
        dilewati++;
        continue;
      }
      const t = Date.parse(p.data.occurred_at);
      const occurred = Number.isNaN(t)
        ? new Date(Number(msg.internalDate ?? Date.now()))
        : new Date(t);
      await supabase.from("transactions").upsert(
        {
          user_id: userId,
          gmail_message_id: id,
          source: p.data.source,
          merchant: p.data.merchant,
          amount: p.data.amount,
          currency: p.data.currency || "IDR",
          occurred_at: occurred.toISOString(),
          snippet: (msg.snippet ?? "").slice(0, 500),
        },
        { onConflict: "user_id,gmail_message_id", ignoreDuplicates: true }
      );
      disimpan++;
    } catch {
      dilewati++;
    }
  }

  await supabase
    .from("integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("user_id", userId);

  return { diperiksa: baru.length, disimpan, dilewati };
}

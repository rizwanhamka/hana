import "server-only";

import { GoogleGenAI, Type } from "@google/genai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { decrypt } from "@/lib/crypto";
import { segarkanToken } from "./oauth";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
const QUERY =
  "from:(gopay OR gojek OR ovo OR dana OR shopeepay OR shopee OR bca OR bri OR mandiri OR jago OR bni OR wondr OR seabank OR flip OR jenius OR blu OR cimb OR permatabank) newer_than:45d";
const MAKS_PESAN = 50;

const hasilParse = z.object({
  merchant: z.string().trim().max(200).nullable().catch(null),
  amount: z.number().positive().max(1e12),
  currency: z.string().trim().max(8).catch("IDR"),
  source: z.string().trim().max(60).nullable().catch(null),
  category: z.string().trim().max(40).catch("lainnya"),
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
    category: { type: Type.STRING },
    occurred_at: { type: Type.STRING },
    is_transaction: { type: Type.BOOLEAN },
  },
  required: ["amount", "is_transaction"],
};

type GmailList = { messages?: { id: string }[] };

type GmailPart = {
  partId?: string;
  mimeType?: string;
  body?: { size?: number; data?: string };
  parts?: GmailPart[];
};

type GmailPesan = {
  id: string;
  snippet?: string;
  internalDate?: string;
  payload?: GmailPart & { headers?: { name: string; value: string }[] };
};

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractBodyText(part?: GmailPart): string {
  if (!part) return "";

  if (part.mimeType === "text/plain" && part.body?.data) {
    try {
      return Buffer.from(part.body.data, "base64url").toString("utf-8");
    } catch {
      return "";
    }
  }

  if (part.parts && part.parts.length > 0) {
    for (const sub of part.parts) {
      if (sub.mimeType === "text/plain" && sub.body?.data) {
        try {
          return Buffer.from(sub.body.data, "base64url").toString("utf-8");
        } catch {
          // Lanjut ke subpart berikutnya
        }
      }
    }
    for (const sub of part.parts) {
      const txt = extractBodyText(sub);
      if (txt) return txt;
    }
    for (const sub of part.parts) {
      if (sub.mimeType === "text/html" && sub.body?.data) {
        try {
          const html = Buffer.from(sub.body.data, "base64url").toString("utf-8");
          return stripHtml(html);
        } catch {
          // Lanjut ke subpart berikutnya
        }
      }
    }
  }

  if (part.mimeType === "text/html" && part.body?.data) {
    try {
      const html = Buffer.from(part.body.data, "base64url").toString("utf-8");
      return stripHtml(html);
    } catch {
      return "";
    }
  }

  return "";
}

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
        format: "full",
      });
      const header = (n: string) =>
        msg.payload?.headers?.find((h) => h.name.toLowerCase() === n)?.value ?? "";

      const bodyText = extractBodyText(msg.payload);
      const isiTeks =
        (bodyText && bodyText.trim().length > 20
          ? bodyText.trim().slice(0, 3000)
          : msg.snippet) ?? "";

      const teks = `Dari: ${header("from")}\nSubjek: ${header("subject")}\nTanggal: ${header("date")}\nIsi:\n${isiTeks}`;
      const hasil = await ai.models.generateContent({
        model: MODEL,
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  "Ekstrak notifikasi transaksi keuangan dari email berikut. Kembalikan JSON:\n" +
                  "- merchant: nama merchant / penerima / tujuan transfer (mis. QRIS INDOMARET, Shopee)\n" +
                  "- amount: nominal transaksi sebagai angka positif murni (mis. 11400 atau 12200)\n" +
                  "- currency: default 'IDR'\n" +
                  "- source: nama bank atau e-wallet (mis. wondr by BNI, SeaBank, GoPay, BCA)\n" +
                  "- category: kategori pengeluaran (makanan, belanja, transportasi, tagihan, transfer, atau lainnya)\n" +
                  "- occurred_at: waktu transaksi dalam format ISO (mis. 2026-09-26T10:51:00Z)\n" +
                  "- is_transaction: true HANYA jika email ini adalah bukti/konfirmasi pembayaran atau transaksi uang keluar/masuk; false untuk promo, penawaran, OTP, atau buletin.\n\n" +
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
          category: p.data.category || "lainnya",
          occurred_at: occurred.toISOString(),
          snippet: isiTeks.slice(0, 500),
        },
        { onConflict: "user_id,gmail_message_id", ignoreDuplicates: true }
      );
      disimpan++;
    } catch (err) {
      console.error(`[gmail/sync] Gagal proses pesan ${id}:`, err);
      dilewati++;
    }
  }

  await supabase
    .from("integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("user_id", userId);

  return { diperiksa: baru.length, disimpan, dilewati };
}

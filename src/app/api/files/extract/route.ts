import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  PROMPT_EKSTRAK,
  SKEMA_EKSTRAK,
  saringBaris,
} from "@/lib/hana/schedule";
import { createClient } from "@/lib/supabase/server";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";

export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "GEMINI_API_KEY belum diisi." }, { status: 500 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = z
    .object({ documentId: z.string().uuid() })
    .safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

  const { data: doc } = await supabase
    .from("documents")
    .select("id, storage_path, mime_type")
    .eq("id", parsed.data.documentId)
    .eq("user_id", user.id)
    .single();
  if (!doc)
    return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });

  await supabase.from("documents").update({ status: "extracting" }).eq("id", doc.id);

  try {
    const { data: blob, error: dlErr } = await supabase.storage
      .from("hana-files")
      .download(doc.storage_path);
    if (dlErr || !blob) throw new Error("unduh");

    const base64 = Buffer.from(await blob.arrayBuffer()).toString("base64");
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const hasil = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: doc.mime_type, data: base64 } },
            { text: PROMPT_EKSTRAK },
          ],
        },
      ],
      config: { responseMimeType: "application/json", responseSchema: SKEMA_EKSTRAK },
    });

    const baris = saringBaris(JSON.parse(hasil.text ?? "[]"));
    await supabase
      .from("documents")
      .update({ status: "extracted", extracted_text: JSON.stringify(baris) })
      .eq("id", doc.id);
    return NextResponse.json({ schedules: baris });
  } catch {
    await supabase.from("documents").update({ status: "failed" }).eq("id", doc.id);
    return NextResponse.json(
      { error: "Gagal mengekstrak jadwal. Coba lagi ya." },
      { status: 502 }
    );
  }
}

import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildPromptEkstrak,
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
    .select("id, name, category, storage_path, mime_type")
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
    if (dlErr || !blob) throw new Error("Gagal mengunduh berkas dari storage.");

    const base64 = Buffer.from(await blob.arrayBuffer()).toString("base64");
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = buildPromptEkstrak({
      name: doc.name,
      category: doc.category,
    });

    const hasil = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: doc.mime_type, data: base64 } },
            { text: prompt },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: SKEMA_EKSTRAK,
      },
    });

    let rawJson: unknown = [];
    try {
      let rawText = hasil.text?.trim() ?? "[]";
      if (rawText.startsWith("```")) {
        rawText = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
      }
      rawJson = JSON.parse(rawText);
    } catch (parseErr) {
      console.warn("[EXTRACT_JSON_PARSE_WARN]", parseErr, hasil.text);
    }

    const baris = saringBaris(rawJson);
    await supabase
      .from("documents")
      .update({ status: "extracted", extracted_text: JSON.stringify(baris) })
      .eq("id", doc.id);

    return NextResponse.json({ schedules: baris });
  } catch (err) {
    console.error("[EXTRACT_SCHEDULE_ERROR]", err);
    await supabase.from("documents").update({ status: "failed" }).eq("id", doc.id);
    return NextResponse.json(
      { error: "Gagal mengekstrak jadwal. Coba lagi ya." },
      { status: 502 }
    );
  }
}

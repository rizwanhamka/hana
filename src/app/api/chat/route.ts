import { GoogleGenAI, type Content, type FunctionCall } from "@google/genai";
import { z } from "zod";
import { buildSystemInstruction } from "@/lib/hana/context";
import { SAVE_MEMORY_DECLARATION, saveMemoryArgs } from "@/lib/hana/tools";
import { createClient } from "@/lib/supabase/server";

const chatBody = z.object({
  conversationId: z
    .string()
    .trim()
    .nullish()
    .transform((val) => {
      if (!val) return undefined;
      const lower = val.toLowerCase();
      if (
        lower === "undefined" ||
        lower === "null" ||
        lower === "baru" ||
        lower === "new"
      ) {
        return undefined;
      }
      return val;
    })
    .pipe(z.string().uuid().optional()),
  message: z.string().trim().min(1).max(8000),
});

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";

export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return new Response("GEMINI_API_KEY belum diisi.", { status: 500 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const parsed = chatBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    console.warn(
      "POST /api/chat 400:",
      Object.keys(parsed.error.flatten().fieldErrors)
    );
    return Response.json({ error: "Pesan tidak valid." }, { status: 400 });
  }
  const { message } = parsed.data;

  // 1. Pastikan percakapan milik user (atau buat baru).
  let conversationId = parsed.data.conversationId;
  let butuhJudul = true;
  if (conversationId) {
    const { data } = await supabase
      .from("conversations")
      .select("id, title")
      .eq("id", conversationId)
      .eq("user_id", user.id)
      .single();
    if (!data) return new Response("Obrolan tidak ditemukan.", { status: 404 });
    conversationId = data.id;
    butuhJudul = data.title === "Obrolan baru";
  } else {
    const { data, error } = await supabase
      .from("conversations")
      .insert({ user_id: user.id, title: "Obrolan baru" })
      .select("id")
      .single();
    if (error || !data) return new Response("Gagal membuat obrolan.", { status: 500 });
    conversationId = data.id;
  }
  if (!conversationId) return new Response("Gagal menyiapkan obrolan.", { status: 500 });

  // 2. Simpan pesan user.
  const { error: pesanError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    user_id: user.id,
    role: "user",
    content: message,
  });
  if (pesanError) return new Response("Gagal menyimpan pesan.", { status: 500 });

  // 3. Susun konteks: persona + memory + jadwal + riwayat (±20 terakhir).
  const systemInstruction = await buildSystemInstruction(supabase, user.id);
  const { data: riwayat } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(20);
  const konten: Content[] = (riwayat ?? [])
    .reverse()
    .map((m) => ({ role: m.role, parts: [{ text: m.content }] }));

  // 4. Stream dari Gemini (dengan tool save_memory), simpan jawaban utuh,
  //    buat judul otomatis.
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const tools = [{ functionDeclarations: [SAVE_MEMORY_DECLARATION] }];

  const encoder = new TextEncoder();
  const convId = conversationId;
  const userMsg = message;

  return new Response(
    new ReadableStream({
      async start(controller) {
        let full = "";
        try {
          let putaran = 0;
          while (putaran < 3) {
            putaran++;
            const stream = await ai.models.generateContentStream({
              model: MODEL,
              contents: konten,
              config: { systemInstruction, tools },
            });
            const calls: FunctionCall[] = [];
            for await (const chunk of stream) {
              const t = chunk.text ?? "";
              if (!t) {
                if (chunk.functionCalls) calls.push(...chunk.functionCalls);
                continue;
              }
              full += t;
              controller.enqueue(encoder.encode(t));
              if (chunk.functionCalls) calls.push(...chunk.functionCalls);
            }
            const simpan = calls.filter((c) => c.name === "save_memory");
            if (simpan.length === 0) break;
            const hasil: { nama: string; pesan: string }[] = [];
            for (const c of simpan) {
              const args = saveMemoryArgs.safeParse(c.args ?? {});
              if (!args.success) {
                hasil.push({
                  nama: c.name ?? "save_memory",
                  pesan: "Gagal: isi 'content' wajib diisi.",
                });
                continue;
              }
              const { error } = await supabase.from("memories").insert({
                user_id: user.id,
                content: args.data.content,
                category: args.data.category,
                importance: args.data.importance,
                source_conversation_id: convId,
              });
              hasil.push({
                nama: c.name ?? "save_memory",
                pesan: error ? "Gagal menyimpan memory." : "Memory tersimpan.",
              });
            }
            konten.push(
              {
                role: "model",
                parts: simpan.map((c) => ({
                  functionCall: { name: c.name, args: c.args },
                })),
              },
              {
                role: "user",
                parts: hasil.map((h) => ({
                  functionResponse: {
                    name: h.nama,
                    response: { result: h.pesan },
                  },
                })),
              }
            );
          }
          if (full) {
            await supabase.from("messages").insert({
              conversation_id: convId,
              user_id: user.id,
              role: "model",
              content: full,
            });
          }
          if (butuhJudul) {
            try {
              const judul = await ai.models.generateContent({
                model: MODEL,
                contents: `Buatkan judul singkat (maksimal 6 kata, Bahasa Indonesia, tanpa tanda kutip) untuk percakapan yang diawali pesan ini:\n\n${userMsg}`,
              });
              const bersih = judul.text?.trim().slice(0, 120);
              if (bersih) {
                await supabase
                  .from("conversations")
                  .update({ title: bersih })
                  .eq("id", convId);
              }
            } catch {
              // Judul gagal dibuat — biarkan default, tidak mengganggu chat.
            }
          }
        } catch {
          controller.error(new Error("Stream terputus."));
          return;
        }
        controller.close();
      },
    }),
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Conversation-Id": convId,
        "Access-Control-Expose-Headers": "X-Conversation-Id",
      },
    }
  );
}

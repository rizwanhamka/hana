import { GoogleGenAI, type Content } from "@google/genai";
import { z } from "zod";
import { buildSystemInstruction } from "@/lib/hana/context";
import {
  GET_SCHEDULE_DECLARATION,
  GET_SPENDING_DECLARATION,
  SAVE_MEMORY_DECLARATION,
  getScheduleArgs,
  getSpendingArgs,
  saveMemoryArgs,
} from "@/lib/hana/tools";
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
  const tools = [
    {
      functionDeclarations: [
        SAVE_MEMORY_DECLARATION,
        GET_SCHEDULE_DECLARATION,
        GET_SPENDING_DECLARATION,
      ],
    },
  ];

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
            const roundParts: NonNullable<Content["parts"]> = [];
            for await (const chunk of stream) {
              const t = chunk.text ?? "";
              if (t) {
                full += t;
                controller.enqueue(encoder.encode(t));
              }
              const chunkParts = chunk.candidates?.[0]?.content?.parts;
              if (chunkParts) {
                for (const p of chunkParts) {
                  if (p.text === "") continue;
                  roundParts.push(p);
                }
              }
            }
            const toolCalls = roundParts
              .filter((p) => p.functionCall)
              .map((p) => p.functionCall!);

            if (toolCalls.length === 0) break;

            const hasil: { id?: string; nama: string; pesan: string }[] = [];
            for (const c of toolCalls) {
              if (c.name === "get_spending") {
                const parsed = getSpendingArgs.safeParse(c.args ?? {});
                const args = parsed.success ? parsed.data : {};
                const kini = new Date();
                const to = args.to ?? kini.toISOString().slice(0, 10);
                const from =
                  args.from ??
                  new Date(kini.getTime() - 30 * 864e5).toISOString().slice(0, 10);
                const kelompok = args.group_by ?? "category";
                const { data: rows } = await supabase
                  .from("transactions")
                  .select("merchant, source, amount, category, occurred_at")
                  .eq("user_id", user.id)
                  .gte("occurred_at", from)
                  .lt("occurred_at", `${to}T23:59:59.999Z`)
                  .order("occurred_at", { ascending: false })
                  .limit(500);
                const daftar = rows ?? [];
                const total = daftar.reduce((s, r) => s + Number(r.amount), 0);
                const grup = new Map<string, { total: number; count: number }>();
                for (const r of daftar) {
                  const kunci =
                    kelompok === "day"
                      ? String(r.occurred_at).slice(0, 10)
                      : (r.category ?? "lainnya");
                  const ada = grup.get(kunci) ?? { total: 0, count: 0 };
                  ada.total += Number(r.amount);
                  ada.count += 1;
                  grup.set(kunci, ada);
                }
                hasil.push({
                  id: c.id,
                  nama: "get_spending",
                  pesan: JSON.stringify({
                    from,
                    to,
                    total,
                    count: daftar.length,
                    rincian: [...grup.entries()]
                      .map(([kunci, v]) => ({ kunci, ...v }))
                      .sort((a, b) => b.total - a.total)
                      .slice(0, 20),
                  }),
                });
                continue;
              }
              if (c.name === "get_schedule") {
                const g = getScheduleArgs.safeParse(c.args ?? {});
                let q = supabase
                  .from("schedules")
                  .select(
                    "type, title, day_of_week, event_date, start_time, end_time, room, lecturer, notes"
                  )
                  .eq("user_id", user.id)
                  .limit(50);
                if (g.success) {
                  if (g.data.type) q = q.eq("type", g.data.type);
                  // Jadwal kuliah rutin tidak punya tanggal — jangan filter tanggal.
                  if (g.data.type !== "kuliah") {
                    if (g.data.from) q = q.gte("event_date", g.data.from);
                    if (g.data.to) q = q.lte("event_date", g.data.to);
                  }
                }
                const { data: rows } = await q;
                hasil.push({
                  id: c.id,
                  nama: "get_schedule",
                  pesan:
                    rows && rows.length > 0
                      ? JSON.stringify(rows)
                      : "Tidak ada jadwal yang cocok.",
                });
                continue;
              }
              if (c.name !== "save_memory") {
                hasil.push({
                  id: c.id,
                  nama: c.name ?? "tool",
                  pesan: "Tool tidak dikenal.",
                });
                continue;
              }
              const args = saveMemoryArgs.safeParse(c.args ?? {});
              if (!args.success) {
                hasil.push({
                  id: c.id,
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
                id: c.id,
                nama: c.name ?? "save_memory",
                pesan: error ? "Gagal menyimpan memory." : "Memory tersimpan.",
              });
            }

            konten.push(
              {
                role: "model",
                parts: roundParts,
              },
              {
                role: "user",
                parts: hasil.map((h) => ({
                  functionResponse: {
                    ...(h.id ? { id: h.id } : {}),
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
        } catch (err) {
          console.error("POST /api/chat stream error:", err);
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

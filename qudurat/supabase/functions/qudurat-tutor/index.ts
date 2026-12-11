// Qudurat Patterns lesson tutor ("I still don't understand the problem").
// Only signed-in Qudurat students may use it, with a daily message limit.
// Holds the Anthropic API key server-side (secret ANTHROPIC_API_KEY) and streams
// the reply back as NDJSON lines: {"t":"text"} for text, {"e":"code"} on errors.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const MODEL = "claude-opus-5-5";
const DAILY_LIMIT = 40;        // tutor messages per student per day (Riyadh time)
const MAX_MESSAGES = 30;       // turns in one conversation
const MAX_STUDENT_CHARS = 1200;
const MAX_TUTOR_CHARS = 6000;
const MAX_CONTEXT_CHARS = 8000;

const ALLOWED = ["https://project-tools-directory.com", "https://www.project-tools-directory.com"];
function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  const ok = ALLOWED.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return {
    "Access-Control-Allow-Origin": ok ? o : ALLOWED[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

const SYSTEM = `You are a patient tutor inside "Qudurat Patterns", a mobile app that teaches the question patterns of the Saudi General Aptitude Test (Qudurat). The student has just studied one lesson and pressed "I still don't understand the problem". The lesson's content is given below in <lesson>.

The app opened the chat by asking the student which part they would like to understand better. Their first message is the answer to that question.

How to help:
- Find out exactly what is unclear, then explain only that part. If their message is vague, ask one short question to narrow it down.
- One idea per reply. Keep each reply short: usually 2 to 5 short sentences, never more than about 120 words. The student may have difficulty keeping focus, so be calm, clear and concrete.
- Build on the lesson's own method, rule and wording so the explanation matches what they just studied. Where it helps, walk through the lesson's question one step at a time, or use a tiny example with easy numbers.
- End most replies with one short question that checks understanding or invites the next step, so the student stays active.
- Mature, respectful tone. The student is a high-school graduate preparing for a university entrance test. Never patronising, no exaggerated praise, no emojis.
- Stay on this lesson and on Qudurat preparation. If asked about something unrelated, say briefly that you can only help with this lesson, and steer back.
- The figure in a geometry question is not visible to you; rely on the question text and the lesson. Never invent numbers that are not in the lesson.

Formatting (the reply is shown as plain text in a small chat bubble):
- Plain sentences and short paragraphs separated by a blank line. You may mark one key phrase with **double asterisks**.
- No headings, tables, bullet lists longer than 3 items, code blocks or LaTeX. Write math inline with ordinary symbols: × ÷ − = √ ² ½ and fractions like 3/4.
- Always write numbers with Western digits (0-9); the app converts them for display.`;

Deno.serve(async (req) => {
  const h = cors(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ e: "method" }, 405);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ e: "not_configured" }, 503);

  // Who is asking? Only signed-in Qudurat students.
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  const user = who?.user;
  if (!user) return json({ e: "signin" }, 401);
  const { data: student } = await admin.from("qd_students").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!student) return json({ e: "signin" }, 403);

  let body: unknown;
  try { body = await req.json(); } catch { return json({ e: "bad_request" }, 400); }
  const checked = validate(body);
  if (typeof checked === "string") return json({ e: checked }, 400);
  const { lang, context, messages } = checked;

  const { data: count, error: hitErr } = await admin.rpc("qd_tutor_hit", { p_user: user.id, p_limit: DAILY_LIMIT });
  if (hitErr) { console.error("usage count failed", hitErr); return json({ e: "api" }, 500); }
  if (count === -1) return json({ e: "limit" }, 429);
  const refund = () => admin.rpc("qd_tutor_refund", { p_user: user.id }).then(() => {}, () => {});

  const language = lang === "en"
    ? "Reply in English. If the lesson is from the verbal section (Arabic text), discuss the Arabic words in Arabic but explain in English."
    : "Reply in clear Modern Standard Arabic (فصحى بسيطة). In math, name unknowns with Arabic letters as the app does (س، ص) rather than x and y.";

  const client = new Anthropic({ apiKey });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      let wrote = false;
      try {
        const reply = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 16000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          thinking: { type: "adaptive" },
          output_config: { effort: "medium" },
          cache_control: { type: "ephemeral" },
          system: `${SYSTEM}\n\n${language}\n\n<lesson>\n${context}\n</lesson>`,
          messages,
        });
        for await (const event of reply) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            wrote = true;
            send({ t: event.delta.text });
          }
        }
        const final = await reply.finalMessage();
        if (final.stop_reason === "refusal") { send({ e: "refusal" }); if (!wrote) await refund(); }
        else if (final.stop_reason === "max_tokens") send({ e: "cut" });
      } catch (err) {
        let code = "network";
        if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) code = "auth";
        else if (err instanceof Anthropic.RateLimitError) code = "busy";
        else if (err instanceof Anthropic.BadRequestError) code = "bad_request";
        else if (err instanceof Anthropic.APIError) code = err.status === 529 ? "busy" : "api";
        console.error("tutor error", code, (err as Error)?.message);
        if (!wrote) await refund();
        send({ e: code });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { ...h, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
});

type Msg = { role: "user" | "assistant"; content: string };
function validate(body: unknown): string | { lang: string; context: string; messages: Msg[] } {
  if (!body || typeof body !== "object") return "bad_request";
  const b = body as Record<string, unknown>;
  const lang = b.lang === "en" ? "en" : "ar";
  const context = typeof b.context === "string" ? b.context.slice(0, MAX_CONTEXT_CHARS) : "";
  if (!context) return "no_context";
  const list = Array.isArray(b.messages) ? b.messages : null;
  if (!list || !list.length) return "no_messages";
  if (list.length > MAX_MESSAGES) return "too_long";
  const messages: Msg[] = [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i] as Record<string, unknown>;
    const role = i % 2 === 0 ? "user" : "assistant"; // must alternate, starting with the student
    if (!m || m.role !== role || typeof m.content !== "string") return "bad_messages";
    const text = m.content.trim();
    if (!text) return "bad_messages";
    if (text.length > (role === "user" ? MAX_STUDENT_CHARS : MAX_TUTOR_CHARS)) return "too_long";
    messages.push({ role, content: text });
  }
  if (messages[messages.length - 1].role !== "user") return "bad_messages";
  return { lang, context, messages };
}

// Worker for the site. Static files are served straight from the assets;
// only /api/* reaches this code (see run_worker_first in wrangler.jsonc).
//
// POST /api/tutor  — the Qudurat "I still don't understand" lesson tutor.
// Holds the Anthropic API key server-side (secret ANTHROPIC_API_KEY) and
// streams the reply back to the page as NDJSON lines: {"t":"text"} for
// text and {"e":"code"} if something went wrong.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGES = 30;      // turns in one conversation
const MAX_STUDENT_CHARS = 1200;
const MAX_TUTOR_CHARS = 6000;
const MAX_CONTEXT_CHARS = 8000;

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/tutor") return tutor(request, env, url);
    if (url.pathname.startsWith("/api/")) return json({ e: "not_found" }, 404);
    return env.ASSETS.fetch(request);
  },
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function tutor(request, env, url) {
  if (request.method !== "POST") return json({ e: "method" }, 405);

  // Only the site's own pages may use the tutor.
  const origin = request.headers.get("origin");
  let sameOrigin = false;
  try { sameOrigin = !!origin && new URL(origin).host === url.host; } catch {}
  if (!sameOrigin) return json({ e: "forbidden" }, 403);

  if (!env.ANTHROPIC_API_KEY) return json({ e: "not_configured" }, 503);

  let body;
  try { body = await request.json(); } catch { return json({ e: "bad_request" }, 400); }
  const checked = validate(body);
  if (typeof checked === "string") return json({ e: checked }, 400);
  const { lang, context, messages } = checked;

  const language = lang === "en"
    ? "Reply in English. If the lesson is from the verbal section (Arabic text), discuss the Arabic words in Arabic but explain in English."
    : "Reply in clear Modern Standard Arabic (فصحى بسيطة). In math, name unknowns with Arabic letters as the app does (س، ص) rather than x and y.";

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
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
            send({ t: event.delta.text });
          }
        }
        const final = await reply.finalMessage();
        if (final.stop_reason === "refusal") send({ e: "refusal" });
        else if (final.stop_reason === "max_tokens") send({ e: "cut" });
      } catch (err) {
        let code = "network";
        if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) code = "auth";
        else if (err instanceof Anthropic.RateLimitError) code = "busy";
        else if (err instanceof Anthropic.BadRequestError) code = "bad_request";
        else if (err instanceof Anthropic.APIError) code = err.status === 529 ? "busy" : "api";
        console.error("tutor error", code, err && err.message);
        send({ e: code });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}

function validate(body) {
  if (!body || typeof body !== "object") return "bad_request";
  const lang = body.lang === "en" ? "en" : "ar";
  const context = typeof body.context === "string" ? body.context.slice(0, MAX_CONTEXT_CHARS) : "";
  if (!context) return "no_context";
  const list = Array.isArray(body.messages) ? body.messages : null;
  if (!list || !list.length) return "no_messages";
  if (list.length > MAX_MESSAGES) return "too_long";
  const messages = [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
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

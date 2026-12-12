// Sage chat proxy: checks the signed-in user, adds the system prompt, and
// streams the reply from DeepSeek (or any OpenAI-compatible API) back to the
// web app. The API key lives only here, as a Supabase secret.
//
// Secrets / settings (set them in Supabase: Edge Functions > Secrets):
//   DEEPSEEK_API_KEY   required. (AI_API_KEY also works.)
//   AI_BASE_URL        default https://api.deepseek.com
//   AI_MODEL           model for "Fast" replies.     default deepseek-flash
//   AI_THINKING_MODEL  model for "Thinking" replies. default = AI_MODEL
//   AI_THINKING_PARAM  "on" (default) sends DeepSeek's thinking switch,
//                      "off" leaves it out (for other providers).
//   APP_NAME           default Sage
//   MAX_INPUT_CHARS    longest chat history accepted, default 200000
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { corsHeaders, env, json, serviceKey } from "../_shared/http.ts";

type Msg = { role: "user" | "assistant"; content: string };
type Body = {
  task?: "chat" | "title";
  mode?: "fast" | "think";
  messages?: unknown;
  name?: unknown;
  instructions?: unknown;
};

const API_KEY = env("DEEPSEEK_API_KEY", env("AI_API_KEY"));
const BASE_URL = env("AI_BASE_URL", "https://api.deepseek.com").replace(/\/+$/, "");
const MODEL = env("AI_MODEL", "deepseek-flash");
const THINK_MODEL = env("AI_THINKING_MODEL", MODEL);
const THINK_PARAM = env("AI_THINKING_PARAM", "on").toLowerCase() !== "off";
const APP_NAME = env("APP_NAME", "Sage");
const MAX_INPUT = Number(env("MAX_INPUT_CHARS", "200000")) || 200000;

const admin = createClient(env("SUPABASE_URL"), serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

function cleanMessages(raw: unknown): Msg[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 500) return null;
  const out: Msg[] = [];
  let total = 0;
  for (const m of raw) {
    if (!m || typeof m !== "object") return null;
    const role = (m as Record<string, unknown>).role;
    const content = (m as Record<string, unknown>).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    if (!content.trim()) continue;
    total += content.length;
    out.push({ role, content });
  }
  if (!out.length || out[out.length - 1].role !== "user") return null;
  // Too long: keep the newest messages that fit (always keep the last one).
  while (total > MAX_INPUT && out.length > 1) total -= out.shift()!.content.length;
  if (total > MAX_INPUT) return null;
  // Most APIs want the history to start with a user turn.
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

function systemPrompt(name: string, instructions: string): string {
  const today = new Date().toISOString().slice(0, 10);
  let p =
    `You are ${APP_NAME}, a warm, thoughtful and capable AI assistant. Today's date is ${today}.\n` +
    `- Answer clearly and get to the point; use more depth when the question needs it.\n` +
    `- Use Markdown when it helps: short headings, lists, tables, and fenced code blocks with a language tag.\n` +
    `- Reply in the language the user writes in (for example Arabic or English).\n` +
    `- If you are not sure about something, say so instead of guessing.`;
  if (name) p += `\n\nThe user's name is ${name}.`;
  if (instructions) p += `\n\nThe user's preferences for how you respond:\n${instructions}`;
  return p;
}

async function callApi(payload: Record<string, unknown>, think: boolean, signal: AbortSignal) {
  const send = (withFlag: boolean) => {
    const body = { ...payload };
    if (withFlag) body.thinking = { type: think ? "enabled" : "disabled" };
    return fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify(body),
      signal,
    });
  };
  let res = await send(THINK_PARAM);
  // If the provider does not know the thinking switch, try once without it.
  if (THINK_PARAM && res.status === 400) {
    const text = await res.text();
    if (/thinking/i.test(text)) {
      res = await send(false);
    } else {
      res = new Response(text, { status: 400 });
    }
  }
  return res;
}

async function upstreamError(req: Request, res: Response): Promise<Response> {
  const text = await res.text().catch(() => "");
  console.error("AI API error", res.status, text.slice(0, 500));
  const msg =
    res.status === 401 ? "The AI API key is missing or wrong. Check the DEEPSEEK_API_KEY secret." :
    res.status === 402 ? "The AI account is out of credit." :
    res.status === 429 ? "The AI service is busy. Wait a moment and try again." :
    `The AI service returned an error (${res.status}).`;
  return json(req, 502, { error: msg });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, 405, { error: "Method not allowed" });
  if (!API_KEY) return json(req, 500, { error: "The DEEPSEEK_API_KEY secret is not set in Supabase." });

  // Only signed-in users of this project may use the key.
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json(req, 401, { error: "Please sign in again." });
  const { data: auth, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !auth?.user) return json(req, 401, { error: "Please sign in again." });
  // Accounts get a profile only through the signup function (which checks the
  // invite code), so this blocks accounts made any other way.
  const { data: profile } = await admin.from("profiles").select("user_id").eq("user_id", auth.user.id).maybeSingle();
  if (!profile) return json(req, 403, { error: "This account is not set up for the app." });

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { error: "Bad request" });
  }
  const messages = cleanMessages(body.messages);
  if (!messages) return json(req, 400, { error: "The message could not be sent (empty or too long)." });

  const name = typeof body.name === "string" ? body.name.slice(0, 80) : "";
  const instructions = typeof body.instructions === "string" ? body.instructions.slice(0, 4000) : "";

  // ----- short title for a new chat -----
  if (body.task === "title") {
    const first = messages[0].content.slice(0, 2000);
    const res = await callApi({
      model: MODEL,
      stream: false,
      max_tokens: 30,
      messages: [
        {
          role: "system",
          content:
            "Write a short title (2 to 6 words) for a chat that starts with the user's message below. " +
            "Use the same language as the message. Reply with the title only: no quotes, no full stop.",
        },
        { role: "user", content: first },
      ],
    }, false, req.signal);
    if (!res.ok) return upstreamError(req, res);
    const data = await res.json().catch(() => null);
    const title = String(data?.choices?.[0]?.message?.content ?? "")
      .replace(/["'«»“”]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
    return json(req, 200, { title });
  }

  // ----- streamed reply -----
  const think = body.mode === "think";
  const res = await callApi({
    model: think ? THINK_MODEL : MODEL,
    stream: true,
    messages: [{ role: "system", content: systemPrompt(name, instructions) }, ...messages],
  }, think, req.signal);
  if (!res.ok || !res.body) return upstreamError(req, res);

  // Pass the provider's event stream straight through (OpenAI format).
  // If the user presses Stop, req.signal aborts the call to the provider too.
  return new Response(res.body, {
    headers: {
      ...corsHeaders(req),
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
});

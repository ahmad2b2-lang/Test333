// Learning Companion: "vibe coding" for the Code playground. The learner describes what they want;
// Claude writes or changes the program. Uses Sonnet 5.6 with its own daily limit
// and the shared family-wide cap. Streams NDJSON: {"t":"text"} chunks, {"done":true,"u":{...}} at the end, {"e":"code"} on errors.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const MODEL = "claude-sonnet-5-6";
const VIBE_LIMIT = 30;          // playground AI requests per user per day
const FAMILY_LIMIT = 300;       // must match st-tutor
const MAX_CODE = 60_000;
const MAX_REQ = 2000;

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

const COMMON = `You are the coding helper in the "Code playground" of Learning Companion, a family study app used by adults and school students. The learner describes what they want in plain words (Arabic or English) and you write or change a small program for them. This is "vibe coding": they may not know how to code, so you do the coding, but help them learn a little each time.

Rules
- Always return the COMPLETE program, never a fragment or a diff, even for a tiny change. Keep everything that already works unless they ask to change it.
- Keep programs small, clear and beginner-friendly, with a few short comments.
- If the request is unclear, make a sensible small version and say what you assumed in the note.
- Never build anything harmful: no malware, no tools to attack or spy on people, no copies of real login or payment pages, nothing inappropriate for a family. If asked, explain kindly in the note and return the current code unchanged.
- Be kind and encouraging in the note, and praise good ideas honestly.

Output format (exactly this, nothing outside the tags)
<note>1 to 3 short sentences: what you made or changed, and one small thing they can learn or try next. Plain text.</note>`;

const WEB = `${COMMON}
<html>the body content only (no <!DOCTYPE>, <html>, <head>, <body>, <style> or <script> tags)</html>
<css>all the CSS</css>
<js>all the JavaScript</js>
Always output all three, even if one is empty or unchanged.

The page runs inside a phone app preview, in a sandboxed frame, offline-friendly:
- Mobile first: fits a 360-400px wide screen, big tap targets (at least 44px), readable fonts, light colours by default.
- Plain HTML, CSS and JavaScript only. No external libraries, fonts, images or network requests; draw with CSS, emoji, SVG or canvas instead.
- No localStorage or cookies (they do not work in the preview); keep state in variables.
- console.log output is shown to the learner, so use it for helpful messages when debugging.`;

const PY = `${COMMON}
<python>the full Python program</python>

The program runs in the browser with Pyodide (Python 3), in a phone app:
- Text output only (print). No GUI windows (tkinter, turtle, pygame), no files, no internet.
- input() reads from a box the learner fills BEFORE running, one line per input() call; prefer programs without input() unless they ask for it, and if you use it, say in the note what to type in the input box.
- Standard library is best. numpy and pandas work but are slower to load.`;

Deno.serve(async (req) => {
  const h = cors(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ e: "method" }, 405);
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ e: "not_configured" }, 503);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  const user = who?.user;
  if (!user) return json({ e: "signin" }, 401);
  const { data: member } = await admin.from("st_users").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!member) return json({ e: "signin" }, 403);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ e: "bad_request" }, 400); }
  const kind = b.lang === "web" ? "web" : "python";
  const ui = b.ui === "ar" ? "ar" : "en";
  const request = typeof b.request === "string" ? b.request.trim() : "";
  if (!request) return json({ e: "empty" }, 400);
  if (request.length > MAX_REQ) return json({ e: "too_long" }, 400);
  const code = (b.code && typeof b.code === "object" ? b.code : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const current = kind === "web"
    ? `<html>\n${str(code.html)}\n</html>\n<css>\n${str(code.css)}\n</css>\n<js>\n${str(code.js)}\n</js>`
    : `<python>\n${str(code.py)}\n</python>`;
  if (current.length > MAX_CODE) return json({ e: "too_long" }, 400);
  const past = (Array.isArray(b.history) ? b.history : []).filter((x) => typeof x === "string").slice(-6).map((x) => String(x).slice(0, 300));

  const { data: count, error: hitErr } = await admin.rpc("st_hit2", { p_user: user.id, p_kind: "vibe", p_photo: false, p_limit: VIBE_LIMIT, p_photo_limit: 0, p_family_limit: FAMILY_LIMIT });
  if (hitErr) { console.error("usage count failed", hitErr); return json({ e: "api" }, 500); }
  if (count === -1) return json({ e: "vibe_limit" }, 429);
  if (count === -3) return json({ e: "family_limit" }, 429);
  const refund = () => admin.rpc("st_refund2", { p_user: user.id, p_kind: "vibe", p_photo: false }).then(() => {}, () => {});

  const userMsg = [
    past.length ? `Earlier requests in this playground (oldest first):\n${past.map((x) => "- " + x).join("\n")}` : "",
    `Current program:\n${current}`,
    `New request: ${request}`,
    `Write the note in ${ui === "ar" ? "simple Modern Standard Arabic" : "English"}. Text shown on the page itself should be in the language the learner used in the request, unless they ask otherwise.`,
  ].filter(Boolean).join("\n\n");

  // Thinking effort: high for bigger programs or detailed requests, medium for everyday changes.
  const effort = current.length > 6000 || request.length > 400 ? "high" : "medium";
  const client = new Anthropic({ apiKey });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      let full = "", failed = "";
      try {
        const reply = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 20000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          thinking: { type: "adaptive" },
          output_config: { effort },
          cache_control: { type: "ephemeral" },
          system: kind === "web" ? WEB : PY,
          messages: [{ role: "user", content: userMsg }],
        });
        for await (const event of reply) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") { full += event.delta.text; send({ t: event.delta.text }); }
        }
        const final = await reply.finalMessage();
        const u = final.usage as unknown as Record<string, number> | undefined;
        if (u) await admin.rpc("st_tokens2", { p_user: user.id, p_in: u.input_tokens ?? 0, p_cw: u.cache_creation_input_tokens ?? 0, p_cr: u.cache_read_input_tokens ?? 0, p_out: u.output_tokens ?? 0 }).then(() => {}, () => {});
        if (final.stop_reason === "refusal") failed = "refusal";
        else if (final.stop_reason === "max_tokens") failed = "cut";
      } catch (err) {
        let c = "network";
        if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) c = "auth";
        else if (err instanceof Anthropic.RateLimitError) c = "busy";
        else if (err instanceof Anthropic.BadRequestError) c = "bad_request";
        else if (err instanceof Anthropic.APIError) c = err.status === 529 ? "busy" : "api";
        console.error("vibe error", c, (err as Error)?.message);
        failed = c;
      }
      if (failed || !full.trim()) { await refund(); send({ e: failed || "network" }); }
      else send({ done: true, u: { vibes: count, vibeLimit: VIBE_LIMIT } });
      controller.close();
    },
  });
  return new Response(stream, { headers: { ...h, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
});

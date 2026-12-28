// Course Maker: the AI that reads photos of learning material and writes a course,
// or changes an existing course when the teacher asks for a fix.
// Only signed-in Course Maker teachers may use it, with a daily limit.
// Holds the Anthropic API key server-side (secret ANTHROPIC_API_KEY).
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const MODEL = "claude-sonnet-5-5";
const DAILY_LIMIT = 15;
const MAX_IMAGES = 8;
const MAX_IMAGE_B64 = 1_400_000;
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

const SHAPES: Record<string, string> = {
  story: `{"title":"course title","intro":"one or two sentences that set up the journey","stops":[{"title":"short lesson title","flow":[
 {"t":"sit","title":"a real situation the learner recognises, as a short headline","text":"2-3 sentences that put the learner in it","goal":"what they will be able to do after this lesson, one sentence"},
 {"t":"idea","title":"one idea as a short headline","text":"2-3 short sentences explaining it","say":"optional: a concrete example (a sentence they could say or a worked example)"},
 {"t":"idea","title":"...","text":"...","say":"..."},
 {"t":"cmp","title":"question that frames the comparison","weak":"a weak example","good":"a better example","note":"one sentence on what makes the better one better"},
 {"t":"rec","title":"a prompt that makes the learner produce their own answer","sample":"a good sample answer, shown only after they think"},
 {"t":"quiz","sc":"optional one-sentence scenario","q":"question","o":["option","option","option"],"a":0,"why":"one or two sentences on why the right answer works and why the others do not"},
 {"t":"mis","title":"one small real-life thing to try today","text":"clear, specific, doable in a day","note":"one reassuring sentence"},
 {"t":"rcp","title":"short headline","points":["takeaway","takeaway","takeaway"]}
]}]}
Write 5 to 8 lessons in a sensible learning order. Every lesson uses this flow in this order: one "sit", then 2 or 3 "idea" slides, one "cmp", one "rec", then 1 to 3 "quiz" slides (never more than 3; use 1 for small lessons), one "mis", one "rcp". Each quiz has exactly 3 options and "a" is the index (0-2) of the right one. Keep every text short, because each slide is one phone screen without scrolling: titles under 10 words, "text" under 40 words, examples under 25 words.
Teaching principles: one idea per slide; plain words; start from a real situation; show before telling; make the learner think of their own answer before revealing one; use realistic scenarios in quizzes, not trivia; end with a real-world action.`,
  flash: `{"title":"course title","cards":[{"f":"front of the card: a term or short question","b":"back of the card: a short answer or meaning"}]}
Write 14 to 24 cards. Keep fronts and backs short (under 20 words).`,
  steps: `{"title":"course title","chapters":[{"title":"chapter title","lessons":[{"title":"lesson title","text":"the lesson, 50-110 words, simple and clear","key":"one short sentence to remember"}],"quiz":[{"q":"question","o":["option","option","option","option"],"a":0,"why":"one sentence explaining the right answer"}]}]}
Write 2 to 4 chapters. Each chapter has 2 to 4 lessons and a quiz of 3 questions. "a" is the index (0-3) of the right option.`,
};

const SYSTEM = (type: string, lang: string) => `You are the course writer inside "Course Maker", an app used by teachers. The teacher gives you photos of learning material (pages, notes, boards). You turn the material into a course.
Rules:
- Use only what the material shows. Do not invent facts that are not supported by it. If the photos are unreadable, return {"error":"unreadable"}.
- Write for the teacher's students: simple words, short sentences, one idea at a time.
- Write ALL course text in ${lang === "ar" ? "clear Modern Standard Arabic" : "English"}.
- Reply with ONE JSON object and nothing else (no markdown, no code fence). Shape:
${SHAPES[type]}`;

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
  const { data: teacher } = await admin.from("cm_teachers").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!teacher) return json({ e: "signin" }, 403);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ e: "bad_request" }, 400); }
  const type = String(b.type ?? "");
  const lang = b.lang === "ar" ? "ar" : "en";
  if (!SHAPES[type]) return json({ e: "bad_request" }, 400);
  const mode = b.mode === "edit" ? "edit" : "new";

  const content: unknown[] = [];
  if (mode === "new") {
    const imgs = Array.isArray(b.images) ? (b.images as unknown[]).map(String) : [];
    if (imgs.length < 1 || imgs.length > MAX_IMAGES) return json({ e: "bad_images" }, 400);
    for (const d of imgs) {
      const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(d);
      if (!m || m[2].length > MAX_IMAGE_B64) return json({ e: "bad_images" }, 400);
      content.push({ type: "image", source: { type: "base64", media_type: `image/${m[1]}`, data: m[2] } });
    }
    const title = String(b.title ?? "").slice(0, 120);
    content.push({ type: "text", text: `Make the course from these ${imgs.length} photo(s).${title ? ` The teacher calls it: "${title}".` : ""}` });
  } else {
    const cur = JSON.stringify(b.data ?? {}).slice(0, 60000);
    const ins = String(b.instruction ?? "").slice(0, 600);
    if (!ins.trim()) return json({ e: "bad_request" }, 400);
    content.push({ type: "text", text: `Here is the current course JSON:\n${cur}\n\nThe teacher asks: "${ins}"\n\nReturn the full updated course JSON in exactly the same shape. Change only what the teacher asked for.` });
  }

  const { data: count, error: hitErr } = await admin.rpc("cm_hit", { p_user: user.id, p_limit: DAILY_LIMIT });
  if (hitErr) { console.error("usage count failed", hitErr); return json({ e: "api" }, 500); }
  if (count === -1) return json({ e: "limit" }, 429);
  const refund = () => admin.rpc("cm_refund", { p_user: user.id }).then(() => {}, () => {});

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 12000, system: SYSTEM(type, lang), messages: [{ role: "user", content }] }),
    });
    if (!r.ok) {
      console.error("anthropic", r.status, (await r.text()).slice(0, 300));
      await refund();
      return json({ e: r.status === 429 || r.status === 529 ? "busy" : "api" }, 502);
    }
    const j = await r.json();
    let text = String(j.content?.find((c: { type: string }) => c.type === "text")?.text ?? "").trim();
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const s = text.indexOf("{"), e = text.lastIndexOf("}");
    const data = JSON.parse(text.slice(s, e + 1));
    if (data.error) { await refund(); return json({ e: "unreadable" }, 422); }
    const err = check(type, data);
    if (err) { console.error("bad shape", err); await refund(); return json({ e: "api" }, 502); }
    return json({ ok: true, data });
  } catch (err) {
    console.error("build error", (err as Error)?.message);
    await refund();
    return json({ e: "api" }, 502);
  }
});

const str = (x: unknown, n = 3000) => typeof x === "string" && x.length > 0 && x.length <= n;
function qok(q: any) {
  return q && str(q.q, 400) && Array.isArray(q.o) && q.o.length === 4 && q.o.every((o: unknown) => str(o, 300)) &&
    Number.isInteger(q.a) && q.a >= 0 && q.a <= 3 && (q.why === undefined || typeof q.why === "string");
}
function check(type: string, d: any): string | null {
  if (!d || !str(d.title, 200)) return "title";
  if (type === "story") {
    if (!Array.isArray(d.stops) || d.stops.length < 3 || d.stops.length > 14) return "stops";
    for (const s of d.stops) {
      if (!str(s.title, 200)) return "stop";
      if (Array.isArray(s.flow)) { const f = flowErr(s.flow); if (f) return f; }
      else if (!str(s.text) || !qok(s.q)) return "stop";
    }
  } else if (type === "flash") {
    if (!Array.isArray(d.cards) || d.cards.length < 4 || d.cards.length > 60) return "cards";
    for (const c of d.cards) if (!str(c.f, 600) || !str(c.b, 1200)) return "card";
  } else {
    if (!Array.isArray(d.chapters) || d.chapters.length < 1 || d.chapters.length > 8) return "chapters";
    for (const c of d.chapters) {
      if (!str(c.title, 200) || !Array.isArray(c.lessons) || c.lessons.length < 1 || c.lessons.length > 8) return "chapter";
      for (const l of c.lessons) if (!str(l.title, 200) || !str(l.text) || !str(l.key ?? "x", 400)) return "lesson";
      if (!Array.isArray(c.quiz) || c.quiz.length < 1 || !c.quiz.every(qok)) return "quiz";
    }
  }
  return null;
}

function flowErr(f: any[]): string | null {
  if (f.length < 6 || f.length > 16) return "flow";
  let quizzes = 0;
  for (const x of f) {
    if (!x || typeof x.t !== "string") return "flow";
    const T = x.t;
    if (T === "sit") { if (!str(x.title, 300) || !str(x.text, 800)) return "sit"; }
    else if (T === "idea") { if (!str(x.title, 300) || !str(x.text, 800)) return "idea"; }
    else if (T === "cmp") { if (!str(x.weak, 400) || !str(x.good, 400)) return "cmp"; }
    else if (T === "rec") { if (!str(x.title, 500) || !str(x.sample, 800)) return "rec"; }
    else if (T === "quiz") {
      quizzes++;
      if (!str(x.q, 400) || !Array.isArray(x.o) || x.o.length < 2 || x.o.length > 4 || !x.o.every((o: unknown) => str(o, 300)) ||
        !Number.isInteger(x.a) || x.a < 0 || x.a >= x.o.length) return "quiz";
    }
    else if (T === "mis") { if (!str(x.title, 300) || !str(x.text, 800)) return "mis"; }
    else if (T === "rcp") { if (!str(x.title, 300) || !Array.isArray(x.points) || x.points.length < 1 || !x.points.every((p: unknown) => str(p, 300))) return "rcp"; }
    else return "flow";
  }
  return quizzes >= 1 && quizzes <= 3 ? null : "quizcount";
}

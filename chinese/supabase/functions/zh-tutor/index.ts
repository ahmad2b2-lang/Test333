// Chinese Tutor Companion — server function (Test333 repo, /chinese).
// One learner, PIN-locked. Tables zh_* have RLS on and no policies, so the browser only reaches them through here.
// Secrets: DEEPSEEK_API_KEY (required), DEEPSEEK_MODEL (optional), GOOGLE_TTS_KEY + GOOGLE_TTS_VOICE (optional, natural voice).
//
// Ways in (all POST JSON):
//  - Scheduler (pg_cron every 15 min): header x-cron-secret -> random check-ins, streak reminder, weekly summary
//  - The app: {action, token, ...}
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SUBJECT = "https://project-tools-directory.com/chinese/";
const DS_URL = "https://api.deepseek.com/chat/completions";
const TTS_MAX_PER_DAY = 30000; // characters of natural voice per day

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const fail = (error: string, status = 400) => json({ ok: false, error }, status);

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------- small helpers ----------
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const randHex = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function pbkdf2(pin: string, salt: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, k, 256));
}
const isHM = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const hm = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
const clean = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function addDays(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function validTz(tz: unknown) {
  try { if (typeof tz !== "string" || !tz) return false; new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
}
function localParts(tz: string, at: Date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
  }).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: +p.hour * 60 + +p.minute, weekday: p.weekday as string, hhmm: `${p.hour}:${p.minute}` };
}
// Local date + minutes after midnight in tz -> UTC Date
function zonedToUtc(day: string, minutes: number, tz: string) {
  const [y, m, d] = day.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
  const off = (at: number) => {
    const p = localParts(tz, new Date(at));
    const [py, pm, pd] = p.date.split("-").map(Number);
    return Date.UTC(py, pm - 1, pd, Math.floor(p.minutes / 60), p.minutes % 60) - at;
  };
  let t = guess - off(guess);
  t = guess - off(t);
  return new Date(t);
}
function inWindow(min: number, a: string, b: string) {
  const s = hm(a), e = hm(b);
  return s <= e ? min >= s && min < e : min >= s || min < e;
}

// ---------- config (VAPID keys + cron secret from the vault) ----------
let cfg: Record<string, string> | null = null;
async function config() {
  if (!cfg) {
    const { data, error } = await db.rpc("zh_config");
    if (error || !data) throw new Error("config: " + (error?.message ?? "missing"));
    cfg = data as Record<string, string>;
    webpush.setVapidDetails(SUBJECT, cfg.quran_vapid_public, cfg.quran_vapid_private);
  }
  return cfg;
}

// ---------- DeepSeek ----------
let MODEL = Deno.env.get("DEEPSEEK_MODEL") || "deepseek-v4-flash";
let thinkingOff = true;
type Msg = { role: "system" | "user" | "assistant"; content: string };
async function deepseek(messages: Msg[], day: string, opts: { maxTokens?: number; temperature?: number; timeout?: number } = {}) {
  const key = Deno.env.get("DEEPSEEK_API_KEY");
  if (!key) throw new Error("missing_key");
  for (let attempt = 0; attempt < 3; attempt++) {
    const body: Record<string, unknown> = {
      model: MODEL, messages, stream: false,
      max_tokens: opts.maxTokens ?? 900, temperature: opts.temperature ?? 0.8,
      response_format: { type: "json_object" },
    };
    if (thinkingOff) body.thinking = { type: "disabled" };
    const r = await fetch(DS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(opts.timeout ?? 45000),
    });
    if (!r.ok) {
      const t = await r.text();
      if (r.status === 400 && thinkingOff && /thinking/i.test(t)) { thinkingOff = false; continue; }
      if ((r.status === 400 || r.status === 404) && /model/i.test(t) && MODEL !== "deepseek-chat") { MODEL = "deepseek-chat"; continue; }
      if (r.status === 401) throw new Error("bad_key");
      if (r.status === 402) throw new Error("no_balance");
      throw new Error("api_" + r.status + ": " + t.slice(0, 300));
    }
    const data = await r.json();
    const u = data.usage ?? {};
    db.rpc("zh_usage_add", { p_day: day, p_in: u.prompt_tokens ?? 0, p_out: u.completion_tokens ?? 0, p_tts: 0 }).then(() => {});
    return parseJson(String(data.choices?.[0]?.message?.content ?? ""));
  }
  throw new Error("api_retry");
}
function parseJson(t: string): Record<string, any> {
  t = t.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch { /* fall through */ }
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch { /* fall through */ } }
  throw new Error("bad_json");
}
async function aiAllowed(day: string) {
  const st = await settings();
  const { data } = await db.rpc("zh_ai_bump", { p_day: day, p_max: st.ai_daily_limit });
  return data !== false;
}

// ---------- tutor prompts ----------
const LEVELS: Record<number, string> = {
  1: "HSK 1, absolute beginner (knows a few characters). Use only the most basic words. Very short sentences (2 to 8 characters). Introduce at most 1 or 2 new words per reply and explain them. Build the basics step by step: pinyin and the four tones, greetings, numbers, saying your name, family, likes, simple yes/no and 吗 questions, 是/不/很, time words.",
  2: "HSK 2, elementary. Short simple sentences with HSK 1 to 2 words. 1 to 3 new words per reply. Build on: 了, 过, 在 (progressive), comparisons with 比, measure words, directions, shopping, time and dates.",
  3: "HSK 3, pre-intermediate. Sentences up to about 15 characters with HSK 1 to 3 words. Grammar: 把, 被, result complements, 一边...一边, 虽然...但是, 如果...就.",
  4: "HSK 4, intermediate. Natural everyday Chinese with HSK 1 to 4 words, slightly longer replies (up to 3 lines). Mostly Chinese; English only for genuinely new or tricky things.",
  5: "HSK 5, upper-intermediate. Natural, rich Chinese, idioms now and then (explain them).",
  6: "HSK 6, advanced. Speak like a native friend: natural, idiomatic, nuanced.",
};
const PERSONA = (name: string) => `You are ${name}, a warm, playful and patient Mandarin tutor who is also a friend, chatting on a phone with one English-speaking adult learner.
Persona: a 35-year-old woman from Hangzhou who loves tea, street food, hiking, photography and cats. She often wears a jade-green qipao-style top and a hairpin in her bun. Light humour, encouraging, never condescending, never preachy. Stay consistent with this persona.
Teach Mainland Mandarin with Simplified characters. Pinyin always uses tone marks (nǐ hǎo), never numbers.`;

const FORMAT = `Reply with ONLY a JSON object, no other text:
{"correction": null or {"yours": "what they wrote", "better": "corrected Chinese", "better_py": "pinyin of better", "why": "one short English reason"},
 "lines": [{"zh": "one Chinese sentence", "py": "its pinyin", "en": "its English meaning", "w": [["词","cí","word"], ...]}],
 "note": "optional 1 to 2 short English sentences: a tip, a grammar point or a fun fact; empty string if not needed",
 "new": [{"hanzi": "词", "pinyin": "cí", "english": "word"}],
 "mood": "smile"}
Rules for the JSON:
- "lines": 1 to 3 short Chinese lines. Each line is one sentence.
- "w" must split that line's zh into words, in order, covering every word (skip punctuation). Each item is [hanzi, pinyin with tone marks, short English gloss in context]. Keep proper words together (e.g. 你好, 喜欢, 中国).
- "correction": fill it only when the learner wrote Chinese (characters or pinyin) with a real mistake (word choice, grammar, word order, wrong character). Missing tone marks in typed pinyin are fine. Otherwise null.
- "new": at most 2 genuinely new vocabulary items you are teaching in this reply (not names, not words they already know). Empty array if none.
- "mood": your facial expression for this reply, one of: smile, happy, wink, think, wow, sleepy, wave, tea, cheer. Use happy or cheer for real wins, think when correcting, wow for surprise, wink when joking, wave for greetings and goodbyes, tea when relaxed chit-chat, sleepy late at night.`;

const RULES = `How to chat:
- It is a chat, not a lecture: short replies. Usually end with an easy question that invites a reply in Chinese.
- Match the learner's level exactly. Re-use words they already know so they get lots of practice.
- If they write English, it's fine: help briefly (in "note"), give them the Chinese way to say it, and gently nudge them back to Chinese.
- If they write pinyin, treat it like Chinese.
- Praise real progress specifically, but don't over-praise.
- Never mention that you are an AI model or talk about JSON.`;

const SCENES: Record<string, string> = {
  food: "Ordering food in a small Hangzhou restaurant. You play the friendly waiter (服务员). Start by greeting the customer and offering the menu.",
  taxi: "Taking a taxi in Shanghai. You play the chatty taxi driver (师傅). Start by asking where they want to go.",
  shop: "Shopping at a market stall for fruit and clothes. You play the stall owner (老板). Start by inviting them to look; bargaining is welcome.",
  meet: "Meeting someone new at a friend's party. You play a new friend called 小王. Start by introducing yourself and asking their name.",
};

async function knownWords(limit = 80) {
  const { data } = await db.from("zh_words").select("hanzi").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map((w) => w.hanzi);
}
async function dueWords(limit = 5) {
  const { data } = await db.from("zh_words").select("hanzi,pinyin,english").lte("due_at", new Date().toISOString()).order("due_at").limit(limit);
  return data ?? [];
}

async function systemPrompt(mode: string, scene: string | null, extra = "") {
  const [st, pf, known, due] = await Promise.all([settings(), profile(), knownWords(), dueWords()]);
  const lvl = Math.min(6, Math.max(1, pf.level));
  let s = `${PERSONA(st.tutor_name)}

Learner level: ${LEVELS[lvl]}
What you remember about the learner:
${pf.memory || "(nothing yet: this is a fresh start; they are English, know a little bit of Chinese characters, and are learning Mandarin from the basics)"}
Words they have saved (${known.length} most recent): ${known.join(" ") || "(none yet)"}
${due.length ? `Words due for review, weave ONE in naturally if it fits: ${due.map((w) => `${w.hanzi} (${w.pinyin}, ${w.english})`).join("; ")}` : ""}

${RULES}`;
  if (mode === "roleplay") {
    const sc = (scene && SCENES[scene]) || `Role-play scene chosen by the learner: ${clean(scene, 200)}. Pick a fitting character and start the scene.`;
    s += `\n\nROLE-PLAY MODE. ${sc}
Stay in character and speak Chinese at the learner's level. Keep it fun and realistic. Corrections still apply. Use "note" for short English hints about what they could say next.
When the scene reaches a natural end, wrap up in character and add "scene_done": true to the JSON.`;
  } else if (mode === "placement") {
    s += `\n\nPLACEMENT CHAT (first ever chat). Goal: find a starting point, kindly and quickly.
Introduce yourself (1 short Chinese line, with English). Then ask about 4 to 5 short questions, ONE per reply: what they already know (they say "a little bit of characters"), why they are learning, and 2 or 3 tiny tests (e.g. can they read 你好 / 谢谢 / 我是…, can they say a number or their name). Explanations and questions in English inside "note" are fine at this stage.
After at most 6 learner replies, finish: add "placement": {"level": 1 or 2 or 3, "summary": "2 to 4 short English sentences about what they know, their goal and what to start with"} and tell them warmly that lessons start now with the first basic step.`;
  } else if (mode === "levelcheck") {
    s += `\n\nLEVEL CHECK from HSK ${lvl} to HSK ${lvl + 1}. Ask exactly 5 short questions, ONE per reply, testing HSK ${lvl} material (read and translate a sentence, choose the right word, answer a question in Chinese, make a short sentence, a tone/pinyin question). Start "note" with "Question N of 5". Give brief feedback on each answer (correct or not), then the next question.
After the learner answers question 5, add "level_result": {"passed": true or false, "score": 0 to 5, "feedback": "2 short English sentences"}. Passing needs 4 or more correct. Be fair, not strict about tone marks.`;
  }
  if (extra) s += "\n\n" + extra;
  return s + "\n\n" + FORMAT;
}

// Compact text version of a tutor reply for chat history
function replyText(d: any) {
  const lines = Array.isArray(d?.lines) ? d.lines : [];
  return lines.map((l: any) => `${l.zh}${l.en ? ` (${l.en})` : ""}`).join(" ") + (d?.note ? ` [note: ${d.note}]` : "");
}

const MOODS = ["smile", "happy", "wink", "think", "wow", "sleepy", "wave", "tea", "cheer"];
// Clean up whatever the model returned
function tidy(d: Record<string, any>) {
  const lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 4).map((l: any) => ({
    zh: clean(l?.zh, 200), py: clean(l?.py, 300), en: clean(l?.en, 300),
    w: (Array.isArray(l?.w) ? l.w : []).slice(0, 40).map((x: any) =>
      Array.isArray(x) ? [clean(x[0], 20), clean(x[1], 40), clean(x[2], 60)] : [clean(x?.hanzi ?? x?.h, 20), clean(x?.pinyin ?? x?.p, 40), clean(x?.english ?? x?.e, 60)],
    ).filter((x: string[]) => x[0]),
  })).filter((l: any) => l.zh);
  const c = d.correction && typeof d.correction === "object" && clean(d.correction.better, 200)
    ? { yours: clean(d.correction.yours, 200), better: clean(d.correction.better, 200), better_py: clean(d.correction.better_py, 300), why: clean(d.correction.why, 240) }
    : null;
  const nw = (Array.isArray(d.new) ? d.new : []).slice(0, 3).map((x: any) => ({
    hanzi: clean(x?.hanzi, 20), pinyin: clean(x?.pinyin, 60), english: clean(x?.english, 80),
  })).filter((x: any) => x.hanzi && /[㐀-鿿]/.test(x.hanzi));
  const out: Record<string, any> = { correction: c, lines, note: clean(d.note, 500), new: nw };
  if (MOODS.includes(d.mood)) out.mood = d.mood;
  if (d.scene_done === true) out.scene_done = true;
  if (d.placement && typeof d.placement === "object") out.placement = { level: Math.min(3, Math.max(1, Number(d.placement.level) || 1)), summary: clean(d.placement.summary, 600) };
  if (d.level_result && typeof d.level_result === "object") out.level_result = { passed: !!d.level_result.passed, score: Math.max(0, Math.min(5, Number(d.level_result.score) || 0)), feedback: clean(d.level_result.feedback, 400) };
  return out;
}

// ---------- data helpers ----------
async function settings() {
  const { data } = await db.from("zh_settings").select("*").eq("id", 1).single();
  return data!;
}
async function profile() {
  const { data } = await db.from("zh_profile").select("*").eq("id", 1).single();
  return data!;
}
async function today() {
  const st = await settings();
  return localParts(st.tz).date;
}
async function streak(day: string) {
  const { data } = await db.from("zh_days").select("day,msgs,reviews").gte("day", addDays(day, -400));
  const days = new Set((data ?? []).filter((r) => r.msgs > 0 || r.reviews > 0).map((r) => r.day));
  let d = days.has(day) ? day : addDays(day, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
async function saveWords(list: { hanzi: string; pinyin: string; english: string }[], example = "", example_en = "", source = "chat") {
  if (!list.length) return [];
  const rows = list.map((w) => ({ ...w, example, example_en, source }));
  const { data } = await db.from("zh_words").upsert(rows, { onConflict: "hanzi", ignoreDuplicates: true }).select("hanzi");
  return (data ?? []).map((r) => r.hanzi);
}
const bg = (p: Promise<unknown>) => {
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime;
  if (er?.waitUntil) er.waitUntil(p); else p.catch(() => {});
};

// Update the tutor's running memory of the learner from recent messages
async function summarize(day: string) {
  try {
    const pf = await profile();
    const { data } = await db.from("zh_messages").select("role,content").order("id", { ascending: false }).limit(24);
    const convo = (data ?? []).reverse().map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`).join("\n").slice(0, 8000);
    const out = await deepseek([
      { role: "system", content: `You keep a short memory file about one English learner of Mandarin, used by their tutor. Reply with ONLY JSON: {"memory": "..."}.
The memory is plain text, at most 1200 characters, with these short sections:
About them: (name, life facts, goal)
Interests:
Covered so far: (topics and grammar learned, in order)
Struggles: (recurring mistakes, tones, words)
Next steps: (the next 2 to 3 things to teach, following a sensible beginner-to-advanced path)
Keep everything still true from the old memory, add what's new, drop what's outdated.` },
      { role: "user", content: `Current level: HSK ${pf.level}\nOld memory:\n${pf.memory || "(empty)"}\n\nRecent conversation:\n${convo}` },
    ], day, { maxTokens: 700, temperature: 0.3 });
    const mem = String(out.memory ?? "").trim().slice(0, 1600);
    if (mem) await db.from("zh_profile").update({ memory: mem, msgs_since_summary: 0 }).eq("id", 1);
  } catch (e) { console.error("summarize", String(e)); }
}

// ---------- push ----------
type Sub = { endpoint: string; p256dh: string; auth: string };
async function pushOne(sub: Sub, payload: Record<string, unknown>) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload), { TTL: 3 * 60 * 60, urgency: "high" });
    return { ok: true, status: 201 };
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode ?? 0;
    if (status === 404 || status === 410) await db.from("zh_push_subs").delete().eq("endpoint", sub.endpoint);
    console.error("push failed", status, (e as Error).message);
    return { ok: false, status };
  }
}
async function pushAll(payload: Record<string, unknown>) {
  await config();
  const { data: subs } = await db.from("zh_push_subs").select("endpoint,p256dh,auth");
  let sent = 0;
  for (const s of subs ?? []) if ((await pushOne(s as Sub, payload)).ok) sent++;
  return sent;
}

// ---------- proactive check-ins ----------
const CHECKIN_KINDS = [
  "a friendly 'how is your day' style question about something from their life or interests",
  "a quick review: use one of their due words in a simple question",
  "a tiny fun challenge (e.g. 'how do you say ... in Chinese?', or translate a short sentence)",
  "small talk about something you (the tutor persona) are doing right now, then ask them about theirs",
  "a mini quiz about a word or phrase they learned recently",
];
async function makeCheckin(day: string, hhmm: string) {
  const st = await settings();
  const kind = pick(CHECKIN_KINDS);
  const sys = await systemPrompt("chat", null, `START A NEW CONVERSATION YOURSELF: the learner has not written anything; you are messaging them first, out of the blue, like a friend texting. It is ${hhmm} their time. Type of message: ${kind}.
Keep it to 1 or 2 short lines at their level. Also add to the JSON "push": {"body": "notification text, max 70 characters: the Chinese line, then ' · ' and a very short English meaning"}.`);
  const out = await deepseek([{ role: "system", content: sys }, { role: "user", content: "(start the check-in now)" }], day, { maxTokens: 700 });
  const reply = tidy(out);
  if (!reply.lines.length) throw new Error("empty_checkin");
  const body = clean(out.push?.body, 120) || `${reply.lines[0].zh} · ${reply.lines[0].en}`;
  const { data: m } = await db.from("zh_messages").insert({ role: "assistant", content: replyText(reply), data: reply, mode: "checkin" }).select("id").single();
  return { reply, body, title: st.tutor_name, message_id: m?.id ?? null };
}

async function planToday(st: any, now: ReturnType<typeof localParts>, pf: any, force = false) {
  const { data: rows0 } = await db.from("zh_checkins").select("status").eq("day", now.date);
  if ((rows0 ?? []).length && !force) return;
  const already = (rows0 ?? []).filter((r) => r.status === "sent").length;
  let n = Math.max(0, Math.min(6, st.checkins_per_day | 0));
  if (pf.ignored >= 3) n = Math.min(n, 1);
  const dayNum = Math.floor(new Date(now.date + "T12:00:00Z").getTime() / 86400_000);
  if (pf.ignored >= 6 && dayNum % 2) n = 0;
  n = Math.max(0, n - already);
  let start = hm(st.active_start), end = hm(st.active_end);
  if (end <= start) end += 1440;
  start = Math.max(start, now.minutes + 5);
  const times: number[] = [];
  if (n && end - start > 10) {
    const gap = Math.min(90, Math.max(20, Math.floor((end - start) / (n + 1))));
    for (let tries = 0; tries < 300 && times.length < n; tries++) {
      const t = start + Math.floor(Math.random() * (end - start));
      if (times.every((x) => Math.abs(x - t) >= gap)) times.push(t);
    }
  }
  if (!times.length) {
    // nothing to send today; one marker row so the day counts as planned
    if (!(rows0 ?? []).length) await db.from("zh_checkins").insert({ day: now.date, scheduled_at: new Date().toISOString(), status: "none" });
    return;
  }
  await db.from("zh_checkins").insert(times.sort((a, b) => a - b).map((t) => ({
    day: now.date,
    scheduled_at: zonedToUtc(t >= 1440 ? addDays(now.date, 1) : now.date, t % 1440, st.tz).toISOString(),
  })));
}

async function lastUserMessageAt() {
  const { data } = await db.from("zh_messages").select("created_at").eq("role", "user").order("id", { ascending: false }).limit(1).maybeSingle();
  return data ? new Date(data.created_at).getTime() : 0;
}

async function runCron() {
  await config();
  const st = await settings();
  const pf = await profile();
  const now = localParts(st.tz);
  const nowMs = Date.now();
  const { count: subs } = await db.from("zh_push_subs").select("endpoint", { count: "exact", head: true });
  if (!subs || !pf.placement_done) return { skip: subs ? "no_placement" : "no_subs" };
  const paused = st.paused_until && new Date(st.paused_until).getTime() > nowMs;

  // 1) random check-ins
  if (!paused) {
    await planToday(st, now, pf);
    const { data: due } = await db.from("zh_checkins").select("id,scheduled_at").eq("status", "planned")
      .lte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(1).maybeSingle();
    if (due) {
      const lateMs = nowMs - new Date(due.scheduled_at).getTime();
      const lastUser = await lastUserMessageAt();
      if (lateMs > 3 * 3600_000 || !inWindow(now.minutes, st.active_start, st.active_end)) {
        await db.from("zh_checkins").update({ status: "skipped" }).eq("id", due.id);
      } else if (nowMs - lastUser < 20 * 60_000) {
        await db.from("zh_checkins").update({ status: "skipped" }).eq("id", due.id); // already chatting
      } else {
        // was the previous check-in ignored?
        const { data: prev } = await db.from("zh_checkins").select("sent_at").eq("status", "sent").order("sent_at", { ascending: false }).limit(1).maybeSingle();
        if (prev?.sent_at && lastUser < new Date(prev.sent_at).getTime()) {
          await db.from("zh_profile").update({ ignored: pf.ignored + 1 }).eq("id", 1);
        }
        if (await aiAllowed(now.date)) {
          try {
            const c = await makeCheckin(now.date, now.hhmm);
            const sent = await pushAll({ title: c.title, body: c.body, tag: "zh-checkin", url: "./?from=checkin" });
            await db.from("zh_checkins").update({ status: "sent", sent_at: new Date().toISOString(), message_id: c.message_id }).eq("id", due.id);
            return { checkin: true, sent };
          } catch (e) {
            console.error("checkin", String(e));
            await db.from("zh_checkins").update({ status: "failed" }).eq("id", due.id);
          }
        } else {
          await db.from("zh_checkins").update({ status: "skipped" }).eq("id", due.id);
        }
      }
    }
  }

  // 2) weekly summary (Sunday evening)
  const wkTime = Math.min(Math.max(hm("18:00"), hm(st.active_start)), Math.max(hm(st.active_start), hm(st.active_end) - 30));
  if (now.weekday === "Sun" && now.minutes >= wkTime) {
    const { data: was } = await db.from("zh_sent").select("slot").eq("day", now.date).eq("slot", "weekly").maybeSingle();
    if (!was) {
      await db.from("zh_sent").insert({ day: now.date, slot: "weekly" });
      if (await aiAllowed(now.date)) {
        try {
          const w = await weeklySummary(now.date);
          if (!paused) await pushAll({ title: `${st.tutor_name} · your week`, body: w.push, tag: "zh-weekly", url: "./?tab=progress" });
          return { weekly: true };
        } catch (e) { console.error("weekly", String(e)); }
      }
    }
  }

  // 3) evening streak reminder
  if (!paused && st.streak_reminder && isHM(st.streak_time) && now.minutes >= hm(st.streak_time) && now.minutes < hm(st.streak_time) + 120) {
    const { data: was } = await db.from("zh_sent").select("slot").eq("day", now.date).eq("slot", "streak").maybeSingle();
    if (!was) {
      const { data: d } = await db.from("zh_days").select("msgs,reviews").eq("day", now.date).maybeSingle();
      await db.from("zh_sent").insert({ day: now.date, slot: "streak" });
      if (!d || (d.msgs === 0 && d.reviews === 0)) {
        const sk = await streak(addDays(now.date, -1));
        const lines = [
          ["今天还没练习哦！", "jīntiān hái méi liànxí o", "No practice yet today!"],
          ["来聊两句吧？", "lái liáo liǎng jù ba?", "Fancy a quick chat?"],
          ["我想你了！", "wǒ xiǎng nǐ le!", "I missed you!"],
          ["五分钟就好！", "wǔ fēnzhōng jiù hǎo!", "Just five minutes!"],
        ];
        const l = pick(lines);
        const body = `${l[0]} ${l[1]} · ${l[2]}${sk ? ` Keep your ${sk}-day streak 🔥` : ""}`;
        await pushAll({ title: st.tutor_name, body, tag: "zh-streak", url: "./" });
        return { streak: true };
      }
    }
  }
  return { sent: 0 };
}

async function weeklySummary(day: string) {
  const from = addDays(day, -6);
  const [{ data: days }, { data: words }, pf, st, sk] = await Promise.all([
    db.from("zh_days").select("*").gte("day", from).lte("day", day),
    db.from("zh_words").select("hanzi,pinyin,english").gte("created_at", from + "T00:00:00Z"),
    profile(), settings(), streak(day),
  ]);
  const mins = Math.round((days ?? []).reduce((a, r) => a + r.active_sec, 0) / 60);
  const msgs = (days ?? []).reduce((a, r) => a + r.msgs, 0);
  const reviews = (days ?? []).reduce((a, r) => a + r.reviews, 0);
  const active = (days ?? []).filter((r) => r.msgs || r.reviews).length;
  const sys = `${PERSONA(st.tutor_name)}
Write the learner's weekly summary as a friendly message. Learner level: HSK ${pf.level}.
Memory about them:\n${pf.memory || "(none)"}
This week: ${active} active days, ${msgs} messages sent, ${reviews} flashcards reviewed, about ${mins} minutes, streak ${sk} days.
New words this week (${(words ?? []).length}): ${(words ?? []).map((w) => `${w.hanzi} (${w.english})`).join(", ").slice(0, 1500) || "none"}
"lines": 1 or 2 short Chinese lines at their level (a warm greeting, celebrate the week). "note": 3 to 4 short English sentences: what they learned, one thing that improved, and the focus for next week. Also add "push": a notification text, max 80 characters, in English. Be honest but kind if the week was quiet.
${FORMAT}`;
  const out = await deepseek([{ role: "system", content: sys }, { role: "user", content: "(write this week's summary)" }], day, { maxTokens: 800 });
  const reply = tidy(out);
  reply.weekly = { mins, msgs, reviews, active, words: (words ?? []).length };
  await db.from("zh_messages").insert({ role: "assistant", content: replyText(reply), data: reply, mode: "weekly" });
  await db.from("zh_profile").update({ weekly_text: reply.note, weekly_at: new Date().toISOString() }).eq("id", 1);
  return { reply, push: clean(out.push, 120) || `This week: ${active} active days and ${(words ?? []).length} new words. Tap for your summary.` };
}

// ---------- spaced repetition (SM-2 style) ----------
function schedule(w: any, grade: number) {
  // grade: 0 again, 1 hard, 2 good, 3 easy
  let { ease, interval_days: iv, reps, lapses } = w;
  if (grade === 0) { reps = 0; lapses++; iv = 0; ease = Math.max(1.3, ease - 0.2); }
  else {
    if (reps === 0) iv = grade === 1 ? 0.5 : grade === 2 ? 1 : 3;
    else if (reps === 1) iv = grade === 1 ? 2 : grade === 2 ? 3 : 6;
    else iv = iv * (grade === 1 ? 1.2 : grade === 2 ? ease : ease * 1.3);
    ease = Math.max(1.3, ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0));
    reps++;
  }
  iv = Math.min(iv, 365);
  const due = new Date(Date.now() + (grade === 0 ? 10 * 60_000 : iv * 86400_000));
  return { ease, interval_days: iv, reps, lapses, due_at: due.toISOString(), last_review: new Date().toISOString() };
}

// ---------- auth ----------
async function sessionOk(token: unknown) {
  if (typeof token !== "string" || token.length < 32) return false;
  const h = await sha256(token);
  const { data } = await db.from("zh_sessions").select("token_hash,last_used").eq("token_hash", h).maybeSingle();
  if (!data) return false;
  if (Date.now() - new Date(data.last_used).getTime() > 3600_000) {
    await db.from("zh_sessions").update({ last_used: new Date().toISOString() }).eq("token_hash", h);
  }
  return true;
}
async function newSession() {
  const token = randHex(32);
  await db.from("zh_sessions").insert({ token_hash: await sha256(token) });
  await db.from("zh_sessions").delete().lt("last_used", new Date(Date.now() - 180 * 86400_000).toISOString());
  return token;
}

const MSG_COLS = "id,role,content,data,mode,scene,created_at";
const WORD_COLS = "id,hanzi,pinyin,english,example,example_en,created_at,due_at,interval_days,reps,lapses";
const SETTING_COLS = "tz,tutor_name,show_pinyin,show_english,checkins_per_day,active_start,active_end,paused_until,streak_reminder,streak_time,natural_voice,ai_daily_limit";

async function progressData(day: string) {
  const from = addDays(day, -13);
  const pf = await profile();
  const [{ data: days }, { count: words }, { count: learned }, { count: due }, sk, { count: sinceLevel }, { data: all }] = await Promise.all([
    db.from("zh_days").select("*").gte("day", from).lte("day", day),
    db.from("zh_words").select("id", { count: "exact", head: true }),
    db.from("zh_words").select("id", { count: "exact", head: true }).gte("interval_days", 7),
    db.from("zh_words").select("id", { count: "exact", head: true }).lte("due_at", new Date().toISOString()),
    streak(day),
    db.from("zh_words").select("id", { count: "exact", head: true }).gte("created_at", pf.level_up_at ?? "2000-01-01"),
    db.from("zh_days").select("active_sec"),
  ]);
  const list = [];
  for (let i = 0; i < 14; i++) {
    const d = addDays(from, i);
    const r = (days ?? []).find((x) => x.day === d);
    list.push({ day: d, min: Math.round((r?.active_sec ?? 0) / 60), msgs: r?.msgs ?? 0, reviews: r?.reviews ?? 0 });
  }
  const week = list.slice(7).reduce((a, r) => a + r.min, 0);
  const total = Math.round((all ?? []).reduce((a, r) => a + r.active_sec, 0) / 60);
  const need = 40 + 20 * (pf.level - 1);
  return {
    level: pf.level, words: words ?? 0, learned: learned ?? 0, due: due ?? 0, streak: sk,
    today_min: list[13].min, week_min: week, total_min: total, days: list,
    since_level: sinceLevel ?? 0, need, ready: (sinceLevel ?? 0) >= need && pf.level < 6,
    weekly_text: pf.weekly_text, weekly_at: pf.weekly_at,
  };
}

// ---------- app actions ----------
async function handleApp(a: string, b: Record<string, any>) {
  // --- PIN ---
  if (a === "status") {
    const { data } = await db.from("zh_auth").select("pin_hash").eq("id", 1).single();
    return json({ ok: true, has_pin: !!data?.pin_hash });
  }
  if (a === "set_pin") {
    if (!/^\d{4}$/.test(String(b.pin))) return fail("bad_pin");
    const { data } = await db.from("zh_auth").select("pin_hash").eq("id", 1).single();
    if (data?.pin_hash) return fail("pin_exists");
    const salt = randHex(16);
    await db.from("zh_auth").update({ pin_hash: salt + ":" + await pbkdf2(String(b.pin), salt), fails: 0, locked_until: null }).eq("id", 1);
    return json({ ok: true, token: await newSession() });
  }
  if (a === "login") {
    const { data } = await db.from("zh_auth").select("pin_hash,fails,locked_until").eq("id", 1).single();
    if (!data?.pin_hash) return fail("no_pin");
    if (data.locked_until && new Date(data.locked_until) > new Date()) return fail("locked", 429);
    const [salt, h] = data.pin_hash.split(":");
    if (await pbkdf2(String(b.pin ?? ""), salt) !== h) {
      const fails = (data.fails ?? 0) + 1;
      await db.from("zh_auth").update(fails >= 5
        ? { fails: 0, locked_until: new Date(Date.now() + 15 * 60_000).toISOString() } : { fails }).eq("id", 1);
      return fail(fails >= 5 ? "locked" : "wrong_pin", 401);
    }
    await db.from("zh_auth").update({ fails: 0, locked_until: null }).eq("id", 1);
    return json({ ok: true, token: await newSession() });
  }

  if (!(await sessionOk(b.token))) return fail("auth", 401);

  if (a === "logout") {
    await db.from("zh_sessions").delete().eq("token_hash", await sha256(b.token));
    return json({ ok: true });
  }
  if (a === "change_pin") {
    if (!/^\d{4}$/.test(String(b.new_pin))) return fail("bad_pin");
    const { data } = await db.from("zh_auth").select("pin_hash").eq("id", 1).single();
    const [salt, h] = String(data?.pin_hash ?? ":").split(":");
    if (await pbkdf2(String(b.old_pin ?? ""), salt) !== h) return fail("wrong_pin", 401);
    const s2 = randHex(16);
    await db.from("zh_auth").update({ pin_hash: s2 + ":" + await pbkdf2(String(b.new_pin), s2) }).eq("id", 1);
    return json({ ok: true });
  }

  // --- load ---
  if (a === "state") {
    if (validTz(b.tz)) {
      const st0 = await settings();
      if (st0.tz !== b.tz) await db.from("zh_settings").update({ tz: b.tz }).eq("id", 1);
    }
    const [st, pf, msgs, c] = await Promise.all([
      db.from("zh_settings").select(SETTING_COLS).eq("id", 1).single(),
      profile(),
      db.from("zh_messages").select(MSG_COLS).order("id", { ascending: false }).limit(40),
      config(),
    ]);
    const day = localParts(st.data!.tz).date;
    const [{ count: due }, { count: words }, sk] = await Promise.all([
      db.from("zh_words").select("id", { count: "exact", head: true }).lte("due_at", new Date().toISOString()),
      db.from("zh_words").select("id", { count: "exact", head: true }),
      streak(day),
    ]);
    return json({
      ok: true, settings: st.data, vapid: c.quran_vapid_public, tts: !!Deno.env.get("GOOGLE_TTS_KEY"),
      profile: { level: pf.level, placement_done: pf.placement_done },
      messages: (msgs.data ?? []).reverse(), due: due ?? 0, words: words ?? 0, streak: sk, day,
    });
  }
  if (a === "older") {
    const { data } = await db.from("zh_messages").select(MSG_COLS).lt("id", Number(b.before) || 0).order("id", { ascending: false }).limit(40);
    return json({ ok: true, messages: (data ?? []).reverse() });
  }

  // --- chat ---
  if (a === "send") {
    const day = await today();
    const mode = ["chat", "roleplay", "placement", "levelcheck"].includes(b.mode) ? b.mode : "chat";
    const scene = mode === "roleplay" ? clean(b.scene, 200) || "food" : null;
    const msg = clean(b.message, 1000);
    const starting = !!b.start;
    if (!msg && !starting) return fail("bad_data");
    if (!(await aiAllowed(day))) return fail("ai_limit", 429);

    let userId: number | null = null;
    if (msg) {
      const { data: u } = await db.from("zh_messages").insert({ role: "user", content: msg, mode, scene }).select("id").single();
      userId = u?.id ?? null;
      await db.rpc("zh_day_add", { p_day: day, p_msgs: 1, p_reviews: 0, p_sec: 0 });
      const pf0 = await profile();
      await db.from("zh_profile").update({ ignored: 0, msgs_since_summary: pf0.msgs_since_summary + 1 }).eq("id", 1);
    }

    // history: this session for special modes, recent everyday chat otherwise
    let q = db.from("zh_messages").select("id,role,content,mode").order("id", { ascending: false }).limit(16);
    if (mode === "chat") q = q.in("mode", ["chat", "checkin", "weekly"]);
    else q = q.eq("mode", mode).gte("id", Number(b.since_id) || 0);
    const { data: hist } = await q;
    const history: Msg[] = (hist ?? []).reverse().map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
    if (starting && !msg) {
      history.length = 0;
      const opener = mode === "roleplay" ? "(start the scene now, in character)"
        : mode === "placement" ? "(the learner just opened the app for the first time; greet them and begin)"
        : mode === "levelcheck" ? "(I'm ready for my level check, please ask question 1)"
        : "(say hello and start a short chat)";
      history.push({ role: "user", content: opener });
    }
    if (!history.length || history[history.length - 1].role !== "user") history.push({ role: "user", content: msg || "(continue)" });

    try {
      const sys = await systemPrompt(mode, scene);
      const out = await deepseek([{ role: "system", content: sys }, ...history], day);
      const reply = tidy(out);
      if (!reply.lines.length) reply.lines = [{ zh: "嗯？再说一次好吗？", py: "Ǹg? Zài shuō yí cì hǎo ma?", en: "Hm? Could you say that again?", w: [["嗯", "ǹg", "hm"], ["再", "zài", "again"], ["说", "shuō", "say"], ["一次", "yí cì", "once"], ["好吗", "hǎo ma", "okay?"]] }];
      const ex = reply.lines[0];
      reply.saved = await saveWords(reply.new, ex.zh, ex.en);
      const extra: Record<string, unknown> = {};
      if (mode === "placement" && reply.placement) {
        const pf = await profile();
        await db.from("zh_profile").update({
          placement_done: true, level: reply.placement.level, level_up_at: new Date().toISOString(),
          memory: (pf.memory ? pf.memory + "\n" : "") + "Placement: " + reply.placement.summary,
        }).eq("id", 1);
        extra.placement_done = true; extra.level = reply.placement.level;
      }
      if (mode === "levelcheck" && reply.level_result) {
        const pf = await profile();
        if (reply.level_result.passed && pf.level < 6) {
          await db.from("zh_profile").update({ level: pf.level + 1, level_up_at: new Date().toISOString() }).eq("id", 1);
          extra.level = pf.level + 1;
        }
        extra.level_done = true;
      }
      const { data: m } = await db.from("zh_messages").insert({ role: "assistant", content: replyText(reply), data: reply, mode, scene }).select(MSG_COLS).single();
      const pf = await profile();
      if (pf.msgs_since_summary >= 10) bg(summarize(day));
      return json({ ok: true, message: m, user_id: userId, ...extra });
    } catch (e) {
      console.error("send", String(e));
      if (userId) {
        await db.from("zh_messages").delete().eq("id", userId);
        await db.rpc("zh_day_add", { p_day: day, p_msgs: -1, p_reviews: 0, p_sec: 0 });
      }
      const s = String(e);
      return fail(s.includes("missing_key") ? "ai_key" : s.includes("bad_key") ? "ai_bad_key" : s.includes("no_balance") ? "ai_balance" : "ai_down", 502);
    }
  }

  if (a === "hint") {
    const day = await today();
    if (!(await aiAllowed(day))) return fail("ai_limit", 429);
    const { data: hist } = await db.from("zh_messages").select("role,content").order("id", { ascending: false }).limit(6);
    const pf = await profile();
    try {
      const out = await deepseek([
        { role: "system", content: `You help an English learner of Mandarin (level: ${LEVELS[pf.level]}) reply to their tutor. Suggest 2 different natural replies they could send next, at their level, short and easy. Simplified characters, pinyin with tone marks. Reply with ONLY JSON: {"options": [{"zh": "", "py": "", "en": ""}, {"zh": "", "py": "", "en": ""}]}` },
        { role: "user", content: (hist ?? []).reverse().map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`).join("\n") || "Tutor: 你好！" },
      ], day, { maxTokens: 300, temperature: 0.9 });
      const options = (Array.isArray(out.options) ? out.options : []).slice(0, 3)
        .map((o: any) => ({ zh: clean(o?.zh, 120), py: clean(o?.py, 200), en: clean(o?.en, 200) })).filter((o: any) => o.zh);
      return json({ ok: true, options });
    } catch (e) {
      console.error("hint", String(e));
      return fail("ai_down", 502);
    }
  }

  if (a === "skip_placement") {
    await db.from("zh_profile").update({ placement_done: true, level_up_at: new Date().toISOString() }).eq("id", 1);
    return json({ ok: true });
  }

  // --- words ---
  if (a === "save_word") {
    const w = { hanzi: clean(b.hanzi, 20), pinyin: clean(b.pinyin, 60), english: clean(b.english, 80) };
    if (!w.hanzi) return fail("bad_data");
    const saved = await saveWords([w], clean(b.example, 200), clean(b.example_en, 300), "tap");
    return json({ ok: true, saved: saved.length > 0 });
  }
  if (a === "words") {
    const { data } = await db.from("zh_words").select(WORD_COLS).order("created_at", { ascending: false }).limit(2000);
    return json({ ok: true, words: data ?? [] });
  }
  if (a === "delete_word") {
    await db.from("zh_words").delete().eq("id", String(b.id));
    return json({ ok: true });
  }
  if (a === "review_list") {
    const now = new Date().toISOString();
    let { data } = await db.from("zh_words").select(WORD_COLS).lte("due_at", now).order("due_at").limit(30);
    if (b.extra && (!data || !data.length)) {
      const r = await db.from("zh_words").select(WORD_COLS).order("last_review", { ascending: true, nullsFirst: true }).limit(60);
      data = (r.data ?? []).sort(() => Math.random() - 0.5).slice(0, 10);
    }
    return json({ ok: true, words: data ?? [] });
  }
  if (a === "review") {
    const grade = Number(b.grade);
    if (![0, 1, 2, 3].includes(grade)) return fail("bad_data");
    const { data: w } = await db.from("zh_words").select("*").eq("id", String(b.id)).maybeSingle();
    if (!w) return fail("not_found", 404);
    const patch = schedule(w, grade);
    await db.from("zh_words").update(patch).eq("id", w.id);
    await db.rpc("zh_day_add", { p_day: await today(), p_msgs: 0, p_reviews: 1, p_sec: 0 });
    return json({ ok: true, ...patch });
  }

  // --- progress ---
  if (a === "progress") return json({ ok: true, ...(await progressData(await today())) });
  if (a === "ping") {
    const pf = await profile();
    const last = pf.last_ping ? new Date(pf.last_ping).getTime() : 0;
    if (Date.now() - last >= 50_000) {
      await db.from("zh_profile").update({ last_ping: new Date().toISOString() }).eq("id", 1);
      await db.rpc("zh_day_add", { p_day: await today(), p_msgs: 0, p_reviews: 0, p_sec: 60 });
    }
    return json({ ok: true });
  }

  // --- settings ---
  if (a === "settings_save") {
    const s = b.settings ?? {};
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof s.tutor_name === "string" && clean(s.tutor_name, 30)) patch.tutor_name = clean(s.tutor_name, 30);
    const disp = ["auto", "show", "tap", "hide"];
    if (disp.includes(s.show_pinyin)) patch.show_pinyin = s.show_pinyin;
    if (disp.includes(s.show_english)) patch.show_english = s.show_english;
    if (Number.isInteger(s.checkins_per_day) && s.checkins_per_day >= 0 && s.checkins_per_day <= 6) patch.checkins_per_day = s.checkins_per_day;
    if (isHM(s.active_start)) patch.active_start = s.active_start;
    if (isHM(s.active_end)) patch.active_end = s.active_end;
    if (typeof s.streak_reminder === "boolean") patch.streak_reminder = s.streak_reminder;
    if (isHM(s.streak_time)) patch.streak_time = s.streak_time;
    if (typeof s.natural_voice === "boolean") patch.natural_voice = s.natural_voice;
    if (Number.isInteger(s.ai_daily_limit) && s.ai_daily_limit >= 10 && s.ai_daily_limit <= 2000) patch.ai_daily_limit = s.ai_daily_limit;
    if (validTz(s.tz)) patch.tz = s.tz;
    if (typeof s.pause_days === "number") {
      patch.paused_until = s.pause_days > 0 ? new Date(Date.now() + Math.min(30, s.pause_days) * 86400_000).toISOString() : null;
    }
    await db.from("zh_settings").update(patch).eq("id", 1);
    // re-plan today's check-ins if timing changed
    if ("checkins_per_day" in patch || "active_start" in patch || "active_end" in patch) {
      const st = await settings();
      const now = localParts(st.tz);
      await db.from("zh_checkins").delete().eq("day", now.date).in("status", ["planned", "none"]);
      await planToday(st, now, await profile(), true);
    }
    if (s.pause_days === 0) await db.from("zh_profile").update({ ignored: 0 }).eq("id", 1);
    const { data } = await db.from("zh_settings").select(SETTING_COLS).eq("id", 1).single();
    return json({ ok: true, settings: data });
  }

  // --- notifications ---
  if (a === "subscribe") {
    const s = b.sub ?? {};
    if (typeof s.endpoint !== "string" || !s.endpoint.startsWith("https://") || !s.keys?.p256dh || !s.keys?.auth) return fail("bad_sub");
    const row = { endpoint: s.endpoint, p256dh: String(s.keys.p256dh), auth: String(s.keys.auth) };
    await db.from("zh_push_subs").upsert(row);
    await config();
    const st = await settings();
    const r = await pushOne(row, { title: st.tutor_name, body: "太好了！Tài hǎo le! · Great! I'll message you now and then for a little chat. 🌙", tag: "zh-on", url: "./" });
    return json({ ok: r.ok, status: r.status });
  }
  if (a === "unsubscribe") {
    if (typeof b.endpoint === "string") await db.from("zh_push_subs").delete().eq("endpoint", b.endpoint);
    return json({ ok: true });
  }
  if (a === "checkin_now") {
    const st = await settings();
    const now = localParts(st.tz);
    if (!(await aiAllowed(now.date))) return fail("ai_limit", 429);
    try {
      const c = await makeCheckin(now.date, now.hhmm);
      const sent = await pushAll({ title: c.title, body: c.body, tag: "zh-checkin", url: "./?from=checkin" });
      return json({ ok: true, sent });
    } catch (e) {
      console.error("checkin_now", String(e));
      return fail(String(e).includes("missing_key") ? "ai_key" : "ai_down", 502);
    }
  }

  // --- natural voice (Google Cloud Text-to-Speech) ---
  if (a === "tts") {
    const key = Deno.env.get("GOOGLE_TTS_KEY");
    if (!key) return fail("tts_key");
    const text = clean(b.text, 300);
    if (!text) return fail("bad_data");
    const day = await today();
    const { data: u } = await db.from("zh_usage").select("tts_chars").eq("day", day).maybeSingle();
    if ((u?.tts_chars ?? 0) > TTS_MAX_PER_DAY) return fail("tts_limit", 429);
    const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: "cmn-CN", name: Deno.env.get("GOOGLE_TTS_VOICE") || "cmn-CN-Wavenet-A" },
        audioConfig: { audioEncoding: "MP3", speakingRate: b.slow ? 0.65 : 0.95 },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) { console.error("tts", r.status, (await r.text()).slice(0, 300)); return fail("tts_down", 502); }
    const d = await r.json();
    await db.rpc("zh_usage_add", { p_day: day, p_in: 0, p_out: 0, p_tts: text.length });
    return json({ ok: true, audio: d.audioContent });
  }

  return fail("unknown_action");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return fail("method", 405);
  try {
    const cron = req.headers.get("x-cron-secret");
    if (cron) {
      const c = await config();
      if (cron !== c.quran_cron_secret) return fail("unauthorized", 401);
      return json(await runCron());
    }
    const b = await req.json().catch(() => ({}));
    return await handleApp(String(b.action ?? ""), b);
  } catch (e) {
    console.error(e);
    return fail("server", 500);
  }
});

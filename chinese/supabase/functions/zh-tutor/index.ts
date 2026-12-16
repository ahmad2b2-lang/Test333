// Talk Buddy (Test333 repo, /chinese) — server function for both learning paths:
//   zh = Chinese with 小月, om = Afaan Oromoo with Hawwii. English is the helper language on both.
// Accounts: username + PIN as Supabase Auth users (created by zh-signup, same approach as the Quran app).
// Tables zh_* / om_* have RLS on and no policies, so the browser only reaches them through here, and every
// learner query below is scoped to the signed-in learner's user_id and the path (lang) they are on.
// Secrets: DEEPSEEK_API_KEY (required), DEEPSEEK_MODEL (optional), GOOGLE_TTS_KEY + GOOGLE_TTS_VOICE (optional,
// Chinese natural voice), ZH_GLOBAL_DAILY_CALLS (optional, whole-site AI calls per day, default 1500),
// GOOGLE_TRANSLATE_KEY (optional, Oromo spell-check and meanings; falls back to GOOGLE_TTS_KEY if that key allows it),
// GEMINI_API_KEY + OM_MODEL (optional: e.g. OM_MODEL=gemini-2.5-flash moves the Oromo path to Gemini),
// BLIND_MODELS (optional, models in the Oromo blind test, default "deepseek,gemini-2.5-flash,gemini-2.5-pro").
//
// Ways in (all POST JSON):
//  - Scheduler (pg_cron every 15 min): header x-cron-secret -> for each learner: random check-ins, streak reminder, weekly summary
//    (the same header with body {admin: "..."} runs the blind-test admin steps)
//  - The app: header Authorization: Bearer <Supabase access token>, body {action, lang, ...}
//  - The blind-test scoring page: body {action: "blind_get" | "blind_score", token}
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { ZH } from "./zh.ts";
import { OM } from "./om.ts";
import { BLIND_ITEMS } from "./blind.ts";

const SUBJECT = "https://project-tools-directory.com/chinese/";
const DS_URL = "https://api.deepseek.com/chat/completions";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const TTS_MAX_PER_DAY = 20000; // characters of natural voice per learner per day
const TTS_SITE_MAX_PER_DAY = 150000; // the whole site
const GLOBAL_CALLS = Number(Deno.env.get("ZH_GLOBAL_DAILY_CALLS")) || 1500;

type Lang = "zh" | "om";
// deno-lint-ignore no-explicit-any
type Pack = any;
const PACKS: Record<Lang, Pack> = { zh: ZH, om: OM };
const isLang = (x: unknown): x is Lang => x === "zh" || x === "om";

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

// ---------- AI (DeepSeek; Gemini for the Oromo path when chosen) ----------
let MODEL = Deno.env.get("DEEPSEEK_MODEL") || "deepseek-v4-flash";
let thinkingOff = true;
type Msg = { role: "system" | "user" | "assistant"; content: string };
type AiOpts = { maxTokens?: number; temperature?: number; timeout?: number; model?: string; lang?: Lang; jsonOnly?: string };

// Which model answers: Chinese always DeepSeek; Oromo follows OM_MODEL; the blind test names its model.
function modelFor(lang: Lang = "zh", override?: string) {
  const m = override ?? (lang === "om" ? (Deno.env.get("OM_MODEL") || "deepseek") : "deepseek");
  if (m.startsWith("gemini")) {
    if (Deno.env.get("GEMINI_API_KEY")) return m;
    if (override) throw new Error("missing_gemini_key");
  }
  return "deepseek";
}

async function ai(uid: string | null, messages: Msg[], day: string, opts: AiOpts = {}) {
  const which = modelFor(opts.lang, opts.model);
  let maxTokens = opts.maxTokens ?? 1300, temperature = opts.temperature ?? 0.9;
  const jsonOnly = opts.jsonOnly ?? ZH.json_only;
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = which === "deepseek"
      ? await callDeepseek(messages, maxTokens, temperature, opts.timeout)
      : await callGemini(which, messages, maxTokens, temperature, opts.timeout);
    if (r.retry) continue;
    const u = r.usage ?? {};
    if (uid) db.rpc("zh_usage_add", { p_user: uid, p_day: day, p_in: u.prompt_tokens ?? 0, p_out: u.completion_tokens ?? 0, p_tts: 0 }).then(() => {});
    try { return parseJson(r.text); } catch {
      // cut off or malformed: try once more with more room and a calmer temperature
      console.error("bad_json", which, r.finish, r.text.length, r.text.slice(-160));
      if (attempt >= 2) throw new Error("bad_json");
      if (r.finish === "length") maxTokens += 700;
      temperature = Math.min(temperature, 0.7);
      messages = [...messages, { role: "system", content: "Your last answer was not valid JSON. " + jsonOnly }];
    }
  }
  throw new Error("api_retry");
}

async function callDeepseek(messages: Msg[], maxTokens: number, temperature: number, timeout?: number) {
  const key = Deno.env.get("DEEPSEEK_API_KEY");
  if (!key) throw new Error("missing_key");
  const body: Record<string, unknown> = {
    model: MODEL, messages, stream: false, max_tokens: maxTokens, temperature, response_format: { type: "json_object" },
  };
  if (thinkingOff) body.thinking = { type: "disabled" };
  const r = await fetch(DS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout ?? 45000),
  });
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 400 && thinkingOff && /thinking/i.test(t)) { thinkingOff = false; return { retry: true, text: "" }; }
    if ((r.status === 400 || r.status === 404) && /model/i.test(t) && MODEL !== "deepseek-chat") { MODEL = "deepseek-chat"; return { retry: true, text: "" }; }
    if (r.status === 401) throw new Error("bad_key");
    if (r.status === 402) throw new Error("no_balance");
    throw new Error("api_" + r.status + ": " + t.slice(0, 300));
  }
  const data = await r.json();
  return { text: String(data.choices?.[0]?.message?.content ?? ""), finish: data.choices?.[0]?.finish_reason, usage: data.usage };
}

const geminiDrop = new Set<string>(); // request fields a model refused
async function callGemini(model: string, messages: Msg[], maxTokens: number, temperature: number, timeout?: number) {
  const key = Deno.env.get("GEMINI_API_KEY")!;
  // one system message first, then alternating turns (later system notes become user notes)
  const msgs: Msg[] = [];
  for (const m of messages) {
    const role = m.role === "system" && msgs.length ? "user" : m.role;
    const content = m.role === "system" && msgs.length ? `(Instruction: ${m.content})` : m.content;
    const last = msgs[msgs.length - 1];
    if (last && last.role === role) last.content += "\n\n" + content; else msgs.push({ role, content });
  }
  const pro = /pro/.test(model);
  const body: Record<string, unknown> = { model, messages: msgs, max_tokens: maxTokens + (pro ? 4000 : 0), temperature };
  if (!geminiDrop.has(model + ":rf")) body.response_format = { type: "json_object" };
  if (!geminiDrop.has(model + ":re")) body.reasoning_effort = pro ? "low" : "none";
  const r = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout((timeout ?? 45000) + (pro ? 30000 : 0)),
  });
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 400 && /reasoning/i.test(t) && !geminiDrop.has(model + ":re")) { geminiDrop.add(model + ":re"); return { retry: true, text: "" }; }
    if (r.status === 400 && /response_format|mime/i.test(t) && !geminiDrop.has(model + ":rf")) { geminiDrop.add(model + ":rf"); return { retry: true, text: "" }; }
    if (r.status === 401 || r.status === 403) throw new Error("bad_gemini_key");
    throw new Error("gemini_" + r.status + ": " + t.slice(0, 300));
  }
  const data = await r.json();
  return { text: String(data.choices?.[0]?.message?.content ?? ""), finish: data.choices?.[0]?.finish_reason, usage: data.usage };
}

function parseJson(t: string): Record<string, any> {
  t = t.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return JSON.parse(t); } catch { /* fall through */ }
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch { /* fall through */ } }
  throw new Error("bad_json");
}
async function aiAllowed(uid: string, day: string) {
  // one daily limit shared by both paths
  const st = await settings(uid);
  const { data, error } = await db.rpc("zh_ai_bump", { p_user: uid, p_day: day, p_max: st.ai_daily_limit, p_global: GLOBAL_CALLS });
  if (error) console.error("ai_bump", error.message);
  return data === true;
}

// ---------- Oromo dictionary helper ----------
const OM_NAMES = new Set(["hawwii", "diimaa", "adaamaa", "adama", "oromoo", "oromiyaa", "finfinnee", "irreecha", "gadaa", "bishooftuu"]);
const omNorm = (t: string) => t.toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/[^a-z']/g, "").replace(/^'+|'+$/g, "");
// Words of an Oromo text worth checking (names written with a capital letter mid-sentence are left alone)
function omWords(text: string) {
  const out: string[] = [];
  text.split(/\s+/).forEach((raw, i) => {
    const w = omNorm(raw);
    if (!w || w.length < 2 || OM_NAMES.has(w)) return;
    if (i > 0 && /^[A-Z]/.test(raw.replace(/^[^A-Za-z]+/, ""))) return;
    out.push(w);
  });
  return out;
}
type Look = { word: string; known: boolean; english: string; base: string; source: string };
async function omLookup(words: string[]) {
  const list = [...new Set(words.map(omNorm).filter(Boolean))].slice(0, 120);
  const map = new Map<string, Look>();
  if (!list.length) return map;
  const { data, error } = await db.rpc("om_lookup", { p_words: list });
  if (error) console.error("om_lookup", error.message);
  for (const r of (data ?? []) as Look[]) map.set(r.word, r);
  return map;
}

// Google Translate (om -> en) for words Wiktionary lacks. Results are cached in om_extra.
let gtOff = false;
const gtKey = () => Deno.env.get("GOOGLE_TRANSLATE_KEY") || Deno.env.get("GOOGLE_TTS_KEY") || "";
const googleOn = () => !!gtKey() && !gtOff;
async function googleCheck(words: string[]) {
  const list = [...new Set(words)].slice(0, 40);
  if (!list.length || !googleOn()) return null;
  try {
    const r = await fetch("https://translation.googleapis.com/language/translate/v2", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": gtKey() },
      body: JSON.stringify({ q: list, source: "om", target: "en", format: "text" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const t = await r.text();
      console.error("translate", r.status, t.slice(0, 200));
      if (r.status === 403 || r.status === 400) gtOff = true; // key without the Translation API
      return null;
    }
    const d = await r.json();
    const out = new Map<string, string>();
    (d.data?.translations ?? []).forEach((t: { translatedText: string }, i: number) => {
      const en = clean(t.translatedText, 80);
      const known = !!en && omNorm(en) !== list[i] && /[a-z]/i.test(en);
      out.set(list[i], known ? en : "");
    });
    const rows = list.map((w) => ({ norm: w, english: out.get(w) ?? "", ok: !!out.get(w), source: out.get(w) ? "google" : "unknown", checked_at: new Date().toISOString(), updated_at: new Date().toISOString() }));
    await db.from("om_extra").upsert(rows, { onConflict: "norm" });
    return out;
  } catch (e) { console.error("translate", String(e)); return null; }
}

// Every Oromo word in a tutor reply (lines, correction, new words)
function omReplyWords(reply: any) {
  const ws: string[] = [];
  for (const l of reply.lines ?? []) ws.push(...omWords(l.om ?? ""));
  if (reply.correction?.better) ws.push(...omWords(reply.correction.better));
  for (const n of reply.new ?? []) ws.push(...omWords(n.hanzi ?? ""));
  return [...new Set(ws)];
}
// Unknown words: not in the dictionary (even as an inflected form), not in our guide list, and Google doesn't know them
async function omUnknown(reply: any) {
  const ws = omReplyWords(reply);
  const look = await omLookup(ws);
  let unknown = ws.filter((w) => !look.get(w)?.known);
  if (unknown.length && googleOn()) {
    const g = await googleCheck(unknown);
    if (g) unknown = unknown.filter((w) => !g.get(w));
  }
  return unknown;
}
// Attach dictionary meanings to each word of an Oromo reply: w item -> [word, gloss, dictionary meaning, source, base]
async function omAttach(reply: any) {
  const look = await omLookup(omReplyWords(reply));
  for (const l of reply.lines ?? []) {
    l.w = (l.w ?? []).map((x: string[]) => {
      const r = look.get(omNorm(x[0]));
      return r && r.english ? [x[0], x[1] ?? "", clean(r.english, 160), r.source, r.base] : [x[0], x[1] ?? ""];
    });
  }
  for (const n of reply.new ?? []) {
    const r = look.get(omNorm(n.hanzi));
    if (r && r.source === "dict" && r.english && !n.english) n.english = clean(r.english, 80);
  }
  return reply;
}
// Spell-check an Oromo reply. If Google is connected and some words are still unknown, she rewrites once.
async function omPolish(uid: string | null, reply: any, messages: Msg[], day: string, opts: AiOpts = {}) {
  let unknown = await omUnknown(reply);
  if (unknown.length && googleOn()) {
    try {
      const out = await ai(uid, [...messages, { role: "assistant", content: JSON.stringify({ lines: reply.lines.map((l: any) => ({ om: l.om, en: l.en })), note: reply.note }) },
        { role: "system", content: `These words in your reply are not in the Afaan Oromoo dictionary and may be misspelled or invented: ${unknown.join(", ")}. Rewrite the reply using common, correctly spelled standard Afaan Oromoo words (names may stay). Keep the same meaning, mood and friendliness. ${OM.json_only}` }],
      day, { ...opts, lang: "om", jsonOnly: OM.json_only, temperature: 0.5 });
      const again = tidy(out, OM);
      if (again.lines.length) {
        for (const k of ["placement", "level_result", "scene_done", "push"]) if (k in reply && !(k in again)) again[k] = reply[k];
        reply = again;
        unknown = await omUnknown(reply);
        reply.rewritten = true;
      }
    } catch (e) { console.error("om_rewrite", String(e)); }
  }
  if (unknown.length) await db.rpc("om_unknown_add", { p_words: unknown });
  return await omAttach(reply);
}

// The dictionary entries for the words in play, plus the beginner word list, for the Oromo system prompt
let omList: string | null = null;
async function omWordList() {
  if (omList !== null) return omList;
  const all = Object.values(OM.words as Record<string, string[]>).flat();
  const look = await omLookup(all);
  omList = Object.entries(OM.words as Record<string, string[]>).map(([topic, ws]) => {
    const ok = ws.map((w) => [w, look.get(omNorm(w))] as const).filter(([, r]) => r && (r.source === "dict" || r.source === "guide") && r.english);
    return `${topic}: ${ok.map(([w, r]) => `${w} (${clean(r!.english.split(";")[0], 40)})`).join(", ")}`;
  }).join("\n");
  return omList;
}
async function omContext(texts: string[], englishText: string, level: number) {
  const words = texts.flatMap((t) => omWords(t)).slice(0, 80);
  const [look, fromEn] = await Promise.all([
    omLookup(words),
    englishText ? db.rpc("om_from_english", { p_text: clean(englishText, 300), p_limit: 12 }) : Promise.resolve({ data: [] }),
  ]);
  const entries = [...look.values()].filter((r) => r.known && r.english)
    .map((r) => `${r.word} = ${clean(r.english, 90)}${r.source === "form" && r.base ? ` (a form of ${r.base})` : ""}`);
  const en = ((fromEn as any).data ?? []).map((r: any) => `${r.word} = ${clean(r.english, 60)}`);
  let s = "";
  if (entries.length) s += `DICTIONARY ENTRIES for words in play (trust these meanings and spellings):\n${entries.join("\n")}`;
  if (en.length) s += `${s ? "\n\n" : ""}DICTIONARY WORDS matching English the learner used:\n${en.join("\n")}`;
  if (level <= 2) s += `${s ? "\n\n" : ""}BEGINNER WORD LIST (from the dictionary; build lessons from these):\n${await omWordList()}`;
  return s;
}

// ---------- tutor prompts ----------
async function knownWords(uid: string, lang: Lang, limit = 80) {
  const { data } = await db.from("zh_words").select("hanzi").eq("user_id", uid).eq("lang", lang).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map((w) => w.hanzi);
}
async function dueWords(uid: string, lang: Lang, limit = 5) {
  const { data } = await db.from("zh_words").select("hanzi,pinyin,english").eq("user_id", uid).eq("lang", lang).lte("due_at", new Date().toISOString()).order("due_at").limit(limit);
  return data ?? [];
}

type Compose = { name: string; level: number; memory: string; known: string[]; due: { hanzi: string; pinyin: string; english: string }[]; mode: string; scene: string | null; extra?: string; dict?: string };
function composeSystem(P: Pack, o: Compose) {
  const lvl = Math.min(6, Math.max(1, o.level));
  let s = `${P.persona(o.name)}

Learner level: ${P.levels[lvl]}
What you remember about the learner:
${o.memory || P.freshMemory}
Words they have saved (${o.known.length} most recent): ${o.known.join(P.lang === "om" ? ", " : " ") || "(none yet)"}
${o.due.length ? `Words due for review, weave ONE in naturally if it fits: ${o.due.map((w) => `${w.hanzi} (${w.pinyin ? w.pinyin + ", " : ""}${w.english})`).join("; ")}` : ""}

${P.rules}`;
  if (P.guide) s += "\n\n" + P.guide;
  if (o.dict) s += "\n\n" + o.dict;
  if (o.mode === "roleplay") {
    const sc = (o.scene && P.scenes[o.scene]) || `Role-play scene chosen by the learner: ${clean(o.scene, 200)}. Pick a fitting character and start the scene.`;
    s += `\n\nROLE-PLAY MODE. ${sc}
${P.roleplayNote} Keep it fun and realistic. Corrections still apply. Use "note" for short English hints about what they could say next.
When the scene reaches a natural end, wrap up in character and add "scene_done": true to the JSON.`;
  } else if (o.mode === "placement") {
    s += "\n\n" + P.placement;
  } else if (o.mode === "levelcheck") {
    s += "\n\n" + P.levelcheck(lvl);
  }
  if (o.extra) s += "\n\n" + o.extra;
  return s + "\n\n" + P.format;
}

async function systemPrompt(uid: string, lang: Lang, mode: string, scene: string | null, extra = "", ctx: { texts?: string[]; english?: string } = {}) {
  const P = PACKS[lang];
  const [pf, known, due] = await Promise.all([profile(uid, lang), knownWords(uid, lang), dueWords(uid, lang)]);
  let dict = "";
  if (lang === "om") {
    try { dict = await omContext([...(ctx.texts ?? []), ...due.map((w) => w.hanzi)], ctx.english ?? "", pf.level); } catch (e) { console.error("om_context", String(e)); }
  }
  return composeSystem(P, { name: pf.tutor_name || P.tutorDefault, level: pf.level, memory: pf.memory, known, due, mode, scene, extra, dict });
}

// Compact text version of a tutor reply for chat history
function replyText(d: any) {
  const lines = Array.isArray(d?.lines) ? d.lines : [];
  return lines.map((l: any) => `${l.zh ?? l.om}${l.en ? ` (${l.en})` : ""}`).join(" ") + (d?.note ? ` [note: ${d.note}]` : "");
}

// Clean up whatever the model returned
function tidy(d: Record<string, any>, P: Pack) {
  const lines = (Array.isArray(d.lines) ? d.lines : []).slice(0, 4).map((l: any) => P.line(l)).filter(Boolean);
  const nw = (Array.isArray(d.new) ? d.new : []).slice(0, 3).map((x: any) => P.newWord(x)).filter(Boolean);
  const out: Record<string, any> = { correction: P.correction(d.correction), lines, note: clean(d.note, 500), new: nw };
  if (P.moods.includes(d.mood)) out.mood = d.mood;
  if (d.scene_done === true) out.scene_done = true;
  if (d.placement && typeof d.placement === "object") out.placement = { level: Math.min(3, Math.max(1, Number(d.placement.level) || 1)), summary: clean(d.placement.summary, 600) };
  if (d.level_result && typeof d.level_result === "object") out.level_result = { passed: !!d.level_result.passed, score: Math.max(0, Math.min(5, Number(d.level_result.score) || 0)), feedback: clean(d.level_result.feedback, 400) };
  return out;
}

// ---------- data helpers ----------
async function ensureSettings(uid: string) {
  await db.from("zh_settings").upsert({ user_id: uid }, { onConflict: "user_id", ignoreDuplicates: true });
}
async function settings(uid: string) {
  const { data } = await db.from("zh_settings").select("*").eq("user_id", uid).single();
  return data!;
}
async function profile(uid: string, lang: Lang) {
  let { data } = await db.from("zh_profile").select("*").eq("user_id", uid).eq("lang", lang).maybeSingle();
  if (!data) {
    await db.from("zh_profile").upsert({ user_id: uid, lang }, { onConflict: "user_id,lang", ignoreDuplicates: true });
    ({ data } = await db.from("zh_profile").select("*").eq("user_id", uid).eq("lang", lang).single());
  }
  return data!;
}
const setProfile = (uid: string, lang: Lang, patch: Record<string, unknown>) => db.from("zh_profile").update(patch).eq("user_id", uid).eq("lang", lang);
const dayAdd = (uid: string, lang: Lang, day: string, msgs: number, reviews: number, sec: number) =>
  db.rpc("zh_day_add", { p_user: uid, p_day: day, p_msgs: msgs, p_reviews: reviews, p_sec: sec, p_lang: lang });
async function today(uid: string) {
  const st = await settings(uid);
  return localParts(st.tz).date;
}
async function streak(uid: string, lang: Lang, day: string) {
  const { data } = await db.from("zh_days").select("day,msgs,reviews").eq("user_id", uid).eq("lang", lang).gte("day", addDays(day, -400));
  const days = new Set((data ?? []).filter((r) => r.msgs > 0 || r.reviews > 0).map((r) => r.day));
  let d = days.has(day) ? day : addDays(day, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
async function saveWords(uid: string, lang: Lang, list: { hanzi: string; pinyin: string; english: string }[], example = "", example_en = "", source = "chat") {
  if (!list.length) return [];
  const rows = list.map((w) => ({ ...w, user_id: uid, lang, example, example_en, source }));
  const { data } = await db.from("zh_words").upsert(rows, { onConflict: "user_id,lang,hanzi", ignoreDuplicates: true }).select("hanzi");
  return (data ?? []).map((r) => r.hanzi);
}
const bg = (p: Promise<unknown>) => {
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime;
  if (er?.waitUntil) er.waitUntil(p); else p.catch(() => {});
};

// Update the tutor's running memory of the learner from recent messages
async function summarize(uid: string, lang: Lang, day: string) {
  const P = PACKS[lang];
  try {
    const pf = await profile(uid, lang);
    const { data } = await db.from("zh_messages").select("role,content").eq("user_id", uid).eq("lang", lang).order("id", { ascending: false }).limit(24);
    const convo = (data ?? []).reverse().map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`).join("\n").slice(0, 8000);
    const out = await ai(uid, [
      { role: "system", content: `You keep a short memory file about ${P.memoryWho}, used by their tutor. Reply with ONLY JSON: {"memory": "..."}.
The memory is plain text, at most 1200 characters, with these short sections:
About them: (name, life facts, goal)
Interests:
Covered so far: (${P.memoryTopics})
Struggles: (${P.memoryStruggles})
Follow up: (things they mentioned that a curious friend would ask about later: plans, events, people, pets)
Next steps: (the next 2 to 3 things to teach, following a sensible beginner-to-advanced path)
Keep everything still true from the old memory, add what's new, drop what's outdated.` },
      { role: "user", content: `Current level: ${P.levelName(pf.level)}\nOld memory:\n${pf.memory || "(empty)"}\n\nRecent conversation:\n${convo}` },
    ], day, { maxTokens: 700, temperature: 0.3, lang, jsonOnly: 'Answer with ONLY the JSON object {"memory": "..."}.' });
    const mem = String(out.memory ?? "").trim().slice(0, 1600);
    if (mem) await setProfile(uid, lang, { memory: mem, msgs_since_summary: 0 });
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
async function pushAll(uid: string, payload: Record<string, unknown>) {
  await config();
  const { data: subs } = await db.from("zh_push_subs").select("endpoint,p256dh,auth").eq("user_id", uid);
  let sent = 0;
  for (const s of subs ?? []) if ((await pushOne(s as Sub, payload)).ok) sent++;
  return sent;
}

// ---------- proactive check-ins (from the tutor of the path the learner is on) ----------
async function makeCheckin(uid: string, lang: Lang, day: string, hhmm: string) {
  const P = PACKS[lang];
  const pf = await profile(uid, lang);
  const kind = pick(P.checkinKinds as string[]);
  const sys = await systemPrompt(uid, lang, "chat", null, `START A NEW CONVERSATION YOURSELF: the learner has not written anything; you are messaging them first, out of the blue, like a cheerful friend texting. Make it something they will want to answer. It is ${hhmm} their time. Type of message: ${kind}.
Keep it to 1 or 2 short lines at their level. Also add to the JSON "push": {"body": "notification text, max 70 characters: ${P.pushLine}"}.`);
  const messages: Msg[] = [{ role: "system", content: sys }, { role: "user", content: "(start the check-in now)" }];
  const out = await ai(uid, messages, day, { maxTokens: 700, lang, jsonOnly: P.json_only });
  let reply = tidy(out, P);
  if (!reply.lines.length) throw new Error("empty_checkin");
  if (lang === "om") reply = await omPolish(uid, reply, messages, day, { maxTokens: 700 });
  const first = reply.lines[0];
  const body = (!reply.rewritten && clean(out.push?.body, 120)) || `${P.lineText(first)} · ${first.en}`;
  const { data: m } = await db.from("zh_messages").insert({ user_id: uid, lang, role: "assistant", content: replyText(reply), data: reply, mode: "checkin" }).select("id").single();
  return { reply, body, title: pf.tutor_name || P.tutorDefault, message_id: m?.id ?? null };
}

async function planToday(uid: string, st: any, now: ReturnType<typeof localParts>, pf: any, force = false) {
  const { data: rows0 } = await db.from("zh_checkins").select("status").eq("user_id", uid).eq("day", now.date);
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
    if (!(rows0 ?? []).length) await db.from("zh_checkins").insert({ user_id: uid, day: now.date, scheduled_at: new Date().toISOString(), status: "none" });
    return;
  }
  await db.from("zh_checkins").insert(times.sort((a, b) => a - b).map((t) => ({
    user_id: uid,
    day: now.date,
    scheduled_at: zonedToUtc(t >= 1440 ? addDays(now.date, 1) : now.date, t % 1440, st.tz).toISOString(),
  })));
}

async function lastUserMessageAt(uid: string) {
  const { data } = await db.from("zh_messages").select("created_at").eq("user_id", uid).eq("role", "user").order("id", { ascending: false }).limit(1).maybeSingle();
  return data ? new Date(data.created_at).getTime() : 0;
}

async function runCron() {
  await config();
  const { data: subs } = await db.from("zh_push_subs").select("user_id");
  const users = [...new Set<string>((subs ?? []).map((s: { user_id: string }) => s.user_id))].sort(() => Math.random() - 0.5);
  const started = Date.now(), done: unknown[] = [];
  for (const uid of users) {
    if (Date.now() - started > 40_000) break; // the rest get their turn in 15 minutes
    try { done.push(await cronUser(uid)); } catch (e) { console.error("cron user", String(e)); }
  }
  return { users: users.length, done };
}

async function cronUser(uid: string) {
  const st = await settings(uid);
  const lang: Lang = isLang(st.path) ? st.path : "zh";
  const P = PACKS[lang];
  const pf = await profile(uid, lang);
  const tutor = pf.tutor_name || P.tutorDefault;
  const now = localParts(st.tz);
  const nowMs = Date.now();
  if (!pf.placement_done) return { skip: "no_placement", lang };
  const paused = st.paused_until && new Date(st.paused_until).getTime() > nowMs;

  // 1) random check-ins
  if (!paused) {
    await planToday(uid, st, now, pf);
    const { data: due } = await db.from("zh_checkins").select("id,scheduled_at").eq("user_id", uid).eq("status", "planned")
      .lte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(1).maybeSingle();
    if (due) {
      const lateMs = nowMs - new Date(due.scheduled_at).getTime();
      const lastUser = await lastUserMessageAt(uid);
      if (lateMs > 3 * 3600_000 || !inWindow(now.minutes, st.active_start, st.active_end)) {
        await db.from("zh_checkins").update({ status: "skipped" }).eq("id", due.id);
      } else if (nowMs - lastUser < 20 * 60_000) {
        await db.from("zh_checkins").update({ status: "skipped" }).eq("id", due.id); // already chatting
      } else {
        // was the previous check-in ignored?
        const { data: prev } = await db.from("zh_checkins").select("sent_at").eq("user_id", uid).eq("status", "sent").order("sent_at", { ascending: false }).limit(1).maybeSingle();
        if (prev?.sent_at && lastUser < new Date(prev.sent_at).getTime()) {
          await setProfile(uid, lang, { ignored: pf.ignored + 1 });
        }
        if (await aiAllowed(uid, now.date)) {
          try {
            const c = await makeCheckin(uid, lang, now.date, now.hhmm);
            const sent = await pushAll(uid, { title: c.title, body: c.body, tag: "zh-checkin", url: "./?from=checkin" });
            await db.from("zh_checkins").update({ status: "sent", sent_at: new Date().toISOString(), message_id: c.message_id }).eq("id", due.id);
            return { checkin: true, sent, lang };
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
    const { data: was } = await db.from("zh_sent").select("slot").eq("user_id", uid).eq("day", now.date).eq("slot", "weekly").maybeSingle();
    if (!was) {
      await db.from("zh_sent").insert({ user_id: uid, day: now.date, slot: "weekly" });
      if (await aiAllowed(uid, now.date)) {
        try {
          const w = await weeklySummary(uid, lang, now.date);
          if (!paused) await pushAll(uid, { title: `${tutor} · your week`, body: w.push, tag: "zh-weekly", url: "./?tab=progress" });
          return { weekly: true, lang };
        } catch (e) { console.error("weekly", String(e)); }
      }
    }
  }

  // 3) evening streak reminder
  if (!paused && st.streak_reminder && isHM(st.streak_time) && now.minutes >= hm(st.streak_time) && now.minutes < hm(st.streak_time) + 120) {
    const { data: was } = await db.from("zh_sent").select("slot").eq("user_id", uid).eq("day", now.date).eq("slot", "streak").maybeSingle();
    if (!was) {
      const { data: d } = await db.from("zh_days").select("msgs,reviews").eq("user_id", uid).eq("lang", lang).eq("day", now.date).maybeSingle();
      await db.from("zh_sent").insert({ user_id: uid, day: now.date, slot: "streak" });
      if (!d || (d.msgs === 0 && d.reviews === 0)) {
        const sk = await streak(uid, lang, addDays(now.date, -1));
        const l = pick(P.streakLines as string[][]);
        const body = `${l[0]}${l[1] ? " " + l[1] : ""} · ${l[2]}${sk ? ` Keep your ${sk}-day streak 🔥` : ""}`;
        await pushAll(uid, { title: tutor, body, tag: "zh-streak", url: "./" });
        return { streak: true, lang };
      }
    }
  }
  return { sent: 0, lang };
}

async function weeklySummary(uid: string, lang: Lang, day: string) {
  const P = PACKS[lang];
  const from = addDays(day, -6);
  const [{ data: days }, { data: words }, pf, sk] = await Promise.all([
    db.from("zh_days").select("*").eq("user_id", uid).eq("lang", lang).gte("day", from).lte("day", day),
    db.from("zh_words").select("hanzi,pinyin,english").eq("user_id", uid).eq("lang", lang).gte("created_at", from + "T00:00:00Z"),
    profile(uid, lang), streak(uid, lang, day),
  ]);
  const mins = Math.round((days ?? []).reduce((a, r) => a + r.active_sec, 0) / 60);
  const msgs = (days ?? []).reduce((a, r) => a + r.msgs, 0);
  const reviews = (days ?? []).reduce((a, r) => a + r.reviews, 0);
  const active = (days ?? []).filter((r) => r.msgs || r.reviews).length;
  const sys = `${P.persona(pf.tutor_name || P.tutorDefault)}
Write the learner's weekly summary as a cheerful message from a friend who is proud of them. Learner level: ${P.levelName(pf.level)}.
Memory about them:\n${pf.memory || "(none)"}
This week: ${active} active days, ${msgs} messages sent, ${reviews} flashcards reviewed, about ${mins} minutes, streak ${sk} days.
New words this week (${(words ?? []).length}): ${(words ?? []).map((w) => `${w.hanzi} (${w.english})`).join(", ").slice(0, 1500) || "none"}
${P.weeklyLines} "note": 3 to 4 short English sentences: what they learned, one thing that improved, and the focus for next week. Also add "push": a notification text, max 80 characters, in English. Be honest but kind if the week was quiet.
${P.format}`;
  const out = await ai(uid, [{ role: "system", content: sys }, { role: "user", content: "(write this week's summary)" }], day, { maxTokens: 800, lang, jsonOnly: P.json_only });
  let reply = tidy(out, P);
  if (lang === "om") reply = await omAttach(reply);
  reply.weekly = { mins, msgs, reviews, active, words: (words ?? []).length };
  await db.from("zh_messages").insert({ user_id: uid, lang, role: "assistant", content: replyText(reply), data: reply, mode: "weekly" });
  await setProfile(uid, lang, { weekly_text: reply.note, weekly_at: new Date().toISOString() });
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

// ---------- auth (Supabase access token from the app) ----------
async function learnerFrom(req: Request) {
  const h = req.headers.get("authorization") ?? "";
  const jwt = h.toLowerCase().startsWith("bearer ") ? h.slice(7).trim() : "";
  if (!jwt || jwt.split(".").length !== 3) return null;
  const { data, error } = await db.auth.getUser(jwt);
  if (error || !data.user) return null;
  const { data: l } = await db.from("zh_learners").select("user_id,username").eq("user_id", data.user.id).maybeSingle();
  return l as { user_id: string; username: string } | null;
}

const MSG_COLS = "id,role,content,data,mode,scene,created_at";
const WORD_COLS = "id,hanzi,pinyin,english,example,example_en,created_at,due_at,interval_days,reps,lapses";
const SETTING_COLS = "tz,path,tutor_name,show_pinyin,show_english,checkins_per_day,active_start,active_end,paused_until,streak_reminder,streak_time,natural_voice,ai_daily_limit";

async function progressData(uid: string, lang: Lang, day: string) {
  const from = addDays(day, -13);
  const pf = await profile(uid, lang);
  const W = () => db.from("zh_words").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("lang", lang);
  const [{ data: days }, { count: words }, { count: learned }, { count: due }, sk, { count: sinceLevel }, { data: all }] = await Promise.all([
    db.from("zh_days").select("*").eq("user_id", uid).eq("lang", lang).gte("day", from).lte("day", day),
    W(),
    W().gte("interval_days", 7),
    W().lte("due_at", new Date().toISOString()),
    streak(uid, lang, day),
    W().gte("created_at", pf.level_up_at ?? "2000-01-01"),
    db.from("zh_days").select("active_sec").eq("user_id", uid).eq("lang", lang),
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

const aiError = (e: unknown) => {
  const s = String(e);
  return s.includes("missing_key") ? "ai_key" : s.includes("bad_key") ? "ai_bad_key" : s.includes("no_balance") ? "ai_balance" : "ai_down";
};

// ---------- app actions ----------
async function handleApp(a: string, b: Record<string, any>, me: { user_id: string; username: string }) {
  const uid = me.user_id;
  // the path this request is about: the app sends it; otherwise the learner's current path
  const lang: Lang = isLang(b.lang) ? b.lang : (isLang((await settings(uid))?.path) ? (await settings(uid)).path : "zh");
  const P = PACKS[lang];
  const Words = () => db.from("zh_words").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("lang", lang);

  // --- load ---
  if (a === "state") {
    await ensureSettings(uid);
    if (validTz(b.tz)) {
      const st0 = await settings(uid);
      if (st0.tz !== b.tz) await db.from("zh_settings").update({ tz: b.tz }).eq("user_id", uid);
    }
    const [st, pf, msgs, c, { data: profs }] = await Promise.all([
      db.from("zh_settings").select(SETTING_COLS).eq("user_id", uid).single(),
      profile(uid, lang),
      db.from("zh_messages").select(MSG_COLS).eq("user_id", uid).eq("lang", lang).order("id", { ascending: false }).limit(40),
      config(),
      db.from("zh_profile").select("lang,level,placement_done").eq("user_id", uid),
    ]);
    const day = localParts(st.data!.tz).date;
    const [{ count: due }, { count: words }, sk] = await Promise.all([
      Words().lte("due_at", new Date().toISOString()), Words(), streak(uid, lang, day),
    ]);
    const tutor = pf.tutor_name || P.tutorDefault;
    const started: Record<string, { level: number; placement_done: boolean }> = {};
    for (const p of profs ?? []) started[p.lang] = { level: p.level, placement_done: p.placement_done };
    return json({
      ok: true, username: me.username, lang, path: st.data!.path ?? null, tutor_name: tutor,
      settings: { ...st.data, tutor_name: tutor }, vapid: c.quran_vapid_public,
      tts: lang === "zh" && !!Deno.env.get("GOOGLE_TTS_KEY"), dictionary: lang === "om", google: lang === "om" && googleOn(),
      profile: { level: pf.level, placement_done: pf.placement_done }, started,
      messages: (msgs.data ?? []).reverse(), due: due ?? 0, words: words ?? 0, streak: sk, day,
    });
  }
  if (a === "older") {
    const { data } = await db.from("zh_messages").select(MSG_COLS).eq("user_id", uid).eq("lang", lang).lt("id", Number(b.before) || 0).order("id", { ascending: false }).limit(40);
    return json({ ok: true, messages: (data ?? []).reverse() });
  }

  // --- chat ---
  if (a === "send") {
    const day = await today(uid);
    const mode = ["chat", "roleplay", "placement", "levelcheck"].includes(b.mode) ? b.mode : "chat";
    const scene = mode === "roleplay" ? clean(b.scene, 200) || Object.keys(P.scenes)[0] : null;
    const msg = clean(b.message, 1000);
    const starting = !!b.start;
    if (!msg && !starting) return fail("bad_data");
    if (!(await aiAllowed(uid, day))) return fail("ai_limit", 429);

    let userId: number | null = null;
    if (msg) {
      const { data: u } = await db.from("zh_messages").insert({ user_id: uid, lang, role: "user", content: msg, mode, scene }).select("id").single();
      userId = u?.id ?? null;
      await dayAdd(uid, lang, day, 1, 0, 0);
      const pf0 = await profile(uid, lang);
      await setProfile(uid, lang, { ignored: 0, msgs_since_summary: pf0.msgs_since_summary + 1 });
    }

    // history: this session for special modes, recent everyday chat otherwise
    let q = db.from("zh_messages").select("id,role,content,mode").eq("user_id", uid).eq("lang", lang).order("id", { ascending: false }).limit(16);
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
      const recent = history.slice(-4).map((m) => m.content);
      const sys = await systemPrompt(uid, lang, mode, scene, "", { texts: recent, english: msg });
      // past replies are stored as short text; remind the model to answer in JSON, not in that style
      const messages: Msg[] = [{ role: "system", content: sys }, ...history, { role: "system", content: P.json_only }];
      const out = await ai(uid, messages, day, { lang, jsonOnly: P.json_only });
      let reply = tidy(out, P);
      if (!reply.lines.length) reply.lines = [structuredClone(P.emptyLine)];
      if (lang === "om") reply = await omPolish(uid, reply, messages, day);
      const ex = reply.lines[0];
      reply.saved = await saveWords(uid, lang, reply.new, P.lineText(ex), ex.en);
      const extra: Record<string, unknown> = {};
      if (mode === "placement" && reply.placement) {
        const pf = await profile(uid, lang);
        await setProfile(uid, lang, {
          placement_done: true, level: reply.placement.level, level_up_at: new Date().toISOString(),
          memory: (pf.memory ? pf.memory + "\n" : "") + "Placement: " + reply.placement.summary,
        });
        extra.placement_done = true; extra.level = reply.placement.level;
      }
      if (mode === "levelcheck" && reply.level_result) {
        const pf = await profile(uid, lang);
        if (reply.level_result.passed && pf.level < 6) {
          await setProfile(uid, lang, { level: pf.level + 1, level_up_at: new Date().toISOString() });
          extra.level = pf.level + 1;
        }
        extra.level_done = true;
      }
      const { data: m } = await db.from("zh_messages").insert({ user_id: uid, lang, role: "assistant", content: replyText(reply), data: reply, mode, scene }).select(MSG_COLS).single();
      const pf = await profile(uid, lang);
      if (pf.msgs_since_summary >= 10) bg(summarize(uid, lang, day));
      return json({ ok: true, message: m, user_id: userId, ...extra });
    } catch (e) {
      console.error("send", lang, String(e));
      if (userId) {
        await db.from("zh_messages").delete().eq("user_id", uid).eq("id", userId);
        await dayAdd(uid, lang, day, -1, 0, 0);
      }
      return fail(aiError(e), 502);
    }
  }

  if (a === "hint") {
    const day = await today(uid);
    if (!(await aiAllowed(uid, day))) return fail("ai_limit", 429);
    const { data: hist } = await db.from("zh_messages").select("role,content").eq("user_id", uid).eq("lang", lang).order("id", { ascending: false }).limit(6);
    const pf = await profile(uid, lang);
    try {
      let sys = P.hintPrompt(P.levels[pf.level]);
      if (lang === "om") sys += "\n\n" + OM.guide;
      const out = await ai(uid, [
        { role: "system", content: sys },
        { role: "user", content: (hist ?? []).reverse().map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`).join("\n") || (lang === "om" ? "Tutor: Akkam!" : "Tutor: 你好！") },
      ], day, { maxTokens: 300, temperature: 0.9, lang, jsonOnly: 'Answer with ONLY the JSON object {"options": [...]}.' });
      const options = (Array.isArray(out.options) ? out.options : []).slice(0, 3).map((o: any) => P.hintOption(o)).filter((o: any) => P.hintOk(o));
      return json({ ok: true, options });
    } catch (e) {
      console.error("hint", String(e));
      return fail("ai_down", 502);
    }
  }

  if (a === "skip_placement") {
    await profile(uid, lang);
    await setProfile(uid, lang, { placement_done: true, level_up_at: new Date().toISOString() });
    return json({ ok: true });
  }

  // --- "Report a mistake" on a tutor message ---
  if (a === "report") {
    const id = Number(b.message_id) || null;
    let m: any = null;
    if (id) ({ data: m } = await db.from("zh_messages").select("lang,content,data").eq("user_id", uid).eq("id", id).maybeSingle());
    const note = clean(b.note, 600);
    if (!m && !note) return fail("bad_data");
    await db.from("zh_reports").insert({ user_id: uid, lang: m?.lang ?? lang, message_id: id, content: m?.content ?? "", data: m?.data ?? null, note });
    return json({ ok: true });
  }

  // --- words ---
  if (a === "save_word") {
    const w = { hanzi: clean(b.hanzi, 40), pinyin: clean(b.pinyin, 60), english: clean(b.english, 80) };
    if (!w.hanzi) return fail("bad_data");
    const saved = await saveWords(uid, lang, [w], clean(b.example, 240), clean(b.example_en, 300), "tap");
    return json({ ok: true, saved: saved.length > 0 });
  }
  if (a === "words") {
    const { data } = await db.from("zh_words").select(WORD_COLS).eq("user_id", uid).eq("lang", lang).order("created_at", { ascending: false }).limit(2000);
    return json({ ok: true, words: data ?? [] });
  }
  if (a === "delete_word") {
    await db.from("zh_words").delete().eq("user_id", uid).eq("id", String(b.id));
    return json({ ok: true });
  }
  if (a === "review_list") {
    const now = new Date().toISOString();
    let { data } = await db.from("zh_words").select(WORD_COLS).eq("user_id", uid).eq("lang", lang).lte("due_at", now).order("due_at").limit(30);
    if (b.extra && (!data || !data.length)) {
      const r = await db.from("zh_words").select(WORD_COLS).eq("user_id", uid).eq("lang", lang).order("last_review", { ascending: true, nullsFirst: true }).limit(60);
      data = (r.data ?? []).sort(() => Math.random() - 0.5).slice(0, 10);
    }
    return json({ ok: true, words: data ?? [] });
  }
  if (a === "review") {
    const grade = Number(b.grade);
    if (![0, 1, 2, 3].includes(grade)) return fail("bad_data");
    const { data: w } = await db.from("zh_words").select("*").eq("user_id", uid).eq("id", String(b.id)).maybeSingle();
    if (!w) return fail("not_found", 404);
    const patch = schedule(w, grade);
    await db.from("zh_words").update(patch).eq("user_id", uid).eq("id", w.id);
    await dayAdd(uid, w.lang ?? lang, await today(uid), 0, 1, 0);
    return json({ ok: true, ...patch });
  }
  // meanings of Oromo words (dictionary, then Google if connected)
  if (a === "lookup") {
    const words = (Array.isArray(b.words) ? b.words : []).slice(0, 30).map((w: unknown) => clean(w, 40)).filter(Boolean);
    const look = await omLookup(words);
    const missing = [...look.values()].filter((r) => !r.known).map((r) => r.word);
    if (missing.length && googleOn()) await googleCheck(missing);
    const again = missing.length ? await omLookup(words) : look;
    return json({ ok: true, words: [...again.values()] });
  }

  // --- progress ---
  if (a === "progress") return json({ ok: true, ...(await progressData(uid, lang, await today(uid))) });
  if (a === "ping") {
    const pf = await profile(uid, lang);
    const last = pf.last_ping ? new Date(pf.last_ping).getTime() : 0;
    if (Date.now() - last >= 50_000) {
      await setProfile(uid, lang, { last_ping: new Date().toISOString() });
      await dayAdd(uid, lang, await today(uid), 0, 0, 60);
    }
    return json({ ok: true });
  }

  // --- settings ---
  if (a === "settings_save") {
    const s = b.settings ?? {};
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (isLang(s.path)) patch.path = s.path;
    if (typeof s.tutor_name === "string" && clean(s.tutor_name, 30)) {
      await profile(uid, lang);
      await setProfile(uid, lang, { tutor_name: clean(s.tutor_name, 30) });
      if (lang === "zh") patch.tutor_name = clean(s.tutor_name, 30);
    }
    const disp = ["auto", "show", "tap", "hide"];
    if (disp.includes(s.show_pinyin)) patch.show_pinyin = s.show_pinyin;
    if (disp.includes(s.show_english)) patch.show_english = s.show_english;
    if (Number.isInteger(s.checkins_per_day) && s.checkins_per_day >= 0 && s.checkins_per_day <= 6) patch.checkins_per_day = s.checkins_per_day;
    if (isHM(s.active_start)) patch.active_start = s.active_start;
    if (isHM(s.active_end)) patch.active_end = s.active_end;
    if (typeof s.streak_reminder === "boolean") patch.streak_reminder = s.streak_reminder;
    if (isHM(s.streak_time)) patch.streak_time = s.streak_time;
    if (typeof s.natural_voice === "boolean") patch.natural_voice = s.natural_voice;
    if (validTz(s.tz)) patch.tz = s.tz;
    if (typeof s.pause_days === "number") {
      patch.paused_until = s.pause_days > 0 ? new Date(Date.now() + Math.min(30, s.pause_days) * 86400_000).toISOString() : null;
    }
    await db.from("zh_settings").update(patch).eq("user_id", uid);
    // re-plan today's check-ins if timing changed
    if ("checkins_per_day" in patch || "active_start" in patch || "active_end" in patch) {
      const st = await settings(uid);
      const now = localParts(st.tz);
      await db.from("zh_checkins").delete().eq("user_id", uid).eq("day", now.date).in("status", ["planned", "none"]);
      await planToday(uid, st, now, await profile(uid, isLang(st.path) ? st.path : "zh"), true);
    }
    if (s.pause_days === 0) await setProfile(uid, lang, { ignored: 0 });
    const { data } = await db.from("zh_settings").select(SETTING_COLS).eq("user_id", uid).single();
    const pf = await profile(uid, lang);
    return json({ ok: true, settings: { ...data, tutor_name: pf.tutor_name || P.tutorDefault } });
  }

  // --- notifications ---
  if (a === "subscribe") {
    const s = b.sub ?? {};
    if (typeof s.endpoint !== "string" || !s.endpoint.startsWith("https://") || !s.keys?.p256dh || !s.keys?.auth) return fail("bad_sub");
    const row = { endpoint: s.endpoint, user_id: uid, p256dh: String(s.keys.p256dh), auth: String(s.keys.auth) };
    await db.from("zh_push_subs").upsert(row); // a phone belongs to whoever signed in on it last
    await config();
    const pf = await profile(uid, lang);
    const r = await pushOne(row, { title: pf.tutor_name || P.tutorDefault, body: P.subscribeBody, tag: "zh-on", url: "./" });
    return json({ ok: r.ok, status: r.status });
  }
  if (a === "unsubscribe") {
    if (typeof b.endpoint === "string") await db.from("zh_push_subs").delete().eq("user_id", uid).eq("endpoint", b.endpoint);
    return json({ ok: true });
  }
  if (a === "checkin_now") {
    const st = await settings(uid);
    const now = localParts(st.tz);
    if (!(await aiAllowed(uid, now.date))) return fail("ai_limit", 429);
    try {
      const c = await makeCheckin(uid, lang, now.date, now.hhmm);
      const sent = await pushAll(uid, { title: c.title, body: c.body, tag: "zh-checkin", url: "./?from=checkin" });
      return json({ ok: true, sent });
    } catch (e) {
      console.error("checkin_now", String(e));
      return fail(aiError(e) === "ai_key" ? "ai_key" : "ai_down", 502);
    }
  }

  // --- natural voice (Google Cloud Text-to-Speech, Chinese only: there is no good Oromo voice yet) ---
  if (a === "tts") {
    if (lang !== "zh") return fail("tts_lang");
    const key = Deno.env.get("GOOGLE_TTS_KEY");
    if (!key) return fail("tts_key");
    const text = clean(b.text, 300);
    if (!text) return fail("bad_data");
    const day = await today(uid);
    const [{ data: u }, { data: all }] = await Promise.all([
      db.from("zh_usage").select("tts_chars").eq("user_id", uid).eq("day", day).maybeSingle(),
      db.from("zh_usage").select("tts_chars").eq("day", day),
    ]);
    const site = (all ?? []).reduce((n, r) => n + (r.tts_chars ?? 0), 0);
    if ((u?.tts_chars ?? 0) > TTS_MAX_PER_DAY || site > TTS_SITE_MAX_PER_DAY) return fail("tts_limit", 429);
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
    await db.rpc("zh_usage_add", { p_user: uid, p_day: day, p_in: 0, p_out: 0, p_tts: text.length });
    return json({ ok: true, audio: d.audioContent });
  }

  return fail("unknown_action");
}

// ---------- Oromo blind test: the same beginner chats to each model, scored by a native speaker ----------
const blindModels = () => (Deno.env.get("BLIND_MODELS") || "deepseek,gemini-2.5-flash,gemini-2.5-pro").split(",").map((s) => s.trim()).filter(Boolean)
  .filter((m) => m === "deepseek" || (m.startsWith("gemini") && !!Deno.env.get("GEMINI_API_KEY")));

async function blindAnswer(item: { history: Msg[]; level: number }, model: string) {
  const day = new Date().toISOString().slice(0, 10);
  const texts = item.history.slice(-4).map((m) => m.content);
  const lastUser = [...item.history].reverse().find((m) => m.role === "user")?.content ?? "";
  const dict = await omContext(texts, lastUser, item.level);
  const sys = composeSystem(OM, { name: OM.tutorDefault, level: item.level, memory: "", known: [], due: [], mode: "chat", scene: null, dict });
  const messages: Msg[] = [{ role: "system", content: sys }, ...item.history, { role: "system", content: OM.json_only }];
  const out = await ai(null, messages, day, { lang: "om", model, jsonOnly: OM.json_only });
  let reply = tidy(out, OM);
  reply = await omPolish(null, reply, messages, day, { model });
  return reply;
}

async function handleAdmin(b: Record<string, any>) {
  if (b.admin === "blind_start") {
    const run = clean(b.run, 40) || "run-" + new Date().toISOString().slice(0, 10);
    const token = crypto.randomUUID().replace(/-/g, "");
    await db.from("om_blind_runs").upsert({ run, token }, { onConflict: "run" });
    return json({ ok: true, run, token, page: `${SUBJECT}blind.html?t=${token}`, models: blindModels(), items: BLIND_ITEMS.length });
  }
  if (b.admin === "blind_step") {
    const run = clean(b.run, 40);
    const models = blindModels();
    const { data: done } = await db.from("om_blind").select("item,model").eq("run", run);
    const have = new Set((done ?? []).map((r) => `${r.item}|${r.model}`));
    const todo = BLIND_ITEMS.flatMap((it, i) => models.map((m) => ({ i, m }))).filter((x) => !have.has(`${x.i}|${x.m}`));
    const t0 = Date.now(), errors: string[] = [];
    let made = 0;
    for (const x of todo) {
      if (Date.now() - t0 > 90_000) break;
      try {
        const reply = await blindAnswer(BLIND_ITEMS[x.i], x.m);
        await db.from("om_blind").insert({ run, item: x.i, model: x.m, prompt: BLIND_ITEMS[x.i].history, reply });
        made++;
      } catch (e) { errors.push(`${x.i}/${x.m}: ${String(e).slice(0, 160)}`); if (errors.length > 4) break; }
    }
    return json({ ok: true, made, left: todo.length - made, errors });
  }
  if (b.admin === "blind_results") {
    const { data } = await db.from("om_blind").select("model,correct,fluent,teaching").eq("run", clean(b.run, 40));
    const by: Record<string, { n: number; scored: number; correct: number; fluent: number; teaching: number }> = {};
    for (const r of data ?? []) {
      const m = (by[r.model] ??= { n: 0, scored: 0, correct: 0, fluent: 0, teaching: 0 });
      m.n++;
      if (r.correct != null) { m.scored++; m.correct += r.correct; m.fluent += r.fluent ?? 0; m.teaching += r.teaching ?? 0; }
    }
    const out = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, { answers: v.n, scored: v.scored,
      correct: v.scored ? +(v.correct / v.scored).toFixed(2) : null, fluent: v.scored ? +(v.fluent / v.scored).toFixed(2) : null, teaching: v.scored ? +(v.teaching / v.scored).toFixed(2) : null }]));
    return json({ ok: true, results: out });
  }
  if (b.admin === "gemini_models") {
    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) return fail("missing_gemini_key");
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/models", { headers: { Authorization: `Bearer ${key}` } });
    const d = await r.json().catch(() => ({}));
    return json({ ok: r.ok, models: (d.data ?? []).map((m: { id: string }) => m.id) });
  }
  if (b.admin === "check_google") {
    const g = await googleCheck([omNorm(clean(b.word, 40) || "bishaan")]);
    return json({ ok: !!g, on: googleOn(), result: g ? Object.fromEntries(g) : null });
  }
  return fail("unknown_admin");
}

async function handleBlindPublic(a: string, b: Record<string, any>) {
  const { data: run } = await db.from("om_blind_runs").select("run").eq("token", clean(b.token, 64)).maybeSingle();
  if (!run) return fail("not_found", 404);
  if (a === "blind_get") {
    const { data } = await db.from("om_blind").select("id,item,prompt,reply,ord,correct,fluent,teaching,comment").eq("run", run.run).order("item").order("ord");
    return json({ ok: true, answers: data ?? [] });
  }
  if (a === "blind_score") {
    const n = (x: unknown) => (Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 5 ? x as number : null);
    const patch = { correct: n(b.correct), fluent: n(b.fluent), teaching: n(b.teaching), comment: clean(b.comment, 600), scored_at: new Date().toISOString() };
    const { error } = await db.from("om_blind").update(patch).eq("run", run.run).eq("id", Number(b.id));
    return json({ ok: !error });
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
      const b = await req.json().catch(() => ({}));
      if (b?.admin) return await handleAdmin(b);
      return json(await runCron());
    }
    const b = await req.json().catch(() => ({}));
    const action = String(b.action ?? "");
    if (action === "blind_get" || action === "blind_score") return await handleBlindPublic(action, b);
    const me = await learnerFrom(req);
    if (!me) return fail("auth", 401);
    return await handleApp(action, b, me);
  } catch (e) {
    console.error(e);
    return fail("server", 500);
  }
});

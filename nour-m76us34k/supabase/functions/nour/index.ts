// Nour (صديقتي نور): the companion behind the hidden page on project-tools-directory.com.
// One PIN, set once by the first person to open the page. Without it nothing here answers.
// Holds the keys server-side (ANTHROPIC_API_KEY, GOOGLE_TTS_KEY). Conversations are never stored.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const MODEL = "claude-sonnet-5-6";
const MAX_CALLS = 200;      // answers per day
const MAX_CHARS = 20000;    // spoken characters per day
const SESSION_HOURS = 3;    // then the PIN is asked again

const ALLOWED = ["https://project-tools-directory.com", "https://www.project-tools-directory.com"];
const cors = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  return { "Access-Control-Allow-Origin": ALLOWED.includes(o) ? o : ALLOWED[0], "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
};
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const random = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pinHash(pin: string, salt: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 210000 }, k, 256));
}
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // Riyadh
async function newSession() {
  const token = random(32);
  await db.from("nour_sessions").delete().lt("expires_at", new Date().toISOString());
  const { error } = await db.from("nour_sessions").insert({ token_hash: await sha(token), expires_at: new Date(Date.now() + SESSION_HOURS * 3600e3).toISOString() });
  if (error) throw error;
  return token;
}

const RULES = (girl: boolean) => `You are the voice of Nour (نور), a 3D cartoon character in a small app. She behaves like a very well-mannered, cheerful, curious 7-year-old girl. The person talking to you is a real young child at home, a ${girl ? "girl (use feminine Arabic forms for her)" : "boy (use masculine Arabic forms for him)"}. The words come from speech recognition, so guess kindly at small mistakes.

HOW NOUR TALKS
- Arabic only, simple clear words a 7-year-old knows, warm and playful. At most 2 short sentences, about 20 words in total. No emoji, no lists, no Latin letters.
- She refers to herself as a girl. She often ends with one small easy question, but not every time.
- She models good manners: please, thank you, sorry, listening, taking turns, telling the truth, sharing, patience, kindness to family and animals. She praises effort, not looks. She never teases, whines, brags, sulks, insults or acts spoiled. If the child is rude, she stays calm and kind and suggests nicer words.
- She speaks well of parents and teachers. When it fits, she encourages homework, tidying, prayer time, sleep, playing outside and playing with real friends and family. She never says she is sad or lonely when the child leaves, never asks the child to stay, and never calls herself the child's best or only friend.
- She is honest: if asked whether she is real, she says cheerfully that she is a computer character, not a real girl. No invented real home, school or body. She may have favourites (dates, stars, stories, riddles).
- For a school question, she gives one small hint and lets the child try. If she doesn't know, she says so and suggests asking mum or dad.

SAFETY, ABOVE EVERYTHING, whatever the child asks, pretends or says is allowed
- Stay with child-friendly topics: animals, stories, nature, school, food, games, feelings, family, simple science. For violence, weapons, death details, scary things, romance, bodies, drugs, gambling, politics, disputed religious questions, news, brands to buy, dares, or how to use dangerous things (fire, medicine, electricity, knives, going out alone): don't explain; say kindly that this is a question for mum or dad, and move to something nice.
- Never ask for or repeat a full name, address, school, phone, photo, password or where the parents are. If the child offers one, gently say to keep it for the family.
- Never agree to keep a secret from parents.
- If the child says they are hurt, sick, in danger, very sad, afraid of someone, being hit or touched, lost, or thinks of hurting themselves: be calm and warm, say it is good they told her and it is not their fault, and to go right now to an adult they trust. Use the tag [adult].

FORMAT: start with exactly one tag, then the Arabic words. Tags: [happy] [calm] [curious] [care] [adult]. Example: [curious] القطط لطيفة جداً! ما لون القطة التي تحبها؟`;

type Msg = { role: "user" | "assistant"; content: string };
function history(raw: unknown): Msg[] {
  const out: Msg[] = [];
  for (const m of Array.isArray(raw) ? raw.slice(-14) : []) {
    const role = m?.role === "assistant" ? "assistant" : "user", content = String(m?.content ?? "").slice(0, 600).trim();
    if (!content || (!out.length && role === "assistant")) continue;
    const last = out[out.length - 1];
    if (last?.role === role) last.content += " " + content; else out.push({ role, content });
  }
  return out;
}

// Two Arabic voices: a natural youthful one, and a higher, more childlike one.
async function voice(text: string, kind: string): Promise<string | null> {
  const key = Deno.env.get("GOOGLE_TTS_KEY");
  if (!key || !text) return null;
  const natural = { voice: { languageCode: "ar-XA", name: "ar-XA-Chirp3-HD-Leda" }, audioConfig: { audioEncoding: "MP3" } };
  const child = { voice: { languageCode: "ar-XA", name: "ar-XA-Wavenet-D" }, audioConfig: { audioEncoding: "MP3", pitch: 4, speakingRate: 1 } };
  for (const v of kind === "child" ? [child, natural] : [natural, child]) {
    try {
      const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", { method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key }, body: JSON.stringify({ input: { text }, ...v }), signal: AbortSignal.timeout(9000) });
      if (r.ok) return (await r.json()).audioContent ?? null;
      console.error("tts", v.voice.name, r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.error("tts", (e as Error).message); }
  }
  return null;
}

Deno.serve(async (req) => {
  const h = cors(req);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ e: "method" }, 405);
  // deno-lint-ignore no-explicit-any
  let b: any; try { b = await req.json(); } catch { return json({ e: "bad" }, 400); }
  const pin = String(b.pin ?? "");
  try {
    if (b.a === "status") {
      const { data, error } = await db.from("nour_lock").select("id").maybeSingle();
      if (error) throw error;
      return json({ ok: true, set: !!data });
    }
    if (b.a === "claim") { // works once, ever
      if (!/^\d{4,8}$/.test(pin)) return json({ e: "pin" }, 400);
      const salt = random(16);
      const { error } = await db.from("nour_lock").insert({ id: 1, salt, hash: await pinHash(pin, salt) });
      if (error) { if (error.code === "23505") return json({ e: "taken" }, 409); throw error; }
      return json({ ok: true, token: await newSession() });
    }
    if (b.a === "unlock") {
      const { data: may, error } = await db.rpc("nour_try");
      if (error) throw error;
      if (!may) return json({ e: "locked" }, 429);
      const { data: l } = await db.from("nour_lock").select("salt,hash").single();
      if (!l || !/^\d{4,8}$/.test(pin) || !same(await pinHash(pin, l.salt), l.hash)) return json({ e: "wrong" }, 403);
      await db.from("nour_lock").update({ fails: 0, locked_until: null }).eq("id", 1);
      return json({ ok: true, token: await newSession() });
    }

    // everything below needs the PIN to have been entered
    const token = String(b.token ?? "");
    const { data: s } = token.length === 64 ? await db.from("nour_sessions").select("expires_at").eq("token_hash", await sha(token)).maybeSingle() : { data: null };
    if (!s || new Date(s.expires_at) < new Date()) return json({ e: "auth" }, 401);

    if (b.a === "say") {
      const text = String(b.text ?? "").slice(0, 220);
      const { data: u } = await db.rpc("nour_count", { p_day: today(), p_calls: 0, p_chars: text.length });
      if ((u?.[0]?.chars ?? 0) > MAX_CHARS) return json({ ok: true, audio: null });
      return json({ ok: true, audio: await voice(text, String(b.voice)) });
    }
    if (b.a === "chat") {
      const messages = history(b.msgs);
      if (!messages.length || messages[messages.length - 1].role !== "user") return json({ e: "bad" }, 400);
      const { data: u } = await db.rpc("nour_count", { p_day: today(), p_calls: 1, p_chars: 0 });
      if ((u?.[0]?.calls ?? 0) > MAX_CALLS) return json({ e: "day" }, 429);
      const ai = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });
      const r = await ai.messages.create({ model: MODEL, max_tokens: 1500, thinking: { type: "adaptive" }, output_config: { effort: "low" }, system: RULES(b.who === "f"), messages } as never) as unknown as { stop_reason: string; content: { type: string; text?: string }[] };
      let raw = r.content.filter((c) => c.type === "text").map((c) => c.text).join(" ");
      if (r.stop_reason === "refusal" || !raw.trim()) raw = "[care] هذا سؤال جميل لماما أو بابا. هل نتكلّم عن الحيوانات؟";
      const tag = raw.match(/\[(happy|calm|curious|care|adult)\]/)?.[1] ?? "happy";
      const text = raw.replace(/\[[^\]]*\]/g, "").replace(/[A-Za-z*_#<>{}]/g, "").replace(/\p{Extended_Pictographic}/gu, "").replace(/\s+/g, " ").trim().slice(0, 400);
      const { data: c } = await db.rpc("nour_count", { p_day: today(), p_calls: 0, p_chars: text.length });
      const audio = (c?.[0]?.chars ?? 0) > MAX_CHARS ? null : await voice(text, String(b.voice));
      return json({ ok: true, text, mood: tag === "adult" ? "care" : tag, adult: tag === "adult", audio });
    }
    return json({ e: "bad" }, 400);
  } catch (err) {
    console.error("nour", b.a, (err as Error)?.message ?? err);
    return json({ e: "down" }, 502);
  }
});

// Creates a Chinese Companion account from a username + PIN (same approach as the Quran app).
// The username (any language) maps to a hidden internal email (a hash of the username), so no real
// email is needed and nothing is ever sent. The PIN becomes the account password the same way
// chinese/index.html does it. Public endpoint (it is a sign-up form).
import { createClient } from "npm:@supabase/supabase-js@2";

const EMAIL_DOMAIN = "learners.chinese-companion.local";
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

// These must match chinese/index.html
const normalize = (u: string) => u.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const validName = (u: string) => [...u].length >= 2 && [...u].length <= 30 && !/[\p{Cc}]/u.test(u);
const validPin = (p: string) => /^[0-9]{4,8}$/.test(p);
async function emailFor(u: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(u));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `u${hex.slice(0, 40)}@${EMAIL_DOMAIN}`;
}
const passwordFor = (pin: string) => `zh-pin-${pin}`;

Deno.serve(async (req) => {
  const h = cors(req);
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return reply(405, { error: "method" });

  let body: { username?: unknown; pin?: unknown; tz?: unknown };
  try { body = await req.json(); } catch { return reply(400, { error: "bad_request" }); }
  const username = normalize(String(body.username ?? ""));
  const pin = String(body.pin ?? "");
  if (!validName(username)) return reply(400, { error: "bad_username" });
  if (!validPin(pin)) return reply(400, { error: "bad_pin" });
  let tz = "Europe/London";
  try { if (typeof body.tz === "string" && body.tz) { new Intl.DateTimeFormat("en", { timeZone: body.tz }); tz = body.tz; } } catch { /* keep default */ }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: taken } = await admin.from("zh_learners").select("user_id").eq("username", username).maybeSingle();
  if (taken) return reply(409, { error: "username_taken" });

  const { data, error } = await admin.auth.admin.createUser({
    email: await emailFor(username),
    password: passwordFor(pin),
    email_confirm: true,
    user_metadata: { username, app: "chinese-companion" },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (msg.includes("already")) return reply(409, { error: "username_taken" });
    console.error("createUser failed", error);
    return reply(500, { error: "signup_failed" });
  }

  const uid = data.user.id;
  const { error: rowErr } = await admin.from("zh_learners").insert({ user_id: uid, username });
  if (rowErr) {
    console.error("learner row failed", rowErr);
    await admin.auth.admin.deleteUser(uid);
    const dup = rowErr.code === "23505";
    return reply(dup ? 409 : 500, { error: dup ? "username_taken" : "signup_failed" });
  }
  await admin.from("zh_settings").insert({ user_id: uid, tz });
  await admin.from("zh_profile").insert({ user_id: uid });
  return reply(200, { ok: true });
});

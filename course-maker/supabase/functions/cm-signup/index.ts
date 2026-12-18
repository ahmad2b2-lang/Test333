// Creates a Course Maker teacher account from a username + password.
// Same approach as the site's other apps: the username (any language) maps to a
// hidden internal email (hash of the username), so no real email is needed and
// no confirmation emails are sent. Public sign-up endpoint (no login required).
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const EMAIL_DOMAIN = "teachers.coursemaker.local";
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

// Must match course-maker/index.html
const normalize = (u: string) => u.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const validName = (u: string) => [...u].length >= 3 && [...u].length <= 30 && !/[\p{Cc}@]/u.test(u);
const validPassword = (p: string) => p.length >= 6 && p.length <= 72;
async function emailFor(u: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(u));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `u${hex.slice(0, 40)}@${EMAIL_DOMAIN}`;
}

Deno.serve(async (req) => {
  const h = cors(req);
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return reply(405, { error: "method" });

  let body: { username?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return reply(400, { error: "bad_request" }); }
  const username = normalize(String(body.username ?? ""));
  const password = String(body.password ?? "");
  if (!validName(username)) return reply(400, { error: "bad_username" });
  if (!validPassword(password)) return reply(400, { error: "bad_password" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: taken } = await admin.from("cm_teachers").select("user_id").eq("username", username).maybeSingle();
  if (taken) return reply(409, { error: "username_taken" });

  const { data, error } = await admin.auth.admin.createUser({
    email: await emailFor(username),
    password,
    email_confirm: true,
    user_metadata: { username, app: "course-maker" },
  });
  if (error || !data.user) {
    const msg = (error?.message ?? "").toLowerCase();
    if (msg.includes("already")) return reply(409, { error: "username_taken" });
    if (msg.includes("password")) return reply(400, { error: "bad_password" });
    console.error("createUser failed", error);
    return reply(500, { error: "signup_failed" });
  }

  const { error: rowErr } = await admin.from("cm_teachers").insert({ user_id: data.user.id, username });
  if (rowErr) {
    console.error("student row failed", rowErr);
    await admin.auth.admin.deleteUser(data.user.id);
    const dup = rowErr.code === "23505";
    return reply(dup ? 409 : 500, { error: dup ? "username_taken" : "signup_failed" });
  }
  return reply(200, { ok: true });
});

// Bytewise daily notification (Test333 repo, /bytewise).
//
//  1. The scheduler (pg_cron) calls with header x-cron-secret when a phone is due.
//     Each phone gets ONE unread topic at 7:00 am its local time.
//  2. The app calls {action:"vapid"} to get the public key, and
//     {action:"test", key, endpoint} to send one notification to that same phone.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SUBJECT = "https://project-tools-directory.com/bytewise/";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let config: Record<string, string> | null = null;
async function getConfig() {
  if (config) return config;
  let { data, error } = await admin.rpc("bw_push_config");
  if (error) throw new Error("config: " + error.message);
  if (!data.bw_vapid_private) {
    // First run ever: make the keys here so they are never seen outside the vault.
    const k = webpush.generateVAPIDKeys();
    const r = await admin.rpc("bw_push_config_init", { p_public: k.publicKey, p_private: k.privateKey });
    if (r.error) throw new Error("init: " + r.error.message);
    ({ data, error } = await admin.rpc("bw_push_config"));
    if (error) throw new Error("config: " + error.message);
  }
  webpush.setVapidDetails(SUBJECT, data.bw_vapid_public, data.bw_vapid_private);
  config = data;
  return config!;
}

type Sub = { endpoint: string; p256dh: string; auth: string };
async function send(sub: Sub, payload: Record<string, unknown>) {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 6 * 60 * 60, urgency: "high" },
    );
    return { ok: true, status: 201 };
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode ?? 0;
    if (status === 404 || status === 410) await admin.from("bw_push_subs").delete().eq("endpoint", sub.endpoint);
    console.error("push failed", status, (e as Error).message);
    return { ok: false, status };
  }
}

const small = (u: string | null) => (u ? u.replace(/([?&])w=\d+/, "$1w=720") : undefined);

async function runDaily() {
  const { data, error } = await admin.rpc("bw_claim_due");
  if (error) throw error;
  let sent = 0;
  for (const d of data ?? []) {
    const r = await send(d, d.topic_id
      ? { title: d.title, body: d.hook, image: small(d.photo), tag: "bw-daily", url: "./?t=" + encodeURIComponent(d.topic_id) }
      : { title: "You've read everything", body: "New topics are added every week. Open Bytewise to reread a favourite.", tag: "bw-daily", url: "./" });
    if (r.ok) sent++;
    else if (r.status !== 404 && r.status !== 410) {
      // Temporary problem: let the next run try again.
      await admin.from("bw_push_subs").update({ last_notified_on: null }).eq("endpoint", d.endpoint);
    }
  }
  return { due: data?.length ?? 0, sent };
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  try {
    const cfg = await getConfig();
    const cron = req.headers.get("x-cron-secret");
    if (cron) {
      if (cron !== cfg.bw_cron_secret) return reply(401, { error: "unauthorized" });
      return reply(200, await runDaily());
    }
    const body = await req.json().catch(() => ({}));
    if (body.action === "vapid") return reply(200, { key: cfg.bw_vapid_public });
    if (body.action === "test" && typeof body.key === "string" && typeof body.endpoint === "string") {
      const h = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body.key)));
      const { data: p } = await admin.from("bw_profiles").select("id").eq("key_hash", h).maybeSingle();
      if (!p) return reply(404, { error: "not_found" });
      const { data: s } = await admin.from("bw_push_subs").select("endpoint,p256dh,auth")
        .eq("endpoint", body.endpoint).eq("profile_id", p.id).maybeSingle();
      if (!s) return reply(404, { error: "not_found" });
      const r = await send(s, { title: "Reminders are on", body: "You'll get one new topic every day at 7:00 am.", tag: "bw-test", url: "./" });
      return reply(r.ok ? 200 : 502, r);
    }
    return reply(400, { error: "bad_request" });
  } catch (e) {
    console.error(e);
    return reply(500, { error: "server" });
  }
});

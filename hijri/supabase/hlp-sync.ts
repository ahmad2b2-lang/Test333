// hlp-sync: reads the public Google Drive folder tree and refreshes public.hlp_media.
// Folder layout: <root>/<MM Month>/<DD>/<Lectures|Poems>/<file>
// Files placed straight in a day folder count as lectures unless the name says poem/قصيدة.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const MEDIA = /\.(mp4|m4v|webm|mov|mp3|m4a|aac|ogg|oga|wav)$/i;
const MIN_GAP_MS = 3 * 60 * 1000;

type Entry = { id: string; name: string; folder: boolean; mime?: string; size?: number };

function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

async function retry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  let err: unknown;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); } catch (e) { err = e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
  }
  throw err;
}

async function listApi(folderId: string, key: string): Promise<Entry[]> {
  const out: Entry[] = [];
  let token = "";
  do {
    const u = new URL("https://www.googleapis.com/drive/v3/files");
    u.searchParams.set("q", `'${folderId}' in parents and trashed = false`);
    u.searchParams.set("fields", "nextPageToken, files(id,name,mimeType,size)");
    u.searchParams.set("pageSize", "1000");
    u.searchParams.set("key", key);
    if (token) u.searchParams.set("pageToken", token);
    const r = await fetch(u);
    if (!r.ok) throw new Error(`Drive API ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    for (const f of j.files ?? []) {
      out.push({ id: f.id, name: f.name, folder: f.mimeType === "application/vnd.google-apps.folder", mime: f.mimeType, size: f.size ? +f.size : undefined });
    }
    token = j.nextPageToken ?? "";
  } while (token);
  return out;
}

async function listEmbedded(folderId: string): Promise<Entry[]> {
  const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`, {
    headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "en" },
  });
  if (!r.ok) throw new Error(`Folder view ${r.status} for ${folderId}`);
  const html = await r.text();
  const out: Entry[] = [];
  const parts = html.split('class="flip-entry"').slice(1);
  for (const p of parts) {
    const id = p.match(/id="entry-([^"]+)"/)?.[1];
    const href = p.match(/<a href="([^"]+)"/)?.[1] ?? "";
    const name = p.match(/class="flip-entry-title">([^<]*)</)?.[1];
    if (!id || name == null) continue;
    out.push({ id, name: decode(name).trim(), folder: href.includes("/folders/") });
  }
  return out;
}

function num(name: string) {
  const m = name.trim().match(/^(\d{1,2})/);
  return m ? +m[1] : NaN;
}
function kindOfFolder(name: string): "lecture" | "poem" | null {
  const n = name.toLowerCase();
  if (/poem|قصائد|قصيدة|شعر/.test(n)) return "poem";
  if (/lecture|دروس|درس|محاضر/.test(n)) return "lecture";
  return null;
}
function titleOf(fileName: string) {
  return fileName.replace(/\.[^.]+$/, "").replace(/^\d{1,2}[-_. ]\d{1,2}\s*[-_.]?\s*/, "").trim() || fileName;
}
function mimeOf(name: string, mime?: string) {
  if (mime && !mime.startsWith("application/")) return mime;
  const ext = name.split(".").pop()!.toLowerCase();
  return ({ mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime", mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", oga: "audio/ogg", wav: "audio/wav" } as Record<string, string>)[ext] ?? "application/octet-stream";
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const res: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; res[k] = await fn(items[k]); }
  }));
  return res;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "1";
    const probe = url.searchParams.get("probe");
    if (probe && /^[\w-]{10,}$/.test(probe)) {
      // diagnostic: check that a public file can be streamed in parts
      const r = await fetch(`https://drive.usercontent.google.com/download?id=${probe}&export=download&confirm=t`, { headers: { Range: "bytes=0-99" }, redirect: "manual" });
      return json({ status: r.status, type: r.headers.get("content-type"), range: r.headers.get("content-range"), accept: r.headers.get("accept-ranges"), location: r.headers.get("location") });
    }
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: cfg } = await db.from("hlp_config").select("key,value");
    const conf = Object.fromEntries((cfg ?? []).map((r) => [r.key, r.value]));
    const root = conf.root_folder_id;
    if (!root) return json({ error: "No root folder set" }, 500);
    const last = conf.last_sync ? Date.parse(conf.last_sync) : 0;
    if (!force && Date.now() - last < MIN_GAP_MS) return json({ skipped: true, last_sync: conf.last_sync });
    // claim the slot first so parallel TVs don't all sync at once
    await db.from("hlp_config").upsert({ key: "last_sync", value: new Date().toISOString(), updated_at: new Date().toISOString() });

    const key = Deno.env.get("GOOGLE_API_KEY") ?? "";
    const list = (id: string) => retry(() => key ? listApi(id, key) : listEmbedded(id));

    const rows: Record<string, unknown>[] = [];
    const months = (await list(root)).filter((e) => e.folder && num(e.name) >= 1 && num(e.name) <= 12);
    const dayJobs: { month: number; day: number; id: string }[] = [];
    for (const m of months) {
      for (const d of await list(m.id)) {
        const day = num(d.name);
        if (d.folder && day >= 1 && day <= 30) dayJobs.push({ month: num(m.name), day, id: d.id });
      }
    }
    if (!dayJobs.length) throw new Error("No day folders found; keeping the current list");
    const add = (f: Entry, month: number, day: number, kind: "lecture" | "poem") => {
      if (f.folder || !MEDIA.test(f.name)) return;
      rows.push({ id: f.id, month, day, kind, title: titleOf(f.name), file_name: f.name, mime: mimeOf(f.name, f.mime), size_bytes: f.size ?? null, sort_key: f.name.toLowerCase(), updated_at: new Date().toISOString() });
    };
    await pool(dayJobs, 4, async (dj) => {
      const items = await list(dj.id);
      const sub: { e: Entry; kind: "lecture" | "poem" }[] = [];
      for (const e of items) {
        if (e.folder) { const k = kindOfFolder(e.name); if (k) sub.push({ e, kind: k }); }
        else add(e, dj.month, dj.day, kindOfFolder(e.name) === "poem" ? "poem" : "lecture");
      }
      for (const s of sub) for (const f of await list(s.e.id)) add(f, dj.month, dj.day, s.kind);
    });

    if (rows.length) {
      const { error } = await db.from("hlp_media").upsert(rows);
      if (error) throw error;
    }
    const keep = rows.map((r) => r.id as string);
    const del = db.from("hlp_media").delete();
    const { error: delErr } = keep.length ? await del.not("id", "in", `(${keep.map((k) => `"${k}"`).join(",")})`) : await del.neq("id", "");
    if (delErr) throw delErr;
    return json({ ok: true, files: rows.length, day_folders: dayJobs.length, mode: key ? "api" : "public-view" });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});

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

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const toInt = (s: string) => parseInt(String(s ?? "").replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[^\d]/g, ""), 10);
function ytId(link: string): string | null {
  const s = String(link ?? "").trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(s) ? s : null;
}
async function youtubeRows(sheetId: string) {
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/export?format=csv`);
  if (!r.ok) throw new Error(`Sheet ${r.status}`);
  const text = await r.text();
  if (/^\s*<!doctype html|<html/i.test(text)) throw new Error("Sheet is not public");
  const out: Record<string, unknown>[] = []; const seen = new Set<string>();
  parseCsv(text).slice(1).forEach((c, i) => {
    const month = toInt(c[0]), day = toInt(c[1]), id = ytId(c[4]);
    if (!(month >= 1 && month <= 12 && day >= 1 && day <= 30 && id)) return;
    const kind = /poem|قصيد|شعر/i.test(c[2] ?? "") ? "poem" : "lecture";
    const key = `yt-${id}-${month}-${day}-${kind}`;
    if (seen.has(key)) return; seen.add(key);
    out.push({ id: key, month, day, kind, title: (c[3] ?? "").trim(), file_name: c[4].trim(), mime: "video/youtube", size_bytes: null,
      sort_key: "~" + String(i).padStart(4, "0"), source: "youtube", yt_id: id, updated_at: new Date().toISOString() });
  });
  await pool(out.filter((o) => !o.title), 4, async (o) => {
    try {
      const j = await (await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + o.yt_id)}`)).json();
      o.title = j.title || "YouTube";
    } catch { o.title = "YouTube"; }
  });
  return out;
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

    for (const r of rows) r.source = "drive";
    let yt: Record<string, unknown>[] | null = null, ytError: string | null = null;
    if (conf.youtube_sheet_id) { try { yt = await youtubeRows(conf.youtube_sheet_id); } catch (e) { ytError = String((e as Error).message ?? e); } }
    const all = rows.concat(yt ?? []);
    if (all.length) {
      const { error } = await db.from("hlp_media").upsert(all);
      if (error) throw error;
    }
    // remove rows that are gone, only for sources read successfully this time
    const prune = async (source: string, list: Record<string, unknown>[]) => {
      const keep = list.map((r) => r.id as string);
      let q = db.from("hlp_media").delete().eq("source", source);
      if (keep.length) q = q.not("id", "in", `(${keep.map((k) => `"${k}"`).join(",")})`);
      const { error } = await q; if (error) throw error;
    };
    await prune("drive", rows);
    if (yt) await prune("youtube", yt);
    return json({ ok: true, files: rows.length, youtube: yt ? yt.length : null, youtube_error: ytError, day_folders: dayJobs.length, mode: key ? "api" : "public-view" });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});

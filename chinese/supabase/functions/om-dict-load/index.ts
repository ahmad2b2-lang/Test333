// One-off loader: copies Wiktionary's Oromo–English dictionary (machine-readable copy from kaikki.org) into om_dict.
// POST with header x-cron-secret. Body {"dry": true} only reports what it would load; {"reset": true} empties om_dict first.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const URLS = [
  "https://kaikki.org/dictionary/Oromo/kaikki.org-dictionary-Oromo.jsonl",
  "https://kaikki.org/dictionary/Oromo/kaikki.org-dictionary-Oromo.json",
];
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

const norm = (t: string) => t.toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/[^a-z']/g, "");
function stem(n: string) {
  if (/uu$/.test(n) && n.length > 4) return n.slice(0, -2);
  const s = n.replace(/[aeiou]+$/, "");
  return s !== n && s.length >= 3 ? s : n;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const { data: cfg } = await db.rpc("zh_config");
  if (!cfg || req.headers.get("x-cron-secret") !== (cfg as Record<string, string>).quran_cron_secret) return json({ ok: false, error: "unauthorized" }, 401);
  const b = await req.json().catch(() => ({}));

  let text = "", used = "", tried: string[] = [];
  for (const u of URLS) {
    const r = await fetch(u, { headers: { "User-Agent": "talk-buddy-dictionary-loader" } }).catch((e) => ({ ok: false, status: String(e) } as any));
    tried.push(`${u} -> ${r.status}`);
    if (r.ok) { text = await r.text(); used = u; break; }
  }
  if (!text) return json({ ok: false, error: "download", tried }, 502);

  const rows: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  let entries = 0, bad = 0;
  const add = (word: string, pos: string, glosses: string[], ipa: string, form_of: string) => {
    const n = norm(word);
    if (!n || n.length > 40 || !glosses.length) return;
    const k = `${n}|${pos}|${glosses[0]}`;
    if (seen.has(k)) return;
    seen.add(k);
    rows.push({ word: word.slice(0, 60), norm: n, stem: stem(n), pos, glosses: glosses.slice(0, 6), ipa, form_of, en: glosses.slice(0, 6).join(" ; ") });
  };
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let e: any;
    try { e = JSON.parse(line); } catch { bad++; continue; }
    if (e.lang_code && e.lang_code !== "om") continue;
    entries++;
    const word = String(e.word ?? "").trim();
    const pos = String(e.pos ?? "");
    const ipa = String((e.sounds ?? []).find((s: any) => s.ipa)?.ipa ?? "").slice(0, 80);
    const glosses: string[] = [];
    let formOf = "";
    for (const s of e.senses ?? []) {
      for (const g of s.glosses ?? s.raw_glosses ?? []) if (typeof g === "string" && g.trim()) glosses.push(g.trim().slice(0, 200));
      if (!formOf && Array.isArray(s.form_of) && s.form_of[0]?.word) formOf = String(s.form_of[0].word);
    }
    add(word, pos, [...new Set(glosses)], ipa, formOf);
    // inflected forms listed on the entry (plurals, verb forms)
    for (const f of e.forms ?? []) {
      const fw = String(f.form ?? "").trim();
      const tags: string[] = f.tags ?? [];
      if (!fw || fw === word || fw.includes(" ") || tags.some((t) => ["romanization", "table-tags", "inflection-template", "class"].includes(t))) continue;
      const desc = (tags.length ? tags.join(" ") : "form") + " of " + word;
      add(fw, pos, [`${desc}${glosses[0] ? ` (${glosses[0]})` : ""}`], "", word);
    }
  }
  if (b.dry) return json({ ok: true, used, entries, bad, rows: rows.length, sample: rows.slice(0, 15) });

  if (b.reset) await db.from("om_dict").delete().gte("id", 0);
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("om_dict").insert(rows.slice(i, i + 500));
    if (error) return json({ ok: false, error: error.message, inserted }, 500);
    inserted += Math.min(500, rows.length - i);
  }
  return json({ ok: true, used, entries, bad, inserted });
});

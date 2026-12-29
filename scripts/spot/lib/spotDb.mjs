// SPOT storage — Supabase (PostgREST). Replaces the old data.js file store.
// Reads/writes the public.spot_articles table. Writes use the SERVICE ROLE key
// (server-side only — it bypasses RLS), so it must NEVER ship to the browser.
//
// Env:
//   SPOT_SUPABASE_URL           (default: the MOKESH project URL below)
//   SPOT_SUPABASE_SERVICE_KEY   (required for writes; the service_role key)
//
// The URL is public; the service key is a secret kept in CI / local env only.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DRAFTS_DIR = path.resolve(HERE, "../drafts");

export const SUPABASE_URL = process.env.SPOT_SUPABASE_URL || "https://tbnhqvabnzuxaxtrlmkg.supabase.co";
const SERVICE_KEY = process.env.SPOT_SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const REST = `${SUPABASE_URL}/rest/v1/spot_articles`;

function headers(extra = {}) {
  if (!SERVICE_KEY) throw new Error("SPOT_SUPABASE_SERVICE_KEY is not set (needed to write to Supabase).");
  return {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export function slugify(s, existing = new Set()) {
  let base = String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "item";
  let id = base, n = 2;
  while (existing.has(id)) id = `${base}-${n++}`;
  return id;
}

async function selectColumn(col) {
  const rows = [];                                          // the API gives at most 1000 rows at a time
  for (;;) {
    const r = await fetch(`${REST}?select=${col}&order=id&limit=1000&offset=${rows.length}`, { headers: headers() });
    if (!r.ok) throw new Error(`supabase read ${r.status}: ${await r.text()}`);
    const page = await r.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

/** URLs already stored in the DB (any status) or sitting in local drafts — for dedupe. */
export async function knownUrls() {
  const urls = new Set((await selectColumn("url")).map((r) => (r.url || "").trim()).filter(Boolean));
  if (fs.existsSync(DRAFTS_DIR)) {
    for (const f of fs.readdirSync(DRAFTS_DIR).filter((f) => f.endsWith(".json"))) {
      try { urls.add(JSON.parse(fs.readFileSync(path.join(DRAFTS_DIR, f), "utf8")).url); } catch {}
    }
  }
  return urls;
}

/** Written stories that still wait for a photo, newest first. */
export async function waitingStories(limit) {
  const r = await fetch(`${REST}?select=id,q,photo_of,country,rank&status=eq.draft&order=created_at.desc&limit=${limit}`, { headers: headers() });
  if (!r.ok) throw new Error(`supabase read ${r.status}: ${await r.text()}`);
  return r.json();
}

/** Puts one waiting story online. Its time on the site is the moment it went online. */
export async function goLive(id, photo) {
  const r = await fetch(`${REST}?id=eq.${encodeURIComponent(id)}&status=eq.draft`, {
    method: "PATCH", headers: headers({ Prefer: "return=minimal" }),
    body: JSON.stringify({ status: "published", photo, photo_of: null, created_at: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error(`supabase update ${r.status}: ${await r.text()}`);
}

/** Photos in use, so two stories do not carry the same one. */
export async function usedPhotos() {
  return new Set((await selectColumn("photo")).map((r) => r.photo && r.photo.url).filter(Boolean));
}

/** Stories already online that asked for a better photo, and the answer to that request. */
export async function wantBetterPhoto() {
  const r = await fetch(`${REST}?select=id,photo_of&status=eq.published&photo_of=not.is.null&limit=40`, { headers: headers() });
  if (!r.ok) throw new Error(`supabase read ${r.status}: ${await r.text()}`);
  return r.json();
}
export async function setPhoto(id, photo) {
  const r = await fetch(`${REST}?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH", headers: headers({ Prefer: "return=minimal" }), body: JSON.stringify({ photo_of: null, ...(photo && { photo }) }),
  });
  if (!r.ok) throw new Error(`supabase update ${r.status}: ${await r.text()}`);
}

/** Stories that wait for a second photo, inside the text. It is looked for once. */
export async function wantSecondPhoto() {
  const r = await fetch(`${REST}?select=id,photo,photo2_of&status=eq.published&photo2_of=not.is.null&order=created_at.desc&limit=60`, { headers: headers() });
  if (!r.ok) throw new Error(`supabase read ${r.status}: ${await r.text()}`);
  return r.json();
}

export async function setText(id, fields) {
  const r = await fetch(`${REST}?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers: headers({ Prefer: "return=minimal" }), body: JSON.stringify(fields) });
  if (!r.ok) throw new Error(`supabase update ${r.status}: ${await r.text()}`);
}

/** Ids already stored in the DB — so new slugs don't collide. */
export async function existingIds() {
  return new Set((await selectColumn("id")).map((r) => r.id));
}

/**
 * Insert article objects into spot_articles. Duplicates (same url) are ignored by
 * the DB's unique constraint. Returns the ids that were actually inserted.
 * Because it's one INSERT, publishing 2 or 200 is the same single request — and it
 * goes live within the page's cache window, with no rebuild and no deploy.
 */
export async function publishArticles(articles, { status = "published" } = {}) {
  const rows = articles.map((a) => ({
    id: a.id, topic: a.topic, source: a.source, url: a.url,
    date: a.date || null, q: a.q || null, title: a.title, sub: a.sub,
    body: a.body, why: "", facts: a.facts || null, lang: a.lang || null, country: a.country || null, photo: a.photo || null, photo_of: a.photo_of || null, photo2_of: a.photo2_of || null, photo2: a.photo2 || null,
    mag: a.mag || null, blocks: a.blocks || [], ents: a.ents || [], kind: a.kind || "news", rank: a.rank || 3, story: a.story || null,
    strap: a.strap || null, clip: a.clip || null, parts: a.parts || null, status,
  }));
  if (!rows.length) return [];
  const r = await fetch(REST, {
    method: "POST",
    headers: headers({ Prefer: "resolution=ignore-duplicates,return=representation" }),
    body: JSON.stringify(rows),
  });
  if (!r.ok) throw new Error(`supabase insert ${r.status}: ${await r.text()}`);
  const inserted = await r.json();
  return inserted.map((x) => x.id);
}

// --- the newsroom's table: what the outside world reported in the last three days. Never public.
const WIRE = `${SUPABASE_URL}/rest/v1/spot_wire`;
export async function wireUrls() {
  const rows = [];
  for (;;) {
    const r = await fetch(`${WIRE}?select=url&order=url&limit=1000&offset=${rows.length}`, { headers: headers() });
    if (!r.ok) throw new Error(`wire read ${r.status}: ${await r.text()}`);
    const page = await r.json(); rows.push(...page);
    if (page.length < 1000) return rows.map((x) => x.url);
  }
}
export async function addToWire(rows) {
  if (!rows.length) return;
  const r = await fetch(WIRE, { method: "POST", headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }), body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(`wire write ${r.status}: ${await r.text()}`);
}
export async function cleanWire(days) {
  const r = await fetch(`${WIRE}?seen_at=lt.${new Date(Date.now() - days * 864e5).toISOString()}`, { method: "DELETE", headers: headers({ Prefer: "return=minimal" }) });
  if (!r.ok) throw new Error(`wire clean ${r.status}`);
}
/** The reports behind these addresses, to check that no sentence was copied from them. */
export async function wireReports(urls) {
  const list = urls.map((u) => `"${u.replace(/["\\]/g, "")}"`).join(",");
  const r = await fetch(`${WIRE}?select=url,title,summary,report&url=in.(${encodeURIComponent(list)})`, { headers: headers() });
  if (!r.ok) throw new Error(`wire read ${r.status}: ${await r.text()}`);
  return r.json();
}
/** How many reports of the Hebrew press write this name exactly so (counts up to 50). */
export async function wireMentions(name) {
  const like = encodeURIComponent(`*${String(name).replace(/[*%_\\"(),]/g, "?").replace(/\?/g, "_")}*`);
  const r = await fetch(`${WIRE}?select=url&il=is.true&report=like.${like}&limit=50`, { headers: headers() });
  if (!r.ok) throw new Error(`wire read ${r.status}: ${await r.text()}`);
  return (await r.json()).length;
}

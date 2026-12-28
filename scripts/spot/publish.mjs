#!/usr/bin/env node
// SPOT engine — publish step.
// Takes the reviewed drafts in scripts/spot/drafts/ and merges them into
// public/spot/data.js (prepend to articles + add flash items). Then clears the
// drafts it published. This is the human-in-the-loop gate: you look at the
// drafts first, delete any you don't want, then run this.
//
// Usage:
//   node scripts/spot/publish.mjs            # publish all drafts, then clear them
//   node scripts/spot/publish.mjs --keep     # publish but keep the draft files
//   node scripts/spot/publish.mjs --dry      # show what would publish, write nothing

import fs from "node:fs";
import path from "node:path";
import { publishArticles, DRAFTS_DIR } from "./lib/spotDb.mjs";

const keep = process.argv.includes("--keep");
const dry = process.argv.includes("--dry");

if (!fs.existsSync(DRAFTS_DIR)) { console.log("No drafts dir — run run.mjs first."); process.exit(0); }
const files = fs.readdirSync(DRAFTS_DIR).filter((f) => f.endsWith(".json"));
if (files.length === 0) { console.log("No drafts to publish."); process.exit(0); }

const articles = files.map((f) => JSON.parse(fs.readFileSync(path.join(DRAFTS_DIR, f), "utf8")));

if (dry) {
  console.log(`Would publish ${articles.length}:`);
  for (const a of articles) console.log(`  ${a.id}  [${a.topic}]  על פי ${a.source}  — ${a.title}`);
  process.exit(0);
}

// Each story keeps one photo, found once here through the site's own photo service (which
// holds the Unsplash key). Without one the page looks for a photo by itself.
const SITE = process.env.SPOT_SITE || "https://mokesh-psi.vercel.app";
for (const a of articles) {
  if (a.photo || !a.q) continue;
  try {
    const r = await fetch(`${SITE}/api/spot-image?q=${encodeURIComponent(a.q)}`, { signal: AbortSignal.timeout(15000) });
    if (r.ok) a.photo = await r.json();
    else console.warn(`  no photo (${r.status}) for ${a.id}`);
  } catch (e) { console.warn(`  no photo (${e.message}) for ${a.id}`); }
}

const added = await publishArticles(articles);
console.log(`Published ${added.length} into Supabase: ${added.join(", ") || "(none — all duplicates)"}`);

if (!keep) {
  for (const f of files) fs.rmSync(path.join(DRAFTS_DIR, f));
  console.log("Cleared published drafts.");
}
console.log("Live within ~1 minute on the site — no rebuild, no deploy.");

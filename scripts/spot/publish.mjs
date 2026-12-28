#!/usr/bin/env node
// SPOT engine — publish step. Stores the new drafts, then puts online every stored story
// that has got a photo of its own. A story without one waits for the next run.
//
// Usage:
//   node scripts/spot/publish.mjs            # publish all drafts, then clear them
//   node scripts/spot/publish.mjs --keep     # publish but keep the draft files
//   node scripts/spot/publish.mjs --dry      # show what would publish, write nothing

import fs from "node:fs";
import path from "node:path";
import { publishArticles, waitingStories, goLive, DRAFTS_DIR } from "./lib/spotDb.mjs";

const keep = process.argv.includes("--keep");
const dry = process.argv.includes("--dry");

const files = fs.existsSync(DRAFTS_DIR) ? fs.readdirSync(DRAFTS_DIR).filter((f) => f.endsWith(".json")) : [];

const articles = files.map((f) => JSON.parse(fs.readFileSync(path.join(DRAFTS_DIR, f), "utf8")));

if (dry) {
  console.log(`Would publish ${articles.length}:`);
  for (const a of articles) console.log(`  ${a.id}  [${a.topic}]  על פי ${a.source}  — ${a.title}`);
  process.exit(0);
}

const added = await publishArticles(articles, { status: "draft" });
console.log(`Stored ${added.length} new stories.`);

if (!keep) {
  for (const f of files) fs.rmSync(path.join(DRAFTS_DIR, f));
  console.log("Cleared published drafts.");
}

// The photo service allows 50 requests an hour and each photo takes two, so a run stops
// at the first refusal and the rest wait.
const SITE = process.env.SPOT_SITE || "https://mokesh-psi.vercel.app";
let live = 0;
const queue = await waitingStories(24);
for (const a of queue) {
  let photo = null;
  try {
    const r = await fetch(`${SITE}/api/spot-image?q=${encodeURIComponent(a.q)}`, { signal: AbortSignal.timeout(15000) });
    if (r.ok) photo = await r.json();
    else if (r.status !== 404 && r.status !== 400) { console.warn(`Photo service refused (${r.status}); the rest wait for the next run.`); break; }
  } catch (e) { console.warn(`Photo service failed (${e.message}); the rest wait for the next run.`); break; }
  await goLive(a.id, photo);                                // no photo exists for it: the topic's own picture is used
  console.log(`  live ${a.id}${photo ? "" : " (no photo found)"}`);
  live++;
}
console.log(`${live} stories went online.`);

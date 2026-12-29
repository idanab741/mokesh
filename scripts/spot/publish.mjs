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
import { publishArticles, waitingStories, goLive, usedPhotos, wantBetterPhoto, setPhoto, wantSecondPhoto, setText, DRAFTS_DIR } from "./lib/spotDb.mjs";
import { photoOf } from "./lib/photos.mjs";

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

const used = await usedPhotos();
// First choice: a real photo of the person, place or product itself, if no other story has it.
async function realPhoto(name) {
  try {
    const p = await photoOf(name);
    if (!p || used.has(p.url)) return null;
    used.add(p.url);
    return p;
  } catch (e) { console.warn(`  real photo of ${name}: ${e.message}`); return undefined; }   // refused for now: not the same as "there is none"
}

// Otherwise a stock photo. That service allows 50 requests an hour and each photo takes two,
// so after its first refusal the stories that need it wait for the next run.
const SITE = process.env.SPOT_SITE || "https://mokesh-psi.vercel.app";
let live = 0, waiting = 0, stockOpen = true;
// Israel first, then by importance: the photo service may close before the end of the list.
const queue = (await waitingStories(100)).sort((a, b) => (b.country === "il") - (a.country === "il") || b.rank - a.rank);
for (const a of queue) {
  let photo = await realPhoto(a.photo_of);
  if (photo === undefined) { waiting++; continue; }           // asks again next time, instead of settling for a stock photo
  if (!photo) {
    if (!stockOpen) { waiting++; continue; }
    try {
      const r = await fetch(`${SITE}/api/spot-image?q=${encodeURIComponent(a.q)}`, { signal: AbortSignal.timeout(15000) });
      if (r.ok) photo = await r.json();
      else if (r.status !== 404 && r.status !== 400) throw new Error(r.status);
    } catch (e) { console.warn(`Photo service refused (${e.message})`); stockOpen = false; waiting++; continue; }
  }
  await goLive(a.id, photo);                                // no photo exists for it: the topic's own picture is used
  console.log(`  live ${a.id} [${photo ? photo.license || "Unsplash" : "no photo found"}]`);
  live++;
}
console.log(`${live} stories went online, ${waiting} wait for a photo.`);

for (const a of await wantBetterPhoto()) {
  const photo = await realPhoto(a.photo_of);
  if (photo === undefined) continue;
  await setPhoto(a.id, photo);
  console.log(`  better photo ${a.id}: ${photo ? `${photo.alt} / ${photo.photographer} / ${photo.license}` : "none"}`);
}

let refused = 0;                                            // the archive is busy: the rest wait for the next run
// The second photo, inside the text: always a real one of something in the story, never stock.
for (const a of await wantSecondPhoto()) {
  let photo = null;
  try { photo = await photoOf(a.photo2_of); } catch (e) { console.warn(`  second photo ${a.photo2_of}: ${e.message}`); if (++refused > 2) break; continue; }
  if (photo && a.photo && photo.url === a.photo.url) photo = null;
  await setText(a.id, { photo2_of: null, ...(photo && { photo2: photo }) });
  console.log(`  second photo ${a.id}: ${photo ? photo.alt : "none for " + a.photo2_of}`);
}

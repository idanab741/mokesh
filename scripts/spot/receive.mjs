#!/usr/bin/env node
// Takes finished stories from the newsroom (env STORIES, a JSON list), checks each one and stores it.
// A story with an id that is already online replaces the fields it brings (a correction, a better photo).
// Runs on GitHub, where the key to the database is. No AI here.
import { validateDraft, tooClose, clipsOf, flowOf, plainOf } from "./lib/validate.mjs";
import { checkNames } from "./lib/names.mjs";
import { goodPhoto } from "./lib/photos.mjs";
import { existingIds, knownUrls, publishArticles, setText, slugify, usedPhotos, wireReports } from "./lib/spotDb.mjs";

const stories = JSON.parse(process.env.STORIES || "[]");
const ids = await existingIds(), urls = await knownUrls(), photos = await usedPhotos();
let bad = 0;
const drop = (s, why) => { console.log(`  DROPPED  ${why} — ${s.title || s.id}`); bad++; };
const inside = (v) => { const l = [v].flat().filter(goodPhoto); return l.length > 1 ? l : l[0] || null; };   // one photo inside the text, or several
const own = (p) => (goodPhoto(p) && !photos.has(p.url) ? (photos.add(p.url), p) : null);

for (const s of stories) {
  if (s.id && ids.has(s.id)) {
    const fix = {};
    for (const k of ["title", "sub", "strap", "body", "blocks", "ents", "rank", "country", "pick", "date", "source"]) if (k in s) fix[k] = s[k];
    if (/^https:\/\/[^\s"<>]+$/.test(s.url || "")) fix.url = s.url;
    if (["published", "hidden"].includes(s.status)) fix.status = s.status;
    if (goodPhoto(s.photo)) fix.photo = s.photo;
    if (inside(s.photo2)) fix.photo2 = inside(s.photo2);
    if (flowOf(s.parts)) { fix.parts = flowOf(s.parts); fix.body = plainOf(fix.parts); }
    if ("clip" in s) fix.clip = clipsOf(s.clip);
    if (/<[^>]+>/.test(JSON.stringify([fix.title, fix.sub, fix.strap, fix.body]))) { drop(s, "markup"); continue; }
    if (!Object.keys(fix).length) { drop(s, "nothing to change"); continue; }
    await setText(s.id, fix);
    console.log(`  FIXED    ${s.id}: ${Object.keys(fix).join(", ")}`);
    continue;
  }
  if (urls.has(s.url)) { drop(s, "this report is already online"); continue; }
  const v = validateDraft(s, s);
  if (!v.ok) { drop(s, v.reason); continue; }
  let copied = "";
  for (const r of await wireReports([s.url, ...(s.also || [])])) copied ||= tooClose(v.article, r);
  if (copied) { drop(s, `copied from the source: "${copied}"`); continue; }
  // names of people and places are spelled the way Hebrew readers know them
  const names = await checkNames(s.names).catch((e) => { console.log(`  NAMES    not checked: ${e.message}`); return []; });
  for (const n of names) console.log(`  NAME ${n.ok ? "ok  " : n.ok === null ? "?   " : "BAD "} ${n.name}: ${n.say}`);
  const wrong = names.find((n) => n.ok === false);
  if (wrong) { drop(s, `the name ${wrong.name}: ${wrong.say}`); continue; }
  const a = v.article;
  a.id = slugify(a.story || a.q, ids); ids.add(a.id); urls.add(a.url);
  a.photo = own(s.photo); a.photo2 = inside(s.photo2);
  // without a photo of its own it is stored as a draft, and publish.mjs looks for one
  await publishArticles([a], { status: a.photo ? "published" : "draft" });
  console.log(`  ${a.photo ? "ONLINE  " : "NO PHOTO"} ${a.id} [${a.mag} ${a.rank}] ${a.title}`);
}
console.log(`${stories.length - bad} of ${stories.length} accepted.`);
if (bad) process.exitCode = 1;       // the newsroom sees a red run and reads why

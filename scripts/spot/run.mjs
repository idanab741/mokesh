#!/usr/bin/env node
// SPOT engine — ingest step.
// For each source: fetch feed -> drop items we've already covered -> ask Claude
// to write an original Hebrew SPOT item from the facts -> validate -> save as a
// DRAFT (scripts/spot/drafts/<id>.json). Nothing goes live here; publish.mjs
// does that after review.
//
// Usage:
//   node scripts/spot/run.mjs                 # real run (needs ANTHROPIC_API_KEY)
//   SPOT_DRY=1 node scripts/spot/run.mjs      # offline dry-run (no API, stub text)
//   node scripts/spot/run.mjs --topic ai      # one topic only
//   node scripts/spot/run.mjs --max 2         # at most N items per source

import fs from "node:fs";
import { fullReport } from "./lib/report.mjs";
import { SOURCES, LIMITS } from "./sources.mjs";
import { fetchFeed } from "./lib/rss.mjs";
import { generateDraft, editDraft, usage } from "./lib/generate.mjs";
import { validateDraft, tooClose } from "./lib/validate.mjs";
import { knownUrls, existingIds, knownStories, recentStories, slugify, DRAFTS_DIR } from "./lib/spotDb.mjs";

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const onlyTopic = arg("--topic", null);
const maxPerSource = Number(arg("--max", LIMITS.MAX_PER_TOPIC_PER_RUN));

async function main() {
  fs.mkdirSync(DRAFTS_DIR, { recursive: true });
  const seenUrls = await knownUrls();
  const usedIds = new Set([...(await existingIds())]);
  // also reserve ids already in drafts
  for (const f of fs.readdirSync(DRAFTS_DIR).filter((f) => f.endsWith(".json"))) usedIds.add(f.replace(/\.json$/, ""));

  const sources = SOURCES.filter((s) => !onlyTopic || s.topic === onlyTopic);
  const covered = await knownStories(), published = await recentStories();
  let made = 0, skipped = 0, failed = 0;
  const until = Date.now() + LIMITS.RUN_MINUTES * 60000;    // stop writing in time to publish what was written
  const recent = (d) => !d || Date.now() - new Date(d) < LIMITS.MAX_AGE_DAYS * 864e5;

  // read all the feeds together
  const feeds = await Promise.all(sources.map(async (src) => {
    try {
      const items = await fetchFeed(src.url);
      const fresh = items.filter((i) => i.link && !seenUrls.has(i.link.trim()) && recent(i.date)).slice(0, maxPerSource);
      console.log(`feed OK    ${src.source}: ${items.length} items, ${fresh.length} new`);
      return fresh.map((item) => ({ item, src }));
    } catch (e) { console.warn(`feed FAIL  ${src.source}: ${e.message}`); failed++; return []; }
  }));
  // One from every magazine's sources in turn, so a run that stops early still feeds them all.
  // The starting point moves with the hour, so no magazine is always last.
  const laneOf = (s) => s.lane || s.topic;
  const topics = [...new Set(sources.map(laneOf))], turn = new Date().getUTCHours() % Math.max(1, topics.length);
  const inTurn = (mine) => {
    const lanes = [...topics.slice(turn), ...topics.slice(0, turn)].map((t) => {
      const lists = feeds.filter((f) => f.length && laneOf(f[0].src) === t && mine(f[0].src)), out = [];
      for (let k = 0; k < maxPerSource; k++) lists.forEach((l) => l[k] && out.push(l[k]));
      return out;
    });
    const out = [];
    for (let k = 0; lanes.some((l) => k < l.length); k++) lanes.forEach((l) => l[k] && out.push(l[k]));
    return out;
  };
  // Every second story is from Israel: the readers are here.
  const home = inTurn((s) => s.il), abroad = inTurn((s) => !s.il), queue = [];
  while (home.length || abroad.length) { if (home.length) queue.push(home.shift()); if (abroad.length) queue.push(abroad.shift()); }

  async function worker() {
    while (queue.length && made < LIMITS.MAX_PER_RUN && Date.now() < until) {
      const { item, src } = queue.shift(), itemSrc = { ...src, url: item.link.trim(), date: item.date };
      if (seenUrls.has(itemSrc.url)) continue;
      seenUrls.add(itemSrc.url);
      try {
        const report = await fullReport(itemSrc.url);
        const facts = { ...item, report }, draft = await generateDraft(facts, { ...itemSrc, published });
        let v = validateDraft(draft, itemSrc);
        // the editor works only on stories that are going in; a copied phrase goes back to the editor
        if (v.ok && !covered.has(v.article.story)) {
          let d = draft;
          for (let k = 0, again = ""; ; k++) {
            d = await editDraft(d, facts, { ...itemSrc, again });
            v = validateDraft(d, itemSrc);
            if (!v.ok || !(again = tooClose(v.article, facts))) break;
            if (k === 2) { v = { ok: false, reason: "too close to the source's wording" }; break; }
          }
        }
        if (!v.ok) { console.log(`  skip     ${v.reason}  — ${item.title.slice(0, 60)}`); skipped++; continue; }

        if (covered.has(v.article.story)) { console.log(`  skip     already covered: ${v.article.story}`); skipped++; continue; }
        if (v.article.story) { covered.add(v.article.story); published.unshift(v.article.story); }
        v.article.id = slugify(v.article.story || item.title, usedIds)      /* a Hebrew title has no letters for an address */;
        usedIds.add(v.article.id);
        fs.writeFileSync(`${DRAFTS_DIR}/${v.article.id}.json`, JSON.stringify(v.article, null, 2));
        console.log(`  DRAFT    ${v.article.id}  [${v.article.country || "-"} ${v.article.rank}] [${v.article.mag}: ${v.article.blocks.join(" ") || "-"}]`);
        made++;
      } catch (e) {
        console.warn(`  error    ${e.message}  — ${item.title.slice(0, 60)}`);
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));

  console.log(`\nDone. ${made} drafts, ${skipped} skipped, ${failed} errors.`);
  console.log("tokens [calls, in, out, cache write, cache read]:", JSON.stringify(usage));
  console.log(`Review drafts in ${DRAFTS_DIR}, then: node scripts/spot/publish.mjs`);
}

main().catch((e) => { console.error(e); process.exit(1); });

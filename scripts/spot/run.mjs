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
import { SOURCES, LIMITS } from "./sources.mjs";
import { fetchFeed } from "./lib/rss.mjs";
import { generateDraft } from "./lib/generate.mjs";
import { validateDraft } from "./lib/validate.mjs";
import { knownUrls, existingIds, slugify, DRAFTS_DIR } from "./lib/spotDb.mjs";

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
  let made = 0, skipped = 0, failed = 0;

  for (const src of sources) {
    let items = [];
    try {
      items = await fetchFeed(src.url);
    } catch (e) {
      console.warn(`feed FAIL  ${src.source}: ${e.message}`);
      failed++;
      continue;
    }
    const fresh = items.filter((i) => i.link && !seenUrls.has(i.link.trim())).slice(0, maxPerSource);
    console.log(`feed OK    ${src.source}: ${items.length} items, ${fresh.length} new`);

    for (const item of fresh) {
      const itemSrc = { ...src, url: item.link.trim(), date: item.date };
      try {
        const raw = await generateDraft(item, itemSrc);
        const v = validateDraft(raw, itemSrc);
        if (!v.ok) { console.log(`  skip     ${v.reason}  — ${item.title.slice(0, 60)}`); skipped++; continue; }

        v.article.id = slugify(item.title, usedIds);
        usedIds.add(v.article.id);
        seenUrls.add(itemSrc.url);

        fs.writeFileSync(`${DRAFTS_DIR}/${v.article.id}.json`, JSON.stringify(v.article, null, 2));
        console.log(`  DRAFT    ${v.article.id}  [${v.article.topic}]`);
        made++;
      } catch (e) {
        console.warn(`  error    ${e.message}  — ${item.title.slice(0, 60)}`);
        failed++;
      }
    }
  }

  console.log(`\nDone. ${made} drafts, ${skipped} skipped, ${failed} errors.`);
  console.log(`Review drafts in ${DRAFTS_DIR}, then: node scripts/spot/publish.mjs`);
}

main().catch((e) => { console.error(e); process.exit(1); });

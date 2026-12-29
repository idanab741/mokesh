#!/usr/bin/env node
// The reporters in the field. Runs on GitHub, free, with no AI: reads every feed, reads the
// full report behind each new item, and lays it on the newsroom's table (spot_wire).
//   node scripts/spot/wire.mjs                 all the feeds
//   node scripts/spot/wire.mjs --read a,b      only these addresses, found by a scout on the web
import { SOURCES, LIMITS, whose } from "./sources.mjs";
import { fetchFeed } from "./lib/rss.mjs";
import { fullReport, pageTitle } from "./lib/report.mjs";
import { wireUrls, addToWire, cleanWire, knownUrls } from "./lib/spotDb.mjs";

const PER_FEED = 12, until = Date.now() + 9 * 60000;
const at = process.argv.indexOf("--read");
const recent = (d) => !d || Date.now() - new Date(d) < LIMITS.MAX_AGE_DAYS * 864e5;

let items;
if (at !== -1) {
  items = [...new Set((process.argv[at + 1] || "").split(/[\s,]+/).filter((u) => /^https:\/\//.test(u)))].slice(0, 60)
    .map((url) => ({ url, source: new URL(url).hostname.replace(/^www\./, ""), topic: "web", il: /\.il$/.test(new URL(url).hostname), asked: true }));
} else {
  await cleanWire(3);
  const seen = new Set([...(await wireUrls()), ...(await knownUrls())]);
  const lists = await Promise.all(SOURCES.map(async (s) => {
    try {
      const all = await fetchFeed(s.url);
      const fresh = all.filter((i) => /^https?:/.test(i.link) && !seen.has(i.link.trim()) && recent(i.date)).slice(0, PER_FEED);
      console.log(`${all.length ? "feed OK   " : "feed EMPTY"} ${s.source}: ${fresh.length} new of ${all.length}`);
      return fresh.map((i) => ({ url: i.link.trim(), ...whose(i.link.trim(), s), lang: s.lang, il: !!s.il, title: i.title, summary: i.summary.slice(0, 1500), date: i.date || null }));
    } catch (e) { console.log(`feed FAIL  ${s.source}: ${e.message}`); return []; }
  }));
  // one from each feed in turn, so a run that ends early has something from everyone
  items = [];
  for (let k = 0; k < PER_FEED; k++) for (const l of lists) if (l[k]) items.push(l[k]);
  items = [...new Map(items.map((i) => [i.url, i])).values()];
}

const rows = [], total = items.length, silent = new Map();
await Promise.all(Array.from({ length: 10 }, async () => {
  while (items.length && Date.now() < until) {
    const { asked, ...i } = items.shift();
    if (asked) { const p = await pageTitle(i.url); Object.assign(i, p); }
    rows.push({ summary: "", title: "", date: null, lang: null, ...i, report: (await fullReport(i.url, (w) => { const k = `${i.source}: ${w.replace(/\d{4,}/g, (n) => Math.round(n / 1000) + "k")}`; silent.set(k, (silent.get(k) || 0) + 1); })) || null });
    if (rows.length >= 40) await addToWire(rows.splice(0));
  }
}));
await addToWire(rows.splice(0));
for (const [k, n] of [...silent].sort((a, b) => b[1] - a[1]).slice(0, 60)) console.log(`no report  ${n} x ${k}`);
console.log(`\n${total - items.length} items on the table, ${items.length} left for the next round.`);

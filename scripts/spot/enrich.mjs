#!/usr/bin/env node
// Stories written from a short summary get a fuller text and their key details, from the
// full report. Titles stay as they are. Each story is tried once.
import { generateDraft } from "./lib/generate.mjs";
import { validateDraft, tooClose } from "./lib/validate.mjs";
import { fullReport } from "./lib/report.mjs";
import { thinStories, setText } from "./lib/spotDb.mjs";

const queue = await thinStories(40), until = Date.now() + 4 * 60000;
let done = 0;
async function worker() {
  while (queue.length && Date.now() < until) {
    const a = queue.shift();
    try {
      const report = await fullReport(a.url);
      let v = null;
      if (report) v = validateDraft(await generateDraft({ title: a.title, summary: a.sub, date: a.date, report }, a), a);
      const better = v && v.ok && !tooClose(v.article, { title: "", report }) && v.article.body.join(" ").length > a.body.join(" ").length;
      await setText(a.id, better ? { body: v.article.body, facts: v.article.facts } : { facts: v && v.ok ? v.article.facts : [] });
      console.log(`  ${better ? "fuller  " : "as it is"} ${a.id}${report ? (v && !v.ok ? " — " + v.reason : "") : " — report not available"}`);
      if (better) done++;
    } catch (e) { console.warn(`  error    ${a.id}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`${done} stories got a fuller text.`);

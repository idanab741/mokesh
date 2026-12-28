#!/usr/bin/env node
// Stories the editor has not seen yet (facts is null) get the editor's pass: title, sub and text,
// checked against the full report. Each story is tried once; one that fails stays as it was.
import { editDraft, usage } from "./lib/generate.mjs";
import { validateDraft, tooClose } from "./lib/validate.mjs";
import { fullReport } from "./lib/report.mjs";
import { thinStories, setText } from "./lib/spotDb.mjs";

const queue = await thinStories(80), until = Date.now() + 6 * 60000;
let done = 0;
async function worker() {
  while (queue.length && Date.now() < until) {
    const a = queue.shift();
    try {
      const report = await fullReport(a.url), facts = { title: a.title, summary: a.sub, date: a.date, report: report || a.body.join("\n") };
      let v = null, d = { ...a, q: "news", rank: 3, country: null };
      for (let k = 0, again = ""; k < 3; k++) {
        d = await editDraft(d, facts, { ...a, again });
        v = validateDraft(d, a);
        if (!v.ok || !report || !(again = tooClose(v.article, { title: "", report }))) break;
        if (k === 2) v = { ok: false, reason: "too close to the source's wording" };
      }
      await setText(a.id, v.ok ? { title: v.article.title, sub: v.article.sub, body: v.article.body, facts: [] } : { facts: [] });
      console.log(`  ${v.ok ? "edited  " : "as it is"} ${a.id}${v.ok ? "" : " — " + v.reason}`);
      if (v.ok) done++;
    } catch (e) { console.warn(`  error    ${a.id}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`${done} stories edited. tokens [calls, in, out, cache write, cache read]: ${JSON.stringify(usage)}`);

// Is a name written the way Hebrew readers know it? "Shlomo Karhi" is שלמה קרעי, not the sound of the English letters.
// Two witnesses: the Hebrew Wikipedia article of the same person or place, and the Hebrew press of the last three days.
import { wireMentions } from "./spotDb.mjs";

const same = (s) => String(s || "").replace(/\s*\([^)]*\)\s*$/, "").replace(/["״'׳`’]/g, "").replace(/[-־–]/g, " ").replace(/\s+/g, " ").trim();

/** English Wikipedia article name -> the title of its Hebrew twin */
async function hebrewTitles(names) {
  const out = {};
  for (let i = 0; i < names.length; i += 40) {
    const q = new URLSearchParams({ action: "query", format: "json", formatversion: "2", redirects: "1", prop: "langlinks", lllang: "he", lllimit: "500", titles: names.slice(i, i + 40).join("|") });
    let j = null;
    for (let k = 0; k < 5 && !j; k++) {
      const r = await fetch(`https://en.wikipedia.org/w/api.php?${q}`, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(15000) });
      if (r.ok) { const x = await r.json(); if (!x.error) j = x; else if (!/busy|maxlag|ratelimit/.test(x.error.code)) throw new Error(x.error.code); }
      else if (r.status !== 429) throw new Error(`wikipedia ${r.status}`);
      if (!j) await new Promise((s) => setTimeout(s, Math.min(20, (Number(r.headers.get("retry-after")) || 2) + 3 * k) * 1000));
    }
    if (!j) throw new Error("wikipedia busy");
    const to = {}; for (const m of [...(j.query.normalized || []), ...(j.query.redirects || [])]) to[m.from] = m.to;
    const he = {}; for (const p of j.query.pages || []) he[p.title] = p.langlinks && p.langlinks[0] ? p.langlinks[0].title : "";
    for (const n of names.slice(i, i + 40)) { let t = n; for (let k = 0; k < 4 && to[t]; k++) t = to[t]; out[n] = he[t] || ""; }
  }
  return out;
}

/** @param {Record<string,string>} names  as written in the story -> as in the English Wikipedia
 *  @returns {Promise<{name:string, ok:boolean, say:string}[]>} */
export async function checkNames(names) {
  const list = Object.entries(names || {}), out = [];
  const wiki = await hebrewTitles([...new Set(list.map(([, en]) => en))]);
  for (const [name, en] of list) {
    const he = wiki[en], right = he.replace(/\s*\([^)]*\)\s*$/, "");
    if (he && same(he) === same(name)) { out.push({ name, ok: true, say: "Hebrew Wikipedia" }); continue; }
    const here = await wireMentions(name), there = he ? await wireMentions(right) : 0;
    if (he && here <= there) out.push({ name, ok: false, say: `Hebrew Wikipedia writes "${right}" (press: ${there}, yours: ${here})` });
    else if (here >= 2) out.push({ name, ok: true, say: `Hebrew press, ${here} reports${he ? `; Wikipedia writes "${right}"` : ""}` });
    else out.push({ name, ok: null, say: "no Hebrew source knows this spelling: search the web in Hebrew before it goes online" });
  }
  return out;
}

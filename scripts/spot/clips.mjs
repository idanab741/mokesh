#!/usr/bin/env node
// Real footage for a story: the public posts and videos that the reports themselves show, or posts found by a scout.
// Nothing is downloaded. A post is shown on FEED only through the official player of its platform, with its author's name.
//   node scripts/spot/clips.mjs "https://page-or-post,https://..."
const UA = { "User-Agent": "Mozilla/5.0 (compatible; ContentClipLookup/1.0)" };
const get = (u) => fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) });
const POSTS = [
  ["x", /(?:twitter|x)\.com\/(\w+)\/status(?:es)?\/(\d{8,})/g, (m) => `https://x.com/${m[1]}/status/${m[2]}`, (u) => `https://publish.twitter.com/oembed?omit_script=1&dnt=true&url=${encodeURIComponent(u)}`],
  ["youtube", /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/g, (m) => `https://www.youtube.com/watch?v=${m[1]}`, (u) => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u)}`],
  ["tiktok", /tiktok\.com\/(@[\w.]+)\/video\/(\d{10,})/g, (m) => `https://www.tiktok.com/${m[1]}/video/${m[2]}`, (u) => `https://www.tiktok.com/oembed?url=${encodeURIComponent(u)}`],
];
const found = new Map();
const collect = (text, from) => { for (const [on, re, make, ask] of POSTS) for (const m of text.matchAll(re)) if (!found.has(make(m))) found.set(make(m), { on, ask, from }); };
for (const page of (process.argv[2] || "").split(",").map((s) => s.trim()).filter((u) => /^https:\/\//.test(u)).slice(0, 25)) {
  const before = found.size; collect(page, "given");
  if (found.size > before) continue;
  try { const r = await get(page); if (!r.ok) throw new Error(`HTTP ${r.status}`); collect((await r.text()).replace(/\\\//g, "/"), page); console.log(`clips ${found.size - before} in ${page}`); }
  catch (e) { console.log(`clips FAIL ${page}: ${e.message}`); }
}
for (const [url, { on, ask, from }] of [...found].slice(0, 40)) {
  try {
    const r = await get(ask(url)); if (!r.ok) { console.log(`clips gone ${r.status} ${url}`); continue; }
    const j = await r.json(), text = String(j.title || j.html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    console.log("CLIP " + JSON.stringify({ on, url, by: j.author_name, byUrl: j.author_url, text: text.slice(0, 220), video: on !== "x" || /pic\.(twitter|x)\.com|t\.co/.test(j.html || ""), w: j.width, h: j.height, from }));
  } catch (e) { console.log(`clips gone ${e.message} ${url}`); }
}

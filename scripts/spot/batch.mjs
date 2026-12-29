#!/usr/bin/env node
// See a whole batch of stories as the reader will, in one go and before anything is online.
//   node scripts/spot/batch.mjs <folder> <stories.json> [magazine]...
// stories.json: a list of stories. An id that is already online is shown with the new fields over the old ones.
// Every page opens at the same time, on a phone, with the live site's other stories around it. For each story:
// its article, and the home page when it is marked home-lead. For each magazine named: its page.
// Prints what is wrong (script errors, a missing picture, a page too wide) and saves the pictures.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");

const [folder, file, ...mags] = process.argv.slice(2);
if (!file) { console.error("usage: batch.mjs <folder> <stories.json> [magazine]..."); process.exit(1); }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../mokesh-vercel"), SITE = "https://mokesh-psi.vercel.app";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp4": "video/mp4" };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const HERE = `http://127.0.0.1:${server.address().port}`;

fs.mkdirSync(folder, { recursive: true });
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1" } : undefined;
const browser = await chromium.launch({ proxy }), api = await (await browser.newContext()).request;
const live = await (await api.get(SITE + "/api/spot-data")).json(), batch = JSON.parse(fs.readFileSync(file, "utf8"));
const old = Object.fromEntries(live.articles.map((a) => [a.id, a])), ids = new Set(batch.map((a) => a.id)), now = new Date().toISOString();
const fresh = batch.map((a) => ({ created_at: now, status: "published", ...old[a.id], ...a }));
const all = [...fresh, ...live.articles.filter((a) => !ids.has(a.id))];

const unmark = (a, keep) => ({ ...a, blocks: (a.blocks || []).filter((b) => b !== "home-lead" || a.id === keep) });
const pages = [...fresh.map((a) => [a.id, `/spot/article.html?id=${encodeURIComponent(a.id)}`, all, true]),
  ...fresh.filter((a) => (a.blocks || []).includes("home-lead")).map((a) => ["home-" + a.id, "/spot/index.html", all.map((x) => unmark(x, a.id))]),
  ...mags.map((m) => ["mag-" + m, `/spot/ch.html?id=${m}`, all, true])];
let bad = 0;
await Promise.all(pages.map(async ([name, url, articles, whole]) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, locale: "he-IL" })).newPage(), wrong = [];
  page.on("pageerror", (e) => wrong.push(e.message));
  await page.route("**/api/**", (r) => { const u = new URL(r.request().url()), m = u.searchParams.get("mag");
    return r.fulfill({ json: u.pathname.includes("spot-data") ? { ...live, articles: m ? articles.filter((a) => a.mag === m) : articles } : {} }); });
  await page.goto(HERE + url, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }));
  await page.waitForTimeout(2500);
  const seen = await page.evaluate(() => ({ title: document.querySelector("h1")?.textContent, wide: document.documentElement.scrollWidth, junk: /\b(undefined|NaN|null)\b/.test(document.querySelector("main")?.innerText || ""),
    broken: [...document.images].filter((i) => i.src.includes("/spot/assets/") && i.complete && !i.naturalWidth).map((i) => i.src.split("/").pop()) }));
  if (!seen.title && !name.startsWith("mag-")) wrong.push("no title");
  if (seen.wide > 390) wrong.push(`page is ${seen.wide} wide`);
  if (seen.junk) wrong.push("an empty field is printed on the page");
  if (seen.broken.length) wrong.push("missing: " + seen.broken.join(", "));
  await page.screenshot({ path: path.join(folder, name + ".png"), fullPage: !!whole });
  if (wrong.length) bad++;
  console.log(`${wrong.length ? "FIX" : "ok "} ${name}  ${seen.title || ""}${wrong.length ? "  <- " + wrong.join("; ") : ""}`);
}));
await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;

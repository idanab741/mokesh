#!/usr/bin/env node
// Photographs stories in the real article page at phone size, before they go online. Env LOOK: a JSON list of stories.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire("/tmp/pw/")("playwright-core");
const ROOT = path.resolve("mokesh-vercel"), TYPE = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const web = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8099);
const b = await chromium.launch({ channel: "chrome", args: ["--disable-site-isolation-trials", "--disable-features=IsolateOrigins,site-per-process"] });
for (const [i, s] of JSON.parse(process.env.LOOK).entries()) {
  const a = { ...s, id: "look", created_at: new Date().toISOString(), why: "", status: "published" };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, locale: "he-IL" })).newPage();
  p.on("pageerror", (e) => console.log("look error " + e.message));
  await p.route("**/api/**", (r) => r.fulfill({ json: r.request().url().includes("spot-data") ? { topics: [], hero: a.id, flash: [], articles: [a] } : {} }));
  await p.goto("http://127.0.0.1:8099/spot/article.html?id=look", { waitUntil: "load" }); await p.waitForTimeout(2500);
  const clip = p.locator(".a-clip"); if (await clip.count()) { await clip.scrollIntoViewIfNeeded(); await p.waitForTimeout(9000); }
  console.log("look " + JSON.stringify({ title: a.title, clip: await clip.count() ? await clip.boundingBox() : null, frames: p.frames().map((f) => f.url().slice(0, 90)) }));
  // the player on its own, at the size a phone shows it
  if (await clip.count()) { await p.evaluate(() => { const e = document.querySelector(".a-clip"); scrollTo(0, e.getBoundingClientRect().top + scrollY - 90); }); await p.waitForTimeout(700); console.log(`SHOT ${i + 1}-clip.jpg ${(await p.screenshot({ type: "jpeg", quality: 85 })).toString("base64")}`); }
  await p.addStyleTag({ content: "nav{visibility:hidden!important}" });
  console.log(`SHOT ${i + 1}.jpg ${(await p.screenshot({ fullPage: true, type: "jpeg", quality: 82 })).toString("base64")}`);
}
await b.close(); web.close();

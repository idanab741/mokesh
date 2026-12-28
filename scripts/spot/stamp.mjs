// Writes a content stamp (?v=...) on every script, stylesheet and picture that FLOW's pages load,
// so phones can keep a file for good and still get a changed one at once.
// Run before every commit that touches mokesh-vercel/spot:  node scripts/spot/stamp.mjs
// With --check it only reports whether a stamp is out of date (exit code 1).
import fs from "node:fs";
import crypto from "node:crypto";

const DIR = new URL("../../mokesh-vercel/spot/", import.meta.url).pathname, check = process.argv.includes("--check");
const stamp = (f) => crypto.createHash("sha1").update(fs.readFileSync(DIR + f)).digest("hex").slice(0, 8);
let old = 0;
for (const page of fs.readdirSync(DIR).filter((f) => f.endsWith(".html"))) {
  const text = fs.readFileSync(DIR + page, "utf8");
  const next = text.replace(/((?:src|href)="\/spot\/)([\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, (_, a, f) => `${a}${f}?v=${stamp(f)}"`);
  if (next !== text) { old++; if (!check) fs.writeFileSync(DIR + page, next); }
}
console.log(check ? (old ? `${old} pages have an old stamp: run node scripts/spot/stamp.mjs` : "stamps ok") : `${old} pages stamped`);
process.exit(check && old ? 1 : 0);

#!/usr/bin/env node
// The picture desk's archive search, on GitHub (the archive refuses the newsroom's shared address).
//   node scripts/spot/find.mjs "Teddy Stadium|Nir Oz"
import { archivePhotos, seen, smallCopy } from "./lib/photos.mjs";
let busy = 0;
for (const name of (process.argv[2] || "").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 40)) {
  let found = [];
  try { found = await archivePhotos(name); } catch (e) { console.log(`Error ${name}: ${e.message}`); if (++busy > 3) break; }
  console.log(`found ${found.length} for ${name} (${seen.pages} files, left out: ${seen.out.slice(0, 8).join("; ") || "none"})`); seen.pages = 0; seen.out = [];
  // the newsroom looks at every photo before choosing, so a small copy travels in the log
  for (const p of found) { const c = await smallCopy(p.url).catch(() => null); console.log("PHOTO " + JSON.stringify({ for: name, ...p, look: c ? c.toString("base64") : "" })); }
}

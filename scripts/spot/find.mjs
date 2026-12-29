#!/usr/bin/env node
// The picture desk's archive search, on GitHub (the archive refuses the newsroom's shared address).
//   node scripts/spot/find.mjs "Teddy Stadium|Nir Oz"
import { archivePhotos } from "./lib/photos.mjs";
let busy = 0;
for (const name of (process.argv[2] || "").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 40)) {
  let found = [];
  try { found = await archivePhotos(name); } catch (e) { console.log(`Error ${name}: ${e.message}`); if (++busy > 3) break; }
  for (const p of found) console.log("PHOTO " + JSON.stringify({ for: name, ...p }));
}

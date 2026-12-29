#!/usr/bin/env node
// The newsroom's own tool (see newsroom/README.md). Needs no keys: what must touch the database goes through GitHub.
//   node scripts/spot/desk.mjs check  <file.json>...    the rules, before sending
//   node scripts/spot/desk.mjs send   <file.json>...    check, send, wait, and print what went online
//   node scripts/spot/desk.mjs read   <url>...          have GitHub read pages a scout found; they appear in spot_wire
//   node scripts/spot/desk.mjs wire                     refresh the whole table from all the feeds
//   node scripts/spot/desk.mjs radar  <file.jsonl>      what the world shares, votes for and looks up right now
//   node scripts/spot/desk.mjs clips  <url>...          the posts and videos that reports show, or details of a post
//   node scripts/spot/desk.mjs look   <folder> <file.json>   the finished page as a picture, embedded posts included
//   node scripts/spot/desk.mjs photos <folder> "Teddy Stadium" "Nir Oz" "stock:rainy street"
//                                                   real photos by the exact name of an English Wikipedia article, and stock
//                                                   photos by words. Saves photos.json and a numbered contact sheet for each
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { validateDraft, notReady } from "./lib/validate.mjs";
import { goodPhoto, stockPhotos } from "./lib/photos.mjs";

// a cloud session reaches the web through a proxy, and Node has to be told to use it
if (process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  try { execFileSync(process.execPath, ["--no-warnings", ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } }); process.exit(0); }
  catch (e) { process.exit(e.status || 1); }
}

const REPO = "idanab741/mokesh", FLOW = `repos/${REPO}/actions/workflows/spot.yml`;
const [what, ...args] = process.argv.slice(2);
const gh = (...a) => execFileSync("gh", ["api", ...a], { encoding: "utf8", maxBuffer: 5e7 });
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

async function runOnGitHub(inputs) {
  const from = new Date(Date.now() - 5000).toISOString(), tag = Math.random().toString(36).slice(2, 10);
  const tmp = `/tmp/desk-${tag}.json`;
  fs.writeFileSync(tmp, JSON.stringify({ ref: process.env.DESK_REF || "main", inputs: { ...inputs, tag } }));
  gh("-X", "POST", `${FLOW}/dispatches`, "--input", tmp); fs.rmSync(tmp);
  for (let k = 0; k < 100; k++) {
    await wait(k ? 6 : 4);
    const run = JSON.parse(gh(`${FLOW}/runs?event=workflow_dispatch&per_page=15&created=>${from}`)).workflow_runs.find((r) => r.display_title.includes(tag));
    if (!run || run.status !== "completed") continue;
    const job = JSON.parse(gh(`repos/${REPO}/actions/runs/${run.id}/jobs`)).jobs[0];
    const log = gh(`repos/${REPO}/actions/jobs/${job.id}/logs`).split("\n").map((l) => l.replace(/^\S+Z /, ""));
    console.log(log.filter((l) => /^ {2}(DROPPED|FIXED|NAMES?|ONLINE|NO PHOTO|live|second)|accepted\.|on the table|^found |went online|Error|feed (FAIL|EMPTY)|^no report/.test(l)).join("\n"));
    console.log(`${run.conclusion}  ${run.html_url}`);
    if (run.conclusion !== "success") process.exitCode = 1;
    return log;
  }
  throw new Error("GitHub did not finish in ten minutes");
}
const load = () => args.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")));
function check(list) {
  let ok = true;
  for (const s of list) {
    const say = [];
    if (!s.id) { const v = validateDraft(s, s); if (!v.ok) say.push(v.reason); if (!s.photo) say.push("no photo");
      if (v.ok && notReady({ ...s, body: v.article.body })) say.push(notReady({ ...s, body: v.article.body }));
      const all = [s.title, s.sub, ...(v.ok ? v.article.body : s.body || [])].join(" ");
      if (s.lang !== "עברית" && !s.names) say.push('names missing: {"שלמה קרעי":"Shlomo Karhi"}, every person and place, or {}');
      for (const n of Object.keys(s.names || {})) if (!all.includes(n)) say.push(`${n} is in names but not in the text`); }
    for (const k of ["photo", "photo2"]) for (const p of [s[k]].flat()) if (p && !goodPhoto(p)) say.push(`${k}: host, licence or credit missing`);
    if (say.length) ok = false;
    console.log(`${say.length ? "FIX " : "ok  "} ${s.title || s.id}${say.length ? "  <- " + say.join("; ") : ""}`);
  }
  return ok;
}

if (what === "check") process.exitCode = check(load()) ? 0 : 1;
else if (what === "send") {
  const list = load();
  if (!check(list)) { console.log("Nothing was sent."); process.exit(1); }
  for (let part = [], size = 0; list.length || part.length;) {          // GitHub takes up to 65,000 characters at a time
    const n = list.length ? JSON.stringify(list[0]).length : Infinity;
    if (part.length && size + n > 55000) { await runOnGitHub({ stories: JSON.stringify(part) }); part = []; size = 0; continue; }
    part.push(list.shift()); size += n;
  }
}
else if (what === "read") await runOnGitHub({ read: args.join(",") });
else if (what === "wire") await runOnGitHub({});
else if (what === "look") {                              // pictures of the finished page, with the embedded posts
  const [dir, ...files] = args, log = await runOnGitHub({ look: JSON.stringify(files.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")))) });
  fs.mkdirSync(dir, { recursive: true });
  for (const l of log) { const m = /^SHOT (\S+) (.+)$/.exec(l); if (m) { const f = path.join(dir, m[1]); fs.writeFileSync(f, Buffer.from(m[2], "base64")); console.log(f); } else if (l.startsWith("look ")) console.log(l); }
}
else if (what === "clips") { const log = await runOnGitHub({ clips: args.join(",") }); console.log(log.filter((l) => /^(CLIP |clips )/.test(l)).join("\n")); }
else if (what === "radar") {
  const f = args[0] || "radar.jsonl", log = await runOnGitHub({ radar: "1" });
  fs.writeFileSync(f, log.filter((l) => l.startsWith("SIGNAL ")).map((l) => l.slice(7)).join("\n"));
  console.log(log.filter((l) => l.startsWith("radar ")).join("\n") + `\n${f}`);
}
else if (what === "photos") {
  const [dir, ...wanted] = args, sheets = [];
  const real = wanted.filter((w) => !w.startsWith("stock:")), found = [], looks = {};
  if (real.length) for (const l of await runOnGitHub({ find: real.join("|") })) if (l.startsWith("PHOTO ")) found.push(JSON.parse(l.slice(6)));
  for (const w of wanted.filter((x) => x.startsWith("stock:"))) found.push(...(await stockPhotos(w.slice(6))).map((p) => ({ for: w, ...p })));
  fs.mkdirSync(dir, { recursive: true });
  const list = found.map(({ look, ...p }, i) => { looks[i + 1] = look; return { n: i + 1, ...p }; });
  fs.writeFileSync(path.join(dir, "photos.json"), JSON.stringify(list, null, 1));
  const saved = new Map();
  await Promise.all(Array.from({ length: 4 }, async (_, k) => {
    for (let i = k; i < list.length; i += 4) {
      const p = list[i], f = path.join(dir, `${p.n}.jpg`);
      if (looks[p.n]) { fs.writeFileSync(f, Buffer.from(looks[p.n], "base64")); saved.set(p.n, f); continue; }
      if (looks[p.n] === "") continue;
      try {
        const r = await fetch(p.url, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(20000) });
        if (r.ok) { fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); saved.set(p.n, f); } else console.log(`  photo ${p.n}: ${r.status}`);
      } catch (e) { console.log(`  photo ${p.n}: ${e.name}`); }
      await wait(.4);
    }
  }));
  for (const [i, w] of wanted.entries()) {
    const shots = list.filter((p) => p.for === w && saved.has(p.n)).map((p) => saved.get(p.n));
    if (!shots.length) { console.log(`${w}: none`); continue; }
    const out = path.join(dir, `sheet-${i + 1}.jpg`);
    execFileSync("montage", ["-label", "%t", ...shots, "-thumbnail", "300x200", "-tile", "4x", "-geometry", "+5+5", out]); sheets.push(out);
    console.log(`${w}: ${shots.length} photos, ${out}`);
  }
  console.log("Look at the sheets, then take the numbers you want from photos.json.");
}
else console.log("check | send | read | wire | radar | clips | look | photos");

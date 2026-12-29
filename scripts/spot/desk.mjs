#!/usr/bin/env node
// The newsroom's own tool (see newsroom/README.md). Needs no keys: what must touch the database goes through GitHub.
//   node scripts/spot/desk.mjs check  <file.json>...    the rules, before sending
//   node scripts/spot/desk.mjs send   <file.json>...    check, send, wait, and print what went online
//   node scripts/spot/desk.mjs read   <url>...          have GitHub read pages a scout found; they appear in spot_wire
//   node scripts/spot/desk.mjs wire                     refresh the whole table from all the feeds
//   node scripts/spot/desk.mjs photos <folder> <words>  look for photos; saves a numbered contact sheet and photos.json
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { validateDraft } from "./lib/validate.mjs";
import { goodPhoto, searchPhotos } from "./lib/photos.mjs";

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
  fs.writeFileSync(tmp, JSON.stringify({ ref: "main", inputs: { ...inputs, tag } }));
  gh("-X", "POST", `${FLOW}/dispatches`, "--input", tmp); fs.rmSync(tmp);
  for (let k = 0; k < 100; k++) {
    await wait(k ? 6 : 4);
    const run = JSON.parse(gh(`${FLOW}/runs?event=workflow_dispatch&per_page=15&created=>${from}`)).workflow_runs.find((r) => r.display_title.includes(tag));
    if (!run || run.status !== "completed") continue;
    const job = JSON.parse(gh(`repos/${REPO}/actions/runs/${run.id}/jobs`)).jobs[0];
    const log = gh(`repos/${REPO}/actions/jobs/${job.id}/logs`).split("\n").map((l) => l.replace(/^\S+Z /, ""));
    console.log(log.filter((l) => /^ {2}(DROPPED|FIXED|ONLINE|NO PHOTO|live|second)|accepted\.|on the table|went online|Error|feed (FAIL|EMPTY)|^no report/.test(l)).join("\n"));
    console.log(`${run.conclusion}  ${run.html_url}`);
    if (run.conclusion !== "success") process.exitCode = 1;
    return;
  }
  throw new Error("GitHub did not finish in ten minutes");
}
const load = () => args.flatMap((f) => JSON.parse(fs.readFileSync(f, "utf8")));
function check(list) {
  let ok = true;
  for (const s of list) {
    const say = [];
    if (!s.id) { const v = validateDraft(s, s); if (!v.ok) say.push(v.reason); if (!s.photo) say.push("no photo"); }
    for (const k of ["photo", "photo2"]) if (s[k] && !goodPhoto(s[k])) say.push(`${k}: host, licence or credit missing`);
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
else if (what === "photos") {
  const [dir, ...words] = args;
  fs.mkdirSync(dir, { recursive: true });
  const found = await searchPhotos(words.join(" "));
  fs.writeFileSync(path.join(dir, "photos.json"), JSON.stringify(found.map(({ thumb, ...p }, i) => ({ n: i + 1, ...p })), null, 1));
  const shots = [];
  for (const [i, p] of found.entries()) {
    try {
      const r = await fetch(p.thumb, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) continue;
      const f = path.join(dir, `${i + 1}.jpg`); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); shots.push(f);
      await wait(.3);
    } catch { /* that one stays out of the sheet */ }
  }
  if (shots.length) execFileSync("montage", ["-label", "%t", ...shots, "-thumbnail", "360x240", "-tile", "4x", "-geometry", "+6+6", path.join(dir, "sheet.jpg")]);
  console.log(`${found.length} photos. Look at ${path.join(dir, "sheet.jpg")}, then take the numbers you want from photos.json.`);
}
else console.log("check | send | read | wire | photos");

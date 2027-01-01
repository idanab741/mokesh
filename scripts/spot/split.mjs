// Builds feedroom/ (the news site standing alone, at the root of its own address) out of mokesh-vercel/spot.
// Used only until feedroom.co.il is live; after that feedroom/ is the source, and this file goes.
// Run: node scripts/spot/split.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = new URL("../../", import.meta.url).pathname, FROM = ROOT + "mokesh-vercel/", TO = ROOT + "feedroom/", SITE = "https://feedroom.co.il";
const TEXT = /\.(html|js|css|webmanifest)$/;

// places where the path is part of the logic, each one must be found exactly once
const LOGIC = {
  "desk.js": [[String.raw`/^(https:\/\/|\/spot\/)/`, String.raw`/^(https:\/\/|\/(spot\/)?assets\/)/`]],
  "article.html": [[String.raw`\/spot\/`, String.raw`\/(?:spot\/)?`]],
  "spot.js": [
    [String.raw`/^(https:\/\/|\/spot\/)/`, String.raw`/^(https:\/\/|\/(?![\/\\]))/`],
    [String.raw`/\/spot\/a\//.test`, String.raw`/^\/a\//.test`],
    [String.raw`.replace(/^\/spot\/?/, '')`, String.raw`.replace(/^\//, '')`],
  ],
};
function moved(text, name) {
  for (const [a, b] of LOGIC[name] || []) { if (text.split(a).length !== 2) throw new Error(`${name}: ${text.split(a).length - 1} times ${a}`); text = text.replace(a, () => b); }
  return text
    .replaceAll("https://mokesh-psi.vercel.app/spot", "https://mokesh-psi.vercel.app@").replaceAll("https://mokesh-psi.vercel.app", SITE).replaceAll(SITE + "@/", SITE + "/").replaceAll(SITE + "@", SITE + "/")
    .replace(/(["'`(}])\/spot\/(?=[a-z])/g, "$1/")                                   // "/spot/feed" -> "/feed"
    .replace(/(["'`(}])\/spot(?=["'`)#])/g, "$1/");                                  // "/spot" -> "/"
}
const left = [];
const put = (to, text) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text); };

fs.rmSync(TO, { recursive: true, force: true });
for (const f of fs.readdirSync(FROM + "spot")) {
  if (f === "assets") fs.cpSync(FROM + "spot/assets", TO + "assets", { recursive: true });
  else put(TO + f, TEXT.test(f) ? moved(fs.readFileSync(FROM + "spot/" + f, "utf8"), f) : fs.readFileSync(FROM + "spot/" + f));
}
fs.cpSync(FROM + "api/_faces", TO + "api/_faces", { recursive: true });
for (const f of fs.readdirSync(FROM + "api").filter((x) => /^spot-.*\.js$/.test(x)))
  put(TO + "api/" + f, moved(fs.readFileSync(FROM + "api/" + f, "utf8").replaceAll("'../spot/", "'../").replace("mokesh-psi\\.vercel\\.app", "feedroom\\.co\\.il"), f));
for (const f of ["package.json", "package-lock.json"]) put(TO + f, fs.readFileSync(FROM + f, "utf8").replaceAll('"name": "mokesh"', '"name": "feedroom"'));
put(TO + "robots.txt", `User-agent: *\nAllow: /\nDisallow: /desk\n\nSitemap: ${SITE}/sitemap.xml\n`);

put(TO + "README.md", "# feedroom.co.il\n\nThe news site, standing alone: Vercel project `feedroom`, Root Directory `feedroom`.\nUntil the domain is live this folder is built from `mokesh-vercel/spot` by `node scripts/spot/split.mjs`; do not edit it by hand.\n");
put(TO + ".gitignore", "node_modules\n.vercel\n");
const keep = (source, value, has) => ({ source, ...(has && { has }), headers: [{ key: "Cache-Control", value }] });
put(TO + "vercel.json", JSON.stringify({
  cleanUrls: true,
  // the addresses from before the move
  redirects: [{ source: "/a/arad-truck-driver-protesters-nationalist-motive-suspected", destination: "/a/arad-truck-protest-police-correction-january-1", permanent: true }, { source: "/spot", destination: "/", permanent: true }, { source: "/spot/:path((?!assets/).*)", destination: "/:path", permanent: true }],
  rewrites: [
    { source: "/sitemap.xml", destination: "/api/spot-sitemap" },
    { source: "/a/:id", destination: "/api/spot-story?id=:id" },
    { source: "/spot/assets/:path*", destination: "/assets/:path*" },   // photos in the database still have this address
  ],
  functions: { "api/spot-story.js": { includeFiles: "article.html" }, "api/spot-share.js": { includeFiles: "assets/feed-corner.png" }, "api/spot-focus.js": { includeFiles: "api/_faces/**", maxDuration: 30 } },
  headers: [
    { source: "/(.*)", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }] },
    keep("/(index|feed|discover|saved|weather|shabbat)?", "public, max-age=120, s-maxage=0, stale-while-revalidate=86400"),
    keep("/assets/(.*)", "public, max-age=604800"), keep("/spot/assets/(.*)", "public, max-age=604800"),
    keep("/:file(" + fs.readdirSync(FROM + "spot").filter((f) => /\.(js|css)$/.test(f)).join("|") + ")", "public, max-age=31536000, immutable", [{ type: "query", key: "v" }]),
  ],
  git: { deploymentEnabled: { "claude/**": false } },
}, null, 2) + "\n");

// the stamps are of the files as they are here
const { createHash } = await import("node:crypto");
for (const f of fs.readdirSync(TO).filter((x) => x.endsWith(".html"))) {
  const t = fs.readFileSync(TO + f, "utf8");
  fs.writeFileSync(TO + f, t.replace(/((?:src|href)="\/)([\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, (_, a, x) => `${a}${x}?v=${createHash("sha1").update(fs.readFileSync(TO + x)).digest("hex").slice(0, 8)}"`));
}
for (const d of ["", "api/"]) for (const f of fs.readdirSync(TO + d).filter((x) => TEXT.test(x)))
  fs.readFileSync(TO + d + f, "utf8").split("\n").forEach((l, i) => { if (/\/spot(?![-_])|mokesh/.test(l) && !/scripts\/spot|spot\.js/.test(l)) left.push(`${d}${f}:${i + 1} ${l.trim().slice(0, 170)}`); });
console.log(left.length ? "still named by the old path:\n" + left.join("\n") : "nothing is left of the old path");

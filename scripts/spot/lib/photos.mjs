// A real photo of what the story is about, from Wikipedia and Wikimedia Commons: only photos
// whose photographers allow use with credit. The credit and licence are kept with the photo.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
const get = async (host, params) => {
  const u = `https://${host}/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params })}`;
  let r;
  for (let k = 0; k < 5; k++) {                              // the archive asks for one slow reader: never faster, and it waits when told to
    const pause = Math.max(0, last + 1500 - Date.now()); last = Date.now() + pause; await sleep(pause);
    r = await fetch(u, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(15000) });
    if (r.ok) { const j = await r.json(); if (!j.error) return (j.query || {}).pages || []; if (!/busy/.test(j.error.code)) throw new Error(`${host} ${j.error.code}`); }
    else if (r.status !== 429) break;
    last = Date.now() + Math.min(20, (Number(r.headers.get("retry-after")) || 1) + 3 * k) * 1000;
  }
  throw new Error(`${host} ${r.ok ? "busy" : r.status}`);
};
const plain = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&[a-z0-9#]+;/gi, " ").replace(/\s+/g, " ").trim();
// public domain, CC0, CC BY and CC BY-SA. Anything "non-commercial" or "no derivatives" is out.
const ALLOWED = /^(public domain|pd\b.*|cc0.*|cc by(-sa)? [\d.]+.*)$/i;

/** @returns {Promise<object|null>} null when there is no suitable photo */
export async function photoOf(name) {
  if (!name) return null;
  const [page] = await get("en.wikipedia.org", { titles: name, redirects: "1", prop: "pageimages|pageprops", piprop: "name", pilicense: "free" });
  if (!page || page.missing || !page.pageimage || (page.pageprops && "disambiguation" in page.pageprops)) return null;
  const [file] = await get("commons.wikimedia.org", { titles: `File:${page.pageimage}`, prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280" });
  const i = file && file.imageinfo && file.imageinfo[0];
  if (!i || i.mime !== "image/jpeg" || i.width < 900 || i.width / i.height < 0.6 || i.width / i.height > 2.6) return null;   // logos, maps, tiny scans
  const m = i.extmetadata || {}, val = (k) => plain(m[k] && m[k].value), license = val("LicenseShortName");
  const by = val("Artist").slice(0, 80);
  if (!ALLOWED.test(license) || (!by && /^cc by/i.test(license))) return null;
  const https = (u) => (/^https:\/\//.test(u) ? u : /^\/\//.test(u) ? `https:${u}` : u.replace(/^http:/, "https:"));
  return {
    url: i.thumburl || i.url, alt: page.title, photographer: by || "Wikimedia Commons", photographerUrl: https(i.descriptionurl),
    source: "Wikimedia Commons", sourceUrl: https(i.descriptionurl), license, licenseUrl: https(val("LicenseUrl")) || https(i.descriptionurl),
  };
}

const HOSTS = /^https:\/\/((upload|thumb)\.wikimedia\.org|live\.staticflickr\.com|images\.unsplash\.com)\//;
/** May this photo be shown? A known host, a licence that allows it, and someone to credit. */
const OWN = /^\/spot\/assets\/stories\/[\w-]+\.webp$/;            // a freely licensed photo that was cropped and put in the repository
export function goodPhoto(p) {
  // "ברישיון": an agency photo the editor holds a licence for, said so for that photo. Never assumed.
  // a still the studio or company hands to the press: kept on our side, with its name and the page it came from
  if (p && OWN.test(p.url || "") && ["תמונת יח״צ", "ברישיון"].includes(p.license)) return !!p.photographer && /^https:\/\//.test(p.photographerUrl || "");
  if (p && OWN.test(p.url || "")) return !!p.photographer && /^https:\/\//.test(p.photographerUrl || "") && /^https?:\/\//.test(p.licenseUrl || "") && (ALLOWED.test(p.license || "") || p.license === "נחלת הכלל");
  if (!p || !HOSTS.test(p.url || "") || !p.photographer || !/^https:\/\//.test(p.photographerUrl || "")) return false;
  return /^https:\/\/images\.unsplash\.com\//.test(p.url) || (ALLOWED.test(p.license || "") && /^https:\/\//.test(p.sourceUrl || "") && /^https:\/\//.test(p.licenseUrl || ""));
}

const https = (u) => String(u || "").replace(/^\/\//, "https://").replace(/^http:/, "https:");
const fits = (p) => p && goodPhoto(p) && !(p.w < 900) && !(p.w / p.h < 0.6) && !(p.w / p.h > 2.6);
const info = { prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280" };
export const seen = { pages: 0, out: [] };                    // what the search met, for the log
function archive(f) {
  const i = (f.imageinfo || [])[0]; seen.pages++;
  if (!i || i.mime !== "image/jpeg") { if (!i || !/svg|png|gif/.test(i.mime)) seen.out.push(`${f.title} ${i ? i.mime : "no info"}`); return null; }
  const m = i.extmetadata || {}, val = (k) => plain(m[k] && m[k].value), page = https(i.descriptionurl);
  const p = { url: (i.thumburl || i.url).split("?")[0], w: i.width, h: i.height, alt: f.title.replace(/^File:|\.\w+$/g, ""), about: val("ImageDescription").slice(0, 200), taken: val("DateTimeOriginal").slice(0, 20),
    photographer: val("Artist").slice(0, 80) || "Wikimedia Commons", photographerUrl: page, source: "Wikimedia Commons", sourceUrl: page, license: val("LicenseShortName"), licenseUrl: https(val("LicenseUrl")) || page };
  if (!fits(p)) seen.out.push(`${p.alt.slice(0, 40)} ${p.w}x${p.h} ${p.license}`);
  return p;
}
/** Real photos of a named thing: those inside the English Wikipedia article of that name, then a search of the archive. Runs on GitHub. */
export async function archivePhotos(name) {
  let out = (await get("en.wikipedia.org", { titles: name, redirects: "1", generator: "images", gimlimit: "50", ...info })).map(archive).filter(fits);
  if (out.length < 6) out = out.concat((await get("commons.wikimedia.org", { generator: "search", gsrsearch: `${name} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "20", ...info })).sort((a, b) => a.index - b.index).map(archive).filter(fits));
  return [...new Map(out.map((p) => [p.sourceUrl, p])).values()].slice(0, 10);
}
/** A small copy of an archive photo, to look at. */
export async function smallCopy(url) {
  const u = url.includes("/thumb/") ? url.replace(/\/\d+px-([^/]+)$/, "/330px-$1") : url.replace(/\/commons\/(.\/..)\/([^/]+)$/, "/commons/thumb/$1/$2/330px-$2");
  for (let k = 0; k < 4; k++) {
    await sleep(300 + 2500 * k);
    const r = await fetch(u, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(15000) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status !== 429) return null;
  }
  return null;
}
/** Stock photos, for atmosphere. */
export async function stockPhotos(words) {
  const r = await fetch(`https://mokesh-psi.vercel.app/api/spot-image?n=12&q=${encodeURIComponent(words)}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) { console.warn(`  stock photos: ${r.status}`); return []; }
  return ((await r.json()).results || []).filter(fits);
}

// A real photo of what the story is about, from Wikipedia and Wikimedia Commons: only photos
// whose photographers allow use with credit. The credit and licence are kept with the photo.
const get = async (host, params) => {
  const u = `https://${host}/w/api.php?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...params })}`;
  const r = await fetch(u, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${host} ${r.status}`);
  return ((await r.json()).query || {}).pages || [];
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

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

const HOSTS = /^https:\/\/(upload\.wikimedia\.org|live\.staticflickr\.com|images\.unsplash\.com)\//;
/** May this photo be shown? A known host, a licence that allows it, and someone to credit. */
export function goodPhoto(p) {
  if (!p || !HOSTS.test(p.url || "") || !p.photographer || !/^https:\/\//.test(p.photographerUrl || "")) return false;
  return /^https:\/\/images\.unsplash\.com\//.test(p.url) || (ALLOWED.test(p.license || "") && /^https:\/\//.test(p.sourceUrl || "") && /^https:\/\//.test(p.licenseUrl || ""));
}

/** Many photos to choose from: Wikimedia Commons, Flickr photos with a free licence (through Openverse), and Unsplash. */
export async function searchPhotos(words) {
  const https = (u) => String(u || "").replace(/^\/\//, "https://").replace(/^http:/, "https:"), out = [];
  const tries = [
    async () => (await get("commons.wikimedia.org", { generator: "search", gsrsearch: `${words} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "24", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280" }))
      .sort((a, b) => a.index - b.index).map((f) => {
        const i = (f.imageinfo || [])[0]; if (!i || i.mime !== "image/jpeg") return null;
        const m = i.extmetadata || {}, val = (k) => plain(m[k] && m[k].value), page = https(i.descriptionurl);
        return { url: i.thumburl || i.url, thumb: i.thumburl || i.url, w: i.width, h: i.height, alt: f.title.replace(/^File:|\.\w+$/g, ""), about: val("ImageDescription").slice(0, 200), taken: val("DateTimeOriginal").slice(0, 20),
          photographer: val("Artist").slice(0, 80) || "Wikimedia Commons", photographerUrl: page, source: "Wikimedia Commons", sourceUrl: page, license: val("LicenseShortName"), licenseUrl: https(val("LicenseUrl")) || page };
      }),
    async () => {
      const r = await fetch(`https://api.openverse.org/v1/images/?${new URLSearchParams({ q: words, license: "by,by-sa,cc0,pdm", source: "flickr", page_size: "16" })}`, { headers: { "User-Agent": "ContentPhotoLookup/1.0" }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`openverse ${r.status}`);
      return (await r.json()).results.map((x) => ({ url: x.url, thumb: x.url, w: x.width, h: x.height, alt: x.title || words, about: (x.tags || []).map((t) => t.name).join(", ").slice(0, 200), taken: "",
        photographer: x.creator || "", photographerUrl: https(x.creator_url), source: "Flickr", sourceUrl: https(x.foreign_landing_url),
        license: x.license === "pdm" ? "Public domain" : x.license === "cc0" ? "CC0" : `CC ${x.license.toUpperCase()} ${x.license_version}`, licenseUrl: https(x.license_url) }));
    },
    async () => {
      const r = await fetch(`https://mokesh-psi.vercel.app/api/spot-image?n=12&q=${encodeURIComponent(words)}`, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`unsplash ${r.status}`);
      return ((await r.json()).results || []).map((x) => ({ ...x, thumb: x.url, about: "stock photo" }));
    },
  ];
  for (const t of tries) {
    try { out.push(...(await t()).filter((p) => p && goodPhoto(p) && !(p.w < 900) && !(p.w / p.h < 0.6) && !(p.w / p.h > 2.6))); }
    catch (e) { console.warn(`  ${e.message}`); }
  }
  return out;
}

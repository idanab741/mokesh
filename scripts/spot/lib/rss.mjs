// Minimal RSS / Atom fetch + parse. No external deps (matches the project's
// "raw fetch, no SDK" convention). Good enough for well-formed feeds; it is a
// scaffold — swap in `rss-parser` later if a feed misbehaves.

const UA = "SpotBot/1.0 (+content discovery; contact via site)";

function decodeEntities(s = "") {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : " "; }).replace(/&amp;/g, "&");
}

function stripTags(s = "") {
  return decodeEntities(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function tag(block, name) {
  // first <name ...>...</name>, namespace-tolerant
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? m[1] : "";
}

function atomLink(block) {
  // <link href="..."/> preferring rel="alternate"
  const links = [...block.matchAll(/<link\b([^>]*)\/?>(?:<\/link>)?/gi)].map((m) => m[1]);
  const pick =
    links.find((a) => /rel=["']alternate["']/i.test(a)) ||
    links.find((a) => !/rel=/i.test(a)) ||
    links[0] || "";
  const href = pick.match(/href=["']([^"']+)["']/i);
  return href ? href[1] : "";
}

/**
 * @returns {Promise<Array<{title:string, summary:string, link:string, date:string}>>}
 */
export async function fetchFeed(url, { timeoutMs = 15000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  let xml;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" }, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    xml = await res.text();
  } finally {
    clearTimeout(t);
  }

  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blocks = isAtom
    ? [...xml.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)].map((m) => m[0])
    : [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map((m) => m[0]);

  return blocks.map((b) => {
    const title = stripTags(tag(b, "title"));
    const summary = stripTags(tag(b, isAtom ? "summary" : "description") || tag(b, "content"));
    const link = isAtom ? atomLink(b) : stripTags(tag(b, "link"));
    const rawDate = tag(b, isAtom ? "updated" : "pubDate") || tag(b, "published") || tag(b, "dc:date");
    const d = new Date(stripTags(rawDate));
    const date = isNaN(d) ? "" : d.toISOString().slice(0, 10);
    return { title, summary, link, date };
  }).filter((i) => i.title && i.link);
}

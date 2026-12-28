// The full text of a report, as its site serves it to any reader. It is read for the FACTS
// only: the writer is told to write from scratch, and the text itself is never stored.
const UA = "SpotBot/1.0 (+content discovery; contact via site)";
const robots = new Map();

// Honours "User-agent: *" rules of the site's robots.txt.
async function allowed(url) {
  const u = new URL(url);
  if (!robots.has(u.origin)) robots.set(u.origin, (async () => {
    try {
      const r = await fetch(u.origin + "/robots.txt", { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) return [];
      const rules = []; let mine = false, inRules = true;
      for (const line of (await r.text()).split(/\r?\n/)) {
        const m = line.replace(/#.*/, "").match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i);
        if (!m) continue;
        const k = m[1].toLowerCase();
        if (k === "user-agent") { if (inRules) mine = false; inRules = false; if (m[2] === "*") mine = true; }
        else { inRules = true; if (mine && m[2]) rules.push({ ok: k === "allow", path: m[2] }); }
      }
      return rules;
    } catch { return []; }
  })());
  const path = u.pathname + u.search;
  const hit = (await robots.get(u.origin)).filter((r) => new RegExp("^" + r.path.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")).test(path))
    .sort((a, b) => b.path.length - a.path.length || b.ok - a.ok)[0];
  return !hit || hit.ok;
}

const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
  .replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => { const c = parseInt(n, x ? 16 : 10); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : " "; })
  .replace(/&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim();

/** Paragraphs of the main story in an HTML page, up to `max` characters. */
export function mainText(html, max = 7000) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript|nav|header|footer|aside|form|figure|svg)\b[\s\S]*?<\/\1>/gi, " ");
  const story = (clean.match(/<article\b[\s\S]*?<\/article>/gi) || []).sort((a, b) => b.length - a.length)[0];
  const read = (h) => (h.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || []).map(text).filter((p) => p.length > 45);
  let ps = story ? read(story) : [];
  if (ps.join("").length < 400) ps = read(clean);
  return [...new Set(ps)].join("\n").slice(0, max);
}

/** @returns {Promise<string>} "" when the site does not serve it */
export async function fullReport(url) {
  try {
    if (!(await allowed(url))) return "";
    const r = await fetch(url, { headers: { "User-Agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok || !/html/.test(r.headers.get("content-type") || "")) return "";
    const t = mainText(await r.text());
    return t.length > 300 ? t : "";
  } catch { return ""; }
}

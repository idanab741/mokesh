// Guardrails enforced in code (never trust the model to self-police).
// A draft that fails any check is rejected (skipped), never auto-trimmed —
// trimming a too-long body is exactly how you drift toward a translation.

import { LIMITS } from "../sources.mjs";
import { MAGAZINES, BLOCKS, magazineOf } from "./magazines.mjs";

// the same ids as COUNTRIES in mokesh-vercel/spot/spot.js, and Israel
const COUNTRY_IDS = ["il", "us", "uk", "jp", "kr", "fr", "it", "gr", "de", "au", "hk", "ph"];

// One name for each place, so stories about it find each other.
const SAME = { "ארצות הברית": "ארה״ב", "אמריקה": "ארה״ב", "קוריאה הדרומית": "דרום קוריאה", "אנגליה": "בריטניה", "הממלכה המאוחדת": "בריטניה", "גביע העולם": "מונדיאל", "בינה מלאכותית": "כלי AI" };
// "ארה"ב" -> "ארה״ב": the Hebrew mark, never a plain quote inside a word
const clean = (s) => String(s || "").trim().replace(/([א-ת])"(?=[א-ת])/g, "$1״").replace(/([א-ת])'/g, "$1׳");

const words = (s) => String(s).replace(/[^\p{L}\p{N}\s]/gu, "").toLowerCase().split(/\s+/).filter(Boolean);
/** The source's own wording inside a text: a run of nine words, or nearly the same title. "" when there is none. */
export function tooClose(article, item) {
  const from = words([item.title, item.summary, item.report].filter(Boolean).join(" ")), runs = new Set();
  for (let i = 0; i + 9 <= from.length; i++) runs.add(from.slice(i, i + 9).join(" "));
  for (const p of [article.sub, ...article.body]) {
    const w = words(p), at = w.findIndex((_, i) => i + 9 <= w.length && runs.has(w.slice(i, i + 9).join(" ")));
    if (at >= 0) return w.slice(at, at + 9).join(" ");
  }
  const a = words(article.title), b = new Set(words(item.title));
  return a.length > 3 && a.filter((x) => b.has(x)).length / a.length > .75 ? article.title : "";
}

const pageName = (v) => (/^[\p{L}\p{N} .,'’()&–-]{2,80}$/u.test(String(v || "")) && v !== "null" ? String(v).trim() : null);
/** Embedded YouTube films, one or several. Never at the top of a story: the lead is a photo. */
export function clipsOf(v) {
  const l = [v].flat().filter((c) => c && (c.on === "x" ? /^https:\/\/x\.com\/\w+\/status\/\d+$/ : /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/).test(c.url || "") && c.by && !/[<>]/.test(`${c.by}${c.say}`))
    .map((c) => ({ on: c.on === "x" ? "x" : "youtube", url: c.url, by: String(c.by).slice(0, 60), say: clean(c.say).slice(0, 120), after: Math.max(1, Math.round(Number(c.after)) || 1), wide: c.on !== "x" && c.wide !== false }));
  return l.length > 1 ? l : l[0] || null;
}
/** A full story in pieces (parts.flow): only the pieces the article page knows; every photo is ours and carries its credit. */
export function flowOf(v) {
  if (!v || !Array.isArray(v.flow)) return null;
  const t = (x) => clean(x).slice(0, 700), out = [];
  for (const x of v.flow) {
    if (x.p) out.push({ p: t(x.p) }); else if (x.h) out.push({ h: t(x.h) });
    else if (x.big) out.push({ big: t(x.big), unit: t(x.unit), say: t(x.say) });
    else if (Array.isArray(x.bars)) { const b = x.bars.map(([a, v, gap]) => [t(a), Number(v), !!gap]); if (b.length < 2 || b.length > 10 || !x.say || b.some(([a, v]) => !a || !(v >= 0)) || !b.some(([, v]) => v > 0)) return null; out.push({ bars: b, say: t(x.say), fix: Math.min(2, Math.max(0, Number(x.fix) || 0)) }); }
    else if (Array.isArray(x.list)) out.push({ list: x.list.map(([a, b]) => [t(a), t(b)]) });
    else if (Array.isArray(x.photos)) { const l = x.photos.filter((p) => /^(\/spot\/assets\/stories\/[\w-]+\.webp|https:\/\/images\.unsplash\.com\/\S+)$/.test(p.url || "") && p.credit).map((p) => ({ url: p.url, alt: t(p.alt), tag: t(p.tag), credit: t(p.credit) })); if (l.length === x.photos.length) out.push({ photos: l }); else return null; }
    else if (x.quote && x.by) out.push({ quote: t(x.quote), by: t(x.by) }); else if (x.clip) out.push({ clip: Number(x.clip) || 1 }); else if (x.ask) out.push({ ask: t(x.ask) }); else return null;
  }
  return /<[^>]+>/.test(JSON.stringify(out)) ? null : { flow: out };
}
/** The plain text of such a story, for the reels, search and reading time. */
export const plainOf = (parts) => parts.flow.flatMap((x) => (x.p ? [x.p] : x.list ? x.list.map(([a, b]) => `${a}: ${b}`) : []));
/** What a story must have, by the editor's example of 29.12.2026. "" when it is ready. */
export function notReady(s) {
  const say = [], f = (s.parts && s.parts.flow) || [], w = wordCount((s.body || []).join(" "));
  if (!s.strap) say.push("no coloured line"); else if (s.strap.length > 28) say.push(`coloured line ${s.strap.length} (28)`);
  if (s.title.length > 52) say.push(`headline ${s.title.length} (52)`);
  if (s.sub.length > 55) say.push(`sub ${s.sub.length} (55)`);
  if (s.reel) {                                             // a reel: plain short paragraphs, by the editor's example of 29.12.2026
    if (w < 20 || w > 110) say.push(`${w} words (20 to 110; more material is a full story)`);
    if (f.length || !(s.body || []).length || s.body.length > 5) say.push("a reel is 1 to 5 plain paragraphs");
    if ([s.title, s.sub, ...(s.body || [])].some((x) => /^\s*[-–—]/.test(x))) say.push("a line opens with a dash");
    return say.join(", ");
  }
  if (!f.length) say.push("not a full story: parts.flow is missing");
  if (w < 120) say.push(`thin: ${w} words (120 at least)`); else if (w > 340) say.push(`${w} words (340)`);
  if (f.filter((x) => x.h).length < 2) say.push("needs two headings inside");
  if (!f.some((x) => x.big || x.bars || x.quote || x.list || x.photos)) say.push("nothing to look at: a number, a quote, a list or photos");
  if ([s.title, s.sub, ...(s.body || [])].some((x) => /^\s*[-–—]/.test(x))) say.push("a line opens with a dash");
  return say.join(", ");
}
const wordCount = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

/**
 * @param {any} obj   parsed model output
 * @param {{source:string, url:string, topic:string, lang?:string, date?:string}} src
 * @returns {{ ok: true, article: object } | { ok: false, reason: string }}
 */
export function validateDraft(obj, src) {
  if (!obj || typeof obj !== "object") return { ok: false, reason: "not-an-object" };
  if (obj.skip) return { ok: false, reason: `model-skip: ${obj.reason || "thin"}` };

  const title = clean(obj.title);
  const sub = clean(obj.sub);
  const q = String(obj.q || "").trim();
  const parts = flowOf(obj.parts);
  if (obj.parts && !parts) return { ok: false, reason: "parts: a piece the page does not know, or a photo without credit" };
  const body = parts ? plainOf(parts) : Array.isArray(obj.body) ? obj.body.map(clean).filter(Boolean) : [];

  if (!title || !sub || body.length === 0) return { ok: false, reason: "missing-fields" };
  if (title.length > LIMITS.MAX_TITLE_CHARS) return { ok: false, reason: "title-too-long" };

  const bodyWords = wordCount(body.join(" "));
  if (bodyWords > LIMITS.MAX_BODY_WORDS) return { ok: false, reason: `body-too-long(${bodyWords}w)` };

  // Topic must be from the fixed set; fall back to the source's topic.
  let topic = LIMITS.TOPICS.includes(obj.topic) ? obj.topic : src.topic;

  // The magazine and its blocks: only ids that exist, and only blocks of the chosen magazine.
  const mag = Object.hasOwn(MAGAZINES, obj.mag) ? obj.mag : magazineOf(topic);
  if (mag === "now") topic = "news";
  else if (topic === "news") topic = MAGAZINES[mag].topics[0] || (src.topic === "news" ? "trends" : src.topic);
  const list = (v) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : []);
  const blocks = [...new Set(list(obj.blocks))].filter((id) => BLOCKS.some((b) => b.id === id && b.mag === mag && !b.need && !b.mine)).slice(0, 3);
  const ents = [...new Set(list(obj.ents).map(clean).map((e) => SAME[e] || e))].filter((e) => e.length <= 30 && !/[<>{}"\\]/.test(e)).slice(0, 5);
  const kind = ["news", "analysis", "guide", "review"].includes(obj.kind) ? obj.kind : "news";
  const rank = Math.min(5, Math.max(1, Math.round(Number(obj.rank)) || 3));
  if (rank === 1) return { ok: false, reason: "marginal" };
  if (rank === 2 && obj.country !== "il") return { ok: false, reason: "not relevant to readers in Israel" };
  const story = String(obj.story || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60) || null;

  // Source + link-out are MANDATORY and come from us, not the model — this is
  // the thing that keeps the item legal, so we never let the model supply it.
  if (!src.source || !/^https?:\/\//.test(src.url || "")) return { ok: false, reason: "no-source-link" };

  // Image query must be plain latin (the /spot/api/image route rejects anything else).
  const qClean = /^[\p{L}\p{N} '-]+$/u.test(q) && q.length <= 80 ? q : "";

  // Reject stray markup / HTML that would render as text.
  const all = [title, sub, obj.strap || "", ...body].join(" ");
  if (/<[^>]+>/.test(all)) return { ok: false, reason: "contains-markup" };

  return {
    ok: true,
    article: {
      id: obj.id, // filled in by the caller with a unique slug
      topic,
      source: src.source,
      url: src.url,
      date: src.date || new Date().toISOString().slice(0, 10),
      q: qClean || title,
      title, sub, body,
      facts: [],                                            // the mark that the full report was looked for 
      country: COUNTRY_IDS.includes(obj.country) ? obj.country : null,
      mag, blocks, ents, kind, rank, story,
      photo_of: pageName(obj.photo_of),
      photo2_of: pageName(obj.photo2_of) !== pageName(obj.photo_of) ? pageName(obj.photo2_of) : null,
      strap: clean(obj.strap) || null, clip: clipsOf(obj.clip), parts,
      ...(src.lang ? { lang: src.lang } : {}),
    },
  };
}

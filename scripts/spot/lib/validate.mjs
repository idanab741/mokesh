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
/** True when a text repeats the source's own wording: nine words in a row, or nearly the same title. */
export function tooClose(article, item) {
  const from = words([item.title, item.summary, item.report].filter(Boolean).join(" ")), runs = new Set();
  for (let i = 0; i + 9 <= from.length; i++) runs.add(from.slice(i, i + 9).join(" "));
  const copied = [article.sub, ...article.body].some((p) => { const w = words(p); return w.some((_, i) => i + 9 <= w.length && runs.has(w.slice(i, i + 9).join(" "))); });
  const a = words(article.title), b = new Set(words(item.title));
  return copied || (a.length > 3 && a.filter((x) => b.has(x)).length / a.length > .75);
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
  const body = Array.isArray(obj.body) ? obj.body.map(clean).filter(Boolean) : [];

  if (!title || !sub || body.length === 0) return { ok: false, reason: "missing-fields" };
  if (title.length > LIMITS.MAX_TITLE_CHARS) return { ok: false, reason: "title-too-long" };

  // Key details: short label and short value; a list of fewer than three says too little to show.
  const pairs = (Array.isArray(obj.facts) ? obj.facts : []).map((f) => ({ k: clean(f && f.k), v: clean(f && f.v) }))
    .filter((f) => f.k && f.v && f.k.length <= 28 && f.v.length <= 60).slice(0, 6);
  const facts = pairs.length >= 3 ? pairs : [];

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
  const all = [title, sub, ...body, ...facts.flatMap((f) => [f.k, f.v])].join(" ");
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
      title, sub, body, facts,
      country: COUNTRY_IDS.includes(obj.country) ? obj.country : null,
      mag, blocks, ents, kind, rank, story,
      photo_of: /^[\p{L}\p{N} .,'’()&–-]{2,80}$/u.test(String(obj.photo_of || "")) ? String(obj.photo_of).trim() : null,
      ...(src.lang ? { lang: src.lang } : {}),
    },
  };
}

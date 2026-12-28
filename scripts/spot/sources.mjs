// SPOT — source allowlist for the content engine.
//
// LEGAL MODEL (do not break this): the engine never copies or translates an
// article. It reads a *feed item* (headline + short blurb that the outlet
// publishes specifically for syndication), extracts the FACTS, and SPOT writes
// an original short Hebrew item that CREDITS and LINKS OUT to the source.
// Facts are not copyrightable; the source's own sentences are. We only ever
// touch the facts.
//
// Rules for adding a source here:
//   1. Use the outlet's official RSS/Atom feed (published for syndication).
//   2. Prefer feeds whose items are facts/announcements, not creative essays.
//   3. Keep `source` = the human-readable outlet name shown to readers.
//   4. These URLs are a STARTER list — verify each one loads before relying on
//      it (feeds move). Comment out any that 404.
//
// topic ids must match public/spot/data.js -> SPOT.topics: travel food life trends ai

/** @typedef {{ source: string, url: string, topic: string, lang?: string }} Source */

/** @type {Source[]} */
export const SOURCES = [
  // --- travel ---
  { source: "CNN Travel",        url: "http://rss.cnn.com/rss/edition_travel.rss",              topic: "travel", lang: "אנגלית" },
  { source: "Euronews Travel",   url: "https://www.euronews.com/travel/rss",                    topic: "travel", lang: "אנגלית" },
  { source: "Lonely Planet",     url: "https://www.lonelyplanet.com/news/feed/atom/",           topic: "travel", lang: "אנגלית" },

  // --- food ---
  { source: "Eater",             url: "https://www.eater.com/rss/index.xml",                    topic: "food",   lang: "אנגלית" },
  { source: "Food & Wine",       url: "https://www.foodandwine.com/feeds/all.rss",              topic: "food",   lang: "אנגלית" },

  // --- life (lifestyle / design) ---
  { source: "Dezeen",            url: "https://www.dezeen.com/feed/",                           topic: "life",   lang: "אנגלית" },
  { source: "The Guardian Life", url: "https://www.theguardian.com/lifeandstyle/rss",           topic: "life",   lang: "אנגלית" },

  // --- trends (fashion / culture) ---
  { source: "Fashionista",       url: "https://fashionista.com/.rss/full/",                     topic: "trends", lang: "אנגלית" },
  { source: "The Verge Culture", url: "https://www.theverge.com/culture/rss/index.xml",         topic: "trends", lang: "אנגלית" },

  // --- ai ---
  { source: "The Verge AI",      url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", topic: "ai", lang: "אנגלית" },
  { source: "Ars Technica AI",   url: "https://arstechnica.com/ai/feed/",                        topic: "ai",     lang: "אנגלית" },
];

// Guardrail knobs the pipeline enforces (see lib/generate.mjs + lib/validate.mjs).
export const LIMITS = {
  MAX_BODY_WORDS: 130,   // hard cap; longer drafts are rejected, not trimmed
  MAX_TITLE_CHARS: 70,
  MAX_PER_TOPIC_PER_RUN: 4,
  TOPICS: ["travel", "food", "life", "trends", "ai"],
};

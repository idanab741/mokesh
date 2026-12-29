#!/usr/bin/env node
// The radar: what people around the world share, vote for and look up right now. Not what the news published.
// Only open, documented feeds; no keys. Runs on GitHub and prints one SIGNAL line for each find.
const UA = { "User-Agent": "ContentRadar/1.0" };
const day = (n) => new Date(Date.now() - n * 864e5);
const get = async (u) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
const json = async (u) => (await get(u)).json(), text = async (u) => (await get(u)).text();
const un = (s) => String(s || "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const tag = (x, t) => un((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1]);

const S = {};
// what people look up
for (const geo of ["US", "GB", "JP", "KR", "FR", "DE", "IT", "ES", "BR", "MX", "IN", "AU", "IL"]) S[`search ${geo}`] = async () =>
  (await text(`https://trends.google.com/trending/rss?geo=${geo}`)).split("<item>").slice(1).map((x) => ({ t: tag(x, "title"), n: parseInt(tag(x, "ht:approx_traffic").replace(/\D/g, "")) || 0, u: tag(x, "ht:news_item_url"), more: tag(x, "ht:news_item_title") }));
for (const l of ["en", "ja", "es", "fr", "de", "it", "pt", "ko"]) S[`reading ${l}`] = async () => {
  const [y, m, d] = day(0).toISOString().slice(0, 10).split("-");
  return ((await json(`https://${l}.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`)).mostread || { articles: [] }).articles.slice(0, 25).map((a) => ({ t: a.titles.normalized, n: a.views, u: a.content_urls.desktop.page, more: a.description || "", rise: a.view_history && a.view_history.length > 1 ? +(a.views / Math.max(1, a.view_history[0].views)).toFixed(1) : null }));
};
// what people share and vote for
S["sharing mastodon"] = async () => (await json("https://mastodon.social/api/v1/trends/links?limit=20")).map((a) => ({ t: a.title, n: +a.history[0].accounts + +a.history[1].accounts, u: a.url, more: a.description }));
S["talking bluesky"] = async () => (await json("https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit=25")).trends.map((a) => ({ t: a.displayName, n: a.postCount, u: "https://bsky.app" + a.link, more: a.category || "" }));
S["voting lemmy"] = async () => (await json("https://lemmy.world/api/v3/post/list?type_=All&sort=TopDay&limit=50")).posts.filter((p) => !p.post.nsfw).map((p) => ({ t: p.post.name, n: p.counts.score, u: p.post.url || p.post.ap_id, more: p.community.name }));
S["voting hackernews"] = async () => (await json(`https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=40&numericFilters=points%3E150,created_at_i%3E${Math.floor(day(3) / 1000)}`)).hits.map((h) => ({ t: h.title, n: h.points, u: h.url, more: `${h.num_comments} comments` }));
// people whose job is to find good things, in their own languages
const FINDERS = { "SoraNews24 (Japan)": "https://soranews24.com/feed/", "Gigazine (Japan)": "https://gigazine.net/news/rss_2.0/", "Netorabo (Japan)": "https://rss.itmedia.co.jp/rss/2.0/netlab.xml", "Spoon & Tamago (Japan)": "https://www.spoon-tamago.com/feed/", "Koreaboo (Korea)": "https://www.koreaboo.com/feed/", "Sixth Tone (China)": "https://www.sixthtone.com/rss",
  "What's on Weibo (China)": "https://www.whatsonweibo.com/feed/", "Konbini (France)": "https://www.konbini.com/feed/", "Il Post (Italy)": "https://www.ilpost.it/feed/", "Verne (Spain)": "https://feeds.elpais.com/mrss-s/pages/ep/site/verne.elpais.com/portada", "Magnet (Spain)": "https://www.xataka.com/feedburner.xml", "G1 (Brazil)": "https://g1.globo.com/rss/g1/planeta-bizarro/",
  "Rest of World": "https://restofworld.org/feed/latest/", "Colossal": "https://www.thisiscolossal.com/feed/", "Kottke": "https://feeds.kottke.org/main", "Atlas Obscura": "https://www.atlasobscura.com/feeds/latest", "My Modern Met": "https://mymodernmet.com/feed/", "Neatorama": "https://www.neatorama.com/feed", "Laughing Squid": "https://laughingsquid.com/feed/", "Know Your Meme": "https://knowyourmeme.com/newsfeed.rss",
  "Dazed": "https://www.dazeddigital.com/rss", "It's Nice That": "https://www.itsnicethat.com/rss", "designboom": "https://www.designboom.com/feed/", "Yanko Design": "https://www.yankodesign.com/feed/", "Eater": "https://www.eater.com/rss/index.xml", "Bored Panda": "https://www.boredpanda.com/feed/", "Upworthy": "https://www.upworthy.com/feeds/feed.rss", "Good News Network": "https://www.goodnewsnetwork.org/feed/", "The Pudding": "https://pudding.cool/feed/index.xml", "Open Culture": "https://www.openculture.com/feed" };
for (const [k, u] of Object.entries(FINDERS)) S[`finder ${k}`] = async () => {
  const x = await text(u), items = x.split(/<item[\s>]|<entry[\s>]/).slice(1, 13);
  return items.map((i) => ({ t: tag(i, "title"), u: tag(i, "link") || (i.match(/<link[^>]*href="([^"]+)"/) || [])[1], more: (tag(i, "description") || tag(i, "summary")).slice(0, 180), when: tag(i, "pubDate") || tag(i, "published") || tag(i, "dc:date") }))
    .filter((i) => !i.when || new Date(i.when) > day(6));
};

await Promise.all(Object.entries(S).map(async ([from, f]) => {
  try { const list = (await f()).filter((x) => x.t); console.log(`radar ${from}: ${list.length}`); for (const x of list) console.log("SIGNAL " + JSON.stringify({ from, ...x, more: String(x.more || "").slice(0, 180) })); }
  catch (e) { console.log(`radar FAIL ${from}: ${e.message}`); }
}));

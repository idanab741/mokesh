// SPOT — source allowlist for the content engine.
//
// LEGAL MODEL (do not break this): the engine never copies or translates an
// article. It reads a *feed item* (headline + short blurb the outlet publishes
// for syndication), extracts the FACTS, and SPOT writes an original short Hebrew
// item that CREDITS and LINKS OUT to the source. Facts are not copyrightable;
// the source's own sentences are. We only ever touch the facts.
//
// Rules for adding a source:
//   1. Use the outlet's official RSS/Atom feed (published for syndication).
//   2. Prefer feeds whose items are facts/announcements, not creative essays.
//   3. `source` = the human-readable outlet name shown to readers.
//   4. Feeds move — a feed that fails to load is skipped automatically at run
//      time (wire.mjs logs "feed FAIL"), it does not stop the run. Comment out
//      any that stay broken.
//
// topic ids must match the set in lib/validate (LIMITS.TOPICS), the DB check
// constraint, and the labels in mokesh-vercel/api/spot-data.js.

// `lane` gives a source its own turn in the writing queue, apart from the rest of its topic,
// so a magazine with few sources (music, celebrities, shopping, fashion) is not crowded out.
/** @typedef {{ source: string, url: string, topic: string, lane?: string, il?: boolean, lang?: string }} Source */

/** @type {Source[]} */
export const SOURCES = [
  // --- travel ---
  { source: "CNN Travel",        url: "http://rss.cnn.com/rss/edition_travel.rss",              topic: "travel", lang: "אנגלית" },
  { source: "Lonely Planet",     url: "https://www.lonelyplanet.com/news/feed/atom/",           topic: "travel", lang: "אנגלית" },
  { source: "Euronews Travel",   url: "https://www.euronews.com/travel/rss",                    topic: "travel", lang: "אנגלית" },
  { source: "Travel + Leisure",  url: "https://www.travelandleisure.com/feeds/all.rss",         topic: "travel", lang: "אנגלית" },
  { source: "The Points Guy",    url: "https://thepointsguy.com/feed/",                         topic: "travel", lang: "אנגלית" },
  { source: "Skift",             url: "https://skift.com/feed/",                                topic: "travel", lang: "אנגלית" },
  { source: "AFAR",              url: "https://www.afar.com/rss",                               topic: "travel", lang: "אנגלית" },

  // --- food ---
  { source: "Eater",             url: "https://www.eater.com/rss/index.xml",                    topic: "food",   lang: "אנגלית" },
  { source: "Food & Wine",       url: "https://www.foodandwine.com/feeds/all.rss",              topic: "food",   lang: "אנגלית" },
  { source: "Bon Appétit",       url: "https://www.bonappetit.com/feed/rss",                    topic: "food",   lang: "אנגלית" },
  { source: "Serious Eats",      url: "https://www.seriouseats.com/atom.xml",                   topic: "food",   lang: "אנגלית" },
  { source: "The Takeout",       url: "https://thetakeout.com/rss",                             topic: "food",   lang: "אנגלית" },
  { source: "Tasting Table",     url: "https://www.tastingtable.com/feed",                      topic: "food",   lang: "אנגלית" },

  // --- tech (technology / gadgets) ---
  { source: "The Verge",         url: "https://www.theverge.com/rss/index.xml",                 topic: "tech",   lang: "אנגלית" },
  { source: "Ars Technica",      url: "https://arstechnica.com/feed/",                          topic: "tech",   lang: "אנגלית" },
  { source: "Engadget",          url: "https://www.engadget.com/rss.xml",                       topic: "tech",   lang: "אנגלית" },
  { source: "TechCrunch",        url: "https://techcrunch.com/feed/",                           topic: "tech",   lang: "אנגלית" },
  { source: "WIRED",             url: "https://www.wired.com/feed/rss",                         topic: "tech",   lang: "אנגלית" },
  { source: "The Register",      url: "https://www.theregister.com/headlines.atom",             topic: "tech",   lang: "אנגלית" },
  { source: "Gizmodo",           url: "https://gizmodo.com/rss",                                topic: "tech",   lang: "אנגלית" },

  // --- ai ---
  { source: "The Verge AI",      url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", topic: "ai", lang: "אנגלית" },
  { source: "Ars Technica AI",   url: "https://arstechnica.com/ai/feed/",                        topic: "ai",    lang: "אנגלית" },
  { source: "VentureBeat AI",    url: "https://venturebeat.com/category/ai/feed/",               topic: "ai",    lang: "אנגלית" },
  { source: "TechCrunch AI",     url: "https://techcrunch.com/category/artificial-intelligence/feed/", topic: "ai", lang: "אנגלית" },
  { source: "MIT Tech Review AI", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", topic: "ai", lang: "אנגלית" },

  // --- cars ---
  { source: "Car and Driver",    url: "https://www.caranddriver.com/rss/all.xml/",              topic: "cars",   lang: "אנגלית" },
  { source: "MotorTrend",        url: "https://www.motortrend.com/feed/",                       topic: "cars",   lang: "אנגלית" },
  { source: "Autoblog",          url: "https://www.autoblog.com/rss.xml",                       topic: "cars",   lang: "אנגלית" },
  { source: "The Drive",         url: "https://www.thedrive.com/feed",                          topic: "cars",   lang: "אנגלית" },
  { source: "Electrek",          url: "https://electrek.co/feed/",                              topic: "cars",   lang: "אנגלית" },
  { source: "InsideEVs",         url: "https://insideevs.com/rss/articles/all/",                topic: "cars",   lang: "אנגלית" },
  { source: "Motor1",            url: "https://www.motor1.com/rss/articles/all/",               topic: "cars",   lang: "אנגלית" },

  // --- life (lifestyle / design / home) ---
  { source: "Dezeen",            url: "https://www.dezeen.com/feed/",                           topic: "life",   lang: "אנגלית" },
  { source: "The Guardian Life", url: "https://www.theguardian.com/lifeandstyle/rss",           topic: "life",   lang: "אנגלית" },
  { source: "Apartment Therapy", url: "https://www.apartmenttherapy.com/main.rss",              topic: "life",   lang: "אנגלית" },
  { source: "Design Milk",       url: "https://design-milk.com/feed/",                          topic: "life",   lang: "אנגלית" },

  // --- trends (fashion / culture / internet) ---
  { source: "Fashionista",       url: "https://fashionista.com/.rss/full/",                     topic: "trends", lane: "fashion", lang: "אנגלית" },
  { source: "The Verge Culture", url: "https://www.theverge.com/culture/rss/index.xml",         topic: "trends", lang: "אנגלית" },
  { source: "Hypebeast",         url: "https://hypebeast.com/feed",                             topic: "trends", lane: "fashion", lang: "אנגלית" },
  { source: "Highsnobiety",      url: "https://www.highsnobiety.com/feed/",                     topic: "trends", lane: "fashion", lang: "אנגלית" },
  { source: "Refinery29",        url: "https://www.refinery29.com/en-us/rss.xml",               topic: "trends", lane: "fashion", lang: "אנגלית" },

  // --- entertainment (film / tv / music) ---
  { source: "Variety",           url: "https://variety.com/feed/",                              topic: "entertainment", lang: "אנגלית" },
  { source: "The Hollywood Reporter", url: "https://www.hollywoodreporter.com/feed/",           topic: "entertainment", lang: "אנגלית" },
  { source: "Rolling Stone",     url: "https://www.rollingstone.com/feed/",                     topic: "entertainment", lane: "music", lang: "אנגלית" },
  { source: "Deadline",          url: "https://deadline.com/feed/",                             topic: "entertainment", lang: "אנגלית" },
  { source: "Pitchfork",         url: "https://pitchfork.com/rss/news/",                        topic: "entertainment", lane: "music", lang: "אנגלית" },

  // --- sport ---
  { source: "ESPN",              url: "https://www.espn.com/espn/rss/news",                     topic: "sport",  lang: "אנגלית" },
  { source: "BBC Sport",         url: "https://feeds.bbci.co.uk/sport/rss.xml",                 topic: "sport",  lang: "אנגלית" },
  { source: "Sky Sports",        url: "https://www.skysports.com/rss/12040",                    topic: "sport",  lang: "אנגלית" },
  { source: "The Guardian Sport", url: "https://www.theguardian.com/sport/rss",                 topic: "sport",  lang: "אנגלית" },

  // --- science ---
  { source: "ScienceDaily",      url: "https://www.sciencedaily.com/rss/all.xml",               topic: "science", lang: "אנגלית" },
  { source: "Phys.org",          url: "https://phys.org/rss-feed/",                             topic: "science", lang: "אנגלית" },
  { source: "New Scientist",     url: "https://www.newscientist.com/feed/home/",                topic: "science", lang: "אנגלית" },
  { source: "Live Science",      url: "https://www.livescience.com/feeds/all",                  topic: "science", lang: "אנגלית" },
  { source: "Space.com",         url: "https://www.space.com/feeds/all",                        topic: "science", lang: "אנגלית" },

  // --- health ---
  { source: "The Guardian Health", url: "https://www.theguardian.com/society/health/rss",       topic: "health", lang: "אנגלית" },
  { source: "Harvard Health",    url: "https://www.health.harvard.edu/blog/feed",               topic: "health", lang: "אנגלית" },
  { source: "Medical News Today", url: "https://www.medicalnewstoday.com/rss",                  topic: "health", lang: "אנגלית" },
  { source: "ScienceDaily Health", url: "https://www.sciencedaily.com/rss/health_medicine.xml", topic: "health", lang: "אנגלית" },

  // --- money (business / finance / consumer) ---
  { source: "CNBC",              url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",  topic: "money",  lang: "אנגלית" },
  { source: "BBC Business",      url: "https://feeds.bbci.co.uk/news/business/rss.xml",         topic: "money",  lang: "אנגלית" },
  { source: "MarketWatch",       url: "https://feeds.marketwatch.com/marketwatch/topstories/",  topic: "money",  lang: "אנגלית" },
  { source: "The Guardian Business", url: "https://www.theguardian.com/uk/business/rss",        topic: "money",  lang: "אנגלית" },

  // --- odd (bizarre / offbeat) ---
  { source: "Oddity Central",    url: "https://www.odditycentral.com/feed",                     topic: "odd",    lang: "אנגלית" },
  { source: "UPI Odd News",      url: "https://www.upi.com/Odd_News/rss/",                      topic: "odd",    lang: "אנגלית" },
  { source: "Boing Boing",       url: "https://boingboing.net/feed",                            topic: "odd",    lang: "אנגלית" },
  { source: "Mental Floss",      url: "https://www.mentalfloss.com/rss.xml",                    topic: "odd",    lang: "אנגלית" },
  { source: "Neatorama",         url: "https://www.neatorama.com/feed/",                        topic: "odd",    lang: "אנגלית" },
  { source: "Atlas Obscura",     url: "https://www.atlasobscura.com/feeds/latest",              topic: "odd",    lang: "אנגלית" },

  // --- music, celebrities, shopping ---
  { source: "Billboard",         url: "https://www.billboard.com/feed/",                        topic: "entertainment", lane: "music", lang: "אנגלית" },
  { source: "NME",               url: "https://www.nme.com/feed",                               topic: "entertainment", lane: "music", lang: "אנגלית" },
  { source: "Page Six",          url: "https://pagesix.com/feed/",                              topic: "entertainment", lane: "celebs", lang: "אנגלית" },
  { source: "The Guardian Money", url: "https://www.theguardian.com/uk/money/rss",              topic: "money", lane: "shopping", lang: "אנגלית" },

  // --- life in particular countries (feeds "העולם עכשיו") ---
  { source: "SoraNews24",        url: "https://soranews24.com/feed/",                           topic: "odd", lang: "אנגלית" },
  { source: "Soompi",            url: "https://www.soompi.com/feed",                            topic: "entertainment", lane: "celebs", lang: "אנגלית" },
  { source: "The Local France",  url: "https://feeds.thelocal.com/rss/fr",                      topic: "life", lang: "אנגלית" },
  { source: "The Local Germany", url: "https://feeds.thelocal.com/rss/de",                      topic: "life", lang: "אנגלית" },
  { source: "The Local Italy",   url: "https://feeds.thelocal.com/rss/it",                      topic: "life", lang: "אנגלית" },

  // --- Israel: half of what the newsroom publishes. Outlets that refuse automated readers are left out. ---
  { source: "ynet", url: "https://www.ynet.co.il/Integration/StoryRss2.xml", topic: "news", lane: "il-news-1", il: true, lang: "עברית" },
  { source: "ישראל היום", url: "https://www.israelhayom.co.il/rss.xml", topic: "news", lane: "il-news-1", il: true, lang: "עברית" },
  { source: "סרוגים", url: "https://www.srugim.co.il/feed", topic: "news", lane: "il-news-1", il: true, lang: "עברית" },
  { source: "וואלה", url: "https://rss.walla.co.il/feed/1", topic: "news", lane: "il-news-2", il: true, lang: "עברית" },
  { source: "מעריב", url: "https://www.maariv.co.il/rss/rsschadashot", topic: "news", lane: "il-news-2", il: true, lang: "עברית" },
  { source: "mako", url: "https://rcs.mako.co.il/rss/news-israel.xml", topic: "news", lane: "il-news-3", il: true, lang: "עברית" },
  { source: "The Jerusalem Post", url: "https://www.jpost.com/rss/rssfeedsfrontpage.aspx", topic: "news", lane: "il-news-3", il: true, lang: "אנגלית" },
  { source: "גלובס", url: "https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=2", topic: "money", lane: "il-money", il: true, lang: "עברית" },
  { source: "ynet כלכלה", url: "https://www.ynet.co.il/Integration/StoryRss6.xml", topic: "money", lane: "il-money", il: true, lang: "עברית" },
  { source: "מעריב עסקים", url: "https://www.maariv.co.il/Rss/RssFeedsAsakim", topic: "money", lane: "il-money", il: true, lang: "עברית" },
  { source: "גלובס צרכנות", url: "https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=821", topic: "money", lane: "il-deal", il: true, lang: "עברית" },
  { source: "ice", url: "https://www.ice.co.il/rss", topic: "money", lane: "il-deal", il: true, lang: "עברית" },
  { source: "גיקטיים", url: "https://www.geektime.co.il/feed/", topic: "tech", lane: "il-tech", il: true, lang: "עברית" },
  { source: "ynet דיגיטל", url: "https://www.ynet.co.il/Integration/StoryRss544.xml", topic: "tech", lane: "il-tech", il: true, lang: "עברית" },
  { source: "גלובס טכנולוגיה", url: "https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=594", topic: "tech", lane: "il-tech", il: true, lang: "עברית" },
  { source: "ynet ספורט", url: "https://www.ynet.co.il/Integration/StoryRss3.xml", topic: "sport", lane: "il-sport", il: true, lang: "עברית" },
  { source: "וואלה ספורט", url: "https://rss.walla.co.il/feed/3", topic: "sport", lane: "il-sport", il: true, lang: "עברית" },
  { source: "ynet תרבות", url: "https://www.ynet.co.il/Integration/StoryRss538.xml", topic: "entertainment", lane: "il-culture", il: true, lang: "עברית" },
  { source: "מעריב תרבות", url: "https://www.maariv.co.il/Rss/RssFeedsTarbot", topic: "entertainment", lane: "il-culture", il: true, lang: "עברית" },
  { source: "וואלה תרבות", url: "https://rss.walla.co.il/feed/4", topic: "entertainment", lane: "il-culture", il: true, lang: "עברית" },
  { source: "ynet אוכל", url: "https://www.ynet.co.il/Integration/StoryRss975.xml", topic: "food", lane: "il-food", il: true, lang: "עברית" },
  { source: "ynet חופש", url: "https://www.ynet.co.il/Integration/StoryRss598.xml", topic: "travel", lane: "il-travel", il: true, lang: "עברית" },
  { source: "IAS", url: "https://www.ias.co.il/feed/", topic: "travel", lane: "il-travel", il: true, lang: "עברית" },
  { source: "ynet רכב", url: "https://www.ynet.co.il/Integration/StoryRss550.xml", topic: "cars", lane: "il-cars", il: true, lang: "עברית" },
  { source: "TheCar", url: "https://thecar.co.il/feed/", topic: "cars", lane: "il-cars", il: true, lang: "עברית" },
  { source: "ynet בריאות", url: "https://www.ynet.co.il/Integration/StoryRss1208.xml", topic: "health", lane: "il-health", il: true, lang: "עברית" },
  { source: "הידען", url: "https://www.hayadan.org.il/feed", topic: "science", lane: "il-science", il: true, lang: "עברית" },

  // --- world news ---
  { source: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", topic: "news", lane: "world", lang: "אנגלית" },
  { source: "BBC Middle East", url: "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml", topic: "news", lane: "world", lang: "אנגלית" },
  { source: "The Guardian World", url: "https://www.theguardian.com/world/rss", topic: "news", lane: "world", lang: "אנגלית" },
  { source: "France 24", url: "https://www.france24.com/en/rss", topic: "news", lane: "world", lang: "אנגלית" },
  { source: "Sky News", url: "https://feeds.skynews.com/feeds/rss/world.xml", topic: "news", lane: "world", lang: "אנגלית" },
];

// Guardrail knobs the pipeline enforces (see lib/validate.mjs).
export const LIMITS = {
  MAX_BODY_WORDS: 360,   // hard cap; longer drafts are rejected, not trimmed
  MAX_TITLE_CHARS: 70,
  MAX_PER_TOPIC_PER_RUN: 4,
  MAX_PER_RUN: 20,       // an hourly run; every story needs a photo, and the photo service allows about 24 an hour
  RUN_MINUTES: 10,       // the job is cut at 20 minutes, and publishing needs its share
  MAX_AGE_DAYS: 4,
  TOPICS: ["news", "travel", "food", "tech", "ai", "cars", "life", "trends", "entertainment", "sport", "science", "health", "money", "odd"],
};

// Walla's feeds mix its sites: feed 3 is called sport, and carries careers and money too. The address says which site it really is.
const WALLA = { sports: ["וואלה ספורט", "sport"], career: ["וואלה קריירה", "money"], finance: ["וואלה כסף", "money"], www: ["וואלה"] };
export function whose(url, s) {
  const site = (String(url).match(/^https?:\/\/([a-z]+)\.walla\.co\.il\//) || [])[1];
  if (!site) return { source: s.source, topic: s.topic };
  const [source, topic] = WALLA[site] || ["וואלה"];
  return { source, topic: topic || s.topic };
}

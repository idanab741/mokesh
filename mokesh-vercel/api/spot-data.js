// SPOT content feed — served live from Supabase, so a new article appears without a rebuild.
// GET /api/spot-data -> { topics, hero, flash, articles }
// Reads are public: RLS on spot_articles allows anon SELECT of rows where status='published'.
// The Supabase URL and the publishable key below are public by design (client-grade, RLS-guarded).

const SUPABASE_URL = process.env.SPOT_SUPABASE_URL || 'https://tbnhqvabnzuxaxtrlmkg.supabase.co';
const SUPABASE_KEY = process.env.SPOT_SUPABASE_ANON_KEY || 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj';

const TOPICS = [
  { id: 'travel',        label: 'תיירות' },
  { id: 'food',          label: 'אוכל' },
  { id: 'tech',          label: 'טכנולוגיה' },
  { id: 'ai',            label: 'AI' },
  { id: 'cars',          label: 'רכבים' },
  { id: 'life',          label: 'לייפסטייל' },
  { id: 'trends',        label: 'טרנדים' },
  { id: 'entertainment', label: 'בידור' },
  { id: 'sport',         label: 'ספורט' },
  { id: 'science',       label: 'מדע' },
  { id: 'health',        label: 'בריאות' },
  { id: 'money',         label: 'כסף' },
  { id: 'odd',           label: 'ביזאר' },
];
const LABEL = Object.fromEntries(TOPICS.map(t => [t.id, t.label]));

export default async function handler(req, res) {
  const select = 'id,topic,source,url,date,q,title,sub,body,why,lang,country,pick,created_at,photo';
  const url = `${SUPABASE_URL}/rest/v1/spot_articles` +
    `?select=${select}&status=eq.published&order=date.desc.nullslast,created_at.desc`;

  let rows;
  try {
    const r = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        accept: 'application/json',
      },
    });
    if (!r.ok) {
      res.setHeader('Cache-Control', 'public, s-maxage=30');
      return res.status(502).json({ error: `supabase ${r.status}` });
    }
    rows = await r.json();
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=30');
    return res.status(502).json({ error: 'supabase unreachable' });
  }

  const articles = Array.isArray(rows) ? rows : [];
  const hero = articles.length ? articles[0].id : null;
  // newest few headlines as the ticker: [topic label, title, id]
  const flash = articles.slice(0, 7).map(a => [LABEL[a.topic] || '', a.title, a.id]);

  // The CDN serves a cached copy for 60s, then refreshes in the background — a new
  // article is live within about a minute, with no rebuild and no DB hit per visitor.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(200).json({ topics: TOPICS, hero, flash, articles });
}

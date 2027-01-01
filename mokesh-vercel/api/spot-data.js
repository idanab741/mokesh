// SPOT content feed — served live from Supabase, so a new article appears without a rebuild.
// GET /api/spot-data            the home page   -> { topics, hero, flash, articles }
//     ?mag=go | ?id=x | ?ids=x,y | ?about=subject | ?find=words   -> the same shape, for part of the archive
// Reads are public: RLS on spot_articles allows anon SELECT of rows where status='published'.
// The Supabase URL and the publishable key below are public by design (client-grade, RLS-guarded).

const SUPABASE_URL = process.env.SPOT_SUPABASE_URL || 'https://tbnhqvabnzuxaxtrlmkg.supabase.co';
const SUPABASE_KEY = process.env.SPOT_SUPABASE_ANON_KEY || 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj';

const TOPICS = [
  { id: 'news',          label: 'חדשות' },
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

const SELECT = 'id,topic,source,url,date,q,title,sub,body,why,lang,country,pick,created_at,photo,mag,blocks,ents,kind,rank,story,photo2,strap,clip,parts';
const NEWEST = 'order=date.desc.nullslast,created_at.desc';

export async function table(name, query) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${name}?${query}`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, accept: 'application/json' } });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
  return r.json();
}
// The site's own address. A new domain is changed here, in spot/*.html and in robots.txt.
export const SITE = 'https://mokesh-psi.vercel.app';
export const stories = q => table('spot_articles', `select=${SELECT}&status=eq.published&${q}`);
// how many viewed each story; without the numbers the stories still load
async function withViews(rows) {
  if (!rows.length) return rows;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/spot_views_of`, { method: 'POST', signal: AbortSignal.timeout(1500),
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_articles: rows.map(a => a.id) }) });
    if (!r.ok) return rows;
    const n = Object.fromEntries((await r.json()).map(x => [x.article, x.n]));
    return rows.map(a => n[a.id] ? { ...a, views: n[a.id] } : a);
  } catch (e) { return rows; }
}
// a value inside a PostgREST list: quoted, without the characters that could end the quotes
const quoted = v => encodeURIComponent('"' + String(v).replace(/["\\{}]/g, '') + '"');
const unique = lists => [...new Map(lists.flat().map(a => [a.id, a])).values()];

// Which part of the archive is asked for. Each page loads only what it shows.
async function pick(query) {
  const one = k => String([].concat(query[k] || '')[0]).trim().slice(0, 4000);
  const id = one('id'), ids = one('ids'), mag = one('mag'), about = one('about').slice(0, 60);
  if (/^[a-z0-9-]+$/.test(id)) {                            // one story, and those that share its subjects
    const own = await stories(`id=eq.${id}&limit=1`);
    const ents = (own[0] && own[0].ents) || [];
    const near = ents.length ? await stories(`ents=ov.{${ents.map(quoted).join(',')}}&${NEWEST}&limit=40`) : [];
    return { rows: unique([own, near]) };
  }
  if (ids) {
    const list = ids.split(',').filter(x => /^[a-z0-9-]+$/.test(x)).slice(0, 80);
    return { rows: list.length ? await stories(`id=in.(${list.join(',')})&limit=80`) : [] };
  }
  if (/^[a-z]+$/.test(mag)) {
    const [rows, rules, specials] = await Promise.all([
      stories(`mag=eq.${mag}&${NEWEST}&limit=200`),
      table('spot_block_rules', `select=block_id,hidden,position,boost,name,min_items,max_items,starts_at,ends_at&block_id=like.${mag}-*`),
      table('spot_specials', `select=mag,name,words,color,min_items,ends_at&mag=eq.${mag}`)]);
    return { rows, rules, specials };
  }
  if (about) return { rows: await stories(`ents=cs.{${quoted(about)}}&${NEWEST}&limit=100`) };
  // a search: every word has to appear in the headline, the line under it or the event's name
  const words = one('find').slice(0, 60).replace(/[^\p{L}\p{N}\s'"׳״-]/gu, ' ').replace(/["']/g, '_').split(/\s+/).filter(w => w.length > 1).slice(0, 5);
  if (words.length) {
    const has = w => `or(${['title', 'sub', 'strap'].map(f => `${f}.ilike.${encodeURIComponent(`"*${w}*"`)}`).join(',')})`;
    return { rows: await stories(`and=(${words.map(has).join(',')})&${NEWEST}&limit=60`) };
  }
  if (query.find !== undefined) return { rows: [] };
  // the home page: the newest, plus the stories of each country and the editor's pick, however old
  // the top of the page, as the editor set it in the desk: slot 1 is the main story, 2 to 4 are beside it
  const [fresh, news, world, hot, picks, front, marked] = await Promise.all([
    stories(`${NEWEST}&limit=200`), stories(`mag=eq.now&order=created_at.desc&limit=60`), stories(`country=not.is.null&country=neq.il&${NEWEST}&limit=160`), stories(`blocks=ov.{world,home-side}&order=created_at.desc&limit=80`), stories(`pick=is.true&${NEWEST}&limit=2`),
    table('spot_top', 'select=slot,article_id,at&order=slot').catch(() => []),
    table('spot_articles', `select=blocks&status=eq.published&created_at=gt.${new Date(Date.now() - 2 * 864e5).toISOString()}&order=created_at.desc&limit=900`).catch(() => [])]);
  // a running event (blocks holds 'live:<its name>') comes with all of its stories. It is looked for in two whole days,
  // because on a busy day the newest sixty do not reach yesterday
  const events = [...new Set([...marked, ...news, ...fresh].flatMap(a => (a.blocks || []).filter(b => b.startsWith('live:'))))].slice(0, 8);
  const running = await Promise.all(events.map(b => stories(`blocks=cs.{${quoted(b)}}&order=created_at.desc&limit=30`).catch(() => [])));
  const have = new Set([...fresh, ...news, ...world, ...hot, ...picks].map(a => a.id)), miss = front.map(f => f.article_id).filter(id => !have.has(id));
  const top = miss.length ? await stories(`id=in.(${miss.map(quoted).join(',')})`).catch(() => []) : [];
  return { front, rows: unique([fresh, news, world, hot, picks, top, ...running]) };
}

// agents write a country in more than one way: GB, gb and uk are one place
const landOf = c => ({ gb: 'uk' })[c.toLowerCase()] || c.toLowerCase();

export default async function handler(req, res) {
  let rows, rules, specials, front;
  try { ({ rows, rules, specials, front } = await pick(req.query || {})); }
  catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=30');
    return res.status(502).json({ error: 'stories unavailable' });
  }

  const articles = (await withViews(Array.isArray(rows) ? rows : [])).map(a => a.country ? { ...a, country: landOf(a.country) } : a);
  const hero = articles.length ? articles[0].id : null;
  // newest few headlines as the ticker: [topic label, title, id]
  const flash = articles.slice(0, 7).map(a => [LABEL[a.topic] || '', a.title, a.id]);

  // The CDN serves a cached copy for 30s, then refreshes in the background — a new
  // article is live within about a minute, with no rebuild and no DB hit per visitor.
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(200).json({ topics: TOPICS, hero, flash, articles, ...(front && { front }), ...(rules && { rules }), ...(specials && { specials }) });
}

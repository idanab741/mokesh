// The list of every story for Google, always up to date. GET /spot/sitemap.xml (vercel.json)
// Stories of the last two days also carry the tags that Google News reads.
import { table, SITE } from './spot-data.js';

const safe = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const PAGES = ['/spot', '/spot/feed', '/spot/discover', '/spot/weather', '/spot/shabbat', '/spot/contact', '/spot/privacy', '/spot/accessibility'];
const MAGS = 'now,go,glam,buzz,frame,echo,play,pixel,gear,rise,deal,bite,life,look,earth,cosmos,spot'.split(',');

export function sitemap(rows, now = Date.now()) {
  const story = a => {
    const at = new Date(a.created_at), fresh = now - at < 2 * 864e5;
    return `<url><loc>${SITE}/spot/a/${safe(a.id)}</loc><lastmod>${at.toISOString()}</lastmod>${fresh ? `<news:news><news:publication><news:name>FEED</news:name><news:language>he</news:language></news:publication><news:publication_date>${at.toISOString()}</news:publication_date><news:title>${safe(a.title)}</news:title></news:news>` : ''}</url>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${[...PAGES, ...MAGS.map(m => '/spot/ch?id=' + m)].map(p => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}
${rows.map(story).join('\n')}\n</urlset>\n`;
}

export default async function handler(req, res) {
  const rows = [];
  try {
    for (let from = 0; from < 40000; from += 1000) {        // the database answers up to 1,000 at a time
      const part = await table('spot_articles', `select=id,title,created_at&status=eq.published&order=created_at.desc,id&limit=1000&offset=${from}`);
      rows.push(...part); if (part.length < 1000) break;
    }
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(503).send('try again'); }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600');
  return res.status(200).send(sitemap(rows));
}

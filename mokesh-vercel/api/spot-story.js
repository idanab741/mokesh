// A story page, with its own photo and headline already in the HTML: WhatsApp and the rest read the
// link without running any script, so what the browser fills in later never reaches a shared message.
// /spot/a/:id is rewritten here (vercel.json). The page itself stays spot/article.html.
import { readFileSync } from 'node:fs';
import { stories, SITE } from './spot-data.js';

const PAGE = readFileSync(new URL('../spot/article.html', import.meta.url), 'utf8');
const safe = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function withStory(page, a) {
  const url = `${SITE}/spot/a/${a.id}`, title = safe(a.title);
  // the photo's own address is part of the picture's, so a changed photo is a new picture for WhatsApp
  const v = [...String((a.photo && a.photo.url) || '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
  const tags = [
    ['og:type', 'article'], ['og:site_name', 'FLOW'], ['og:locale', 'he_IL'], ['og:url', url],
    ['og:title', title], ['og:description', safe(a.sub) || 'FLOW'],
    ['og:image', `${SITE}/api/spot-share?id=${a.id}&amp;v=${v}`], ['og:image:type', 'image/jpeg'],
    ['og:image:width', 1200], ['og:image:height', 630], ['og:image:alt', title],
  ].map(([k, c]) => `<meta property="${k}" content="${c}">`).join('\n');
  // for Google: what this page is, when it went up, and its text for a reader that runs no script
  const facts = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, description: a.sub || undefined, inLanguage: 'he', mainEntityOfPage: url,
    datePublished: a.created_at, image: [`${SITE}/api/spot-share?id=${a.id}&v=${v}`],
    author: { '@type': 'Organization', name: 'FLOW', url: `${SITE}/spot` }, publisher: { '@type': 'Organization', name: 'FLOW', logo: { '@type': 'ImageObject', url: `${SITE}/spot/assets/flow-app-512.png` } } };
  const head = `<link rel="canonical" href="${url}">\n<meta property="article:published_time" content="${safe(a.created_at)}">\n<script type="application/ld+json">${JSON.stringify(facts).replace(/</g, '\\u003c')}</script>`;
  const text = `<noscript><h1>${title}</h1><p>${safe(a.sub)}</p>${[].concat(a.body || []).map(p => `<p>${safe(p)}</p>`).join('')}</noscript>`;
  // functions, so a $ in a headline is never read as a pattern
  return page.replace('<title>FLOW</title>', () => `<title>${title} · FLOW</title>\n${tags}\n<meta name="twitter:card" content="summary_large_image">\n${head}`)
    .replace('<main id="main"></main>', m => m + text)
    .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + safe(a.sub));
}

export default async function handler(req, res) {
  const id = String([].concat((req.query && req.query.id) || '')[0]);
  let page = PAGE, keep = 'public, max-age=0, s-maxage=30', code = 200;
  try {
    const [a] = /^[a-z0-9-]+$/.test(id) ? await stories(`id=eq.${id}&limit=1`) : [];
    if (a) { page = withStory(PAGE, a); keep = 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400'; }
    else code = 404;                                          // taken down, or never was: not kept by Google
  } catch (e) {}                                            // the page still opens, and loads the story itself
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', keep);
  return res.status(code).send(page);
}

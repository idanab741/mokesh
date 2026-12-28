// SPOT images — proxies Unsplash so the access key never reaches the browser.
// GET /api/spot-image?q=tokyo+skyline -> { url, alt, photographer, photographerUrl, unsplashUrl }
// Set UNSPLASH_ACCESS_KEY in Vercel (Settings -> Environment Variables). Without it -> 503,
// and the page shows the empty slot, exactly as before.
// Unsplash rules: hotlink the original image URL, credit the photographer with a utm link,
// and ping download_location each time a photo is served for reuse.

const DAY = 86400;
const CACHE = 7 * DAY;
const RETRY = 300;
const REFERRAL = 'utm_source=spot&utm_medium=referral';

const withReferral = u => `${u}${u.includes('?') ? '&' : '?'}${REFERRAL}`;

export default async function handler(req, res) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'missing UNSPLASH_ACCESS_KEY' });
  }

  const raw = (req.query && req.query.q) || '';
  const q = String(Array.isArray(raw) ? raw[0] : raw).trim().toLowerCase().replace(/\s+/g, ' ');
  if (!q || q.length > 80 || !/^[\p{L}\p{N} '-]+$/u.test(q)) {
    return res.status(400).json({ error: 'invalid q' });
  }

  const search = new URL('https://api.unsplash.com/search/photos');
  search.searchParams.set('query', q);
  search.searchParams.set('per_page', '1');
  search.searchParams.set('orientation', 'landscape');
  search.searchParams.set('content_filter', 'high');

  let photo;
  try {
    const r = await fetch(search, { headers: { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' } });
    if (!r.ok) {
      res.setHeader('Cache-Control', `public, s-maxage=${RETRY}`);
      return res.status(502).json({ error: `unsplash ${r.status}` });
    }
    const data = await r.json();
    photo = data && Array.isArray(data.results) ? data.results[0] : undefined;
  } catch (e) {
    res.setHeader('Cache-Control', `public, s-maxage=${RETRY}`);
    return res.status(502).json({ error: 'unsplash unreachable' });
  }

  if (!photo) {
    res.setHeader('Cache-Control', `public, s-maxage=${DAY}`);
    return res.status(404).json({ error: 'no result' });
  }

  // fire-and-forget download ping (required by Unsplash); don't block the response
  fetch(photo.links.download_location, { headers: { Authorization: `Client-ID ${key}` } }).catch(() => {});

  res.setHeader('Cache-Control', `public, s-maxage=${CACHE}, stale-while-revalidate=${CACHE}`);
  return res.status(200).json({
    url: photo.urls.regular,
    alt: photo.alt_description || q,
    photographer: photo.user.name,
    photographerUrl: withReferral(photo.user.links.html),
    unsplashUrl: withReferral('https://unsplash.com/'),
  });
}

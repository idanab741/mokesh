// The flashes: short live headlines, apart from the stories. GET /api/spot-flash -> { flashes: [{ id, title, url, at }] }
// The database reads the feeds every minute by itself (scripts/spot/flash.sql); here they are only shown.
const SUPABASE_URL = process.env.SPOT_SUPABASE_URL || 'https://tbnhqvabnzuxaxtrlmkg.supabase.co';
const SUPABASE_KEY = process.env.SPOT_SUPABASE_ANON_KEY || 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj';

export default async function handler(req, res) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/spot_flash?select=id,title,url,at&order=at.desc,id.desc&limit=30`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`supabase ${r.status}`);
    const flashes = await r.json();
    res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=15');   // one database read per 15s, however many readers
    return res.status(200).json({ flashes });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'flashes unavailable' });
  }
}

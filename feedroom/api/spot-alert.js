// Dramatic events near the reader. GET /api/spot-alert -> { alerts: [{ id, title, url, starts_at }] }
// The area comes from the connection (Vercel's geo headers): nothing is asked of the reader and
// nothing about them is stored. RLS on spot_alerts only ever shows alerts that are active now.

const SUPABASE_URL = process.env.SPOT_SUPABASE_URL || 'https://tbnhqvabnzuxaxtrlmkg.supabase.co';
const SUPABASE_KEY = process.env.SPOT_SUPABASE_ANON_KEY || 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj';
const FRESH = 15000;                                        // one database read per 15s, however many readers
let kept = null, keptAt = 0;

async function active() {
  if (kept && Date.now() - keptAt < FRESH) return kept;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/spot_alerts?select=id,title,url,country,regions,starts_at,ends_at&order=starts_at.desc&limit=50`,
    { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
  kept = await r.json(); keptAt = Date.now();
  return kept;
}

// A region we cannot tell counts as inside: better to show one alert too many than to miss it.
export function near(alert, country, region) {
  if (alert.country === '*') return true;
  if (alert.country !== country) return false;
  return !alert.regions || !alert.regions.length || !region || alert.regions.includes(region);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');               // the answer depends on where the reader is
  const one = h => String([].concat(req.headers[h] || '')[0]).toUpperCase();
  try {
    const country = one('x-vercel-ip-country'), region = one('x-vercel-ip-country-region'), now = Date.now();
    const alerts = (await active())
      .filter(a => new Date(a.ends_at) > now && near(a, country, region)).slice(0, 5)
      .map(({ id, title, url, starts_at }) => ({ id, title, url, starts_at }));
    return res.status(200).json({ alerts });
  } catch (e) {
    return res.status(502).json({ error: 'alerts unavailable' });
  }
}

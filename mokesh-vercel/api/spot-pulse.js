// Is there heavy news nobody has written yet? GET /api/spot-pulse -> { now, soon, last }. Counts only, never a headline.
const SUPABASE_URL = process.env.SPOT_SUPABASE_URL || 'https://tbnhqvabnzuxaxtrlmkg.supabase.co';
const SUPABASE_KEY = process.env.SPOT_SUPABASE_ANON_KEY || 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj';

export default async function handler(req, res) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/spot_pulse`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`supabase ${r.status}`);
    res.setHeader('Cache-Control', 'public, s-maxage=10');
    return res.status(200).json(await r.json());
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'pulse unavailable' });
  }
}

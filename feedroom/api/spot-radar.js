// FEED rain radar. GET /api/spot-radar -> { frames:['202612300845', …] }, Israeli clock, oldest first. GET /api/spot-radar?at=202612300845 -> that picture.
// Pictures: the Israel Meteorological Service. They come through here so the page can recolour them, and so visitors never reach the service.
const UA = { 'User-Agent': 'SpotWeather/1.0' }, HOST = 'https://ims.gov.il', DIR = '/sites/default/files/ims_data/map_images/IMSRadar4GIS/IMSRadar4GIS_';
const get = async url => { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(7000) }); if (!r.ok) throw new Error(`${url} ${r.status}`); return r; };

export default async function handler(req, res) {
  const { at } = req.query;
  try {
    if (at === undefined) {
      const list = (await (await get(HOST + '/he/radar_satellite')).json()).data.types.IMSRadar;
      const frames = Object.values(list).map(f => (String(f.file_name).match(/IMSRadar4GIS_(\d{12})_0\.png$/) || [])[1]).filter(Boolean).sort().slice(-24);
      if (!frames.length) throw new Error('no frames');
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
      return res.status(200).json({ frames });
    }
    if (typeof at !== 'string' || !/^20\d{10}$/.test(at)) return res.status(400).json({ error: 'bad time' });
    const png = Buffer.from(await (await get(`${HOST}${DIR}${at}_0.png`)).arrayBuffer());
    if (png.readUInt32BE(0) !== 0x89504e47) throw new Error('not a picture');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, immutable');
    return res.status(200).send(png);
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=30');
    return res.status(502).json({ error: 'radar unavailable' });
  }
}

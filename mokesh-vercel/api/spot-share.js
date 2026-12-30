// The picture of a shared story: its photo, 1200x630, with the small FEED logo in the corner.
// GET /api/spot-share?id=x   Only a published story's own photo is ever fetched.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { stories, SITE } from './spot-data.js';

const W = 1200, H = 630, MARK = [280, 112];
const LOGO = readFileSync(new URL('../spot/assets/feed-corner.png', import.meta.url));

export async function sharePicture(photo, at) {
  const logo = await sharp(LOGO).resize(...MARK).toBuffer();
  let base;
  if (photo) {                                              // a tall photo keeps more of its top, where faces are
    const big = await sharp(photo).rotate().resize(W, H, { fit: 'outside' }).flatten({ background: '#fff' }).toBuffer({ resolveWithObject: true });
    const [x, y] = /^\d{1,3}% \d{1,3}%$/.test(at || '') ? at.split(' ').map(v => parseInt(v) / 100) : [.5, .25];   // where the face is
    base = sharp(big.data).extract({ left: Math.round((big.info.width - W) * x), top: Math.round((big.info.height - H) * y), width: W, height: H });
  } else base = sharp({ create: { width: W, height: H, channels: 3, background: '#FF3305' } });
  return base.composite([{ input: logo, left: W - MARK[0], top: H - MARK[1] }]).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
}

export default async function handler(req, res) {
  const id = String([].concat((req.query && req.query.id) || '')[0]);
  let photo = null, at = null, keep = 'public, max-age=300, s-maxage=300';
  try {
    const [a] = /^[a-z0-9-]+$/.test(id) ? await stories(`id=eq.${id}&limit=1`) : [];
    const url = a && a.photo && a.photo.url && new URL(a.photo.url, SITE);
    at = a && a.photo && a.photo.at;
    if (url && url.protocol === 'https:') {
      const r = await fetch(url, { headers: { 'User-Agent': 'FlowSharePicture/1.0' }, signal: AbortSignal.timeout(8000) });
      if (r.ok) photo = Buffer.from(await r.arrayBuffer());
    }
  } catch (e) {}
  let out;
  try { out = await sharePicture(photo, at); if (photo) keep = 'public, max-age=86400, s-maxage=2592000'; }
  catch (e) { out = await sharePicture(null); }             // a file that is not a picture
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', keep);
  return res.status(200).send(out);
}

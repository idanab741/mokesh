// Where to look in a photo: finds the faces, and answers the CSS object-position that keeps them in frame.
// GET /api/spot-focus?id=x -> { at: "12% 8%" }, or { at: null } when there is no face.
// The database asks this once for every new photo (scripts/spot/focus.sql) and keeps the answer as photo.at.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { stories, SITE } from './spot-data.js';

const { nets, detectAllFaces, SsdMobilenetv1Options, tf } = createRequire(import.meta.url)('./_faces/faces.cjs');
const WASM = fileURLToPath(new URL('./_faces/tfjs-backend-wasm-simd.wasm', import.meta.url));
const BIN = readFileSync(new URL('./_faces/model.bin', import.meta.url)), MAP = JSON.parse(readFileSync(new URL('./_faces/model.json', import.meta.url)));
const HOSTS = /^(images\.unsplash\.com|(upload|thumb)\.wikimedia\.org|i\.ytimg\.com|mokesh-psi\.vercel\.app)$/;

let ready;
const load = () => ready ||= (async () => {
  tf.setWasmPaths(Object.fromEntries(['', '-simd', '-threaded-simd'].map(k => [`tfjs-backend-wasm${k}.wasm`, WASM])));
  tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
  await tf.setBackend('wasm'); await tf.ready();
  nets.ssdMobilenetv1.loadFromWeightMap(tf.io.decodeWeights(BIN.buffer.slice(BIN.byteOffset, BIN.byteOffset + BIN.length), MAP.flatMap(m => m.weights)));
})();

// how sharp a face is: a blurred shoulder in front of the camera is not who the photo is about
async function detail(img, box) {
  const n = 48, d = await sharp(img).extract(box).resize(n, n, { fit: 'fill' }).greyscale().raw().toBuffer();
  let sum = 0;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; sum += Math.abs(4 * d[i] - d[i - 1] - d[i + 1] - d[i - n] - d[i + n]); }
  return sum / (n * n);
}
const pct = v => Math.round(Math.min(1, Math.max(0, v)) * 100) + '%';

export async function focus(photo) {
  await load();
  const img = await sharp(photo).rotate().resize(1000, 1000, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer();
  const { width: W, height: H } = await sharp(img).metadata();
  const { data, info } = await sharp(img).resize(512, 512, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const t = tf.tensor3d(new Uint8Array(data), [info.height, info.width, 3], 'int32');
  const k = W / info.width, faces = [];
  try {
    for (const { score, box } of await detectAllFaces(t, new SsdMobilenetv1Options({ minConfidence: .4 }))) {
      const left = Math.max(0, Math.round(box.x * k)), top = Math.max(0, Math.round(box.y * k));
      const width = Math.min(W - left, Math.round(box.width * k)), height = Math.min(H - top, Math.round(box.height * k));
      if (width < 12 || height < 12 || (width < W * .07 && score < .6)) continue;   // tiny and unsure: a bottle, a sign
      faces.push({ x: left + width / 2, y: top + height / 2, w: width, s: score * width ** .65 * Math.min(14, await detail(img, { left, top, width, height }))
        * (1 - .9 * Math.abs((left + width / 2) / W - .5)) });   // big, sharp, and near the middle: that is who it is about
    }
  } finally { t.dispose(); }
  if (!faces.length) return null;
  faces.sort((a, b) => b.s - a.s);
  // the main face, and with it whoever is as important and still fits in a phone's tall frame
  const us = [faces[0]];
  for (const f of faces.slice(1)) {
    const all = [...us, f], from = Math.min(...all.map(p => p.x - p.w / 2)), to = Math.max(...all.map(p => p.x + p.w / 2));
    if (f.s > faces[0].s * .55 && to - from < H * .46) us.push(f);
  }
  const mid = (a, b) => (Math.min(...a) + Math.max(...b)) / 2;
  const fx = mid(us.map(p => p.x - p.w / 2), us.map(p => p.x + p.w / 2)) / W, fy = mid(us.map(p => p.y), us.map(p => p.y)) / H;
  // object-position lines up the same point of photo and frame, so a face near the side would sit on the edge: push further
  const r = Math.max(1.35, W / H / .5), q = 1.6;
  return `${pct((r * fx - .5) / (r - 1))} ${pct((q * fy - .38) / (q - 1))}`;
}

export default async function handler(req, res) {
  const id = String([].concat((req.query && req.query.id) || '')[0]);
  let at = null, ok = false;
  try {
    const [a] = /^[a-z0-9-]+$/.test(id) ? await stories(`id=eq.${id}&limit=1`) : [];
    const url = a && a.photo && a.photo.url && new URL(a.photo.url, SITE);
    if (url && url.protocol === 'https:' && HOSTS.test(url.hostname)) {
      const r = await fetch(url, { headers: { 'User-Agent': 'FeedPhotoFocus/1.0' }, signal: AbortSignal.timeout(8000) });
      if (r.ok) { at = await focus(Buffer.from(await r.arrayBuffer())); ok = true; }
    }
  } catch (e) { console.error('focus', e.message); }
  res.setHeader('Cache-Control', ok ? 'public, max-age=300, s-maxage=86400' : 'no-store');
  return res.status(ok ? 200 : 503).json({ at });
}

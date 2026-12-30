// FLOW weather. GET /api/spot-weather -> { cities:[{id,name,lat,lon,hours,days}], warn }
// Days and warnings: the Israel Meteorological Service (public files). Hours: MET Norway (CC BY 4.0).
// Both are free. The CDN keeps the answer, so visitors never reach the services themselves.
const UA = { 'User-Agent': 'SpotWeather/1.0' };
const IMS = 'https://ims.gov.il/sites/default/files/ims_data/';
// id, name, the service's own number for the city, place, height
const CITIES = [
  ['hermon', 'החרמון', 0, 33.41, 35.78, 2000], ['katzrin', 'קצרין', 201, 32.98, 35.7], ['tzfat', 'צפת', 507, 33.05, 35.44], ['haifa', 'חיפה', 115, 32.82, 35],
  ['tiberias', 'טבריה', 202, 32.8, 35.53], ['nazareth', 'נצרת', 207, 32.75, 35.3], ['afula', 'עפולה', 209, 32.52, 35.25], ['beit-shean', 'בית שאן', 203, 32.45, 35.5],
  ['tel-aviv', 'תל אביב', 402, 32.1, 34.76], ['lod', 'לוד', 204, 31.85, 34.9], ['ashdod', 'אשדוד', 114, 31.84, 34.64], ['jerusalem', 'ירושלים', 510, 31.78, 35.22],
  ['ein-gedi', 'עין גדי', 105, 31.42, 35.35], ['beer-sheva', 'באר שבע', 513, 31.25, 34.8], ['mitzpe-ramon', 'מצפה רמון', 106, 30.61, 34.8], ['eilat', 'אילת', 520, 29.55, 34.9]];

// Rain since the season began, from the service's own review. Update when it publishes the next one: place, mm, % of the usual by this date, % of a full season
const SEASON = { till: '2026-12-17', url: 'https://ims.gov.il/he/node/2979', rows: [['מרום גולן', 275, 128, 34], ['צפת', 207, 100, 30], ['נהריה', 320, 159, 52], ['חיפה', 223, 120, 39], ['כנרת', 124, 111, 32], ['עפולה', 152, 110, 34],
  ['תל אביב', 310, 198, 70], ['אשדוד', 434, 239, 86], ['ירושלים', 250, 181, 48], ['באר שבע', 87, 163, 44], ['ים המלח', 15, 131, 37], ['אילת', 4, 56, 18]] };

const get = async (url, enc) => {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return enc === 'json' ? r.json() : new TextDecoder(enc || 'utf-8').decode(await r.arrayBuffer());
};
const israel = at => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(at);   // 2026-12-29 14:00

// one short list of skies for both services
const IMS_SKY = { 1250: 'sun', 1310: 'sun', 1580: 'sun', 1220: 'part', 1320: 'part', 1590: 'part', 1260: 'part', 1230: 'cloud', 1270: 'cloud', 1570: 'fog', 1010: 'fog', 1160: 'fog', 1300: 'part',
  1530: 'shower', 1540: 'shower', 1560: 'shower', 1140: 'rain', 1020: 'storm', 1510: 'storm', 1520: 'snow', 1060: 'snow', 1070: 'snow', 1080: 'snow' };
function sky(code = '') {
  const night = code.endsWith('_night'), c = code.replace(/_.*/, '');
  if (c.includes('thunder')) return 'storm';
  if (/snow|sleet/.test(c)) return 'snow';
  if (/lightrain/.test(c)) return 'shower';
  if (/rain/.test(c)) return 'rain';
  if (c === 'fog') return 'fog';
  if (c === 'cloudy') return 'cloud';
  if (c === 'partlycloudy') return night ? 'partn' : 'part';
  return night ? 'moon' : 'sun';
}

function dayTable(xml) {
  const out = {};
  for (const [, l] of xml.matchAll(/<Location>([\s\S]*?)<\/Location>/g)) {
    const id = (l.match(/<LocationId>(\d+)/) || [])[1];
    out[id] = {};
    for (const [, d] of l.matchAll(/<TimeUnitData>([\s\S]*?)<\/TimeUnitData>/g)) {
      const v = name => { const m = d.match(new RegExp(`<ElementName>${name}</ElementName><ElementValue>([^<]*)`)); return m ? Number(m[1]) : NaN; };
      const lo = v('Minimum temperature'), hi = v('Maximum temperature'), k = IMS_SKY[v('Weather code')];
      if (Number.isFinite(lo) && Number.isFinite(hi) && k) out[id][(d.match(/<Date>([\d-]+)/) || [])[1]] = { lo, hi, k };
    }
  }
  return out;
}

const text = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
// the most serious warning in force now, in the service's own words
function warning(xml, now) {
  const level = t => /אדומה/.test(t) ? 3 : /כתומה/.test(t) ? 2 : 1, list = [];
  for (const [, i] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const say = text((i.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || '').replace(/^עדכון:\s*/, '');
    if (!/^אזהרה/.test(say) || /לספינות/.test(say)) continue;
    const m = say.match(/^(.*?)\s+ב-(\d+)\/(\d+) מ-(\d+)(?::\d+)? עד (\d+)/);
    if (!m) continue;
    const start = Date.UTC(+now.slice(0, 4), m[3] - 1, +m[2], +m[4]), end = Date.UTC(+now.slice(0, 4), m[3] - 1, +m[2] + (+m[5] <= +m[4] ? 1 : 0), +m[5]);
    const at = Date.parse(now.replace(' ', 'T') + 'Z');                         // all three are Israeli clock time
    if (at < start - 6 * 36e5 || at >= end) continue;
    list.push({ text: m[1], from: at < start ? `${m[4].padStart(2, '0')}:00` : '', till: `${m[5].padStart(2, '0')}:00`, level: level(m[1]) });
  }
  return list.sort((a, b) => b.level - a.level)[0] || null;
}

export default async function handler(req, res) {
  const now = israel(new Date()), none = () => null;
  const [days, alerts, ...met] = await Promise.all([
    get(IMS + 'xml_files/isr_cities.xml', 'iso-8859-8').then(dayTable).catch(none),
    get(IMS + 'rss/alert/rssAlert_general_country_he.xml').catch(none),
    ...CITIES.map(c => get(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${c[3]}&lon=${c[4]}${c[5] ? '&altitude=' + c[5] : ''}`, 'json').catch(none))]);

  const cities = CITIES.map(([id, name, no, lat, lon], i) => {
    const series = met[i]?.properties?.timeseries || [];
    if (!series.length) return null;
    const row = s => ({ t: s.time, at: israel(new Date(s.time)), c: Math.round(s.data.instant.details.air_temperature), k: sky((s.data.next_1_hours || s.data.next_6_hours || s.data.next_12_hours)?.summary?.symbol_code), more: s.data.instant.details });
    const round = v => Number.isFinite(v) ? Math.round(v) : null;                 // feels like, humidity, wind in km/h, where it blows from, sun strength
    const extra = m => ({ f: round(m.apparent_air_temperature), h: round(m.relative_humidity), w: round(m.wind_speed * 3.6), d: round(m.wind_from_direction), u: round(m.ultraviolet_index_clear_sky) });
    const all = series.map(row), hours = all.slice(0, 26), own = (days && days[no]) || {};
    const week = [];
    for (let d = 0; d < 5; d++) {
      const date = israel(new Date(Date.now() + d * 864e5)).slice(0, 10), of = all.filter(h => h.at.startsWith(date)), t = of.map(h => h.c);
      const base = own[date] || (of.length && { lo: Math.min(...t), hi: Math.max(...t), k: (of.find(h => /1[2-5]:00$/.test(h.at)) || of[0]).k.replace('partn', 'part').replace('moon', 'sun') });
      if (!base) continue;
      week.push({ date, k: base.k, lo: d ? base.lo : Math.min(base.lo, ...t), hi: d ? base.hi : Math.max(base.hi, ...t) });       // today never disagrees with the hours beside it
    }
    return { id, name, lat, lon, hours: hours.map(({ t, c, k, more }) => ({ t, c, k, ...extra(more) })), days: week };
  }).filter(c => c && c.days.length);

  if (!cities.length) { res.setHeader('Cache-Control', 'public, s-maxage=60'); return res.status(502).json({ error: 'weather unavailable' }); }
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=900');
  return res.status(200).json({ cities, warn: alerts ? warning(alerts, now) : null, season: SEASON });
}

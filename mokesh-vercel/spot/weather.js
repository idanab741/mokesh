// FLOW weather. One forecast, four places: the button in the home page's top bar, the full page
// (/spot/weather), a slide in the reels, and the whole country in EARTH. Loaded after spot.js.
(function(){
  const CLOUD = 'M15 36a9.500 9.500 0 0 1-1.200-18.920A13 13 0 0 1 38.300 18.700 8.800 8.800 0 0 1 38 36z';
  // Solid shapes: the sky in the text's colour, sun and lightning in the accent (--ac). lift: the cloud makes room for what falls
  const lift = d => `<g transform="translate(0 -7)"><path d="${CLOUD}"/></g>${d}`;
  const rays = l => l.map(a => `<rect x="22.300" y="3" width="3.400" height="7" transform="rotate(${a} 24 24)"/>`).join(''), RAYS = rays([0, 45, 90, 135, 180, 225, 270, 315]);
  const drops = xs => `<g class="wx-fall">${xs.map(([x, y]) => `<path d="M${x} ${y}l-3.200 8.500" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" fill="none"/>`).join('')}</g>`;
  const MOON = 'M29 6a18 18 0 1 0 13.500 25.500A15.500 15.500 0 0 1 29 6z';
  const SUN = `<g class="ac"><g class="wx-turn">${RAYS}</g><circle cx="24" cy="24" r="10.500"/></g>`;
  const SKY = {
    sun: SUN, moon: `<path class="ac" d="${MOON}"/>`,
    part: `<g class="ac" transform="translate(9 -5) scale(.86)">${rays([0, 45, 90, 315])}<circle cx="24" cy="24" r="10.500"/></g><g transform="translate(-3 6)"><path class="gap" d="${CLOUD}"/><path d="${CLOUD}"/></g>`,
    partn: `<g class="ac" transform="translate(17 0) scale(.66)"><path d="${MOON}"/></g><g transform="translate(-3 6)"><path class="gap" d="${CLOUD}"/><path d="${CLOUD}"/></g>`,
    cloud: `<path d="${CLOUD}"/>`,
    shower: lift(drops([[20, 34], [31, 34]])), rain: lift(drops([[16, 34], [25, 36], [34, 34]])),
    storm: lift('<path class="ac wx-flash" d="M27.500 26L17 38.500h6.500L20.500 47 32 34h-6.800l5-8z"/>'),
    snow: lift('<g class="wx-fall"><circle cx="15" cy="36.500" r="2.500"/><circle cx="25" cy="41" r="2.500"/><circle cx="35" cy="36.500" r="2.500"/></g>'),
    fog: lift('<path d="M10 35h28M15 42h18" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>'),
  };
  const ic = k => `<svg class="wx-i" viewBox="0 0 48 48" aria-hidden="true">${SKY[k] || SKY.cloud}</svg>`;
  const SAY = { sun:'שמש', moon:'לילה בהיר', part:'מעונן חלקית', partn:'מעונן חלקית', cloud:'מעונן', shower:'גשם קל', rain:'גשם', storm:'סופת רעמים', snow:'שלג', fog:'ראות מוגבלת' };
  const deg = n => `<span class="wx-n">${n}°</span>`;

  let data = null, shown = '';
  try { const k = JSON.parse(localStorage.getItem('flow_wx')); if(Date.now() - k.at < 36e5) data = k.data; } catch(e){}
  let asked;
  const load = () => asked = asked || fetch('/api/spot-weather').then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    data = d; try { localStorage.setItem('flow_wx', JSON.stringify({ at: Date.now(), data: d })); } catch(e){}
    return d;
  });
  const mine = () => { const id = shown || FS.get('city')[0]; return data.cities.find(c => c.id === id) || data.cities.find(c => c.id === 'tel-aviv') || data.cities[0]; };
  const hoursOf = c => { const now = Date.now(), l = c.hours.filter(h => Date.parse(h.t) + 36e5 > now); return l.length ? l : c.hours.slice(-1); };

  // everything is in Israel's clock, wherever the reader is
  const part = (o, at) => new Date(at).toLocaleString('he-IL', { timeZone:'Asia/Jerusalem', ...o });
  const hourOf = at => +new Date(at).toLocaleString('en-GB', { timeZone:'Asia/Jerusalem', hour:'2-digit', hour12:false }) % 24;
  const dayOf = (d, i) => i ? part({ weekday:'long' }, d.date + 'T12:00:00Z').replace('יום ', '') : 'היום';
  const wet = k => ['shower', 'rain', 'storm', 'snow'].includes(k);
  function when(at){
    const h = hourOf(at), late = hourOf(Date.now()) >= 5 && h < 5, next = part({ day:'numeric' }, at) !== part({ day:'numeric' }, Date.now());
    const name = h < 5 || h >= 22 ? 'בלילה' : h < 12 ? 'בבוקר' : h < 16 ? 'בצהריים' : h < 18 ? 'אחר הצהריים' : 'בערב';
    return next && !late && h >= 5 ? 'מחר ' + name : name;
  }
  // One line that says what to do, and one that says what comes next. Built only from the forecast.
  function words(c){
    const H = hoursOf(c), now = H[0], h = hourOf(Date.now()), night = h >= 20 || h < 5, today = c.days[0], next = c.days.slice(1);
    const ahead = H.slice(0, 16), storm = ahead.findIndex(x => x.k === 'storm'), rain = ahead.findIndex(x => wet(x.k)), snow = now.k === 'snow';
    const named = d => { const i = c.days.indexOf(d); return i === 1 ? 'מחר' : 'ביום ' + dayOf(d, i); };
    let head, short, maybe = false;
    if(snow){ head = 'יורד שם שלג. להתלבש חם'; short = 'שלג עכשיו'; }
    else if(storm === 0){ head = 'סופת רעמים עכשיו. עדיף להישאר בפנים'; short = 'סופת רעמים עכשיו'; }
    else if(storm > 0){ head = `קחו מטרייה. סופת רעמים ${when(H[storm].t)}`; short = `סופת רעמים ${when(H[storm].t)}`; }
    else if(rain === 0){
      const dry = H.findIndex((x, i) => i && [0, 1, 2].every(n => H[i + n] && !wet(H[i + n].k)));
      head = dry > 0 && dry < 3 ? 'עוד מעט הגשם נפסק' : dry > 0 && dry < 14 ? `קחו מטרייה. הגשם ייפסק ${when(H[dry].t)}` : night ? 'גשם כל הלילה' : 'קחו מטרייה. הגשם נשאר איתנו'; short = 'הגשם כבר כאן';
    }
    else if(rain > 0){ head = rain < 2 ? 'קחו מטרייה. עוד מעט יורד גשם' : `קחו מטרייה. הגשם מגיע ${when(H[rain].t)}`; short = `הגשם מגיע ${rain < 2 ? 'עוד מעט' : when(H[rain].t)}`; }
    else if(wet(today.k) && !night){ head = 'ייתכן גשם קל היום. קחו מטרייה ליתר ביטחון'; maybe = true; }
    else if(night) head = Math.min(...H.slice(0, 10).map(x => x.c)) < 9 ? 'לילה קר בלי גשם. כדאי עוד שמיכה' : 'לילה יבש. המטרייה נשארת בבית';
    else head = today.hi >= 35 ? 'חם מאוד היום. לשתות הרבה מים' : today.hi >= 29 ? 'יום חם. קחו בקבוק מים' : today.hi >= 22 ? 'יום נעים. אפשר בלי ז׳קט' : today.hi >= 16 ? 'בלי מטרייה היום. ז׳קט קל יספיק' : 'יבש, אבל קר. לא לשכוח מעיל';
    const dryDay = next.find(d => !wet(d.k)), wetDay = next.find(d => wet(d.k)), isWet = !!short || maybe;
    const sub = isWet ? (dryDay ? `${named(dryDay)} כבר בלי גשם${dryDay.hi > 0 ? `, עד ${dryDay.hi} מעלות` : ''}` : 'צפוי גשם גם בימים הקרובים') : wetDay ? `הגשם חוזר ${named(wetDay)}` : 'בלי גשם גם בימים הקרובים';
    return { head, sub, ask: short ? `${short}. מתי זה ייגמר?` : head };
  }
  const cityBar = c => `<div class="wx-top"><b>${esc(c.name)}</b><button type="button" data-wx-pick>להחליף עיר</button></div>`;
  const warnHTML = () => data.warn ? `<a class="wx-warn" href="https://www.ims.gov.il/he/IMSWarnings" target="_blank" rel="noopener"><i></i><span>${esc(data.warn.text)}, ${data.warn.from ? 'מ-' + data.warn.from + ' ' : ''}עד ${data.warn.till}</span></a>` : '';
  const SRC = '<p class="wx-src">תחזית, מכ״ם ומשקעים: <a href="https://ims.gov.il" target="_blank" rel="noopener">השירות המטאורולוגי הישראלי</a> ו-<a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>)</p>';

  const lines = t => t.split('. ').map((x, i, l) => `<span>${esc(x)}${i < l.length - 1 ? '. ' : ''}</span>`).join('');     // a line breaks between sentences first

  // 1. the full page: now, what to do, the next hours, five days
  function pageHTML(){
    const c = mine(), H = hoursOf(c), w = words(c), lo = Math.min(...c.days.map(d => d.lo)), hi = Math.max(...c.days.map(d => d.hi)), at = v => (v - lo) / Math.max(1, hi - lo) * 100;
    return `<div class="wx-page"><section class="wx-now">${cityBar(c)}<div class="wx-big">${deg(H[0].c)}<span class="wx-live">${ic(H[0].k)}</span></div>
      <h1>${lines(w.head)}</h1><p>${esc(w.sub)}</p>
      <div class="wx-hrs" tabindex="0" aria-label="השעות הקרובות">${H.slice(0, 13).map((h, i) => `<div><i>${i ? String(hourOf(h.t)).padStart(2, '0') + ':00' : 'עכשיו'}</i>${ic(h.k)}${deg(h.c)}</div>`).join('')}</div></section>
      <section class="wx-days">${c.days.map((d, i) => `<div><b>${dayOf(d, i)}</b><span role="img" aria-label="${SAY[d.k]}">${ic(d.k)}</span><span class="wx-n lo">${d.lo}°</span><u style="--r:${at(d.lo)}%;--l:${100 - at(d.hi)}%"></u>${deg(d.hi)}</div>`).join('')}</section>
      ${warnHTML()}${detailHTML(c)}<section class="wx-map">${mapHTML()}</section>${seasonHTML()}<a class="wx-all" href="/spot/ch?id=earth#land">מזג האוויר בכל הארץ<span aria-hidden="true">←</span></a><section class="wx-country">${countryHTML()}</section>${SRC}</div>`;
  }

  // 1b. what it feels like, and the rest of the day's numbers
  const SIDE = ['צפונית', 'צפון־מזרחית', 'מזרחית', 'דרום־מזרחית', 'דרומית', 'דרום־מערבית', 'מערבית', 'צפון־מערבית'];
  const known = (...v) => v.every(x => typeof x === 'number');
  // sunrise and sunset, worked out here from the place and the date (good to a minute or two)
  function sunAt(c, rise){
    const D = Math.PI / 180, n = Math.round(Date.now() / 864e5 - 10957.5 + c.lon / 360), J = n - c.lon / 360, M = (357.5291 + .98560028 * J) % 360;
    const l = (M + 1.9148 * Math.sin(M * D) + .02 * Math.sin(2 * M * D) + 282.9372) % 360, noon = J + .0053 * Math.sin(M * D) - .0069 * Math.sin(2 * l * D), dec = Math.asin(Math.sin(l * D) * Math.sin(23.44 * D));
    const w = Math.acos((Math.sin(-.833 * D) - Math.sin(c.lat * D) * Math.sin(dec)) / (Math.cos(c.lat * D) * Math.cos(dec))) / D / 360;
    return part({ hour:'2-digit', minute:'2-digit' }, (noon + (rise ? -w : w) + 10957.5) * 864e5);
  }
  function detailHTML(c){
    const H = hoursOf(c), h = H[0]; if(!known(h.f, h.h, h.w, h.d)) return '';
    const uv = Math.max(...H.slice(0, 14).map(x => x.u || 0)), box = (k, v, say) => `<div><b>${k}</b><span class="wx-n">${v}</span><small>${say}</small></div>`;
    return `<section class="wx-more6">${box('מרגיש כמו', h.f + '°', h.f < h.c - 1 ? 'קר יותר ממה שכתוב' : h.f > h.c + 1 ? 'חם יותר ממה שכתוב' : 'כמעט אותו דבר')}${box('רוח', h.w, `קמ״ש, ${SIDE[Math.round(h.d / 45) % 8]}`)}${box('לחות', h.h + '%', h.h >= 80 ? 'לח מאוד' : h.h >= 45 ? 'רגיל' : 'יבש')}
      ${box('קרינה בשיא', uv, uv >= 8 ? 'להישאר בצל' : uv >= 6 ? 'כובע וקרם הגנה' : uv >= 3 ? 'כדאי קרם הגנה' : 'נמוכה')}${box('זריחה', sunAt(c, true), 'בבוקר')}${box('שקיעה', sunAt(c, false), 'אחר הצהריים')}</section>`;
  }

  // 1c. the live map: rain from the radar over the last two hours, or the wind right now
  const LAND_MAP = 'M410.0 -12.0L410.0 516.3L233.6 516.3L233.7 515.8L234.5 516.3L234.9 516.3L235.1 516.2L235.1 515.8L235.1 515.6L235.5 515.6L234.7 514.1L234.4 512.1L235.1 510.4L236.2 509.4L236.9 498.9L237.6 496.0L239.8 491.2L239.8 489.4L237.6 487.3L236.2 487.3L236.2 486.9L236.2 486.7L236.2 486.5L235.5 486.5L235.1 488.1L234.4 489.0L232.9 491.2L231.9 492.5L231.5 493.3L231.5 494.1L231.1 494.5L230.4 494.5L229.3 494.5L228.6 494.5L227.5 495.1L226.8 495.6L226.1 496.4L225.4 497.6L224.7 498.9L224.3 500.1L223.9 501.1L222.5 501.5L222.9 501.6L223.2 501.6L223.2 501.8L223.2 502.4L222.5 502.8L221.8 503.4L221.4 504.0L221.8 504.8L221.1 504.9L220.7 505.1L220.7 505.7L221.1 506.3L220.0 507.3L217.8 511.0L217.1 511.5L216.4 512.1L215.7 512.5L215.3 513.1L214.9 513.9L214.6 514.4L213.5 515.0L213.5 515.6L213.9 516.3L26.6 516.3L25.6 515.6L24.5 515.4L23.8 514.4L22.0 509.4L21.6 509.4L22.0 505.1L21.6 503.2L19.1 501.8L14.1 498.4L14.8 498.4L14.4 497.6L14.1 497.2L13.7 497.0L13.0 496.8L13.0 496.6L13.3 496.2L13.7 495.8L13.3 495.2L13.0 495.2L12.3 496.2L12.3 497.0L12.3 497.8L13.0 498.4L11.5 498.4L12.3 494.1L12.3 488.8L11.2 484.0L7.9 481.9L7.9 481.1L8.7 479.7L8.7 478.2L8.3 476.4L7.9 474.7L8.3 473.1L9.0 470.8L9.4 469.6L9.4 467.7L9.0 466.5L8.7 465.5L7.9 464.4L5.8 461.4L5.4 460.1L4.7 459.5L2.5 457.0L0.4 456.0L1.1 454.8L2.2 453.9L2.5 453.5L2.5 450.2L1.1 448.0L-2.9 443.9L-1.8 443.3L-1.4 442.8L-1.8 442.2L-2.1 441.6L-1.8 441.4L-1.4 441.2L-1.8 441.0L-2.1 440.8L-2.5 440.0L-3.2 439.4L-3.6 438.9L-3.9 438.5L-3.6 438.1L-3.2 437.9L-2.9 437.7L-2.1 437.7L-2.1 436.9L-2.5 436.1L-2.5 435.3L-2.1 434.4L-2.9 434.4L-4.3 437.3L-4.3 438.5L-3.9 439.4L-3.6 440.0L-2.9 440.8L-2.9 442.4L-3.6 442.4L-3.9 440.8L-4.7 440.0L-5.7 440.0L-6.8 440.8L-8.6 440.2L-10.0 441.0L-10.0 450.9L-9.0 451.1L-10.0 451.9L-10.0 500.4L-7.2 502.0L-4.3 504.9L-1.8 508.4L-0.7 510.6L-0.3 513.5L0.2 516.3L-10.0 516.3L-10.0 305.4L-9.0 307.1L-6.5 309.5L-3.6 311.4L0.0 312.4L0.0 312.6L4.7 312.6L8.7 312.2L16.2 310.3L25.2 305.7L26.7 304.5L31.0 302.4L32.1 301.6L32.8 301.6L32.8 302.4L29.5 303.6L24.1 307.9L20.9 308.7L15.1 311.2L6.5 313.6L11.5 313.6L11.5 314.4L10.1 315.2L13.0 315.2L14.4 314.6L14.8 313.6L15.5 313.6L15.5 314.2L15.9 314.4L16.2 314.2L16.9 314.4L23.1 310.5L28.5 308.7L29.2 307.9L29.9 307.9L30.3 308.5L31.7 308.9L31.3 309.5L30.6 309.5L30.6 310.5L31.7 310.1L34.2 308.7L34.2 307.9L31.3 307.9L31.3 307.1L32.8 306.5L34.6 307.1L36.0 308.1L36.7 309.5L37.1 310.3L37.5 311.4L37.5 312.0L36.0 312.0L39.6 313.2L41.1 313.0L42.5 312.0L42.5 311.0L41.4 310.5L41.1 310.5L41.1 309.5L44.7 308.5L45.7 307.9L45.4 307.1L45.4 306.1L46.1 305.1L46.5 303.9L45.7 303.9L45.0 304.7L42.9 306.3L42.9 306.7L42.5 307.1L42.5 307.5L42.9 307.9L41.8 308.3L39.3 308.1L37.1 307.9L35.3 307.1L38.5 306.9L40.3 305.1L41.4 302.8L42.9 300.8L44.3 300.2L46.8 299.6L47.9 299.2L49.7 297.2L50.8 296.6L52.6 296.6L52.6 297.4L49.7 297.4L49.7 298.2L51.1 299.2L54.7 303.9L55.8 305.9L55.5 306.5L54.0 306.9L52.6 307.9L52.6 307.7L52.6 307.3L52.6 307.1L51.9 307.1L51.9 307.9L53.7 309.1L54.4 310.7L54.4 312.4L53.3 314.4L56.9 312.8L58.7 312.4L60.1 312.6L60.9 312.6L61.2 312.6L62.3 312.6L62.3 312.0L60.9 311.0L60.1 311.0L60.1 312.0L59.4 312.0L59.4 311.0L64.8 309.1L66.3 307.9L67.0 307.9L66.3 308.7L67.0 309.5L67.7 308.9L68.4 308.9L69.1 309.3L69.5 310.5L70.6 310.5L70.6 309.3L70.6 308.3L70.2 308.1L71.7 307.9L70.9 307.3L69.9 307.5L68.8 307.5L67.7 307.1L78.5 306.3L77.8 304.1L79.2 303.8L80.7 303.6L80.7 301.6L81.7 302.0L82.1 302.4L82.8 302.4L84.3 302.0L88.2 304.1L90.0 304.7L97.2 305.5L99.4 306.3L99.4 305.5L101.5 306.1L104.8 305.9L125.3 300.6L144.7 292.9L159.9 283.0L162.4 281.4L163.8 279.7L168.1 275.7L170.3 271.9L175.0 268.4L176.8 264.8L184.3 257.1L187.9 251.9L188.3 251.3L189.0 249.4L191.5 246.2L200.2 230.9L200.9 229.9L206.7 217.2L209.2 211.0L211.3 208.1L214.2 197.7L214.6 197.1L214.2 195.9L214.2 195.3L215.7 194.5L223.9 169.2L227.2 151.6L230.4 136.0L231.1 135.0L231.5 129.6L232.2 128.0L231.9 126.3L234.4 116.5L234.7 105.9L235.5 103.5L236.9 102.7L238.3 103.1L240.5 104.3L241.9 104.7L242.7 104.5L246.3 100.6L246.6 99.6L247.7 96.6L248.1 95.0L247.7 93.6L246.6 93.0L247.0 91.2L247.7 84.0L249.1 80.1L249.5 77.7L249.1 75.7L249.5 75.3L250.2 74.5L250.6 74.1L249.9 73.3L250.6 73.3L250.6 73.1L250.6 72.5L250.2 72.5L250.2 72.1L249.9 71.7L250.6 70.5L251.7 69.0L252.4 68.0L254.9 67.0L255.6 65.8L256.0 64.4L256.7 63.4L256.3 62.6L256.7 62.6L257.1 62.8L257.4 63.4L260.7 56.9L261.0 53.3L258.9 50.3L261.0 48.7L262.5 46.4L264.3 41.4L264.6 39.8L264.6 36.5L265.0 34.9L266.8 32.1L267.5 30.7L267.1 29.0L272.2 25.2L275.1 22.4L276.1 18.7L276.1 17.3L280.1 6.8L279.4 5.9L280.8 4.7L282.3 -0.3L283.7 -1.4L283.7 -2.8L287.5 -12.0ZM37.8 310.1L37.5 309.5L37.1 309.5L37.8 309.1L38.2 309.1L38.5 309.9L38.9 311.0L37.8 310.1ZM77.8 297.4L80.7 298.0L83.2 299.6L87.5 303.2L85.3 301.6L69.9 294.9L67.0 294.3L70.2 294.5L75.3 296.8L77.8 297.4ZM47.9 293.1L50.4 291.5L66.3 293.5L65.5 294.1L64.5 294.1L61.2 293.5L58.3 293.1L55.5 292.5L51.9 293.5L50.4 293.1L47.5 294.1L35.7 300.6L33.5 302.4L34.6 300.6L37.1 299.4L38.9 298.4L40.0 297.6L41.4 296.6L46.8 294.3L47.9 293.1Z', LAKES = 'M292.0 98.1L300.0 95.7L304.5 101.7L304.0 112.4L299.0 118.3L295.0 112.4L291.5 104.1ZM290.0 229.5L296.0 230.6L299.0 249.4L296.0 267.0L293.0 284.6L286.0 291.6L280.0 282.3L279.0 267.0L284.0 247.1Z';
  const merc = y => Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) * 180 / Math.PI, mapX = lon => (lon - 32.6) * 100, mapY = lat => (merc(33.7) - merc(lat)) * 100;
  const IMG = [-83.37, -100.48, 609.85, 599.9], MAP_H = 504.8;
  // name beside the dot: which side has room
  const SPOTS = { hermon: 1, haifa: -1, tiberias: 1, 'tel-aviv': -1, jerusalem: 1, 'beer-sheva': -1, 'mitzpe-ramon': -1, eilat: -1 };
  const radar = { at: [], pic: {}, i: -1, view: 'rain', timer: 0, asked: false };
  const clockOf = f => f ? f.slice(8, 10) + ':' + f.slice(10) : '';
  function mapHTML(){
    const dots = data.cities.filter(c => SPOTS[c.id]).map(c => {
      const x = mapX(c.lon), y = mapY(c.lat), s = SPOTS[c.id], h = hoursOf(c)[0], ok = known(h.w, h.d);
      return `<g class="spot"><circle cx="${x}" cy="${y}" r="3"/><text x="${x + s * 9}" y="${y + 4.500}" text-anchor="${s > 0 ? 'start' : 'end'}">${esc(c.name)}</text></g>${ok ? `<g class="wind" transform="translate(${x} ${Math.min(y, MAP_H - 24)})"><g transform="rotate(${h.d + 180})"><path style="--s:${(2.600 - Math.min(h.w, 50) / 30).toFixed(2)}s" d="M0 ${9 + Math.min(h.w, 50) * .2}V${-9 - Math.min(h.w, 50) * .2}m-6 7l6-7 6 7"/></g><text x="${s * 17}" y="6" text-anchor="${s > 0 ? 'start' : 'end'}"><tspan class="n">${h.w}</tspan></text><text class="c" x="${s * 17}" y="19" text-anchor="${s > 0 ? 'start' : 'end'}">${esc(c.name)}</text></g>` : ''}`;
    }).join('');
    return `<div class="wx-mh"><h2></h2><p></p><div class="wx-tabs" role="group" aria-label="מה להציג במפה"><button type="button" data-view="rain">גשם</button><button type="button" data-view="wind">רוח</button></div></div>
      <div class="wx-mb"><div class="wx-ms"><svg viewBox="0 0 400 ${MAP_H}" aria-hidden="true"><path class="land" d="${LAND_MAP}"/><path class="lake" d="${LAKES}"/></svg><canvas width="1200" height="${Math.round(MAP_H * 3)}" aria-hidden="true"></canvas><svg class="top" viewBox="0 0 400 ${MAP_H}" direction="ltr" aria-hidden="true">${dots}</svg></div>
      <div class="wx-play"><button type="button" data-play aria-label="הפעלה"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></button><input type="range" min="0" max="0" value="0" aria-label="שעת התמונה"><b></b></div>
      <div class="wx-key"><span>חלש</span><i></i><span>חזק</span></div></div>`;
  }
  // The service paints light rain blue and green, heavy rain yellow, red and purple. Here: blue, white, orange
  const STEP = [[51, 92, 255], [120, 160, 255], [255, 255, 255], [255, 170, 120], [255, 51, 5]];
  function strength(r, g, b){
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b); if(!d) return 2;
    let h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    return h > 290 || h < 22 ? 4 : h < 52 ? 3 : h < 100 ? 2 : h < 165 ? 1 : h < 262 ? 0 : 4;
  }
  function paint(img){
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const p = x.getImageData(0, 0, c.width, c.height), a = p.data;
    for(let i = 0; i < a.length; i += 4) if(a[i + 3]){ const s = STEP[strength(a[i], a[i + 1], a[i + 2])]; a[i] = s[0]; a[i + 1] = s[1]; a[i + 2] = s[2]; a[i + 3] = 255; }
    x.putImageData(p, 0, 0);
    // where it is raining: any rain within about six kilometres of the city
    c.wet = data.cities.filter(t => {
      const cx = Math.round((mapX(t.lon) - IMG[0]) / IMG[2] * c.width), cy = Math.round((mapY(t.lat) - IMG[1]) / IMG[3] * c.height), r = 9; let n = 0;
      for(let yy = cy - r; yy <= cy + r; yy++) for(let xx = cx - r; xx <= cx + r; xx++) if(a[(yy * c.width + xx) * 4 + 3]) n++;
      return n > 7;
    }).map(t => t.name);
    return c;
  }
  const picOf = f => radar.pic[f] = radar.pic[f] || new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(paint(i)); i.onerror = () => { delete radar.pic[f]; no(new Error(f)); }; i.src = '/api/spot-radar?at=' + f; });
  const join = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ו' + (/^[A-Z\d]/.test(l[l.length - 1]) ? '־' : '') + l[l.length - 1];
  async function show(i){
    const box = document.querySelector('.wx-map'); if(!box) return;
    radar.i = i; const f = radar.at[i], range = box.querySelector('input');
    range.max = Math.max(0, radar.at.length - 1); range.value = i; range.setAttribute('aria-valuetext', clockOf(f)); box.querySelector('.wx-play b').textContent = clockOf(f);
    const c = await picOf(f).catch(() => null); if(!c || radar.i !== i) return;
    const k = box.querySelector('canvas'), x = k.getContext('2d'); x.clearRect(0, 0, k.width, k.height); x.imageSmoothingEnabled = true; x.drawImage(c, ...IMG.map(v => v * 3));
    if(i === radar.at.length - 1){ radar.wet = c.wet; radar.last = f; say(); }
  }
  function say(){
    const box = document.querySelector('.wx-map'); if(!box) return;
    const wind = radar.view === 'wind', h = box.querySelector('h2'), p = box.querySelector('p');
    box.classList.toggle('is-wind', wind); box.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === radar.view));
    if(wind){
      const top = data.cities.map(c => ({ n: c.name, w: hoursOf(c)[0].w })).filter(c => known(c.w)).sort((a, b) => b.w - a.w)[0];
      h.textContent = 'לאן נושבת הרוח'; p.textContent = top ? `הכי חזק עכשיו: ${top.n}, ${top.w} קמ״ש` : '';
    } else {
      h.textContent = 'איפה יורד גשם'; const w = radar.wet;
      p.textContent = radar.bad ? 'המכ״ם לא זמין כרגע. נסו שוב בעוד כמה דקות' : !w ? 'טוענים את המכ״ם…' : w.length ? `ב־${clockOf(radar.last)} ירד גשם באזור ${join(w.slice(0, 4))}${w.length > 4 ? ' ובעוד מקומות' : ''}` : `ב־${clockOf(radar.last)} לא ירד גשם בערים הגדולות`;
    }
  }
  const stop = () => { clearInterval(radar.timer); radar.timer = 0; document.querySelector('[data-play]')?.setAttribute('aria-label', 'הפעלה'); document.querySelector('.wx-map')?.classList.remove('on'); };
  function play(){
    if(radar.timer) return stop(); if(radar.at.length < 2) return;
    document.querySelector('.wx-map').classList.add('on'); document.querySelector('[data-play]').setAttribute('aria-label', 'עצירה');
    if(radar.i === radar.at.length - 1) show(0);
    let hold = 0; radar.timer = setInterval(() => { if(!document.querySelector('.wx-map')) return stop(); if(radar.i < radar.at.length - 1) show(radar.i + 1); else if(++hold > 3){ hold = 0; show(0); } }, 420);
  }
  function startMap(){
    const box = document.querySelector('.wx-map'); if(!box) return; say();
    box.addEventListener('click', e => { const v = e.target.closest('[data-view]'); if(v){ radar.view = v.dataset.view; if(radar.view === 'wind') stop(); say(); } if(e.target.closest('[data-play]')) play(); });
    box.querySelector('input').addEventListener('input', e => { stop(); show(+e.target.value); });
    if(radar.at.length) return show(radar.i);
    if(radar.asked) return;
    // the pictures are asked for only when the map is near
    new IntersectionObserver((l, o) => { if(!l.some(x => x.isIntersecting)) return; o.disconnect(); if(radar.asked) return; radar.asked = true;
      fetch('/api/spot-radar').then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(async d => { radar.at = d.frames; await show(d.frames.length - 1); for(const f of [...d.frames].reverse()) await picOf(f).catch(() => {}); }).catch(() => { radar.bad = true; say(); });
    }, { rootMargin: '600px' }).observe(box);
  }

  // 1d. rain since the season began
  function seasonHTML(){
    const s = data.season; if(!s?.rows?.length) return '';
    const top = [...s.rows].sort((a, b) => b[3] - a[3])[0], usual = v => v >= 195 && v <= 205 ? 'כפול מהרגיל' : v >= 150 ? `פי ${(v / 100).toFixed(1)} מהרגיל` : v > 105 ? `${v - 100}% יותר מהרגיל` : v < 95 ? `${100 - v}% פחות מהרגיל` : 'כמו בכל שנה';
    return `<section class="wx-season"><h2>כמה גשם ירד העונה</h2><p>${top[0] === 'אשדוד' ? 'באשדוד' : 'ב' + esc(top[0])} כבר ירד ${top[3]}% מהגשם של חורף שלם</p>
      <div class="wx-rows">${s.rows.map(([n, mm, now, all]) => `<div${n === top[0] ? ' class="top"' : ''}><b>${esc(n)}</b><small>${usual(now)}</small><span class="wx-n">${mm}</span><i>מ״מ</i><u style="--w:${Math.min(100, all)}%"></u></div>`).join('')}</div>
      <p class="wx-note">הפס: כמה מהגשם של חורף ממוצע כבר ירד. נכון ל־${part({ day:'numeric', month:'long' }, s.till + 'T12:00:00Z')}, לפי <a href="${s.url}" target="_blank" rel="noopener">סיכום השירות המטאורולוגי</a></p></section>`;
  }

  // 2. a slide in the reels, over a photo of the same weather
  const UN = 'https://images.unsplash.com/photo-', REF = '?utm_source=spot&utm_medium=referral', SIZE = '?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=1080&h=1920';
  const PIC = {
    sun: ['1528984063924-226bc3e4be1a', 'Toa Heftiba', 'heftiba', 'חוף תל אביב'], cloud: ['1652693780920-1d69c55939da', 'Levi Meir Clancy', 'levimeirclancy', 'עננים מעל תל אביב'],
    rain: ['1787055923485-e404c0d686b6', 'Michael Shtern', '', 'גשם ברחוב'], storm: ['1605727216801-e27ce1d0cc28', 'Tasos Mansour', 'mantasos', 'ברקים מעל עיר'], night: ['1544971587-b842c27f8e14', 'Shai Pal', 'shaipal', 'תל אביב בלילה'] };
  function slideHTMLwx(){
    const c = mine(), H = hoursOf(c), w = words(c), k = H[0].k, h = hourOf(Date.now()), dark = h >= 18 || h < 6;
    const p = PIC[k === 'storm' ? 'storm' : ['rain', 'shower', 'snow'].includes(k) ? 'rain' : dark ? 'night' : k === 'sun' ? 'sun' : 'cloud'];
    return `<article class="slide wx-slide" data-id="weather"><span class="ph bg"><img src="${UN + p[0] + SIZE}" alt="${p[3]}"></span><span class="scrim" aria-hidden="true"></span>
      <div class="wx-over">${cityBar(c)}<div class="wx-deg">${deg(H[0].c)}</div><h2>${lines(w.ask)}</h2><p>${esc(w.sub)}</p><a class="wx-more" href="/spot/weather">לתחזית המלאה<span aria-hidden="true"> ←</span></a>
      <span class="wx-credit">צילום: <a href="https://unsplash.com/${p[2] ? '@' + p[2] : ''}${REF}" target="_blank" rel="noopener">${p[1]}</a> / <a href="https://unsplash.com/${REF}" target="_blank" rel="noopener">Unsplash</a></span></div>
      <div class="wx-week">${c.days.map((d, i) => `<div><b>${dayOf(d, i)}</b><span role="img" aria-label="${SAY[d.k]}">${ic(d.k)}</span>${deg(d.hi)}<span class="wx-n lo">${d.lo}°</span></div>`).join('')}</div></article>`;
  }

  // 3. the whole country, for EARTH: the colder the bluer, and the reader's own city larger
  const HEAT = [[5, '#000A9E'], [10, '#0002C4'], [14, '#0003EA'], [17, '#4A00A8'], [20, '#6B0A8F'], [99, '#FF3305']];
  const LAND = ['hermon', 'haifa', 'tiberias', 'tel-aviv', 'jerusalem', 'beer-sheva', 'eilat'];
  function countryHTML(){
    const me = mine();
    return `<div class="wx-hd"><h2>מזג האוויר בארץ</h2><span>${part({ weekday:'long' }, Date.now())}</span></div>
      <div class="wx-land">${data.cities.filter(c => LAND.includes(c.id) || c === me).map(c => { const h = hoursOf(c)[0]; return `<a class="wx-row${c === me ? ' me' : ''}" style="background:${HEAT.find(x => h.c < x[0])[1]}${h.c >= 20 ? ';--ac:#fff' : ''}" href="/spot/weather?city=${c.id}"><span><b>${esc(c.name)}</b><small>${SAY[h.k]}</small></span>${ic(h.k)}${deg(h.c)}</a>`; }).join('')}</div>`;
  }

  const landHTML = () => countryHTML() + warnHTML() + SRC;

  // 4. the button at the top of the home page, and in the head of the computer version
  function drawButtons(){
    const c = mine(), h = hoursOf(c)[0], inside = `${ic(h.k)}${deg(h.c)}`, say = `מזג האוויר ב${c.name.replace(/^ה/, '')}: ${h.c} מעלות, ${SAY[h.k]}`;
    const b = document.querySelector('.f2-wx'); if(b){ b.innerHTML = inside; b.setAttribute('aria-label', say); }
    const t = document.querySelector('.w-bar time'); if(!t) return;
    let a = document.querySelector('.w-wx'); if(!a){ a = document.createElement('a'); a.className = 'w-wx'; a.href = '/spot/weather'; t.before(a); }
    a.innerHTML = inside; a.setAttribute('aria-label', say);
  }
  function draw(){
    if(!data) return;
    drawButtons();
    const page = document.getElementById('wxPage'); if(page){ stop(); page.innerHTML = pageHTML(); startMap(); }
    const land = document.querySelector('.b-wx'); if(land){ land.innerHTML = landHTML(); if(land.hidden){ land.hidden = false; if(location.hash === '#land') setTimeout(() => land.scrollIntoView(), 700); } }
    const s = document.querySelector('.wx-slide'); if(s){ const live = s.classList.contains('live'); s.outerHTML = slideHTMLwx(); const again = document.querySelector('.wx-slide'); if(live) again.classList.add('live'); if(seen) seen(again); }
  }

  // the choice of a city is kept on this device; the location is used here only and is not sent anywhere
  function openPick(then){
    const now = mine().id;
    document.body.insertAdjacentHTML('beforeend', `<div class="wx-pick" role="dialog" aria-modal="true" aria-label="בחירת עיר"><header><h2>איפה אתם?</h2><button type="button" data-x>סגירה</button></header>
      ${navigator.geolocation ? '<button type="button" class="near" data-near>לפי המיקום שלי</button>' : ''}<div>${data.cities.map(c => `<button type="button" data-city="${c.id}" aria-pressed="${c.id === now}"><b>${esc(c.name)}</b>${deg(hoursOf(c)[0].c)}</button>`).join('')}</div></div>`);
    const box = document.querySelector('.wx-pick'), back = document.activeElement, shut = () => { box.remove(); document.removeEventListener('keydown', key); back?.focus?.({ preventScroll:true }); if(then) then(); };
    const key = e => { if(e.key === 'Escape') shut(); };
    const set = id => { FS.set('city', [id]); shown = ''; if(/[?&]city=/.test(location.search)) history.replaceState(null, '', location.pathname); draw(); shut(); };
    document.addEventListener('keydown', key); box.querySelector('[data-x]').focus({ preventScroll:true });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      if('x' in b.dataset) return shut();
      if(b.dataset.city) return set(b.dataset.city);
      b.textContent = 'מחפש…';
      navigator.geolocation.getCurrentPosition(({ coords: { latitude: y, longitude: x } }) => set([...data.cities].sort((a, c) => Math.hypot(a.lat - y, (a.lon - x) * .85) - Math.hypot(c.lat - y, (c.lon - x) * .85))[0].id), () => { b.textContent = 'לא הצלחנו למצוא. בחרו עיר מהרשימה'; }, { timeout: 8000 });
    });
  }
  document.addEventListener('click', e => { if(e.target.closest('[data-wx-pick]')) openPick(); });

  let seen = null;                                          // the reels page watches the card; a card drawn again is watched again
  window.WX = {
    // the third slide of the feed, or two after the one on screen if the forecast came late
    slide(feed, watch){
      seen = watch;
      const put = () => {
        if(!data || feed.querySelector('.wx-slide')) return;
        const all = [...feed.querySelectorAll('.slide')], at = all.findIndex(s => s.classList.contains('live')); if(!all.length) return;
        all[Math.min(all.length - 1, Math.max(1, at + 1))].insertAdjacentHTML('afterend', slideHTMLwx()); watch(feed.querySelector('.wx-slide'));
      };
      const still = feed.firstElementChild; put(); load().then(() => { if(feed.firstElementChild === still) put(); }).catch(() => {});
    },
    draw, load, pick: openPick, city: () => data ? mine().name : '',
    page(){ shown = new URLSearchParams(location.search).get('city') || ''; draw(); load().then(draw).catch(() => { if(!data) document.getElementById('wxPage').innerHTML = '<div class="chan-empty">התחזית לא נטענה. רעננו בעוד רגע</div>'; }); },
  };
  const start = () => { draw(); load().then(draw).catch(() => {}); };
  if(!document.getElementById('wxPage')) document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
  matchMedia('(min-width:1000px)').addEventListener('change', () => setTimeout(draw));
})();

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
  const SRC = '<p class="wx-src">תחזית: <a href="https://ims.gov.il" target="_blank" rel="noopener">השירות המטאורולוגי הישראלי</a> ו-<a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>)</p>';

  const lines = t => t.split('. ').map((x, i, l) => `<span>${esc(x)}${i < l.length - 1 ? '. ' : ''}</span>`).join('');     // a line breaks between sentences first

  // 1. the full page: now, what to do, the next hours, five days
  function pageHTML(){
    const c = mine(), H = hoursOf(c), w = words(c), lo = Math.min(...c.days.map(d => d.lo)), hi = Math.max(...c.days.map(d => d.hi)), at = v => (v - lo) / Math.max(1, hi - lo) * 100;
    return `<div class="wx-page"><section class="wx-now">${cityBar(c)}<div class="wx-big">${deg(H[0].c)}<span class="wx-live">${ic(H[0].k)}</span></div>
      <h1>${lines(w.head)}</h1><p>${esc(w.sub)}</p>
      <div class="wx-hrs" tabindex="0" aria-label="השעות הקרובות">${H.slice(0, 13).map((h, i) => `<div><i>${i ? String(hourOf(h.t)).padStart(2, '0') + ':00' : 'עכשיו'}</i>${ic(h.k)}${deg(h.c)}</div>`).join('')}</div></section>
      <section class="wx-days">${c.days.map((d, i) => `<div><b>${dayOf(d, i)}</b><span role="img" aria-label="${SAY[d.k]}">${ic(d.k)}</span><span class="wx-n lo">${d.lo}°</span><u style="--r:${at(d.lo)}%;--l:${100 - at(d.hi)}%"></u>${deg(d.hi)}</div>`).join('')}</section>
      ${warnHTML()}<a class="wx-all" href="/spot/ch?id=earth#land">מזג האוויר בכל הארץ<span aria-hidden="true">←</span></a><section class="wx-country">${countryHTML()}</section>${SRC}</div>`;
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
    const page = document.getElementById('wxPage'); if(page) page.innerHTML = pageHTML();
    const land = document.querySelector('.b-wx'); if(land){ land.innerHTML = landHTML(); if(land.hidden){ land.hidden = false; if(location.hash === '#land') setTimeout(() => land.scrollIntoView(), 700); } }
    const s = document.querySelector('.wx-slide'); if(s){ const live = s.classList.contains('live'); s.outerHTML = slideHTMLwx(); if(live) document.querySelector('.wx-slide').classList.add('live'); }
  }

  // the choice of a city is kept on this device; the location is used here only and is not sent anywhere
  function openPick(){
    const now = mine().id;
    document.body.insertAdjacentHTML('beforeend', `<div class="wx-pick" role="dialog" aria-modal="true" aria-label="בחירת עיר"><header><h2>איפה אתם?</h2><button type="button" data-x>סגירה</button></header>
      ${navigator.geolocation ? '<button type="button" class="near" data-near>לפי המיקום שלי</button>' : ''}<div>${data.cities.map(c => `<button type="button" data-city="${c.id}" aria-pressed="${c.id === now}"><b>${esc(c.name)}</b>${deg(hoursOf(c)[0].c)}</button>`).join('')}</div></div>`);
    const box = document.querySelector('.wx-pick'), back = document.activeElement, shut = () => { box.remove(); document.removeEventListener('keydown', key); back?.focus?.({ preventScroll:true }); };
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

  window.WX = {
    // the third slide of the feed, or two after the one on screen if the forecast came late
    slide(feed, watch){
      const put = () => {
        if(!data || feed.querySelector('.wx-slide')) return;
        const all = [...feed.querySelectorAll('.slide')], at = all.findIndex(s => s.classList.contains('live')); if(!all.length) return;
        all[Math.min(all.length - 1, Math.max(1, at + 1))].insertAdjacentHTML('afterend', slideHTMLwx()); watch(feed.querySelector('.wx-slide'));
      };
      const still = feed.firstElementChild; put(); load().then(() => { if(feed.firstElementChild === still) put(); }).catch(() => {});
    },
    draw, load,
    page(){ shown = new URLSearchParams(location.search).get('city') || ''; draw(); load().then(draw).catch(() => { if(!data) document.getElementById('wxPage').innerHTML = '<div class="chan-empty">התחזית לא נטענה. רעננו בעוד רגע</div>'; }); },
  };
  const start = () => { draw(); load().then(draw).catch(() => {}); };
  if(!document.getElementById('wxPage')) document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
  matchMedia('(min-width:1000px)').addEventListener('change', () => setTimeout(draw));
})();

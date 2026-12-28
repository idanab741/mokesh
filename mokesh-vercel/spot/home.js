// FLOW home page: the blocks only the home page has, and which story goes where.
// Every block draws from the same published stories; no story appears in two blocks
// (the NOW ticker is the exception: it is a list of headlines, not a block of stories).

// Countries a reader can choose from in "העולם עכשיו". This list is ours: a country is
// offered only if it is here AND has a published story marked with it.
const COUNTRIES = [
  { id:'us', name:'ארה״ב',        tz:'America/New_York', img:'1534430480872-3498386e7856' },
  { id:'uk', name:'בריטניה',      tz:'Europe/London',    img:'1529655683826-aba9b3e77383' },
  { id:'jp', name:'יפן',          tz:'Asia/Tokyo',       img:'1540959733332-eab4deabeeaf' },
  { id:'kr', name:'דרום קוריאה',  tz:'Asia/Seoul',       img:'1538485399081-7191377e8241' },
  { id:'fr', name:'צרפת',         tz:'Europe/Paris',     img:'1502602898657-3e91760cbb34' },
  { id:'it', name:'איטליה',       tz:'Europe/Rome',      img:'1552832230-c0197dd311b5' },
  { id:'gr', name:'יוון',         tz:'Europe/Athens',    img:'1570077188670-e3a8d69ac5ff' },
  { id:'de', name:'גרמניה',       tz:'Europe/Berlin',    img:'1560969184-10fe8719e047' },
  { id:'au', name:'אוסטרליה',     tz:'Australia/Sydney', img:'1506973035872-a4ec16b8e8d9' },
  { id:'hk', name:'הונג קונג',    tz:'Asia/Hong_Kong',   img:'1536599018102-9f803c140fc1' },
  { id:'ph', name:'פיליפינים',    tz:'Asia/Manila',      img:'1518509562904-e7ef99cdcc86' }
];
const WORLD_ROWS = 5;                                       // countries shown before the reader chooses
const photoHTML = (a, cls = '') => `<span class="ph ${cls}" data-q="${esc(a.q)}" data-q2="${esc(imgQ2(a))}" data-topic="${esc(a.topic || '')}"><img class="ph-base" src="${esc(cdnFor(a))}" alt=""></span>`;
const labelOf = a => ((SPOT.topics || []).find(t => t.id === a.topic) || {}).label || '';

/* ---------- which story goes where ---------- */
function worldCountries(arts){ return COUNTRIES.filter(c => arts.some(a => a.country === c.id)); }
function chosenCountries(arts){
  const open = worldCountries(arts), mine = FS.get('countries');
  const picked = open.filter(c => mine.includes(c.id));
  return picked.length ? picked : open.slice(0, WORLD_ROWS);
}
// Topics the reader opened, saved or liked count towards "בשבילך"; with no history it is a varied mix.
function forYou(pool, n){
  const score = {};
  FS.get('reads').forEach(t => { score[t] = (score[t] || 0) + 1; });
  [...FS.get('saved'), ...FS.get('liked')].forEach(id => { const a = articleOf(id); if(a) score[a.topic] = (score[a.topic] || 0) + 2; });
  const out = [], used = {};
  while(out.length < n && out.length < pool.length){
    let best = null, top = -Infinity;
    pool.forEach((a, i) => {
      if(out.includes(a)) return;
      const s = (score[a.topic] || 0) / (1 + (used[a.topic] || 0)) - (used[a.topic] || 0) * .6 - i * .01;
      if(s > top){ top = s; best = a; }
    });
    out.push(best); used[best.topic] = (used[best.topic] || 0) + 1;
  }
  return out;
}
function planHome(arts){
  let left = [...arts];
  const take = list => { left = left.filter(a => !list.includes(a)); return list; };
  const lead = take(left.filter(a => !a.pick).slice(0, 4));
  const pick = take(left.filter(a => a.pick).slice(0, 1))[0];
  const world = chosenCountries(arts).map(c => ({ c, a: left.find(a => a.country === c.id) })).filter(w => w.a);
  take(world.map(w => w.a));
  const you = take(forYou(left, 5));
  const five = take([...left].sort((a, b) => readTime(a) - readTime(b)).slice(0, 5));
  const hot = take(left.slice(0, 8));
  return { lead, pick, world, you: you.length > 2 ? you : [], five: five.length > 2 ? five : [], hot, more: left.slice(0, 6) };
}

/* ---------- NOW: a headline ticker that never ends ---------- */
const tickWhen = at => {
  const d = at && new Date(at);
  if(!d || isNaN(d)) return '';
  return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit' }) : `${d.getDate()}.${d.getMonth() + 1}`;
};
// The rolling line is one big button: the stories themselves are links in the list under it.
const tickItem = (at, text) => `<span><b>${tickWhen(at)}</b>${esc(text)}</span>`;
const tickRun = html => `<div>${html}</div><div>${html}</div>`;
const byTime = arts => [...arts].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
const newsRun = arts => byTime(arts).slice(0, 8).map(a => tickItem(a.created_at, a.title)).join('');
const LIST = 6;                                             // stories in the open list; the NOW channel has them all
function agoText(at){
  const d = at && new Date(at);
  if(!d || isNaN(d)) return '';
  const min = Math.floor((Date.now() - d) / 60000), clock = d.toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit' });
  if(min < 1) return 'עכשיו';
  if(min < 60) return min === 1 ? 'לפני דקה' : `לפני ${min} דקות`;
  if(d.toDateString() === new Date().toDateString()) return clock;
  if(d.toDateString() === new Date(Date.now() - 864e5).toDateString()) return `אתמול, ${clock}`;
  return `${d.getDate()}.${d.getMonth() + 1}, ${clock}`;
}
let hotNow = [];                                            // the dramatic events being shown, if any
function newsList(arts){
  const card = (href, title, at, hot) => {
    const out = href && href[0] !== '/', tag = href ? 'a' : 'div';
    return `<${tag} class="nw${hot ? ' nw-hot' : ''}"${href ? ` href="${esc(href)}"` : ''}${out ? ' target="_blank" rel="noopener"' : ''}><strong>${esc(title)}</strong><time>${agoText(at)}</time></${tag}>`;
  };
  return hotNow.map(a => card(/^(https:\/\/|\/spot\/)/.test(a.url || '') ? a.url : '', a.title, a.starts_at, true)).join('')
    + byTime(arts).slice(0, LIST).map(a => card(articleUrl(a), a.title, a.created_at)).join('')
    + '<a class="nw-all" href="/spot/ch?id=now">לכל המבזקים</a>';
}
function tickerHTML(arts){
  return `<section class="tick" aria-label="NOW מבזקים"><button class="tk-open" aria-expanded="false" aria-controls="newsList"><span class="tk-logo"><img src="/spot/assets/chan-now-m.png" alt="NOW"><b>מבזקים</b></span>
    <span class="tk-win" aria-hidden="true"><span class="tk-run">${tickRun(newsRun(arts))}</span></span><span class="tk-close">סגירה</span><svg class="tk-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8l8 8 8-8"/></svg></button><span class="tk-say" role="alert"></span></section>
    <div class="nw-box" id="newsList" inert><div><div class="nw-in"></div></div></div>`;
}
// A tap anywhere on the line opens the list under it and pushes the page down; a push only rolls it.
function mountNewsList(arts){
  const tick = document.querySelector('.tick'), box = document.getElementById('newsList');
  if(!tick) return;
  const btn = tick.querySelector('.tk-open');
  btn.addEventListener('click', e => {
    if(e.defaultPrevented) return;
    const open = !tick.classList.contains('open');
    if(open) box.querySelector('.nw-in').innerHTML = newsList(arts);
    tick.classList.toggle('open', open); box.classList.toggle('open', open);
    box.inert = !open; btn.setAttribute('aria-expanded', open);
  });
}
// When something dramatic happens around the reader the whole line turns red and shows only
// that, until it is over. Asked once a minute, and only while the page is being looked at.
function mountAlerts(arts){
  const tick = document.querySelector('.tick');
  if(!tick) return;
  const run = tick.querySelector('.tk-run'), say = tick.querySelector('.tk-say');
  const demo = new URLSearchParams(location.search).get('alert') === 'demo';
  let shown = '', asked = 0;
  const show = list => {
    const key = list.map(a => a.id + a.title).join('|');
    if(key === shown) return;
    shown = key; hotNow = list;
    tick.classList.toggle('hot', !!list.length);
    let html = newsRun(arts);
    if(list.length){
      const once = list.map(a => tickItem(a.starts_at, a.title)).join('');
      html = once.repeat(Math.max(1, Math.ceil(6 / list.length)));             // enough to fill the line
    }
    run.innerHTML = tickRun(html);
    if(tick.classList.contains('open')) document.querySelector('.nw-in').innerHTML = newsList(arts);
    say.textContent = list.map(a => a.title).join('. ');
    dispatchEvent(new Event('resize'));                                         // the roller measures itself again
  };
  const ask = async () => {
    if(document.hidden || Date.now() - asked < 55000) return;
    asked = Date.now();
    try { const r = await fetch('/api/spot-alert'); if(r.ok) show((await r.json()).alerts || []); } catch(e){}   // on a failure, keep what is shown
  };
  if(demo){ setTimeout(() => show([{ id:'demo', title:'זו הדגמה בלבד: כך ייראה מבזק דרמטי באזור שלכם', starts_at: new Date() }]), 1500); return; }
  ask(); setInterval(ask, 5000); document.addEventListener('visibilitychange', ask);
}
// It always rolls by itself; a finger can hold it, or push it forward and back, and it
// glides from the push into its own pace.
function mountTicker(){
  const win = document.querySelector('.tk-win'), run = document.querySelector('.tk-run');
  if(!run) return;
  const PACE = calmMotion() ? 0 : .062;                     // px per ms
  let w = 0, x = 0, v = PACE, last = 0, id = null, x0 = 0, px = 0, pt = 0, moved = false;
  const size = () => { w = run.firstElementChild.getBoundingClientRect().width; };
  const put = () => { if(w) x = ((x % w) + w) % w; run.style.transform = `translate3d(${x}px,0,0)`; };
  size(); if(document.fonts) document.fonts.ready.then(size); addEventListener('resize', size);
  requestAnimationFrame(function step(t){
    const dt = Math.min(50, t - (last || t)); last = t;
    if(id === null && (v || PACE)){ v += (PACE - v) * Math.min(1, dt / 420); if(Math.abs(v) < .002 && !PACE) v = 0; x += v * dt; put(); }
    requestAnimationFrame(step);
  });
  win.addEventListener('pointerdown', e => {
    if(e.pointerType === 'mouse' && e.button) return;
    id = e.pointerId; x0 = px = e.clientX; pt = performance.now(); v = 0; moved = false;
  });
  win.addEventListener('pointermove', e => {
    if(e.pointerId !== id) return;
    if(!moved){ if(Math.abs(e.clientX - x0) < 6) return; moved = true; try { win.setPointerCapture(id); } catch(_){} }
    const now = performance.now(), d = e.clientX - px, dt = Math.max(1, now - pt);
    x += d; put(); v = .6 * v + .4 * (d / dt); px = e.clientX; pt = now;
  });
  const up = e => {
    if(e.pointerId !== id) return;
    id = null;
    v = moved && performance.now() - pt < 90 ? Math.max(-3, Math.min(3, v)) : 0;
  };
  win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up);
  win.addEventListener('lostpointercapture', e => { if(e.target === win) up(e); });   // the link under the finger lets go first
  win.addEventListener('pointerleave', e => { if(!moved) up(e); });
  win.addEventListener('click', e => { if(moved){ e.preventDefault(); moved = false; } });
  win.addEventListener('dragstart', e => e.preventDefault());
}

/* ---------- בשבילך: a deck of five cards ---------- */
const deckColor = a => {
  const c = channelForTopic(a.topic), bg = c && CHAN_BG[c.id];
  if(!bg) return '#FF3305';
  const [r, g, b] = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
  return r > 235 && g > 235 ? c.accent : bg;               // near-white brand grounds would vanish on the page
};
function deckHTML(list){
  return `<section class="deck" aria-label="בשבילך, החליקו לכתבה הבאה">${list.map((a, i) =>
    `<a class="dk" href="${articleUrl(a)}" style="--c:${deckColor(a)}" draggable="false">${photoHTML(a)}<span class="dk-ov"></span>
      <span class="dk-n"><b>${i + 1}</b>/${list.length}</span><span class="dk-t"><span>${esc(labelOf(a))}</span><strong>${esc(a.title)}</strong></span><span class="dk-c"></span></a>`).join('')}</section>`;
}
function mountDeck(){
  const box = document.querySelector('.deck');
  if(!box) return;
  const cards = [...box.children], n = cards.length;
  let at = 0, id = null, x0 = 0, y0 = 0, dx = 0, t0 = 0, moved = false, busy = false;
  const lay = () => cards.forEach((c, i) => {
    const p = (i - at + n) % n;
    c.dataset.p = Math.min(p, 3); c.style.zIndex = n - p; c.style.transform = '';
    c.tabIndex = p ? -1 : 0;
  });
  const next = way => {
    const c = cards[at]; busy = true;
    c.style.transition = 'transform .32s cubic-bezier(.4,0,.8,.6)';
    c.style.transform = `translateX(${way * (innerWidth + 40)}px) rotate(${way * 7}deg)`;
    setTimeout(() => { c.style.transition = 'none'; at = (at + 1) % n; lay(); c.offsetWidth; c.style.transition = ''; busy = false; }, 300);
  };
  box.addEventListener('pointerdown', e => {
    if(busy || (e.pointerType === 'mouse' && e.button)) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; moved = false; t0 = performance.now();
  });
  box.addEventListener('pointermove', e => {
    if(e.pointerId !== id) return;
    dx = e.clientX - x0;
    if(!moved && Math.abs(dx) > 8){ moved = true; try { box.setPointerCapture(id); } catch(_){} }
    if(moved){ const c = cards[at]; c.style.transition = 'none'; c.style.transform = `translateX(${dx}px) rotate(${dx / 60}deg)`; }
  });
  const end = (e, off) => {
    if(e.pointerId !== id) return;
    id = null; cards[at].style.transition = '';
    if(!moved) return;
    const quick = Math.abs(dx) / (performance.now() - t0) > .35 && Math.abs(dx) > 24;
    if(!off && (quick || Math.abs(dx) > box.clientWidth * .25)) next(Math.sign(dx)); else cards[at].style.transform = '';
  };
  box.addEventListener('pointerup', e => end(e, false));
  box.addEventListener('pointercancel', e => end(e, true));
  // a swipe is not a tap; and only the front card opens a story
  box.addEventListener('click', e => { if(moved || busy){ e.preventDefault(); moved = false; } });
  box.addEventListener('dragstart', e => e.preventDefault());
  box.addEventListener('keydown', e => { if(e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ e.preventDefault(); if(!busy) next(e.key === 'ArrowLeft' ? -1 : 1); } });
  lay();
}

/* ---------- 5 דקות פנויות?: five short stories, one screen each ---------- */
const STORY_MS = 7000;
function storyHTML(list){
  return `<section class="st5" aria-label="חמישה סיפורים קצרים" style="--ms:${STORY_MS}ms">
    ${list.map(a => `<div class="st-s">${photoHTML(a)}<span class="st-ov"></span></div>`).join('')}
    <div class="st-bars">${list.map(() => '<i><b></b></i>').join('')}</div><div class="st-n"></div>
    <button class="st-b st-prev" aria-label="הסיפור הקודם"></button><button class="st-b st-next" aria-label="הסיפור הבא"></button>
    ${list.map((a, i) => `<a class="st-t" href="${articleUrl(a)}"><strong>${esc(a.title)}</strong><span>${esc(a.sub)}</span><em>${i + 1 < list.length ? 'הסיפור הבא: ' + esc(list[i + 1].title) : 'זה הסיפור האחרון להיום'}</em></a>`).join('')}
  </section>`;
}
function mountStories(){
  const box = document.querySelector('.st5');
  if(!box) return;
  const S = [...box.querySelectorAll('.st-s')], T = [...box.querySelectorAll('.st-t')], B = [...box.querySelectorAll('.st-bars i')], n = S.length;
  let at = 0;
  const show = i => {
    at = (i + n) % n;
    S.forEach((e, k) => e.classList.toggle('on', k === at));
    T.forEach((e, k) => { e.classList.toggle('on', k === at); e.tabIndex = k === at ? 0 : -1; });
    B.forEach((e, k) => { e.className = ''; e.offsetWidth; e.className = k < at ? 'full' : k === at ? 'now' : ''; });
    box.querySelector('.st-n').textContent = `${at + 1} מתוך ${n}`;
  };
  box.querySelector('.st-bars').addEventListener('animationend', () => show(at + 1));
  // sides turn the page (Hebrew reads right to left, so next is on the left); a swipe does too
  let x0 = null, y0 = 0, swiped = false;
  box.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; swiped = false; box.classList.add('hold'); });
  const up = e => {
    box.classList.remove('hold');
    if(x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if(e.type === 'pointerup' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y0)){ swiped = true; show(at + (dx > 0 ? 1 : -1)); }
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('pointerleave', up);
  box.addEventListener('click', e => { if(swiped){ e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
  box.addEventListener('dragstart', e => e.preventDefault());
  box.querySelector('.st-next').onclick = () => show(at + 1);
  box.querySelector('.st-prev').onclick = () => show(at - 1);
  show(0);
  // the clock runs only while the block is on screen
  if(!calmMotion() && 'IntersectionObserver' in window)
    new IntersectionObserver(es => box.classList.toggle('run', es[0].isIntersecting), { threshold: .6 }).observe(box);
}

/* ---------- העולם עכשיו: one story from each country the reader follows ---------- */
const clockIn = tz => new Date().toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit', timeZone: tz });
function worldRows(world){
  return world.map(({ c, a }) => `<a class="wd" href="${articleUrl(a)}">${photoHTML(a)}<span class="wd-b"><span class="wd-c">${esc(c.name)}<time data-tz="${c.tz}">${clockIn(c.tz)}</time></span><strong>${esc(a.title)}</strong></span></a>`).join('');
}
function worldHTML(world){
  return `<section class="world"><div id="worldRows">${worldRows(world)}</div><button class="wd-pick" id="wdPick">+ בחירת מדינות</button></section>`;
}
function mountWorld(arts){
  const btn = document.getElementById('wdPick');
  if(!btn) return;
  setInterval(() => document.querySelectorAll('.wd time').forEach(t => { t.textContent = clockIn(t.dataset.tz); }), 20000);
  btn.onclick = () => openCountries(arts, btn);
}
function openCountries(arts, opener){
  const open = worldCountries(arts), on = new Set(chosenCountries(arts).map(c => c.id));
  const d = document.createElement('div');
  d.className = 'cpick'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'בחירת מדינות');
  d.innerHTML = `<div class="cp-sheet"><header><h2>בחירת מדינות</h2><button class="cp-x" aria-label="סגירה"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <p>מאילו מדינות להביא לכם סיפורים?</p></header>
    <div class="cp-list">${open.map(c => `<button class="cp-c" data-id="${c.id}" aria-pressed="${on.has(c.id)}"><img src="https://images.unsplash.com/photo-${c.img}?w=360&h=250&fit=crop&q=75&fm=jpg" alt=""><b>${esc(c.name)}</b><i></i></button>`).join('')}</div>
    <button class="cp-ok"></button></div>`;
  const ok = d.querySelector('.cp-ok');
  const count = () => { ok.disabled = !on.size; ok.textContent = !on.size ? 'בחרו לפחות מדינה אחת' : on.size === 1 ? 'שמירה · מדינה אחת' : `שמירה · ${on.size} מדינות`; };
  const close = () => { d.classList.remove('in'); document.documentElement.style.overflow = ''; setTimeout(() => d.remove(), 260); opener.focus({ preventScroll: true }); };
  d.addEventListener('click', e => {
    const c = e.target.closest('.cp-c');
    if(c){ const id = c.dataset.id; on.has(id) ? on.delete(id) : on.add(id); c.setAttribute('aria-pressed', on.has(id)); count(); }
    if(e.target === d || e.target.closest('.cp-x')) close();
    if(e.target.closest('.cp-ok') && on.size){
      FS.set('countries', [...on]);
      const world = chosenCountries(arts).map(k => ({ c: k, a: arts.find(a => a.country === k.id && !a.pick) || arts.find(a => a.country === k.id) }));
      document.getElementById('worldRows').innerHTML = worldRows(world);
      fillImages(); close();
    }
  });
  d.addEventListener('keydown', e => { if(e.key === 'Escape') close(); });
  document.body.appendChild(d); document.documentElement.style.overflow = 'hidden';
  count();
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in')));
  d.querySelector('.cp-x').focus({ preventScroll: true });
}

/* ---------- בחירת העורך: only stories marked by the editor ---------- */
const pickHTML = a => `<a class="edp" href="${articleUrl(a)}">${photoHTML(a)}<span class="ed-t"><span>בחירת העורך</span><strong>${esc(a.title)}</strong><em>${esc(a.sub)}</em></span></a>`;

/* ---------- the page ---------- */
function renderHome(){
  const arts = (window.SPOT && SPOT.articles) || [], h = planHome(arts);
  let html = '';
  if(arts[0]) html += tickerHTML(arts) + leadHTML(h.lead);
  html += headHTML('לאן מחליקים?') + '<section class="cstage" id="cube" aria-label="ערוצי FLOW, החליקו לדפדוף"></section><div class="clabel" id="clabel"></div>';
  if(h.you.length) html += headHTML('בשבילך') + deckHTML(h.you);
  if(h.hot.length) html += headHTML('הכי חם עכשיו') + `<div class="srow">${h.hot.map(a => storyCardHTML(a)).join('')}</div>`;
  if(h.five.length) html += headHTML('5 דקות פנויות?') + storyHTML(h.five);
  if(h.world.length) html += headHTML('העולם עכשיו') + worldHTML(h.world);
  if(h.pick) html += pickHTML(h.pick);
  if(h.more.length) html += headHTML('עוד עכשיו') + `<div class="f2-grid">${h.more.map(hotCardHTML).join('')}</div>`;
  const tower = towerHTML(arts);
  if(tower) html += headHTML('כל הנושאים') + tower;
  document.getElementById('home').innerHTML = html + '<div class="f2-end"></div>';
  mountSpotCube('cube', null, 'clabel');
  mountTicker(); mountNewsList(arts); mountAlerts(arts); mountDeck(); mountStories(); mountWorld(arts);
  fillImages(); mountTower();
}

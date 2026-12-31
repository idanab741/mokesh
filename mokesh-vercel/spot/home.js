// FEED home page: the blocks only the home page has, and which story goes where.
// Every block draws from the same published stories; no story appears in two blocks
// (the NOW ticker is the exception: it is a list of headlines, not a block of stories).

// "העולם עכשיו" is what a country is busy with right now, not any story that mentions it.
// A story gets in with the mark `world` (what people there talk about, up to 3 days), and until
// a country has one, with a news story from there of the last 2 days. A country with neither is left out.
// (COUNTRIES itself is in spot.js: the reels page shows the names too)
const WORLD_ROWS = 5;                                       // countries shown before the reader chooses
const photoHTML = photoSpan;
const labelOf = a => ((SPOT.topics || []).find(t => t.id === a.topic) || {}).label || '';

/* ---------- which story goes where ---------- */
const marked = a => (a.blocks || []).includes('world');
const hoursOld = a => (Date.now() - new Date(a.created_at || 0)) / 36e5;
const hotStories = arts => arts.filter(a => a.country && a.country !== 'il' && (marked(a) ? hoursOld(a) < 72 : a.mag === 'now' && hoursOld(a) < 48))
  .sort((a, b) => marked(b) - marked(a) || new Date(b.created_at) - new Date(a.created_at));
const hotIn = (c, arts) => hotStories(arts).find(a => a.country === c.id);
// the countries with something going on, the hottest first
function worldCountries(arts){ return [...new Set(hotStories(arts).map(a => a.country))].map(id => COUNTRIES.find(c => c.id === id)).filter(Boolean); }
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
  const follow = FS.get('follow');                          // magazines chosen in the settings
  const out = [], used = {};
  while(out.length < n && out.length < pool.length){
    let best = null, top = -Infinity;
    pool.forEach((a, i) => {
      if(out.includes(a)) return;
      const s = (score[a.topic] || 0) / (1 + (used[a.topic] || 0)) - (used[a.topic] || 0) * .6 - i * .01 + (follow.includes(magOf(a)?.id) ? 2 : 0);
      if(s > top){ top = s; best = a; }
    });
    out.push(best); used[best.topic] = (used[best.topic] || 0) + 1;
  }
  return out;
}
// Up to three cards of "בשבילך" can be chosen by the desk (home-you), for three days.
const deskYou = list => list.filter(a => !a.pick && (a.blocks || []).includes('home-you') && Date.now() - new Date(a.created_at || a.date || 0) < 3 * 864e5)
  .sort((a, b) => (b.rank || 3) - (a.rank || 3)).slice(0, 3);
// The home page is about what came in now: a new story gets a push that fades within hours.
const justIn = a => 3 * Math.exp(-Math.max(0, Date.now() - new Date(a.created_at || a.date || 0)) / 144e5);
const homeHeat = a => heat(a) + justIn(a);
// The editor sets the top in the desk: slot 1 is the main story, 2 to 4 are the three beside it. What was set holds
// for one hour (scripts/spot/front-hold.sql) and then gives its place back; a very big security report (rank 5) that came later opens at once. An empty slot is filled by itself.
// The editor's rule: a security report about Israel always opens the site. Only when the last twelve hours have none
// does a story the desk marked (home-lead) open it, and after that the weightiest and newest piece of news.
const isFresh = a => Date.now() - new Date(a.created_at || a.date || 0) < 432e5;
const isLead = a => (a.blocks || []).includes('home-lead') && isFresh(a);
const isSecurity = a => { const b = a.blocks || []; return a.mag === 'now' && isFresh(a) && (b.includes('security') || (b.includes('now-1') && b.some(x => /^live:.*(איראן|לבנון|חיזבאללה|עזה|חמאס|תימן|סוריה)/.test(x)))); };
const byHeat = (a, b) => homeHeat(b) + shownCost(b) - homeHeat(a) - shownCost(a);   // a refresh does not move the big news from the top; only the leisure place changes
function opener(list){
  const can = list.filter(a => !a.pick && a.photo), now = can.filter(a => a.mag === 'now' && isFresh(a));
  const from = [can.filter(isSecurity), can.filter(isLead), now].find(l => l.length) || [];
  return [...from].sort(byHeat)[0] || can[0];
}
// The three beside it, each place with its own kind: two pieces of today's news, then travel or leisure at the bottom.
const LEISURE = { go: 1, bite: 0, frame: 0, echo: 0, life: 0 };
function underLead(list){
  const news = list.filter(a => a.mag === 'now' && isFresh(a)).sort(byHeat), rest = list.filter(a => a.mag !== 'now');
  const fun = rest.filter(a => a.mag in LEISURE && a.photo).sort((a, b) => homeHeat(b) + LEISURE[b.mag] - homeHeat(a) - LEISURE[a.mag])[0];
  const more = rest.filter(a => a !== fun);
  return { 2: news[0] || more.shift(), 3: news[1] || more.shift(), 4: fun || more.shift() };
}
// "5 דקות פנויות?" holds only long stories: the ones the desk marked (home-long) first, then the longest
// there are. A story under three minutes never gets in, and with fewer than three the block stays hidden.
const LONG_MIN = 3;
function longReads(list){
  const desk = a => (a.blocks || []).includes('home-long') ? 1 : 0;
  return list.filter(a => a.photo && readTime(a) >= LONG_MIN).sort((a, b) => desk(b) - desk(a) || readTime(b) - readTime(a)).slice(0, 5);
}
// "בחירת העורך": a story the editor marked (pick) holds the place for a day. After that the place changes
// by itself every four hours, between the longest full stories of the last days. All were approved by the editor.
const PICK_HOURS = 4;
function editorPick(list){
  const age = a => Date.now() - new Date(a.created_at || a.date || 0), marked = list.find(a => a.pick && age(a) < 864e5);
  if(marked) return marked;
  const can = list.filter(a => a.photo && (a.rank || 3) >= 4 && a.mag !== 'now' && age(a) < 3 * 864e5 && !(a.blocks || []).includes('home-long'))
    .sort((a, b) => readTime(b) - readTime(a) || (a.id < b.id ? -1 : 1)).slice(0, 12);
  return can[Math.floor(Date.now() / (PICK_HOURS * 36e5)) % (can.length || 1)];
}
function planHome(arts){
  let left = mixed(arts, homeHeat);
  const seen = new Set();                                   // photos already on the page: no section shows one again
  const take = list => { list.forEach(a => seen.add(photoKey(a))); left = left.filter(a => !list.includes(a) && !(a.photo && seen.has(photoKey(a)))); return list; };
  const set = {}; (SPOT.front || []).forEach(f => { const a = arts.find(x => x.id === f.article_id); if(a) set[f.slot] = a; });
  const held = (SPOT.front || []).find(f => f.slot === 1);
  if(set[1] && arts.some(a => a !== set[1] && a.photo && a.rank === 5 && isSecurity(a) && new Date(a.created_at) > new Date(held.at))) delete set[1];
  // a story of the whole day keeps the lowest of the three small places (home-side) until its hour (parts.until), unless the editor chose another
  const side = arts.find(a => (a.blocks || []).includes('home-side') && new Date((a.parts || {}).until || 0) > new Date());
  if(side && !set[4] && !Object.values(set).includes(side)) set[4] = side;
  const placed = Object.values(set), free = left.filter(a => !placed.includes(a));
  const first = set[1] || opener(free), live = liveEvents(arts), running = live.flatMap(e => e.list), chosen = deskYou(free.filter(a => a !== first && !running.includes(a)));
  const auto = underLead(onePhoto(free.filter(a => !a.pick && a !== first && !chosen.includes(a) && !running.includes(a)), new Set([first, ...placed].filter(Boolean).map(photoKey))));
  const lead = take([first, ...[2, 3, 4].map(n => set[n] || auto[n])].filter(Boolean));
  take(running);
  const open = left.filter(a => !chosen.includes(a) && !a.pick);
  const world = chosenCountries(open).map(c => ({ c, a: take([hotIn(c, left.filter(a => open.includes(a)))].filter(Boolean))[0] })).filter(w => w.a);
  const five = take(longReads(onePhoto(left.filter(a => !chosen.includes(a) && !a.pick), new Set(chosen.map(photoKey)))));
  const mine = take(chosen);
  const pick = take([editorPick(left)].filter(Boolean))[0];
  const you = take(forYou(onePhoto(left), 5 - mine.length));
  mine.forEach((a, i) => you.splice([0, 1, 3][i], 0, a));     // the reader's own stories stay between the desk's
  const hot = take(onePhoto(left).slice(0, 8));
  return { lead, live, pick, world, you: you.length > 2 ? you : [], five: five.length > 2 ? five : [], hot, more: onePhoto(left).slice(0, 6) };
}

/* ---------- NOW: a headline ticker that never ends ---------- */
const tickWhen = at => {
  const d = at && new Date(at);
  if(!d || isNaN(d)) return '';
  return withinDay(d) ? d.toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit' }) : `${d.getDate()}.${d.getMonth() + 1}`;
};
// The rolling line is one big button: the stories themselves are links in the list under it.
const tickItem = (at, text) => `<span><b>${tickWhen(at)}</b>${esc(text)}</span>`;
const tickRun = html => `<div>${html}</div><div>${html}</div>`;
const newsRun = arts => flashLine(arts, 14).map(f => tickItem(f.at, f.title)).join('');
const LIST = 9;                                             // at most; the screen decides how many really fit
let hotNow = [];                                            // the dramatic events being shown, if any
function newsList(arts){
  return hotNow.map(a => newsCard(safeLink(a.url), a.title, a.starts_at, true)).join('')
    + flashLine(arts, LIST).map(f => newsCard(f.href, f.title, f.at, false, f.src)).join('')
    + '<a class="nw-all" href="/spot/ch?id=now#flash">לכל המבזקים</a>';
}
// The open list is exactly one screen: from the line down to the bottom bar, with the button
// at its foot. As many stories as fit comfortably are kept, and they share the height evenly.
function fitNewsList(tick, inner){
  const bar = document.querySelector('.tabbar'), head = document.querySelector('.f2-nav');
  const room = (bar && bar.offsetHeight ? bar.getBoundingClientRect().top - 10 : innerHeight) - tick.offsetHeight - (head ? head.offsetHeight : 0);
  inner.style.height = 'auto';
  while(inner.scrollHeight > room && inner.querySelectorAll('.nw:not(.nw-hot)').length > 1) [...inner.querySelectorAll('.nw')].pop().remove();
  if(inner.scrollHeight <= room) inner.style.height = room + 'px';
}
function tickerHTML(arts){
  return `<section class="tick" aria-label="NOW מבזקים"><button class="tk-open" aria-expanded="false" aria-controls="newsList"><span class="tk-logo"><img src="/spot/assets/chan-now-m.svg" alt="NOW"><b>מבזקים</b></span>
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
    if(open){
      const inner = box.querySelector('.nw-in');
      inner.innerHTML = newsList(arts); fitNewsList(tick, inner);
      scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' });
    }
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
  const relist = () => { if(tick.classList.contains('open')) { const inner = document.querySelector('.nw-in'); inner.innerHTML = newsList(arts); fitNewsList(tick, inner); } };
  // New flashes: the line starts again from the newest one. A dramatic event keeps the line to itself.
  watchFlashes(tick, () => {
    relist();
    if(hotNow.length) return;
    const put = () => { if(hotNow.length) return; run.innerHTML = tickRun(newsRun(arts)); dispatchEvent(new Event('resize')); tick.dispatchEvent(new Event('newest')); };
    if(calmMotion()) return put();
    run.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = () => { put(); run.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); };
  });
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
    relist();
    say.textContent = list.map(a => a.title).join('. ');
    dispatchEvent(new Event('resize'));                                         // the roller measures itself again
  };
  const ask = async () => {
    if(document.hidden || Date.now() - asked < 55000) return;
    asked = Date.now();
    try { const r = await fetch('/api/spot-alert'); if(r.ok) show((await r.json()).alerts || []); } catch(e){}   // on a failure, keep what is shown
  };
  if(demo){ setTimeout(() => show([{ id:'demo', title:'זו הדגמה בלבד: כך ייראה מבזק דרמטי באזור שלכם', starts_at: new Date() }]), 1500); return; }
  ask(); document.addEventListener('visibilitychange', ask);
  const t = setInterval(() => { if(tick.isConnected) return ask(); clearInterval(t); document.removeEventListener('visibilitychange', ask); }, 5000);
}
// It always rolls by itself; a finger can hold it, or push it forward and back, and it
// glides from the push into its own pace.
function mountTicker(){
  const win = document.querySelector('.tk-win'), run = document.querySelector('.tk-run');
  if(!run) return;
  const CALM = calmMotion(), ROLL = CALM ? .042 : .062;     // px per ms; slower where the device asks for less motion, and there it rests under the mouse
  let PACE = ROLL;
  let w = 0, x = 0, v = PACE, last = 0, id = null, x0 = 0, px = 0, pt = 0, moved = false;
  const size = () => { w = run.firstElementChild.getBoundingClientRect().width; };
  const put = () => { if(w) x = ((x % w) + w) % w; run.style.transform = `translate3d(${x}px,0,0)`; };
  run.closest('.tick').addEventListener('newest', () => { if(id === null){ x = 0; put(); } });
  size(); if(document.fonts) document.fonts.ready.then(size); addEventListener('resize', size);
  requestAnimationFrame(function step(t){
    if(!run.isConnected) return;                              // the page was drawn again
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
  if(CALM){ win.addEventListener('mouseenter', () => { PACE = 0; }); win.addEventListener('mouseleave', () => { PACE = ROLL; }); }
}

/* ---------- בשבילך: a deck of five cards ---------- */
const deckColor = a => {
  const c = magOf(a), bg = c && CHAN_BG[c.id];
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

/* ---------- 5 דקות פנויות?: five long stories, one screen each ---------- */
const STORY_MS = 7000;
function storyHTML(list){
  return `<section class="st5" aria-label="חמישה סיפורים ארוכים" style="--ms:${STORY_MS}ms">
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
  return world.map(({ c, a }) => `<a class="wd" data-c="${c.id}" href="${articleUrl(a)}">${photoHTML(a)}<span class="wd-b"><span class="wd-c"><b>${flagHTML(c)}${esc(c.name)}</b><time data-tz="${c.tz}">${clockIn(c.tz)}</time></span><strong>${esc(a.title)}</strong></span></a>`).join('');
}
function worldHTML(world){
  return `<section class="world"><div id="worldRows">${worldRows(world)}</div><button class="wd-pick" id="wdPick">+ בחירת מדינות</button></section>`;
}
function mountWorld(arts){
  const btn = document.getElementById('wdPick');
  if(!btn) return;
  clearInterval(mountWorld.t);
  mountWorld.t = setInterval(() => document.querySelectorAll('.wd time').forEach(t => { t.textContent = clockIn(t.dataset.tz); }), 20000);
  btn.onclick = () => openCountries(arts, btn);
}
function openCountries(arts, opener, then){
  const open = worldCountries(arts), shown = [...document.querySelectorAll('.wd')].map(r => r.dataset.c);
  const on = new Set(shown.length && !open.some(c => FS.get('countries').includes(c.id)) ? shown : chosenCountries(arts).map(c => c.id));
  const d = document.createElement('div');
  d.className = 'cpick'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'בחירת מדינות');
  d.innerHTML = `<div class="cp-sheet"><header><h2>בחירת מדינות</h2><button class="cp-x" aria-label="סגירה"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <p>המדינות שקורה בהן משהו עכשיו. אילו מעניינות אתכם?</p></header>
    <div class="cp-list">${open.map(c => `<button class="cp-c" data-id="${c.id}" aria-pressed="${on.has(c.id)}">${flagHTML(c)}<b>${esc(c.name)}</b></button>`).join('')}</div>
    <button class="cp-ok"></button></div>`;
  const ok = d.querySelector('.cp-ok');
  const count = () => { ok.disabled = !on.size; ok.textContent = !on.size ? 'בחרו לפחות מדינה אחת' : on.size === 1 ? 'שמירה · מדינה אחת' : `שמירה · ${on.size} מדינות`; };
  const close = () => { d.classList.remove('in'); document.documentElement.style.overflow = ''; setTimeout(() => d.remove(), 260); opener.focus({ preventScroll: true }); if(then) then(); };
  d.addEventListener('click', e => {
    const c = e.target.closest('.cp-c');
    if(c){ const id = c.dataset.id; on.has(id) ? on.delete(id) : on.add(id); c.setAttribute('aria-pressed', on.has(id)); count(); }
    if(e.target === d || e.target.closest('.cp-x')) close();
    if(e.target.closest('.cp-ok') && on.size){
      // a country the reader chose before and is quiet today stays chosen
      FS.set('countries', [...on, ...FS.get('countries').filter(id => !open.some(c => c.id === id))]);
      const world = chosenCountries(arts).map(k => ({ c: k, a: hotIn(k, arts) }));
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
  if(arts[0]) html += tickerHTML(arts) + leadHTML(h.lead) + liveRow(h.live, h.lead);
  html += headHTML('לאן מחליקים?') + '<section class="cstage" id="cube" aria-label="ערוצי FEED, החליקו לדפדוף"></section><div class="clabel" id="clabel"></div>';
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
  if(!WIDE.matches) mountDeck();                           // swiped by a finger; wide.css lays the same stories side by side
  mountTicker(); mountNewsList(arts); mountAlerts(arts); mountStories(); mountWorld(arts);
  fillImages(); mountTower();
}

// Pulling the page down asks for news and always draws it again, with other stories in front.
function mountHomePull(){
  mountPull({ area: document.getElementById('home'), back: '#FF3305', ink: '#fff', load: async () => {
    const was = (SPOT && SPOT.articles) || [], ids = new Set(was.map(a => a.id)), got = await refreshSpot('');
    return { n: got.articles.filter(a => !ids.has(a.id)).length, draw: () => {
      // the one that opened is counted twice, so the next marked story opens after a refresh
      const h = planHome(was); stepBack([...h.lead, h.lead[0]], [...h.you, ...h.hot, ...h.five, ...h.world.map(w => w.a)]);
      window.SPOT = got; renderHome();
    } };
  } });
}

// The top bar turns to glass when the page moves, and its flame follows what is behind it: white over dark, orange over light.
(function(){
  const bar = document.getElementById('topBar'), home = document.getElementById('home'); let due = false;
  const isDark = el => { const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g).map(Number); return (c[3] ?? 1) > .5 && c[0] * .3 + c[1] * .59 + c[2] * .11 < 110; };
  // The living flame without its orange square: every frame of the film is cut out, white or orange.
  const film = bar.querySelector('.wm-logo'), cv = bar.querySelector('.gl'), cx = cv.getContext('2d', { willReadFrequently:true }), still = new Image();
  still.src = '/spot/assets/flow-flame-w.png';                                 // for a phone that would not play the film
  const solid = matchMedia('(prefers-reduced-transparency:reduce)').matches;
  let tone = 0, turn = 0, until = 0, running = false, drawn = 0;                          // tone: 0 white, 1 orange
  const cut = () => {
    const live = film.readyState > 1;
    if(!live && !(still.complete && still.naturalWidth)) return;
    cx.clearRect(0, 0, 180, 180); if(live) cx.drawImage(film, 0, 0, 180, 180); else cx.drawImage(still, 12.6, 12.6, 154.8, 154.8);
    const px = cx.getImageData(0, 0, 180, 180), d = px.data, g = 255 - 204 * tone, b = 255 - 250 * tone;
    for(let i = 0; i < d.length; i += 4){
      if(live) d[i + 3] = Math.max(0, Math.min(255, (d[i + 1] - 58) * 1.33));   // the whiter the frame, the more of it stays
      d[i] = 255; d[i + 1] = g; d[i + 2] = b;
    }
    cx.putImageData(px, 0, 0);
  };
  const play = t => {
    const glass = bar.classList.contains('glass');
    if(!glass && t > until){ running = false; return; }
    if(t - drawn > 30){
      const to = glass && !solid && bar.classList.contains('over-light') ? 1 : 0;
      if(t > turn) tone = Math.abs(to - tone) < .05 ? to : tone + (to - tone) * .6;     // the colour turns when the bar behind it is half way
      cut(); drawn = t;
    }
    requestAnimationFrame(play);
  };
  const look = () => {
    due = false;
    const on = scrollY > 18;                                                    // the glass bar is 18 px lower: never a gap under it
    if(on && !bar.classList.contains('glass')){ if(!running) tone = 0; cut(); }  // drawn before it is needed
    if(!on && bar.classList.contains('glass')) until = performance.now() + 500;
    if(on !== bar.classList.contains('glass')) turn = performance.now() + (on ? 90 : 60);
    bar.classList.toggle('glass', on);
    if(on && !running){ running = true; requestAnimationFrame(play); }
    if(!on) return bar.classList.remove('over-light');
    const under = [...home.children].find(el => { const r = el.getBoundingClientRect(); return r.top <= 32 && r.bottom > 32; });
    bar.classList.toggle('over-light', !(under && isDark(under)));
  };
  addEventListener('scroll', () => { if(!due){ due = true; requestAnimationFrame(look); } }, { passive:true });
  new MutationObserver(look).observe(home, { childList:true });
  look();
})();

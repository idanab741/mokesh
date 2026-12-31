// FEED: the magazines. composePage() is the editor: it decides which blocks open, in what
// order and with which stories. The views under it draw them. Definitions live in blocks.js.

/* ---------- what is known about the reader, without asking anything ---------- */
const TZ_COUNTRY = { 'Asia/Jerusalem':'il', 'Asia/Tel_Aviv':'il', 'Asia/Tokyo':'jp', 'Asia/Seoul':'kr', 'Asia/Hong_Kong':'hk', 'Asia/Manila':'ph',
  'Europe/London':'uk', 'Europe/Paris':'fr', 'Europe/Rome':'it', 'Europe/Athens':'gr', 'Europe/Berlin':'de', 'Australia/Sydney':'au', 'America/New_York':'us', 'America/Los_Angeles':'us', 'America/Chicago':'us' };
function readerContext(){
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch(e){}
  return { now: new Date(), country: TZ_COUNTRY[tz] || '', subs: FS.get('subs'), reads: FS.get('readEnts') };
}
const dayPart = h => h < 5 ? 'night' : h < 11 ? 'am' : h < 17 ? 'noon' : h < 22 ? 'eve' : 'night';
// "towards the weekend": Thursday to Saturday in Israel, Friday to Sunday elsewhere
const nearWeekend = (day, country) => (country === 'il' ? [4, 5, 6] : [5, 6, 0]).includes(day);

/* ---------- the editor ---------- */
const bornAt = a => new Date(a.date || a.created_at || 0);
const ageDays = (a, now) => Math.max(0, (now - bornAt(a)) / 864e5);
const words = s => new Set(String(s).replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w.length > 2));
function sameStory(a, b){
  if(a.story && a.story === b.story) return true;
  const x = words(a.title), y = words(b.title), both = [...x].filter(w => y.has(w)).length;
  return both / Math.max(1, Math.min(x.size, y.size)) > .7;
}
// one report per event: the better one stays, and the newer of two equals
function dedupe(arts){
  const out = [];
  [...arts].sort((a, b) => (b.rank || 3) - (a.rank || 3) || bornAt(b) - bornAt(a)).forEach(a => { if(!out.some(b => sameStory(a, b))) out.push(a); });
  return out;
}
// The list at the end keeps every story. One whose photo is already on the page comes as text only.
const BARE = new WeakSet();
function bare(list, seen){
  const s = new Set(seen);
  list.forEach(a => { const k = photoKey(a); BARE.delete(a); if(k && s.has(k)) BARE.add(a); s.add(k); });
  return list;
}
const about = (a, list) => (a.ents || []).some(e => list.includes(e));
// Quality and freshness lead. What the reader likes can lift a story, never past a better one by much.
function worth(a, ctx, age = 30){
  const mine = Math.min(1.2, (about(a, ctx.subs) ? 1 : 0) + (a.ents || []).filter(e => ctx.reads.includes(e)).length * .15);
  return (a.rank || 3) * 1.4 + 4 * Math.exp(-ageDays(a, ctx.now) / age) + mine - shownCost(a) * 1.4;
}
// The top of a magazine is what is happening now: the writer's mark (when:) or the one the database read from the opening (age:, scripts/spot/age.sql).
// 3 new, 2 about what is coming, 1 says neither, 0 a story from the past. The past never opens a page while there is anything else.
const nowness = a => { const b = a.blocks || [], is = x => b.includes(x); return is('when:past') || is('age:past') ? 0 : is('when:new') || is('age:new') ? 3 : is('when:next') ? 2 : 1; };
const upFor = (a, now) => Math.max(0, (now - new Date(a.created_at || a.date || 0)) / 864e5);
const topWorth = (a, ctx) => (a.rank || 3) * 1.2 + Math.min(2.4, nowness(a) * .8) + 4 * Math.exp(-upFor(a, ctx.now) / 1.2) - shownCost(a) * 1.4;
// Those that may open, in steps: today's and yesterday's news of the subject, then this week's, then what says neither, and only then all the rest.
const topSteps = (list, now) => [a => nowness(a) >= 2 && upFor(a, now) < 2, a => nowness(a) >= 2 && upFor(a, now) < 7, a => nowness(a) === 1 && upFor(a, now) < 7, () => true].map(ok => list.filter(ok));
function inSeason(s, now){
  const md = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to;
}
function blockScore(b, items, ctx){
  const avg = f => items.reduce((n, a) => n + f(a), 0) / items.length;
  let s = b.base * .6 + (b.boost || 0)
    + avg(a => a.rank || 3) * 2 + avg(a => Math.exp(-ageDays(a, ctx.now) / b.age)) * 4 + Math.min(items.length, b.max) / b.max * 1.5
    + Math.min(2, items.filter(a => about(a, ctx.subs)).length);
  if(b.when.length) s += b.when.includes(dayPart(ctx.now.getHours())) ? 1.5 : -.5;
  if(b.we) s += nearWeekend(ctx.now.getDay(), ctx.country) ? 3 : -1;
  if(b.months.length) s += b.months.includes(ctx.now.getMonth() + 1) ? 2 : -.5;
  if(b.near && ctx.country) s += Math.min(1.5, items.filter(a => a.country === ctx.country).length);
  return s;
}
const MOST_BLOCKS = 9;
function composePage(mag, arts, ctx, rules = [], specials = []){
  const pool = dedupe(arts.filter(a => a.mag === mag)), used = new Set(), seen = new Set();
  const take = list => { list.forEach(a => { used.add(a.id); seen.add(photoKey(a)); }); return list; };
  const ranked = (list, age) => list.filter(a => !used.has(a.id)).sort((a, b) => worth(b, ctx, age) - worth(a, ctx, age));
  const best = (list, n, age) => onePhoto(ranked(list, age), seen).slice(0, n);        // a photo is shown once on a page
  const upTop = (list, n) => { const out = [], got = new Set(seen);
    for(const step of topSteps(list.filter(a => !used.has(a.id)), ctx.now)) for(const a of onePhoto(step.filter(a => !out.includes(a)).sort((a, b) => topWorth(b, ctx) - topWorth(a, ctx)), got)){
      if(out.length === n) return out; out.push(a); got.add(photoKey(a)); }
    return out; };
  const lead = take(upTop(pool.filter(a => a.photo), 1).concat(upTop(pool, 1)).slice(0, 1))[0];
  // what the reader follows is kept for the personal block; the rest is chosen on merit
  const hot = take(upTop(pool.filter(a => ageDays(a, ctx.now) < 21 && !about(a, ctx.subs)), pool.length > 14 ? 6 : pool.length > 7 ? 3 : 0));

  // the manager's rules sit on top of the definitions
  const rule = Object.fromEntries(rules.filter(r => (!r.starts_at || new Date(r.starts_at) <= ctx.now) && (!r.ends_at || new Date(r.ends_at) > ctx.now)).map(r => [r.block_id, r]));
  const all = BLOCKS.filter(b => b.mag === mag && !b.need && !(rule[b.id] || {}).hidden).map(b => {
    const r = rule[b.id] || {};
    return { ...b, name: r.name || b.name, min: r.min_items ?? b.min, max: r.max_items ?? b.max, boost: +r.boost || 0, lock: r.position || 0 };
  });
  const seasonal = [...SEASONS.filter(s => s.mag === mag && inSeason(s, ctx.now)), ...specials.filter(s => s.mag === mag && new Date(s.ends_at) > ctx.now).map(s => ({ ...s, min: s.min_items }))]
    .map(s => ({ id: 'special-' + s.name, mag, name: s.name, view: 'rail', min: s.min || 2, max: 8, age: 45, base: 10, boost: 5, when: [], months: [], words: s.words, color: s.color, special: true }));
  const fits = (b, a) => ageDays(a, ctx.now) <= b.age && (
    b.words ? b.words.some(w => a.title.includes(w) || (a.ents || []).includes(w)) :
    b.mine ? about(a, ctx.subs) : (a.blocks || []).includes(b.id));

  const waiting = [...seasonal, ...all], out = [];
  while(waiting.length && out.length < MOST_BLOCKS){
    let top = null;
    for(const b of waiting){
      const items = best(pool.filter(a => fits(b, a)), b.max, b.age);
      if(items.length < b.min) continue;
      let score = blockScore(b, items, ctx);
      if(b.mine) score += 4;                                // before other blocks use up what the reader follows
      if(b.lock) score += 100;                              // a locked block always gets its stories first
      if(out.length && out[out.length - 1].view === b.view) score -= 2.5;     // two alike in a row read as one
      if(!top || score > top.score) top = { ...b, items, score };
    }
    if(!top) break;
    take(top.items); out.push(top); waiting.splice(waiting.findIndex(b => b.id === top.id), 1);
  }
  const free = out.filter(b => !b.lock);
  out.filter(b => b.lock).sort((a, b) => a.lock - b.lock).forEach(b => free.splice(Math.min(b.lock - 1, free.length), 0, b));
  return { lead, hot, blocks: free, more: bare(ranked(pool, 30).slice(0, 12), seen) };
}

/* ---------- the views ---------- */
const KIND = { analysis:'פרשנות', guide:'מדריך', review:'המלצה', sponsored:'תוכן ממומן' };
const kindHTML = a => KIND[a.kind] ? `<em class="mk">${KIND[a.kind]}</em>` : '';
const pic = (a, w) => { const s = photoSpan(a); return w && a.photo ? s.replace('w=1080', 'w=' + w) : s; };
const minutes = a => `${readTime(a)} דק׳ קריאה`;
const COUNTRY_NAME = { us:'ארה״ב', uk:'בריטניה', jp:'יפן', kr:'דרום קוריאה', fr:'צרפת', it:'איטליה', gr:'יוון', de:'גרמניה', au:'אוסטרליה', hk:'הונג קונג', ph:'פיליפינים', il:'ישראל' };
const row = a => `<a class="mrow" href="${articleUrl(a)}"><span class="mr-b">${kindHTML(a)}<strong>${esc(a.title)}</strong><span class="mm">${minutes(a)}</span></span>${BARE.has(a) ? '' : pic(a, 500)}</a>`;
const VIEWS = {
  lead: l => `<a class="v-lead" href="${articleUrl(l[0])}">${pic(l[0])}<span class="vl-t">${kindHTML(l[0])}<strong>${esc(l[0].title)}</strong><span>${esc(l[0].sub)}</span></span></a>${l.length > 1 ? `<div class="v-list">${l.slice(1).map(row).join('')}</div>` : ''}`,
  rail: l => `<div class="srow v-rail">${l.map(a => `<a class="scard" href="${articleUrl(a)}">${pic(a, 800)}<span class="sc-ov"></span><span class="sc-t">${kindHTML(a)}${esc(a.title)}</span></a>`).join('')}</div>`,
  list: l => `<div class="v-list">${l.map(row).join('')}</div>`,
  grid: l => `<div class="v-grid">${l.map(a => `<a href="${articleUrl(a)}">${pic(a, 700)}${kindHTML(a)}<strong>${esc(a.title)}</strong></a>`).join('')}</div>`,
  places: l => `<div class="v-places">${l.map(a => `<a href="${articleUrl(a)}">${pic(a)}<span class="vp-t"><b>${esc(COUNTRY_NAME[a.country] || (COUNTRIES.find(c => c.id === a.country) || {}).name || mainEnts(a)[0] || '')}</b><strong>${esc(a.title)}</strong></span></a>`).join('')}</div>`,
  // no numbers here: 1, 2, 3 would read as a ranking nobody measured
  index: l => `<ul class="v-index">${l.map(a => `<li><a href="${articleUrl(a)}"><span>${kindHTML(a)}<strong>${esc(a.title)}</strong><span class="mm">${esc(a.sub)}</span></span></a></li>`).join('')}</ul>`,
  guide: l => `<div class="srow v-guide">${l.map(a => `<a href="${articleUrl(a)}">${pic(a, 800)}<span><em class="mk">מדריך</em><strong>${esc(a.title)}</strong><span class="mm">${minutes(a)}</span></span></a>`).join('')}</div>`,
  time: l => `<div class="v-time">${[...l].sort((a, b) => bornAt(b) - bornAt(a)).map(a => `<a href="${articleUrl(a)}"><time>${shortDate(a.date || a.created_at)}</time><strong>${esc(a.title)}</strong><span class="mm">${esc(a.sub)}</span></a>`).join('')}</div>`,
  band: (l, b) => `<a class="v-band" href="${articleUrl(l[0])}"><span class="vb-t"><b>${esc(b.name)}</b><strong>${esc(l[0].title)}</strong><span>${esc(l[0].sub)}</span></span>${pic(l[0])}</a>${l.length > 1 ? `<div class="v-list">${l.slice(1).map(row).join('')}</div>` : ''}`,
  truth: l => `<div class="v-truth">${l.map(a => `<a href="${articleUrl(a)}"><i aria-hidden="true">?</i><strong>${esc(a.title)}</strong><span>${esc(a.sub)}</span><b>לבדיקה המלאה</b></a>`).join('')}</div>`,
  split: l => `<div class="v-split">${l.map(a => `<a href="${articleUrl(a)}">${pic(a, 900)}<span>${kindHTML(a)}<strong>${esc(a.title)}</strong><span class="mm">${esc(a.sub)}</span></span></a>`).join('')}</div>`,
  updates: l => `<div class="v-updates">${byTime(l).map(a => newsCard(articleUrl(a), a.title, a.created_at)).join('')}</div>`
};
const blockHTML = b => `<section class="mblock b-${b.view}${b.special ? ' b-special' : ''}" data-block="${esc(b.id)}"${b.color ? ` style="--mag:${esc(b.color)}"` : ''}>${b.view === 'band' ? '' : headHTML(b.name)}${(VIEWS[b.view] || VIEWS.list)(b.items, b)}</section>`;

/* ---------- following ---------- */
// The reader's own subjects first, then what the magazine really writes about, then its regular ones.
function subjectsOf(mag, arts){
  const seen = {};
  arts.forEach(a => mainEnts(a).forEach(e => { seen[e] = (seen[e] || 0) + 1; }));
  const often = Object.entries(seen).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([e]) => e);
  const base = (MAGAZINES[mag] || { subs: [] }).subs, mine = FS.get('subs').filter(s => seen[s] || base.includes(s));
  return [...new Set([...mine, ...often.slice(0, 6), ...base])].slice(0, 12);
}
function toolsHTML(ch, arts){
  const on = FS.has('follow', ch.id);
  return `<section class="m-tools"><div class="m-fol"><p>עוד מ-${esc(ch.name)} בפיד שלך</p><button class="m-follow" aria-pressed="${on}">${on ? 'במעקב' : 'מעקב'}</button></div>
    <div class="m-subs" role="group" aria-label="נושאים למעקב">${subjectsOf(ch.id, arts).map(s => `<button aria-pressed="${FS.has('subs', s)}" data-sub="${esc(s)}">${esc(s)}</button>`).join('')}</div></section>`;
}

/* ---------- the page ---------- */
function drawMagazine(ch){
  const arts = SPOT.articles || [], own = arts.filter(a => a.mag === ch.id), box = document.getElementById('magBody');
  const p = composePage(ch.id, own, readerContext(), SPOT.rules || [], SPOT.specials || []);
  let html = '';
  if(p.lead) html += `<div class="m-lead">${VIEWS.lead([p.lead])}</div>`;
  html += toolsHTML(ch, own);                              // following comes after the first story, not before it
  if(ch.id === 'earth') html += '<section class="mblock b-wx" id="land" hidden></section>';      // the forecast for the whole country: weather.js
  if(p.hot.length) html += `<section class="mblock b-hot">${headHTML('חם עכשיו')}${VIEWS.rail(p.hot)}</section>`;
  html += p.blocks.map(blockHTML).join('');
  if(p.more.length) html += `<section class="mblock b-list">${headHTML('עוד ב-' + ch.name)}${VIEWS.list(p.more)}</section>`;
  if(!p.lead) html += `<div class="chan-empty">הסיפורים הראשונים של ${esc(ch.name)} בדרך</div>`;
  const at = box.querySelector('.m-subs')?.scrollLeft || 0;
  box.innerHTML = html + '<div class="f2-end"></div>';
  box.querySelector('.m-subs').scrollLeft = at;
  fillImages();
  if(ch.id === 'earth') WX.draw();
}
// NOW is a news magazine: the top story, two beside it, Israel, the flashes, the world, the rest.
// Every story appears once. A breaking event near the reader goes in red above everything.
const clockOf = at => { const d = new Date(at || 0); return withinDay(d) ? d.toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit' }) : shortDate(at); };
const newsRow = a => `<a class="mrow" href="${articleUrl(a)}"><span class="mr-b">${kindHTML(a)}<strong>${esc(a.title)}</strong><span class="mm">${agoText(a.created_at)}</span></span>${BARE.has(a) ? '' : pic(a, 500)}</a>`;
function composeNews(arts, seen = new Set()){
  const hot = a => (a.rank || 3) + (a.country === 'il' ? 1 : 0) - (Date.now() - new Date(a.created_at || a.date || 0)) / 288e5 - shownCost(a) + ((a.blocks || []).includes('now-1') ? .8 : 0);   // news gets old by the hour: eight hours weigh as much as one rank
     // what the desk marked as breaking leads
  let left = dedupe(arts).sort((a, b) => hot(b) - hot(a));
  const take = (n, ok = () => true) => { const l = onePhoto(left.filter(ok), seen).slice(0, n); l.forEach(a => seen.add(photoKey(a))); left = left.filter(a => !l.includes(a)); return l; };
  const il = a => a.country === 'il', out = a => !il(a);
  const lead = take(1, a => a.photo)[0] || take(1)[0];
  const pair = [...take(1, il), ...take(1, out)];
  if(pair.length === 1) pair.push(...take(1));
  if(pair.length === 1) left.unshift(pair.pop());           // one alone would leave half the row empty
  const israel = take(4, il), world = take(6, out);
  return { lead, pair, israel, world, more: bare(left, seen) };
}
function drawNow(){
  const live = liveEvents(SPOT.articles || []), running = live.flatMap(e => e.list), n = composeNews(newsOf(SPOT.articles || []).filter(a => !running.includes(a)), new Set(live.map(e => photoKey(e.list[0])))), box = document.getElementById('magBody');
  const block = (id, name, body) => `<section class="mblock b-${id}">${headHTML(name)}${body}</section>`;
  const list = l => `<div class="v-list">${l.map(newsRow).join('')}</div>`;
  let html = '<div id="nowHot"></div>' + liveRow(live);
  if(n.lead) html += `<div class="m-lead n-lead">${VIEWS.lead([n.lead])}</div>`;
  if(n.pair.length) html += `<div class="n-pair">${n.pair.map(a => `<a href="${articleUrl(a)}">${pic(a, 700)}<strong>${esc(a.title)}</strong></a>`).join('')}</div>`;
  if(n.israel.length) html += block('israel', 'ישראל', list(n.israel));
  html += '<section class="n-flash" id="flash"></section>';
  if(n.world.length) html += block('world', 'העולם', n.world.length > 1 ? VIEWS.rail(n.world) : list(n.world));
  if(n.more.length) html += block('more', 'עוד חדשות', list(n.more));
  if(!n.lead) html += '<div class="chan-empty">החדשות הראשונות בדרך</div>';
  box.innerHTML = html + '<div class="f2-end"></div>';
  fillImages();
  const line = document.getElementById('flash');
  const draw = () => {                                      // every flash of the last hours, NOW's own stories among them
    const l = flashLine(SPOT.articles || [], 20);
    line.hidden = !l.length;
    line.innerHTML = `<h2>מבזקים</h2>${l.map(f => `<a href="${esc(f.href)}"${f.href[0] === '/' ? '' : ' target="_blank" rel="noopener"'}><time>${clockOf(f.at)}</time><strong>${esc(f.title)}${f.src ? `<small>לפי ${esc(f.src)}</small>` : ''}</strong></a>`).join('')}`;
  };
  draw();
  let first = location.hash === '#flash';
  watchFlashes(line, () => { draw(); if(first){ first = false; line.scrollIntoView(); } });
  askNow();                                                 // after the page is drawn, so a slow answer never holds the news back
}
const askNow = () => fetch('/api/spot-alert').then(r => r.ok ? r.json() : {}).then(d => {
    const hot = (d.alerts || []).map(a => newsCard(safeLink(a.url), a.title, a.starts_at, true)).join('');
    document.getElementById('nowHot').innerHTML = hot ? `<div class="v-updates n-hot">${hot}</div>` : '';
  }).catch(() => {});
function renderChannelPage(){
  const ch = channelOf(new URLSearchParams(location.search).get('id') || 'now'), bg = CHAN_BG[ch.id] || '#111', dark = !isLight(bg);
  const nav = document.getElementById('chanNav');
  if(nav){ nav.style.background = bg; nav.classList.toggle('on-dark', dark); }
  document.title = ch.name + ' · FEED';
  const own = (SPOT.articles || []).filter(a => a.mag === ch.id), root = document.getElementById('chan'), st = document.body.style;
  st.setProperty('--chan', ch.accent); st.setProperty('--mag', CHAN_INK_BAND[ch.id] || bg); st.setProperty('--magink', isLight(CHAN_INK_BAND[ch.id] || bg) ? '#0B0B0C' : '#fff');
  root.innerHTML = `<h1 class="sr">${esc(ch.name)}, ${esc(CUBE_TAGS[ch.id] || ch.heb)}</h1><div id="magBody"></div>`;
  if(ch.id === 'now') drawNow(); else drawMagazine(ch);
  root.addEventListener('click', e => {
    const f = e.target.closest('.m-follow'), s = e.target.closest('[data-sub]');
    if(f){ const on = FS.toggle('follow', ch.id); f.setAttribute('aria-pressed', on); f.textContent = on ? 'במעקב' : 'מעקב'; }
    if(s){ s.setAttribute('aria-pressed', FS.toggle('subs', s.dataset.sub)); drawMagazine(ch); }     // the page rearranges at once
  });
  landSpotLogo();
  const mine = list => ch.id === 'now' ? newsOf(list) : list.filter(a => a.mag === ch.id);
  mountPull({ area: root, back: bg, ink: dark ? '#fff' : CHAN_INK_BAND[ch.id] || '#111113', load: async () => {
    const was = mine(SPOT.articles || []), ids = new Set(was.map(a => a.id)), got = await refreshSpot(ch.id === 'now' ? '' : '?mag=' + encodeURIComponent(ch.id));
    const is = mine(got.articles);
    return { n: is.filter(a => !ids.has(a.id)).length, draw: () => {
      if(ch.id === 'now'){ const n = composeNews(was); stepBack([n.lead, ...n.pair], [...n.israel, ...n.world]); }
      else { const p = composePage(ch.id, was, readerContext(), SPOT.rules || [], SPOT.specials || []); stepBack([p.lead], p.hot); }
      window.SPOT = got;
      if(ch.id === 'now') drawNow(); else drawMagazine(ch);
    } };
  } });
}

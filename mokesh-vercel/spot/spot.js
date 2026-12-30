// After any change to a script or stylesheet here, run: node scripts/spot/stamp.mjs
// Phones keep these files for good; the stamp in the pages is what brings them the new one.
// FLOW: shared helpers for the home page and the article page.
// Content is served live from Supabase through /api/spot-data (no rebuild per article).
// loadSpot() fetches it and fills window.SPOT = {topics, hero, flash, articles}.
// query: '' for the newest of everything, or ?mag= ?id= ?ids= ?about= for part of the archive
// The last answers stay on the device for this visit, so moving between pages draws at once.
// An answer older than a minute is still drawn at once, and a new one is fetched for the next
// page; after 15 minutes the page waits for the new one, unless the network fails.
const SPOT_KEEP = 60e3, SPOT_OLD = 15 * 60e3;
const spotKept = q => { try { return JSON.parse(sessionStorage.getItem('flow_data' + q)); } catch(e){ return null; } };
// A request that hangs is dropped after 7 seconds and asked once more, so a page never stays empty.
async function askSpot(query, again = true){
  const c = new AbortController(), t = setTimeout(() => c.abort(), 7000);
  try {
    const r = await fetch('/api/spot-data' + query, { headers: { 'accept': 'application/json' }, signal: c.signal });
    if(!r.ok) throw new Error('spot-data ' + r.status);
    return await r.json();
  } catch(e){ if(again) return askSpot(query, false); throw e; }
  finally { clearTimeout(t); }
}
function keepSpot(query, data){
  if(/^\?ids?=/.test(query)) return;
  const text = JSON.stringify({ at: Date.now(), data });
  try { sessionStorage.setItem('flow_data' + query, text); }
  catch(e){                                                 // full: keep only this one
    try { Object.keys(sessionStorage).filter(k => k.startsWith('flow_data')).forEach(k => sessionStorage.removeItem(k)); sessionStorage.setItem('flow_data' + query, text); } catch(e2){}
  }
}
async function fetchSpot(query){ const data = await askSpot(query); keepSpot(query, data); return data; }
// What is really there now: the changing word in the address passes over the copy kept on the network.
async function refreshSpot(query = ''){
  const data = await askSpot(query + (query ? '&' : '?') + 'fresh=' + Math.floor(Date.now() / 15000));
  if(!Array.isArray(data.articles) || !data.articles.length) throw new Error('no stories');
  keepSpot(query, data); return data;
}
async function loadSpot(query = ''){
  const kept = spotKept(query), age = kept ? Date.now() - kept.at : Infinity;
  if(age < SPOT_OLD){
    if(age > SPOT_KEEP) setTimeout(() => fetchSpot(query).catch(() => {}), 1200);
    window.SPOT = kept.data;
  } else {
    try { window.SPOT = await fetchSpot(query); }
    catch(e){ if(!kept) throw e; window.SPOT = kept.data; }
  }
  return window.SPOT;
}

// Brand dual-tone category icons (ink + raspberry), viewBox 0 0 48 48, keyed by topic id.
const BRAND_ICONS = {
  travel:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="15" width="32" height="25" rx="5"/><path d="M18 15V10Q18 7 21 7H27Q30 7 30 10V15M17 15V40M31 15V40"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M33 18L38 23L33 29L28 24Z"/></g>',
  food:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7V19Q10 25 17 25Q24 25 24 19V7M17 7V40M35 7C29 12 28 19 29 25H36V40"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14H24"/></g>',
  tech:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="12" width="24" height="24" rx="4"/><path d="M18 6V12M30 6V12M18 36V42M30 36V42M6 18H12M6 30H12M36 18H42M36 30H42"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="19" y="19" width="10" height="10" rx="2"/></g>',
  ai:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 7L28.5 19.5L41 24L28.5 28.5L24 41L19.5 28.5L7 24L19.5 19.5Z"/></g><g fill="none" stroke="#D91F58" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M37 8L38.5 12.5L43 14L38.5 15.5L37 20"/></g>',
  cars:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 30V24L11 14Q12 11 15 11H33Q36 11 37 14L41 24V30M7 30H41M8 30V35H13V30M41 30V35H36V30"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 24H35"/></g>',
  life:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14Q18 9 23 6Q29 4 30 9Q30 12 24 16L6 30Q4 34 9 34H39Q44 34 42 30L24 16"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 34V40H34V34"/></g>',
  trends:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 38V29M18 38V24M28 38V17M38 38V9"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19L17 16L26 21L40 7M31 7H40V16"/></g>',
  entertainment:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="20" width="32" height="20" rx="3"/><path d="M8 20L5 12L38 4L41 13L8 20M15 10L21 17M27 7L33 14"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 25L30 30L21 35Z"/></g>',
  sport:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="17"/><path d="M10 15C23 13 35 21 37 34M31 10C19 19 16 31 21 40"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 24H41M24 7V41"/></g>',
  science:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 6H29M22 6V20L9 38Q8 42 13 42H35Q40 42 39 38L26 20V6M15 30H33"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="35" r="2"/><circle cx="29" cy="28" r="1"/></g>',
  health:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M24 40L8 24C0 12 15 4 24 15C33 4 48 12 40 24Z"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 24H19L22 18L26 30L30 24H36"/></g>',
  money:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13C5 8 23 8 23 13V29C23 34 5 34 5 29ZM5 13C5 18 23 18 23 13M5 21C5 26 23 26 23 21"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M27 24C27 19 43 19 43 24V37C43 42 27 42 27 37ZM27 24C27 29 43 29 43 24M27 31C27 36 43 36 43 31"/></g>',
  odd:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M26 5L29 16L40 19L29 23L26 34L22 23L11 19L22 16Z"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 5V12M6 8H14M37 32V41M32 36H42"/></g>',
  _default:'<g fill="none" stroke="#26202A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="17"/></g><g fill="none" stroke="#D91F58" stroke-width="2.8"><circle cx="24" cy="24" r="4"/></g>'
};
const brandIcon = id => `<svg width="30" height="30" viewBox="0 0 48 48" aria-hidden="true">${BRAND_ICONS[id] || BRAND_ICONS._default}</svg>`;

// a dash holds on to the word before it, so a line never opens with one
const esc = s => String(s).replace(/ ([-–—]) /g, '\u00a0$1 ').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const topicOf = id => SPOT.topics.find(t => t.id === id);
const articleOf = id => SPOT.articles.find(a => a.id === id);
const articleUrl = a => `/spot/a/${a.id}`;
const shortDate = d => d ? `${Number(d.slice(8,10))}.${Number(d.slice(5,7))}.${d.slice(0,4)}` : '';

// Topics that actually have at least one article — so empty categories don't
// show an empty section or a dead nav link as the source list grows.
function topicsWithArticles(){
  const present = new Set((SPOT.articles || []).map(a => a.topic));
  const list = (SPOT.topics || []).filter(t => present.has(t.id));
  return list.length ? list : (SPOT.topics || []);
}

function renderNav(){
  const nav = document.getElementById('nav');
  if(!nav) return;
  nav.innerHTML = topicsWithArticles().map(t => `<a href="/spot#${t.id}">${esc(t.label)}</a>`).join('');
}

// story circles: gradient ring + blush inner + brand icon, one per topic-with-articles
function renderStories(){
  const el = document.getElementById('stories');
  if(!el) return;
  el.innerHTML = topicsWithArticles().map(t =>
    `<a class="story" href="/spot#${t.id}"><span class="ring">${brandIcon(t.id)}</span><span>${esc(t.label)}</span></a>`).join('');
}

function renderTicker(){
  const items = SPOT.flash.map(([t, h, id]) =>
    `<a href="${id && articleOf(id) ? articleUrl(articleOf(id)) : '#'}"><b>${esc(t)}</b><bdi>${esc(h)}</bdi></a>`).join('');
  document.getElementById('track').innerHTML = items + items;
}

function cardHTML(a){
  const t = topicOf(a.topic);
  return `
    <a class="card" href="${articleUrl(a)}">
      <span class="ph" data-q="${esc(a.id)}"><span class="tag">${esc(t.label)}</span></span>
      <span class="body">
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.sub)}</p>
      </span>
    </a>`;
}

// automatic images from Unsplash, through our server endpoint (the key and the download_location ping live there).
// Each slot asks only when it is about to scroll into view, so a visit doesn't burn the whole hourly Unsplash quota at once.
// broad fallback query per topic, so a too-specific headline still gets a photo
const TOPIC_IMG = {
  food:'food', tech:'technology', ai:'artificial intelligence', sport:'stadium sport',
  travel:'travel landscape', money:'finance money', science:'science lab', cars:'sports car',
  life:'lifestyle', trends:'fashion street', entertainment:'cinema', odd:'surreal abstract',
  health:'wellness', world:'city skyline', politics:'city skyline'
};
// guaranteed real-photo fallback per topic — Unsplash CDN urls (no rate limit).
const TOPIC_CDN = {
  travel: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8dHJhdmVsJTIwbGFuZHNjYXBlfGVufDF8MHx8fDE3OTg0NzAwMTJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  trends: 'https://images.unsplash.com/photo-1538329972958-465d6d2144ed?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8c3RyZWV0JTIwZmFzaGlvbnxlbnwxfDB8fHwxNzk4NDcwMDE2fDA&ixlib=rb-4.1.0&q=80&w=1080',
  tech: 'https://images.unsplash.com/photo-1644088379091-d574269d422f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8dGVjaG5vbG9neXxlbnwxfDB8fHwxNzk4NDcwMDE5fDA&ixlib=rb-4.1.0&q=80&w=1080',
  ai: 'https://images.unsplash.com/photo-1697577418970-95d99b5a55cf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8YXJ0aWZpY2lhbCUyMGludGVsbGlnZW5jZXxlbnwxfDB8fHwxNzk4NDcwMDIzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  health: 'https://images.unsplash.com/photo-1488345979593-09db0f85545f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8d2VsbG5lc3MlMjBzcGF8ZW58MXwwfHx8MTc5ODQ3MDAyNnww&ixlib=rb-4.1.0&q=80&w=1080',
  money: 'https://images.unsplash.com/photo-1579621970795-87facc2f976d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8ZmluYW5jZSUyMG1vbmV5fGVufDF8MHx8fDE3OTg0NzAwMzB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  world: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8Y2l0eSUyMHNreWxpbmV8ZW58MXwwfHx8MTc5ODQ3MDAzM3ww&ixlib=rb-4.1.0&q=80&w=1080',
  sport: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8c3RhZGl1bSUyMHNwb3J0fGVufDF8MHx8fDE3OTg0Njg3NDB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  science: 'https://images.unsplash.com/photo-1614935151651-0bea6508db6b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8c2NpZW5jZSUyMGxhYm9yYXRvcnl8ZW58MXwwfHx8MTc5ODQ3MDA0MHww&ixlib=rb-4.1.0&q=80&w=1080',
  odd: 'https://images.unsplash.com/photo-1533050401931-2900b7627a11?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8c3VycmVhbCUyMGFic3RyYWN0fGVufDF8MHx8fDE3OTg0NzAwNDN8MA&ixlib=rb-4.1.0&q=80&w=1080',
  cars: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8c3BvcnRzJTIwY2FyfGVufDF8MHx8fDE3OTg0NzAwNDZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  entertainment: 'https://images.unsplash.com/photo-1608170825938-a8ea0305d46c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8Y2luZW1hJTIwdGhlYXRlcnxlbnwxfDB8fHwxNzk4NDcwMDUwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  news: 'https://images.unsplash.com/photo-1724627561948-3004cc467dc6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8bmV3c3BhcGVyJTIwY2l0eXxlbnwxfDB8fHwxNzk4NDcwMDU0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  life: 'https://images.unsplash.com/photo-1559294170-f7e6a2f1f0fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8bGlmZXN0eWxlfGVufDF8MHx8fDE3OTg0NzAwNTd8MA&ixlib=rb-4.1.0&q=80&w=1080',
  food: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8Zm9vZHxlbnwxfDB8fHwxNzk4NDcwMDYwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  _default: 'https://images.unsplash.com/photo-1724627561948-3004cc467dc6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTc4MDY3fDB8MXxzZWFyY2h8MXx8bmV3c3BhcGVyJTIwY2l0eXxlbnwxfDB8fHwxNzk4NDcwMDU0fDA&ixlib=rb-4.1.0&q=80&w=1080'
};
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
// A story's own photo is stored with it, so a card shows the right photo from the first
// moment and never swaps it. A story without one stays plain until its photo is found.
const CM_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18v13H11l-5 4v-4H3z"/></svg>';
const cdnFor = a => a && a.photo ? a.photo.url : BLANK;
function creditHTML(p){
  const link = (url, text) => url ? `<a href="${esc(safeLink(url))}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
  return p.license
    ? `<span class="credit">צילום: ${link(p.photographerUrl, p.photographer)} / ${esc(p.source)} / ${link(p.licenseUrl, p.license)}</span>`
    : `<span class="credit">צילום: ${link(p.photographerUrl, p.photographer)} / ${link(p.unsplashUrl, 'Unsplash')}</span>`;
}
async function loadImage(slot){
  const q1 = slot.dataset.q, base = slot.querySelector('.ph-base');
  const own = ((window.SPOT && SPOT.articles) || []).find(a => a.id === q1 && a.photo);
  const p = own && own.photo;                              // found once by the content engine, so visitors never use up the photo quota
  if(!p){ if(base) base.src = TOPIC_CDN[slot.dataset.topic] || TOPIC_CDN._default; return; }
  if(!base) slot.insertAdjacentHTML('beforeend', `<img src="${esc(p.url)}" alt="${esc(p.alt)}">`);
  else { if(base.src !== p.url) base.src = p.url; base.alt = p.alt; }
  if(p.photographer) slot.insertAdjacentHTML('beforeend', creditHTML(p));
}

function fillImages(){
  const slots = document.querySelectorAll('.ph[data-q]');
  if(!('IntersectionObserver' in window)){ slots.forEach(loadImage); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if(e.isIntersecting){ io.unobserve(e.target); loadImage(e.target); }
  }), { rootMargin: '400px' });
  slots.forEach(s => io.observe(s));
}

/* ============================================================
   FLOW streaming feed — vertical full-screen "בשבילך" + branded channels
   ============================================================ */

// Branded content channels. Each has its own logo + accent, over the shared FLOW language.
const CHANNELS = [
  { id:'foryou', name:'בשבילך', heb:'בשבילך', accent:'#FF3305', logo:null,              topics:null,       desc:'הפיד שלך' },
  { id:'hot',    name:'מה חם',   heb:'מה חם',  accent:'#FF3305', logo:null,              topics:'__recent', desc:'הכי נצפה עכשיו' },
  { id:'go',     name:'GO',      heb:'תיירות', accent:'#14D9F0', logo:'chan-go.png',    topics:['travel'],        desc:'תיירות, טיסות, חופשות ויעדים' },
  { id:'bite',   name:'BITE',    heb:'אוכל',   accent:'#D61F1F', logo:'chan-bite.png',  topics:['food'],          desc:'אוכל, מסעדות, שף ומתכונים' },
  { id:'buzz',   name:'BUZZ',    heb:'טרנדים', accent:'#F0318C', logo:'chan-buzz.png',  topics:['trends'],        desc:'טרנדים, רשתות, משפיענים וויראלי' },
  { id:'play',   name:'PLAY',    heb:'ספורט',  accent:'#37C871', logo:'chan-play.png',  topics:['sport'],         desc:'ספורט, קבוצות ותחרויות' },
  { id:'look',   name:'LOOK',    heb:'אופנה',  accent:'#F60E72', logo:'chan-look.png',  topics:[],                desc:'אופנה, סטייל, ביוטי וטיפוח' },
  { id:'frame',  name:'FRAME',   heb:'קולנוע', accent:'#FF4A1A', logo:'chan-frame.png', topics:['entertainment'], desc:'קולנוע, טלוויזיה, סטרימינג וסדרות' },
  { id:'pixel',  name:'PIXEL',   heb:'טכנולוגיה', accent:'#5B16D6', logo:'chan-pixel.png', topics:['tech','ai'],  desc:'טכנולוגיה, גאדג׳טס ו-AI' },
  { id:'cosmos', name:'COSMOS',  heb:'מדע וחלל', accent:'#3D4CC0', logo:'chan-cosmos.png', topics:['science'],   desc:'חלל, מדע ותגליות' },
  { id:'gear',   name:'GEAR',    heb:'רכבים',  accent:'#E8A200', logo:'chan-gear.png',  topics:['cars'],          desc:'רכבים, מנועים וטכנולוגיית דרך' },
  { id:'deal',   name:'DEAL',    heb:'צרכנות', accent:'#E8312A', logo:'chan-deal.png',  topics:[],                desc:'צרכנות, קניות ומבצעים' },
  { id:'rise',   name:'RISE',    heb:'כלכלה',  accent:'#025441', logo:'chan-rise.png',  topics:['money'],         desc:'כלכלה ועסקים' },
  { id:'now',    name:'NOW',     heb:'עכשיו',  accent:'#ED1C24', logo:'chan-now.png',   topics:'__recent',        desc:'מה קורה עכשיו בעולם' },
  { id:'life',   name:'LIFE',    heb:'לייף',   accent:'#017274', logo:'chan-life.png',  topics:['life','health'], desc:'לייפסטייל, השראה ואנשים' },
  { id:'echo',   name:'ECHO',    heb:'מוזיקה', accent:'#C6F42A', logo:'chan-echo.png',  topics:[],                desc:'מוזיקה, פודקאסטים ואודיו' },
  { id:'glam',   name:'GLAM',    heb:'סלבס',   accent:'#5E0139', logo:'chan-glam.png',  topics:[],                desc:'סלבס, כוכבים ורכילות' },
  { id:'earth',  name:'EARTH',   heb:'מזג אוויר וטבע', accent:'#0003EA', logo:'chan-earth.png', topics:[],              desc:'מזג אוויר, סופות, חיות ואיתני הטבע' },
  { id:'spot',   name:'SPOT',    heb:'ביזאר',  accent:'#C6F000', logo:'chan-spot.png',  topics:['odd'],           desc:'ביזאר, סיפורים חריגים ותופעות מוזרות' },
];
const channelOf = id => CHANNELS.find(c => c.id === id) || CHANNELS[0];
// Which branded channel a topic belongs to (for the badge on each slide)
function channelForTopic(topicId){
  const c = CHANNELS.find(c => Array.isArray(c.topics) && c.topics.includes(topicId));
  return c || null;
}
// the magazine a story belongs to
const magOf = a => CHANNELS.find(c => c.id === a.mag) || channelForTopic(a.topic === 'news' ? '' : a.topic) || channelOf('now');
// What comes first for a reader in Israel: importance, how fresh it is, and whether it is about here.
const heat = a => (a.rank || 3) + (a.country === 'il' ? 1.5 : 0) - (Date.now() - new Date(a.created_at || a.date || 0)) / 864e5 - shownCost(a);
// Every refresh brings other stories forward: what was just on show steps back for the rest of the
// visit, a little less each time, so a page does not come back the same and new stories rise first.
let shownNow; try { shownNow = JSON.parse(sessionStorage.getItem('flow_shown') || '{}'); } catch(e){ shownNow = {}; }
const shownCost = a => shownNow[a.id] || 0;
function stepBack(first, rest = []){
  const next = {};
  for(const id in shownNow) if(shownNow[id] > .3) next[id] = shownNow[id] * .75;
  rest.forEach(a => { if(a) next[a.id] = (next[a.id] || 0) + 1; }); first.forEach(a => { if(a) next[a.id] = (next[a.id] || 0) + 4; });
  shownNow = next; try { sessionStorage.setItem('flow_shown', JSON.stringify(next)); } catch(e){}
}
// The best first, without one magazine filling the top: each repeat among the last three costs a little.
// One photo serves a page once. Two sizes of the same picture count as the same photo.
const photoKey = a => a.photo && a.photo.url ? a.photo.url.replace(/[?].*$/, '').replace(/\/\d+px-[^/]*$/, '') : '';
const onePhoto = (list, seen = new Set()) => { const s = new Set(seen); return list.filter(a => { const k = photoKey(a); return !k || (!s.has(k) && s.add(k)); }); };
function mixed(list, score = heat){
  const left = list.map(a => [a, score(a)]).sort((p, q) => q[1] - p[1]), out = [];
  while(left.length){
    const last = out.slice(-3).map(a => magOf(a).id), cost = p => p[1] - last.filter(m => m === magOf(p[0]).id).length * 1.2;
    let k = 0;
    for(let i = 1; i < Math.min(left.length, 40); i++) if(cost(left[i]) > cost(left[k])) k = i;
    out.push(left.splice(k, 1)[0][0]);
  }
  return out;
}
// The headlines are NOW's own stories. A story of another magazine never appears under NOW's name.
const newsOf = arts => arts.filter(a => a.mag === 'now');
function channelArticles(ch){
  const all = SPOT.articles || [];
  if(ch.topics === null) return all;                       // בשבילך = everything
  if(ch.topics === '__recent') return all;                 // מה חם = all, recency order (already date-desc)
  return all.filter(a => magOf(a) === ch);
}

// estimated read time in minutes from the body
function readTime(a){
  const parts = ((a.parts && a.parts.items) || []).flatMap(x => x.text || []);
  const words = ([...(a.body || []), ...parts].join(' ') + ' ' + (a.sub || '')).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 170));
}

const byTime = arts => [...arts].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
const safeLink = u => /^(https:\/\/|\/spot\/)/.test(u || '') ? u : '';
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
const newsCard = (href, title, at, hot) => {
  const tag = href ? 'a' : 'div';
  return `<${tag} class="nw${hot ? ' nw-hot' : ''}"${href ? ` href="${esc(href)}"` : ''}${href && href[0] !== '/' ? ' target="_blank" rel="noopener"' : ''}><strong>${esc(title)}</strong><time>${agoText(at)}</time></${tag}>`;
};
// The flashes: live headlines that come by themselves, minute by minute (api/spot-flash). Not every one has a
// story here, so a flash opens the report it came from. NOW's own stories stand among them, by their time.
let FLASHES = [];
const withinDay = at => Date.now() - new Date(at || 0) < 864e5;                 // last night's flash still shows its hour, not a date
const flashLine = (arts, n) => [...newsOf(arts).map(a => ({ title: a.title, at: a.created_at, href: articleUrl(a) })),
  ...FLASHES.map(f => ({ title: f.title, at: f.at, href: safeLink(f.url) }))].sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0)).slice(0, n);
// A page of news left open and looked at again much later starts over: new stories, new flashes, new code.
let leftAt = document.hidden ? Date.now() : 0;
const comeBack = () => {
  if(document.hidden){ leftAt = leftAt || Date.now(); return; }
  if(leftAt && Date.now() - leftAt > 6e5 && document.querySelector('.tick, #flash')) return location.reload();
  leftAt = 0;
};
document.addEventListener('visibilitychange', comeBack);
// Asks twice a minute while the page is looked at and el is still on it; draw() runs only when something changed.
function watchFlashes(el, draw){
  let asked = 0, key = JSON.stringify(FLASHES);
  const ask = async () => {
    if(document.hidden || Date.now() - asked < 29000) return;
    asked = Date.now();
    try {
      const r = await fetch('/api/spot-flash', { cache:'no-store' }), list = r.ok && (await r.json()).flashes;
      if(!Array.isArray(list) || !el.isConnected) return;                       // on a failure, keep what is shown
      const now = JSON.stringify(list);
      if(now !== key){ key = now; FLASHES = list; draw(); }
    } catch(e){}
  };
  ask(); document.addEventListener('visibilitychange', ask);
  const t = setInterval(() => { if(el.isConnected) return ask(); clearInterval(t); document.removeEventListener('visibilitychange', ask); }, 5000);
}
const photoSpan = (a, cls = '') => `<span class="ph ${cls}" data-q="${esc(a.id)}" data-q2="${esc(imgQ2(a))}" data-topic="${esc(a.topic || '')}"><img class="ph-base" src="${esc(cdnFor(a))}" alt=""></span>`;

// small action-rail icons
const ACT = {
  save:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v16l-6-4-6 4z"/></svg>',
  saved:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h12v16l-6-4-6 4z"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M12 15V4M8 8l4-4 4 4"/></svg>',
  like:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 6.6a5 5 0 0 0-7.1 0L12 8.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 22l8.8-8.3a5 5 0 0 0 0-7.1z"/></svg>',
  liked:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 6.6a5 5 0 0 0-7.1 0L12 8.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 22l8.8-8.3a5 5 0 0 0 0-7.1z"/></svg>',
  skip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
// client-side saved / liked / muted state
const FS = {
  get(k){ try{ return JSON.parse(localStorage.getItem('flow_'+k) || '[]'); }catch(e){ return []; } },
  set(k,v){ try{ localStorage.setItem('flow_'+k, JSON.stringify(v)); }catch(e){} },
  has(k,id){ return this.get(k).includes(id); },
  toggle(k,id){ const a=this.get(k); const i=a.indexOf(id); if(i<0)a.push(id); else a.splice(i,1); this.set(k,a); return i<0; },
};

// the size of the text in stories, as chosen in the settings
function applyText(){ document.documentElement.dataset.text = FS.get('text')[0] || ''; }
applyText();

function slideHTML(a, place = ''){
  const t = topicOf(a.topic);
  const ch = magOf(a);
  const badge = ch && ch.logo
    ? `<img class="chan-logo" src="/spot/assets/${ch.logo}" alt="${esc(ch.name)}" style="--c:${ch.accent}">`
    : `<span class="chan-badge" style="--c:#FF3305">${esc(t.label)}</span>`;
  const saved = FS.has('saved', a.id), liked = FS.has('liked', a.id);
  return `
  <article class="slide" data-id="${esc(a.id)}" data-topic="${esc(a.topic)}">
    <span class="ph bg" data-q="${esc(a.id)}"></span>
    <span class="scrim" aria-hidden="true"></span>
    <div class="content">
      <div class="s-top">${badge}<span class="s-meta">${esc(place || t.label)}</span></div>
      <h2>${esc(a.title)}</h2>
      <p class="s-sub">${esc(a.sub)}</p>
      <div class="s-info"><span>⏱ ${readTime(a)} דק׳ קריאה</span>${a.date ? `<span>${shortDate(a.date)}</span>` : ''}${a.views ? `<span>${viewsHTML(a.views)}</span>` : ''}</div>
      <a class="s-read" href="${articleUrl(a)}">קראו את הסיפור המלא<span aria-hidden="true"> ←</span></a>
    </div>
    <div class="rail">
      <button class="act js-save ${saved?'on':''}" aria-label="שמירה" title="שמירה">${saved?ACT.saved:ACT.save}</button>
      <button class="act js-like ${liked?'on':''}" aria-label="אהבתי" title="אהבתי">${liked?ACT.liked:ACT.like}</button>
      <button class="act js-talk" aria-label="תגובות" title="תגובות">${CM_ICON}<i></i></button>
      <button class="act js-share" aria-label="שיתוף" title="שיתוף">${ACT.share}</button>
      <button class="act js-skip" aria-label="לא מעניין" title="לא מעניין">${ACT.skip}</button>
    </div>
  </article>`;
}

/* ============================================================
   App shell: bottom tab bar + home-page helpers
   ============================================================ */
// A country needs its flag in assets/flags (from flag-icons, MIT).
const COUNTRIES = [
  { id:'us', name:'ארה״ב', tz:'America/New_York' },
  { id:'uk', name:'בריטניה', tz:'Europe/London' },
  { id:'jp', name:'יפן', tz:'Asia/Tokyo' },
  { id:'kr', name:'דרום קוריאה', tz:'Asia/Seoul' },
  { id:'fr', name:'צרפת', tz:'Europe/Paris' },
  { id:'it', name:'איטליה', tz:'Europe/Rome' },
  { id:'gr', name:'יוון', tz:'Europe/Athens' },
  { id:'es', name:'ספרד', tz:'Europe/Madrid' },
  { id:'pt', name:'פורטוגל', tz:'Europe/Lisbon' },
  { id:'de', name:'גרמניה', tz:'Europe/Berlin' },
  { id:'nl', name:'הולנד', tz:'Europe/Amsterdam' },
  { id:'be', name:'בלגיה', tz:'Europe/Brussels' },
  { id:'ch', name:'שווייץ', tz:'Europe/Zurich' },
  { id:'at', name:'אוסטריה', tz:'Europe/Vienna' },
  { id:'ie', name:'אירלנד', tz:'Europe/Dublin' },
  { id:'is', name:'איסלנד', tz:'Atlantic/Reykjavik' },
  { id:'dk', name:'דנמרק', tz:'Europe/Copenhagen' },
  { id:'se', name:'שוודיה', tz:'Europe/Stockholm' },
  { id:'no', name:'נורווגיה', tz:'Europe/Oslo' },
  { id:'fi', name:'פינלנד', tz:'Europe/Helsinki' },
  { id:'pl', name:'פולין', tz:'Europe/Warsaw' },
  { id:'cz', name:'צ׳כיה', tz:'Europe/Prague' },
  { id:'hu', name:'הונגריה', tz:'Europe/Budapest' },
  { id:'ro', name:'רומניה', tz:'Europe/Bucharest' },
  { id:'cy', name:'קפריסין', tz:'Asia/Nicosia' },
  { id:'tr', name:'טורקיה', tz:'Europe/Istanbul' },
  { id:'ru', name:'רוסיה', tz:'Europe/Moscow' },
  { id:'ua', name:'אוקראינה', tz:'Europe/Kyiv' },
  { id:'ge', name:'גאורגיה', tz:'Asia/Tbilisi' },
  { id:'ir', name:'איראן', tz:'Asia/Tehran' },
  { id:'lb', name:'לבנון', tz:'Asia/Beirut' },
  { id:'sy', name:'סוריה', tz:'Asia/Damascus' },
  { id:'jo', name:'ירדן', tz:'Asia/Amman' },
  { id:'eg', name:'מצרים', tz:'Africa/Cairo' },
  { id:'ae', name:'האמירויות', tz:'Asia/Dubai' },
  { id:'sa', name:'סעודיה', tz:'Asia/Riyadh' },
  { id:'qa', name:'קטאר', tz:'Asia/Qatar' },
  { id:'cn', name:'סין', tz:'Asia/Shanghai' },
  { id:'hk', name:'הונג קונג', tz:'Asia/Hong_Kong' },
  { id:'tw', name:'טאיוואן', tz:'Asia/Taipei' },
  { id:'kp', name:'צפון קוריאה', tz:'Asia/Pyongyang' },
  { id:'th', name:'תאילנד', tz:'Asia/Bangkok' },
  { id:'vn', name:'וייטנאם', tz:'Asia/Ho_Chi_Minh' },
  { id:'sg', name:'סינגפור', tz:'Asia/Singapore' },
  { id:'id', name:'אינדונזיה', tz:'Asia/Jakarta' },
  { id:'ph', name:'פיליפינים', tz:'Asia/Manila' },
  { id:'in', name:'הודו', tz:'Asia/Kolkata' },
  { id:'lk', name:'סרי לנקה', tz:'Asia/Colombo' },
  { id:'mn', name:'מונגוליה', tz:'Asia/Ulaanbaatar' },
  { id:'au', name:'אוסטרליה', tz:'Australia/Sydney' },
  { id:'nz', name:'ניו זילנד', tz:'Pacific/Auckland' },
  { id:'ca', name:'קנדה', tz:'America/Toronto' },
  { id:'mx', name:'מקסיקו', tz:'America/Mexico_City' },
  { id:'cu', name:'קובה', tz:'America/Havana' },
  { id:'br', name:'ברזיל', tz:'America/Sao_Paulo' },
  { id:'ar', name:'ארגנטינה', tz:'America/Argentina/Buenos_Aires' },
  { id:'cl', name:'צ׳ילה', tz:'America/Santiago' },
  { id:'pe', name:'פרו', tz:'America/Lima' },
  { id:'ma', name:'מרוקו', tz:'Africa/Casablanca' },
  { id:'za', name:'דרום אפריקה', tz:'Africa/Johannesburg' },
  { id:'ke', name:'קניה', tz:'Africa/Nairobi' },
  { id:'ng', name:'ניגריה', tz:'Africa/Lagos' }
];
const flagHTML = c => `<img class="flag" src="/spot/assets/flags/${c.id}.svg" alt="" width="4" height="3" loading="lazy">`;
const BOTTOM_TABS = [
  { id:'home',     label:'ראשי',   href:'/spot',          icon:'<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z"/>', full:'<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z" fill="currentColor"/>' },
  { id:'feed',     label:'רילס', href:'/spot/feed',     icon:'<path d="M4 3h16v18H4z"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>', full:'<path d="M4 3h16v18H4zM10 8v8l6-4z" fill="currentColor" stroke="none"/><path d="M4 3h16v18H4z"/>' },
  { id:'discover', label:'גלה',    href:'/spot/discover', icon:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', full:'<circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity=".22"/><path d="M16.5 16.5L21 21" stroke-width="3.4"/>' },
  { id:'saved',    label:'שמור',   href:'/spot/saved',    icon:'<path d="M6 3h12v18l-6-5-6 5z"/>', full:'<path d="M6 3h12v18l-6-5-6 5z" fill="currentColor"/>' },
];
function bottomNavHTML(active){
  const face = (t, icon) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">${icon}</svg><span>${esc(t.label)}</span>`;
  return `<nav class="tabbar glass" aria-label="ניווט ראשי"><div class="gl-row">` + BOTTOM_TABS.map(t =>
    `<a class="tab ${t.id===active?'on':''}" href="${t.href}" draggable="false"${t.id===active?' aria-current="page"':''}>${face(t, t.icon)}</a>`).join('')
    + `</div>${lensHTML(BOTTOM_TABS.map(t => `<span class="tab">${face(t, t.full)}</span>`).join(''))}</nav>`;
}
// The glass drop over the chosen tab. It holds its own copy of the row, in orange and slightly larger, so what is
// under it looks seen through a lens; two more copies, bent further and in split colours, show at its rim while it moves.
function lensHTML(row){
  return `<div class="lens" aria-hidden="true"><div class="gl-copy">${row}</div><div class="lens-rim"><div class="gl-copy a">${row}</div><div class="gl-copy b">${row}</div></div><i></i></div>`;
}
// Moves the drop on a spring: to the finger, to the tab under the mouse, or to the open page's own tab.
// The next page picks the movement up where this one left it, so a tap reads as one motion.
function mountGlass(bar, key){
  const row = bar.querySelector('.gl-row'), lens = bar.querySelector('.lens'), links = [...row.querySelectorAll('a')], calm = calmMotion();
  const home = links.find(a => a.classList.contains('on')) || null;
  let over = null, finger = null, down = null, dragged = false, chosen = null;
  let x = null, v = 0, w = 0, lift = 0, lv = 0, frame = 0, last = 0, spots = [];
  const measure = () => { spots = links.map(a => ({ a, x: a.offsetLeft + a.offsetWidth / 2, w: a.offsetWidth })); };
  const spot = a => spots.find(s => s.a === a);
  const nearest = px => spots.reduce((m, s) => Math.abs(s.x - px) < Math.abs(m.x - px) ? s : m);
  const aim = () => { const s = spot(chosen || over || home); if(finger === null) return s; const n = nearest(finger); return { x: Math.max(spots.at(-1).x, Math.min(spots[0].x, finger)), w: n.w }; };
  const paint = () => {
    const pull = Math.min(.3, Math.abs(v) / 5200), st = bar.style;
    st.setProperty('--x', x.toFixed(2) + 'px'); st.setProperty('--w', w.toFixed(2) + 'px'); st.setProperty('--lift', Math.max(0, Math.min(1.2, lift)).toFixed(3));
    st.setProperty('--sx', (1 + pull + lift * .16).toFixed(4)); st.setProperty('--sy', (1 - pull * .45 + lift * .3).toFixed(4));
  };
  const tick = now => {
    const to = aim(); frame = 0;
    if(!to){ lens.classList.remove('in'); bar.style.setProperty('--w', '0px'); x = null; return; }
    if(x === null){ x = to.x; w = to.w; v = 0; }
    lens.classList.add('in');
    let left = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const up = finger !== null || down || Math.abs(to.x - x) > 7 ? 1 : 0;
    for(; left > 0; left -= .004){
      const d = Math.min(.004, left), k = finger !== null ? 900 : 300, c = finger !== null ? 52 : 25;
      v += (k * (to.x - x) - c * v) * d; x += v * d;
      lv += (380 * (up - lift) - 30 * lv) * d; lift += lv * d;
      w += (to.w - w) * Math.min(1, d * 16);
    }
    const still = Math.abs(to.x - x) < .15 && Math.abs(v) < 4 && Math.abs(up - lift) < .004 && Math.abs(lv) < .05 && Math.abs(to.w - w) < .2;
    if(still || calm){ x = to.x; v = 0; w = to.w; lift = calm ? 0 : up; lv = 0; }
    paint();
    if(!still && !calm) frame = requestAnimationFrame(tick);
  };
  const go = () => { if(!frame){ last = performance.now(); frame = requestAnimationFrame(tick); } };
  const start = () => {
    measure(); if(!bar.offsetWidth) return;
    let was = null; try { was = JSON.parse(sessionStorage.getItem(key)); sessionStorage.removeItem(key); } catch(e){}
    if(was && home && Date.now() - was.at < 4000 && was.size === bar.offsetWidth && !calm){ x = was.x; v = was.v; w = was.w; lift = was.lift; } else x = null;
    last = performance.now(); tick(last);
  };
  const keep = () => { if(x !== null && chosen) try { sessionStorage.setItem(key, JSON.stringify({ x, v, w, lift, size: bar.offsetWidth, at: Date.now() })); } catch(e){} };
  const leave = a => { chosen = a; keep(); go(); };

  bar.addEventListener('pointerover', e => { if(e.pointerType === 'mouse'){ over = e.target.closest('.gl-row a'); go(); } });
  bar.addEventListener('pointerleave', e => { if(e.pointerType === 'mouse'){ over = null; go(); } });
  bar.addEventListener('focusin', e => { if(e.target.matches(':focus-visible')){ over = e.target; bar.classList.add('keys'); go(); } });
  bar.addEventListener('focusout', () => { if(bar.classList.contains('keys')){ over = null; bar.classList.remove('keys'); go(); } });
  // touch: the drop comes to the finger, follows it along the bar, and opens the tab it is let go on
  bar.addEventListener('pointerdown', e => {
    if(e.pointerType === 'mouse' || !e.isPrimary) return;
    down = { id: e.pointerId, x: e.clientX, left: bar.getBoundingClientRect().left + bar.clientLeft }; dragged = false; over = e.target.closest('.gl-row a'); go();
  });
  bar.addEventListener('pointermove', e => {
    if(!down || e.pointerId !== down.id) return;
    if(!dragged && Math.abs(e.clientX - down.x) < 9) return;
    if(!dragged){ dragged = true; try { bar.setPointerCapture(e.pointerId); } catch(err){} }
    finger = e.clientX - down.left; go();
  });
  const up = e => {
    if(!down || e.pointerId !== down.id) return;
    const to = dragged && finger !== null && e.type === 'pointerup' ? nearest(finger).a : null;
    down = null; finger = null; over = null;
    if(to && to !== home){ leave(to); location.href = to.href; }
    go();
  };
  bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  bar.addEventListener('click', e => {
    if(dragged){ dragged = false; e.preventDefault(); return; }
    const a = e.target.closest('.gl-row a');
    if(a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && new URL(a.href).pathname !== location.pathname) leave(a);
  });
  addEventListener('pagehide', keep);
  addEventListener('pageshow', e => { if(e.persisted){ chosen = over = finger = down = null; start(); } });      // back to a page kept in memory
  new ResizeObserver(() => { cancelAnimationFrame(frame); frame = 0; start(); }).observe(bar);
  document.fonts?.ready.then(() => { measure(); go(); });
}
// On a computer the head holds the subjects and the tabs (wide.css). A subject turns over like our cube: its name goes up
// and the magazine's logo comes round on its own colour, and the newest stories fold down under the bar.
const WIDE = matchMedia('(min-width:1000px)');
const HEAD_MAGS = { now:'חדשות', go:'תיירות', play:'ספורט', pixel:'טכנולוגיה', glam:'סלבס', bite:'אוכל', frame:'קולנוע', echo:'מוזיקה', deal:'צרכנות' };
function mountWideHead(active){
  const at = location.pathname.replace(/\.html$/, ''), open = at === '/spot/ch' ? new URLSearchParams(location.search).get('id') : '';
  const cell = (id, name) => `<a class="wq${id && id === open ? ' on' : ''}" href="${id ? '/spot/ch?id=' + id : '/spot#tower'}" data-mag="${id}"${id === open && id ? ' aria-current="page"' : ''} style="--c:${id ? CHAN_BG[id] : '#111113'}" aria-label="${esc(name)}"><span class="wq-w">${esc(name)}</span><span class="wq-a" aria-hidden="true">${esc(name)}</span><span class="wq-b" aria-hidden="true">${id ? `<img src="${markOf(channelOf(id))}" alt="" style="height:${logoH(id, 18)}px">` : esc(name)}</span></a>`;
  const tab = t => { const on = t.id === active && at === t.href; return `<a class="wt${on ? ' on' : ''}" href="${t.href}"${on ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">${on ? t.full : t.icon}</svg><span>${esc(t.label)}</span></a>`; };
  const add = () => {
    if(!WIDE.matches || document.querySelector('.w-head')) return;
    document.body.insertAdjacentHTML('afterbegin', `<header class="w-head"><div class="w-bar">
      <a class="w-logo" href="/spot" aria-label="FLOW, לעמוד הראשי"><video autoplay muted loop playsinline poster="/spot/assets/flow-bar2.png"><source src="/spot/assets/flow-bar2.webm" type="video/webm"><source src="/spot/assets/flow-bar2.mp4" type="video/mp4"></video></a>
      <nav class="w-mags" aria-label="נושאים">${Object.entries(HEAD_MAGS).map(([id, name]) => cell(id, name)).join('')}${cell('', 'עוד')}</nav>
      <nav class="w-tabs" aria-label="ניווט ראשי">${BOTTOM_TABS.filter(t => t.id !== 'home').map(tab).join('')}</nav>
      <a class="w-wx" href="/spot/weather" hidden></a>${active === 'home' ? '<button class="w-mn f2-mn" data-menu aria-label="הגדרות והעדפות"><i></i></button>' : ''}</div><div class="w-fold"></div></header>`);
    if(calmMotion()) document.querySelector('.w-logo video').pause();
    mountFold(document.querySelector('.w-head'));
  };
  add(); WIDE.addEventListener('change', add);
}
// The fold under the bar: five new stories of the magazine under the mouse, or all the magazines under "עוד".
function mountFold(head){
  const box = head.querySelector('.w-fold'), folds = {};
  let stories = null, now = null, timer = 0;
  const get = () => stories ??= (spotKept('') ? Promise.resolve(spotKept('').data) : fetchSpot('')).then(d => d.articles || []).catch(() => { stories = null; return []; });
  const small = u => String(u).replace(/([?&]w=)\d+/, '$1480');
  const card = a => `<a href="${articleUrl(a)}" tabindex="-1"><img src="${esc(small(cdnFor(a)))}" alt=""><b>${esc(a.title)}</b></a>`;
  const make = async id => {
    const seen = new Set(), fresh = a => a.photo && magOf(a).id === id && !seen.has(a.photo.url) && seen.add(a.photo.url);      // the same photo is not shown twice side by side
    const list = id ? (await get()).filter(fresh).slice(0, 5) : CHANNELS.filter(c => c.logo);
    if(!list.length) return null;
    box.insertAdjacentHTML('beforeend', id ? `<div class="wf" style="--c:${CHAN_BG[id]};--i:${CHAN_INK[id]}">${list.map(card).join('')}</div>`
      : `<div class="wf wf-all">${list.map(c => `<a href="/spot/ch?id=${c.id}" tabindex="-1" style="background:${CHAN_BG[c.id]};color:${CHAN_INK[c.id]}"><img src="${markOf(c)}" alt="" style="height:${logoH(c.id, 15)}px"><span>${esc(c.heb)}</span></a>`).join('')}</div>`);
    const el = box.lastElementChild;
    await Promise.race([Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 450))]);      // opens with its photos, not before them
    return el;
  };
  const near = cell => [cell.previousElementSibling, cell.nextElementSibling].forEach(c => { if(c && c.dataset.mag) folds[c.dataset.mag] ??= make(c.dataset.mag); });
  const show = async cell => {
    now = cell; const id = cell.dataset.mag, el = await (folds[id] ??= make(id));
    if(!el) delete folds[id];
    if(now !== cell) return;
    head.querySelectorAll('.wq').forEach(q => q.classList.toggle('turn', q === cell));
    const was = box.querySelector('.wf.open');
    box.querySelectorAll('.wf').forEach(f => f.classList.toggle('under', f === was && f !== el && !!el));   // the last one stays put until the new one covers it
    if(was && was !== el) was.classList.remove('open');
    if(el){ el.offsetWidth; el.classList.add('open'); }
    near(cell);
  };
  const hide = () => { now = null; head.querySelectorAll('.wq.turn').forEach(q => q.classList.remove('turn')); box.querySelectorAll('.wf').forEach(f => f.classList.remove('open', 'under')); };
  head.addEventListener('pointerover', e => {
    if(e.pointerType !== 'mouse') return;
    const cell = e.target.closest('.wq'); clearTimeout(timer);
    if(cell){ if(cell !== now){ head.querySelectorAll('.wq').forEach(q => q.classList.toggle('turn', q === cell)); timer = setTimeout(show, now ? 90 : 150, cell); } else cell.classList.add('turn'); }
    else if(!e.target.closest('.w-fold')) timer = setTimeout(hide, 200);
  });
  head.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(hide, 200); });
  head.addEventListener('keydown', e => { if(e.key === 'Escape') hide(); });
}
function mountBottomNav(active){
  document.body.insertAdjacentHTML('beforeend', bottomNavHTML(active));
  mountWideHead(active);
  mountGlass(document.querySelector('.tabbar'), 'flow_glass');
  // once this page is quiet, bring the other tabs to the device, so a tap opens them from there
  const warm = () => { BOTTOM_TABS.filter(t => t.id !== active).forEach(t => fetch(t.href).catch(() => {})); if(!spotKept('')) fetchSpot('').catch(() => {}); };
  const later = () => setTimeout(warm, 900);
  if(document.readyState === 'complete') later(); else addEventListener('load', later, { once:true });
}

// home-page channel stories: circular channel logos linking into the feed
function homeStoriesHTML(){
  return CHANNELS.map(c => {
    const inner = c.logo ? `<img src="/spot/assets/${c.logo}" alt="${esc(c.name)}">`
      : (c.id === 'hot' ? '<span class="glyph">🔥</span>' : `<img class="mark" src="/spot/assets/flow-mark.png" alt="">`);
    const href = c.id === 'foryou' ? '/spot/feed' : `/spot/feed?ch=${c.id}`;
    return `<a class="story-ch" href="${href}" style="--c:${c.accent}" title="${esc(c.desc)}">
      <span class="ring">${inner}</span><span class="s-name">${esc(c.heb)}</span></a>`;
  }).join('');
}

// horizontal channel rail for the home page
function railCardHTML(a){
  return `<a class="rcard" href="${articleUrl(a)}">
    <span class="ph" data-q="${esc(a.id)}"></span>
    <span class="rc-body"><b>${esc(a.title)}</b><i>${readTime(a)} דק׳</i></span></a>`;
}
function channelRailHTML(ch){
  const arts = channelArticles(ch).slice(0, 10);
  if(!arts.length) return '';
  const head = ch.logo
    ? `<img class="rail-logo" src="/spot/assets/${ch.logo}" alt="${esc(ch.name)}">`
    : `<h3 class="rail-name">${esc(ch.name)}</h3>`;
  return `<section class="crail">
    <div class="rail-head">${head}<span class="rail-heb">${esc(ch.heb)}</span><a class="rail-more" href="/spot/feed?ch=${ch.id}">הכל ←</a></div>
    <div class="rail-row">${arts.map(railCardHTML).join('')}</div></section>`;
}

/* ============================================================
   FLOW v2 — swipeable 3D channel cube (Instagram-story style)
   ============================================================ */
// exact background colour sampled from each logo tile, so a tile placed on a
// header/wash of this colour has no visible edge (the square blends seamlessly).
const CHAN_BG = {
  rise:'#E5FDF1', bite:'#FEF5E6', gear:'#FCB901', deal:'#FEF6EE', buzz:'#EB0178', go:'#01E2FE',
  look:'#F10262', play:'#023A20', cosmos:'#000C28', pixel:'#F4EFFE', frame:'#FD2C00',
  spot:'#DFFE00', now:'#FEFEFE', life:'#017173', echo:'#3A036C', glam:'#5D0038', earth:'#0003EA'
};
// the magazine's colour for full bands; near-white brand grounds use the logo's own colour instead
const CHAN_INK_BAND = { bite:'#C80000', deal:'#E8312A', rise:'#025441', pixel:'#4A00A8', now:'#D00000' };
const CUBE_CHANNELS = ['buzz','gear','bite','go','earth','play','look','glam','life','echo','frame','pixel','rise','cosmos','deal','now','spot'];
// short descriptive tagline per spot (what the channel is about)
const CUBE_TAGS = {
  buzz:'טרנדים וויראלי', gear:'רכבים ומנועים', bite:'קולינריה ומסעדות', go:'תיירות ונופש',
  play:'ספורט ותחרויות', look:'אופנה וסטייל', glam:'סלבס ורכילות', life:'בריאות ולייף סטייל',
  echo:'מוזיקה ופודקאסטים', frame:'קולנוע וסדרות', pixel:'טכנולוגיה וגאדג׳טים', cosmos:'מדע וחלל',
  deal:'צרכנות וקניות', rise:'כלכלה ועסקים', now:'חדשות מתפרצות', spot:'ביזאר ומוזר', earth:'מזג אוויר וטבע'
};

// A single horizontal panel that rotates in 3D between channel "spots" as you swipe,
// exactly like flicking between Instagram stories. Infinite channels via a 3-face cube
// (current + incoming neighbour) that we rebuild after every snap.
// How much of each logo's height one letter takes (measured on the artwork). Logos are
// sized by their LETTERS, so NOW's bubble or FRAME's border doesn't shrink the word.
// Narrow alphabets (LIFE, GLAM, PIXEL, BITE) are set a touch lower so they look equal too.
const LETTER = {   // letter height / logo height, measured on the letters; narrow letters look smaller at the same height, so NARROW evens them out by eye
  bite:.995, buzz:.485, cosmos:.475, deal:.56, echo:.447, frame:.361, gear:.89, glam:.977,
  rise:.82, go:.983, life:1, look:.94, now:.463, pixel:.997, play:.992, spot:.8, earth:.9
};
const NARROW = { go:1.14, earth:1.08, glam:1.46, pixel:1.42, rise:1.4, life:1.42, bite:1.2, now:1.1, gear:1.1, deal:1.08, echo:1.04, look:1.06, frame:.94, play:.94 };
const logoH = (id, letter) => Math.round(letter * (NARROW[id] || 1) / (LETTER[id] || 1) * 10) / 10;
// transparent wordmark, trimmed to its content
const markOf = ch => !ch.logo ? BLANK : '/spot/assets/' + ch.logo.replace('.png', '-m.svg');
// Size of the logo at the centre of the screen. The home page ends its flight on
// this exact box and the spot page starts from it, so the page change is invisible.
function centreBox(id, ratio){
  const h = Math.min(logoH(id, WIDE.matches ? 80 : 48), innerWidth * 0.78 / ratio);
  return { h, w: h * ratio, x: innerWidth / 2, y: innerHeight * 0.45 };
}
const calmMotion = () => FS.has('calm', 1) || matchMedia('(prefers-reduced-motion:reduce)').matches;   // the phone's setting, or the one in FLOW's own settings

const CUBE_LETTER = 33, AUTO_TURN = 4000, AFTER_TOUCH = 8000;   // letter height in px; pauses in ms
const REST = -20;                                          // resting angle, so it always reads as a solid box
let cubeAt = null;                                        // where the box stopped, kept when the page is drawn again
function mountSpotCube(stageId, dotsId, labelId){
  const stage = document.getElementById(stageId);
  if(!stage) return;
  const dotsEl = dotsId ? document.getElementById(dotsId) : null;
  const labelEl = labelId ? document.getElementById(labelId) : null;
  const ids = CUBE_CHANNELS.filter(id => channelOf(id) && channelOf(id).logo);
  if(!ids.length) return;
  const LETTER_H = CUBE_LETTER * (WIDE.matches ? 1.9 : 1);
  const again = cubeAt !== null;
  let idx = Math.max(0, ids.indexOf(cubeAt || FS.get('cube')[0])), angle = 0, dragging = false, startX = 0, moved = false, busy = false, raf = 0;
  const depth = () => stage.clientWidth / 2;              // cube half-width = turn radius

  const cube = document.createElement('div');
  cube.className = 'cube';
  stage.appendChild(cube);
  let faces = [];

  function faceFor(id, base){
    const ch = channelOf(id);
    const d = document.createElement('div');
    d.className = 'cface';
    d.dataset.base = base; d.dataset.id = id;
    d.style.background = CHAN_BG[id] || '#eee';
    d.innerHTML = `<img src="${markOf(ch)}" alt="${esc(ch.name)}" style="height:${logoH(id, LETTER_H) * 2}px" draggable="false"><span class="cshade"></span>`;
    return d;
  }
  function dots(){
    if(!dotsEl) return;
    dotsEl.innerHTML = ids.map((_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('');
  }
  let shown = -1;
  function label(){
    if(!labelEl || idx === shown) return;
    shown = idx; cubeAt = ids[idx]; FS.set('cube', [cubeAt]);
    const ch = channelOf(ids[idx]);
    const tag = CUBE_TAGS[ids[idx]] || ch.desc || ch.heb;
    labelEl.innerHTML = `<span class="cl-name lat">${esc(ch.name)}</span><span class="cl-cat">${esc(tag)}</span>`;
  }
  // place each face on the cube and light/shade it by how far it faces away from us
  let edge = 0, outline = {};                               // the near corner's x, and each visible face's shape on screen
  let sized = '', size = 1;
  function sizeFor(d, P){
    if(sized === d + '/' + P) return size;
    sized = d + '/' + P; size = 1;
    for(let deg = 0; deg <= 45; deg++){
      const c = Math.cos(deg * Math.PI / 180), n = Math.sin(deg * Math.PI / 180);
      const xs = [[-d, d], [d, d], [d, -d], [-d, -d]].map(([x, z]) => (x * c + z * n) * P / (P + d - (z * c - x * n)));
      size = Math.max(size, d / Math.min(-Math.min(...xs), Math.max(...xs)));
    }
    return size;
  }
  function apply(){
    // keep the angle within half a turn of the front face; only a hidden face is ever repainted
    while(angle > 45){ angle -= 90; shift(1); }
    while(angle <= -45){ angle += 90; shift(-1); }
    const d = depth(), P = WIDE.matches ? d * 3.6 : 700, H = stage.clientHeight / 2, t = angle * Math.PI / 180;
    const at = (x, z) => { const k = P / (P + d - (z * Math.cos(t) - x * Math.sin(t))); return { x: (x * Math.cos(t) + z * Math.sin(t)) * k, k }; };
    // One size for the whole turn, large enough to reach both screen edges at every angle,
    // so the box never swells or shrinks while it moves.
    const c = [at(-d, d), at(d, d), at(d, -d), at(-d, -d)], grow = sizeFor(d, P);
    const quad = (l, r) => [[l.x, -l.k], [r.x, -r.k], [r.x, r.k], [l.x, l.k]].map(([x, k]) => [d + x * grow, H + k * H * grow]);
    outline = { 0: quad(c[0], c[1]), 90: quad(c[1], c[2]), '-90': quad(c[3], c[0]) };
    edge = d + grow * (angle > 0 ? c[0].x : c[1].x);
    cube.dataset.angle = angle.toFixed(2);
    for(const f of faces){
      const base = Number(f.dataset.base);
      // every face is projected on its own (no nested 3D), which browsers draw cleanly
      const seen = base === 0 || (base === 90 ? angle < 0 : angle > 0);
      f.style.visibility = seen ? 'visible' : 'hidden';
      if(!seen) continue;
      f.style.transform = `scale(${grow}) perspective(${P}px) translateZ(${-d}px) rotateY(${angle + base}deg) translateZ(${d}px)`;
      const world = (angle + base) * Math.PI / 180;         // 0 = facing viewer
      f.querySelector('.cshade').style.opacity = Math.min(.5, Math.max(0, .9 - Math.cos(world)) * .5).toFixed(3);
      f.querySelector('img').style.opacity = Math.max(0, Math.min(1, (Math.cos(world) - .4) / .2)).toFixed(3);   // a squashed logo is not shown
    }
    label();
  }
  function build(){
    angle = REST;
    const prev = (idx - 1 + ids.length) % ids.length;
    const next = (idx + 1) % ids.length;
    cube.innerHTML = '';
    faces = [faceFor(ids[idx], 0), faceFor(ids[next], -90), faceFor(ids[prev], 90)];
    faces.forEach(f => cube.appendChild(f));
    apply(); fit();
    dots();
  }
  // how far the resting corner rises, so the page can space itself from what is seen
  function fit(){ stage.parentNode.style.setProperty('--rise', Math.max(0, -Math.min(...outline[0].map(p => p[1]))).toFixed(1) + 'px'); }
  // re-point an existing face at a new channel (used for the hidden/edge face only)
  function repaint(f, id, base){
    const ch = channelOf(id);
    f.dataset.base = base; f.dataset.id = id;
    f.style.background = CHAN_BG[id] || '#eee';
    const img = f.querySelector('img');
    if(img){ img.src = markOf(ch); img.alt = ch.name; img.style.height = logoH(id, LETTER_H) * 2 + 'px'; }
  }
  // after a snap, recycle the three faces instead of rebuilding — the front
  // face keeps its exact <img>, so the logo never reloads/flashes
  function shift(dir){
    idx = (idx + dir + ids.length) % ids.length;
    const cur = faces.find(f => Number(f.dataset.base) === 0);
    const nxt = faces.find(f => Number(f.dataset.base) === -90);
    const prv = faces.find(f => Number(f.dataset.base) === 90);
    if(dir === 1){
      nxt.dataset.base = 0;                                   // old next -> front (same img)
      cur.dataset.base = 90;                                  // old front -> prev (same img)
      repaint(prv, ids[(idx + 1) % ids.length], -90);        // hidden face -> new next
    } else {
      prv.dataset.base = 0;                                   // old prev -> front (same img)
      cur.dataset.base = -90;                                 // old front -> next (same img)
      repaint(nxt, ids[(idx - 1 + ids.length) % ids.length], 90); // hidden face -> new prev
    }
    dots();
  }
  // turn by a number of degrees from where the box is now
  function tween(by, done, dur = 360, ease = k => 1 - Math.pow(1 - k, 3)){
    busy = true;
    const t0 = performance.now(); let gone = 0;
    cancelAnimationFrame(raf);
    (function loop(t){
      const k = Math.max(0, Math.min(1, (t - t0) / dur)), e = ease(k);
      angle += by * e - gone; gone = by * e;
      apply();
      if(k < 1){ raf = requestAnimationFrame(loop); }
      else { busy = false; done && done(); }
    })(t0);
  }

  // the face the finger is on: always the one actually seen there, even mid-turn
  function faceAt(x){
    let base = 0;
    if(angle > 1 && x < edge) base = -90;
    else if(angle < -1 && x > edge) base = 90;
    return faces.find(f => Number(f.dataset.base) === base);
  }
  // One gesture moves one channel at most, counted from the face that was in view.
  let dir = -1, wait = AUTO_TURN, still = performance.now();   // the cube keeps turning the way it was last swiped
  let finger = null, startY = 0, lastX = 0, lastT = 0, vel = 0, grab = 0, drag = 0, hit = null, hitShape = null;
  const rest = ms => { wait = ms; still = performance.now(); };
  const turn = (way, dur, ease) => tween(way * 90 + REST - angle, () => { still = performance.now(); }, dur, ease);
  stage.addEventListener('pointerdown', e => {
    if(flying || dragging || (e.pointerType === 'mouse' && e.button)) return;
    cancelAnimationFrame(raf); busy = false;
    hit = faceAt(e.clientX - stage.getBoundingClientRect().left);
    hitShape = outline[hit.dataset.base];
    grab = angle - REST; drag = 0; finger = e.pointerId;
    dragging = true; moved = false; startX = lastX = e.clientX; startY = e.clientY;
    lastT = performance.now(); vel = 0;
    try { stage.setPointerCapture(e.pointerId); } catch(_){}
  });
  stage.addEventListener('pointermove', e => {
    if(!dragging || e.pointerId !== finger) return;
    const dx = e.clientX - startX;
    if(Math.hypot(dx, e.clientY - startY) > 8) moved = true;
    const now = performance.now(), dt = now - lastT;
    if(dt > 0) vel = 0.72 * vel + 0.28 * ((e.clientX - lastX) / dt);   // px/ms, smoothed
    lastX = e.clientX; lastT = now;
    if(!moved) return;
    // a little past half-width already turns a full face
    const to = Math.max(-90, Math.min(90, dx / (depth() * 1.15) * 90));
    angle += to - drag; drag = to;
    apply();
  });
  function release(e, cancelled){
    if(!dragging || e.pointerId !== finger) return;
    dragging = false; hello = 0; rest(AFTER_TOUCH);
    const settle = way => tween(way * 90 - grab - drag);      // measured from the face that was in view
    if(cancelled){ settle(0); return; }                         // the page was scrolled, not the cube
    if(!moved){ flyToSpot(hit.dataset.id, hit.querySelector('img'), hitShape); return; }
    const dx = e.clientX - startX, way = Math.sign(dx);
    const flick = performance.now() - lastT < 90 && vel * way > 0.33 && Math.abs(dx) > 14;
    if(flick || Math.abs(dx) > depth() * 0.34){ dir = way; settle(way); }
    else settle(0);
  }
  stage.addEventListener('pointerup', e => release(e, false));
  stage.addEventListener('pointercancel', e => release(e, true));
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if(stage.isConnected && !busy && !dragging){ apply(); if(Math.abs(angle - REST) < 1) fit(); } }, 120); });

  // warm the cache so a face swapped in never has to decode on screen
  ids.forEach(id => { const ch = channelOf(id); if(ch){ const im = new Image(); im.src = markOf(ch); } });

  build();
  // turns by itself every few seconds; after a touch it leaves more time to read and tap
  // The moment it comes into view it turns once, and once more shortly after, so it is
  // clear at a glance that this is a box that turns. Then it settles into the slow pace.
  let seen = again, hello = 0;
  still = performance.now();
  if(!calmMotion()) var turning = setInterval(() => {
    if(!stage.isConnected) return clearInterval(turning);       // the page was drawn again
    const now = performance.now(), r = stage.getBoundingClientRect();
    if(busy || dragging) return;
    if(flying || document.hidden || r.bottom < 60 || r.top > innerHeight){ still = now; seen = false; return; }
    if(!seen){
      if(r.top + r.height * .6 > innerHeight - 80){ still = now; return; }       // still under the bottom bar
      seen = true; hello = 1; wait = 0;
    }
    if(now - still < wait) return;
    wait = hello-- > 0 ? 1300 : AUTO_TURN;
    turn(dir, 1000, k => k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2);
  }, 100);
}

const imgQ2 = a => TOPIC_IMG[a.topic] || 'news';

const chipHTML = a => {
  const ch = magOf(a);
  if(!ch){ const t = topicOf(a.topic); return `<span class="chip">${esc(t.label)}</span>`; }
  return `<span class="chip lat" style="background:${ch.accent}">${esc(ch.name)}</span>`;
};

// tall portrait "story" card for the horizontal הכי-חם rail — sharp corners
function storyCardHTML(a, noChip){
  return `<a class="scard" href="${articleUrl(a)}">
    <span class="ph" data-q="${esc(a.id)}" data-q2="${esc(imgQ2(a))}" data-topic="${esc(a.topic||'')}"><img class="ph-base" src="${esc(cdnFor(a))}" alt=""></span>
    <span class="sc-ov" aria-hidden="true"></span>
    ${noChip ? '' : chipHTML(a)}
    <span class="sc-t">${esc(a.title)}</span>
  </a>`;
}

// section headers + per-category (per-spot) blocks
function headHTML(title){
  return `<div class="f2-head"><h2>${esc(title)}</h2><span class="fh-line"></span></div>`;
}
const channelMatch = (ch, topic) => Array.isArray(ch.topics) && ch.topics.includes(topic);

// The colour tower: every channel is a full-width band. The band at the middle of
// the screen is open on its lead story; the others are closed strips.
const TOWER_ORDER = ['buzz','gear','go','bite','cosmos','look','pixel','play','rise','spot','earth','frame','deal','echo','life','glam','now'];
// text colour that belongs to each channel's logo, for headlines on its brand colour
const CHAN_INK = {
  rise:'#025441', bite:'#C80000', gear:'#000000', deal:'#000000', buzz:'#FFF3DF', go:'#000A9E', look:'#FFFFFF', play:'#FFF8E8', cosmos:'#FFF3DF',
  pixel:'#4A00A8', frame:'#000000', spot:'#0B0B0C', now:'#D90000', life:'#FFF3DF', echo:'#D8FF00', glam:'#FFF3DF', earth:'#48F9FD'
};
// How each band opens. Neighbours never share a move.
//  side   logo slides to the right, photo melts into the colour
//  tag    the whole colour strip shrinks into a tag in the corner, photo behind it
//  wedge  colour tears away along a diagonal
//  poster logo grows in place, photo rises from below
//  floor  photo drops from above and pushes the logo to the bottom
//  column logo turns upright on a colour column, photo slides in beside it
//  solo   no stories yet: the logo itself grows to fill the band
const TOWER_MOVE = {
  rise:'poster', buzz:'tag', gear:'wedge', go:'poster', bite:'floor', cosmos:'column', look:'side', pixel:'poster', play:'wedge',
  spot:'tag', earth:'poster', frame:'floor', deal:'column', echo:'wedge', life:'side', glam:'tag', now:'poster'
};
function towerHTML(arts){
  const used = new Set();
  let html = '';
  for(const id of TOWER_ORDER){
    const ch = channelOf(id);
    if(!ch || !ch.logo) continue;
    // channels sharing a topic get different stories; reuse one only when there is no other
    const a = arts.find(x => !used.has(x.id) && magOf(x) === ch) || arts.find(x => magOf(x) === ch);
    if(a) used.add(a.id);
    html += `<article class="tw m-${a ? TOWER_MOVE[id] : 'solo'}" data-id="${id}" data-move="${a ? TOWER_MOVE[id] : 'solo'}" style="--bg:${CHAN_BG[id]};--ink:${CHAN_INK[id]}">
      <a class="tw-a" href="${a ? articleUrl(a) : '/spot/ch?id=' + id}">
        ${a ? `<span class="tw-pic"><span class="ph" data-q="${esc(a.id)}" data-q2="${esc(imgQ2(a))}" data-topic="${esc(a.topic||'')}"><img class="ph-base" src="${esc(cdnFor(a))}" alt="" loading="lazy"></span></span><span class="tw-plate"></span>` : ''}
        <span class="tw-t"><span>${esc(a ? a.title : CUBE_TAGS[id] || ch.heb)}</span>${a ? '' : '<small>הכתבות הראשונות בדרך</small>'}</span>
      </a>
      <a class="tw-l" href="/spot/ch?id=${id}" aria-label="${esc(ch.name)}"><img src="${markOf(ch)}" alt="" style="--lh:${logoH(id, 22)}px"></a>
    </article>`;
  }
  return html ? `<section class="tower" id="tower">${html}</section>` : '';
}
function mountTower(){
  const el = document.getElementById('tower');
  if(!el || WIDE.matches) return;                             // on a computer it is a still wall of colour
  const STRIP = 78, OPEN = 390;                               // px: closed band, open band
  const bands = [...el.children].map((n, i) => ({ n, w: i ? 0 : 1, img: n.querySelector('.tw-l img'), pic: n.querySelector('.tw-pic'), plate: n.querySelector('.tw-plate'), move: n.dataset.move }));
  const N = bands.length;
  el.style.height = (N - 1) * STRIP + OPEN + 'px';            // constant: scrolling never shifts the page
  bands.forEach((b, i) => { b.n.style.zIndex = i; b.n.style.height = OPEN + 'px'; });
  let on = 0, raf = 0, last = 0;
  const calm = calmMotion();

  // open state of the logo for each move: centre, height, turn
  function pose(b, W, r){
    const id = b.n.dataset.id;
    const fit = (letter, maxH, maxW) => Math.min(logoH(id, letter), maxH, maxW / r);
    let h, rot = 0, cx, cy;
    switch(b.move){
      case 'tag':    h = fit(34, 76, W * .5); cx = 16 + h * r / 2; cy = 14 + h / 2; break;
      case 'wedge':  h = fit(34, 78, W * .34); cx = W - 18 - h * r / 2; cy = 18 + h / 2; break;
      case 'poster': h = fit(54, 88, W * .7); cx = W / 2; cy = 59; break;
      case 'floor':  h = fit(30, 60, W * .5); cx = W - 18 - h * r / 2; cy = 226 + h / 2; break;
      case 'column': h = fit(46, 72, 300); cx = 52; cy = OPEN / 2; rot = -90; break;
      case 'solo':   h = Math.min(210, W * .76 / r); cx = W / 2; cy = 150; break;
      default:       h = fit(31, 78, W * .34); cx = W - 18 - h * r / 2; cy = 20 + h / 2;
    }
    return { h, w: h * r, cx, cy, rot };
  }
  function draw(){
    const W = el.clientWidth;
    let y = 0;
    bands.forEach(b => {
      const w = b.w, k = 1 - w;
      b.n.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`;
      y += STRIP + (OPEN - STRIP) * w;
      const r = b.img.naturalWidth / b.img.naturalHeight;
      if(!r) return;
      const o = pose(b, W, r), s = 1 + (logoH(b.n.dataset.id, 20) / o.h - 1) * k;   // closed strip: 20px letters
      b.img.style.height = o.h + 'px';
      b.img.dataset.rot = w > .5 ? o.rot : 0;
      const cx = W / 2 + (o.cx - W / 2) * w, cy = STRIP / 2 + (o.cy - STRIP / 2) * w;
      b.img.style.transform = `translate3d(${cx - o.w / 2}px,${cy - o.h / 2}px,0) rotate(${o.rot * w}deg) scale(${s})`;
      if(!b.pic) return;
      const st = b.pic.style;
      if(w === 0){ st.visibility = 'hidden'; } else st.visibility = 'visible';
      if(b.move === 'tag'){
        const right = Math.max(0, W - o.w - 32), low = Math.max(0, OPEN - o.h - 28);
        b.plate.style.clipPath = `inset(0px ${right * w}px ${low * w}px 0px)`;
      }
      else if(b.move === 'wedge'){
        const l = k * 100, rr = 46 + k * 100;
        st.clipPath = `polygon(0% ${l}%,100% ${rr}%,100% 100%,0% 100%)`;
        if(l >= 100) st.visibility = 'hidden';
      }
      else if(b.move === 'poster') st.transform = `translate3d(0,${k * 100}%,0)`;
      else if(b.move === 'floor')  st.transform = `translate3d(0,${-k * 100}%,0)`;
      else if(b.move === 'column') st.transform = `translate3d(${k * 100}%,0,0)`;
      else st.opacity = w;
    });
  }
  function target(){
    const top = el.getBoundingClientRect().top + scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const s0 = top + OPEN / 2 - innerHeight * 0.52;
    const s1 = Math.max(s0 + 1, Math.min(s0 + (N - 1) * STRIP, max - 8));   // the last band can always open
    const p = (scrollY - s0) / (s1 - s0) * (N - 1);
    // small dead zone, so a band does not flicker at the boundary
    if(Math.abs(p - on) > 0.62) on = Math.max(0, Math.min(N - 1, Math.round(p)));
  }
  function tick(t){
    const dt = Math.min(48, t - last || 16); last = t;
    const f = calm ? 1 : 1 - Math.exp(-dt / 85);
    let moving = false;
    bands.forEach((b, i) => {
      const to = i === on ? 1 : 0;
      b.w += (to - b.w) * f;
      if(Math.abs(to - b.w) < 0.002) b.w = to; else moving = true;
      b.n.classList.toggle('on', i === on);
    });
    draw();
    raf = moving ? requestAnimationFrame(tick) : 0;
  }
  const kick = () => { if(!el.isConnected) return; const was = on; target(); if(on !== was && !raf){ last = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener('scroll', kick, { passive:true });
  addEventListener('resize', () => { if(!el.isConnected) return; target(); if(!raf) raf = requestAnimationFrame(tick); });
  bands.forEach(b => {
    if(!b.img.complete) b.img.addEventListener('load', draw, { once:true });
    b.n.querySelector('.tw-l').addEventListener('click', e => {
      if(e.metaKey || e.ctrlKey) return;
      e.preventDefault(); flyToSpot(b.n.dataset.id, b.img);
    });
  });
  target(); bands.forEach((b, i) => { b.w = i === on ? 1 : 0; b.n.classList.toggle('on', i === on); });
  draw();
}

// one big landscape feature card — sharp
function featureCardHTML(a){
  return `<a class="fcard" href="${articleUrl(a)}">
    <span class="ph" data-q="${esc(a.id)}" data-q2="${esc(imgQ2(a))}" data-topic="${esc(a.topic||'')}"><img class="ph-base" src="${esc(cdnFor(a))}" alt="" loading="lazy"></span>
    <span class="fc-ov" aria-hidden="true"></span>
    <span class="fc-b">${chipHTML(a)}<span class="fc-t">${esc(a.title)}</span>
    <span class="fc-m">${readTime(a)} דק׳ קריאה</span></span>
  </a>`;
}

// perceived lightness of a hex colour (0–255) — decides dark/light header text
function isLight(hex){
  const c = (hex || '#000').replace('#', '');
  const r = parseInt(c.substr(0,2),16), g = parseInt(c.substr(2,2),16), b = parseInt(c.substr(4,2),16);
  return (0.299*r + 0.587*g + 0.114*b) > 150;
}

// Tapping a spot in the cube: its logo flies up to the header and the spot's
// brand colour floods the screen, then we land on the themed spot page.
let flying = false;
function flyToSpot(id, frontImg, shape){
  if(flying) return;
  flying = true;
  const bg = CHAN_BG[id] || '#111';
  const go = () => { location.href = '/spot/ch?id=' + id; };
  if(calmMotion() || !frontImg || !frontImg.naturalWidth){ go(); return; }
  // The tapped logo itself lifts off the rectangle and travels to the centre while
  // its brand colour opens up from the rectangle to fill the screen.
  // Hand the already-loaded logo to the next page, so it is there on the first frame.
  try {
    const cv = document.createElement('canvas');
    cv.width = frontImg.naturalWidth; cv.height = frontImg.naturalHeight;
    cv.getContext('2d').drawImage(frontImg, 0, 0);
    sessionStorage.setItem('flowFly', JSON.stringify({ id, w:cv.width, h:cv.height, src:cv.toDataURL() }));
  } catch(_){}
  const from = frontImg.getBoundingClientRect();
  const stage = frontImg.closest('.cstage');
  const face = stage ? stage.getBoundingClientRect() : from;       // in the tower the colour opens from the logo itself
  const rot = +frontImg.dataset.rot || 0;
  const c = centreBox(id, frontImg.naturalWidth / frontImg.naturalHeight);
  const wash = document.createElement('div');
  Object.assign(wash.style, { position:'fixed', inset:'0', background:bg, zIndex:'9998' });
  const fly = frontImg.cloneNode();
  fly.style.transform = 'none';
  Object.assign(fly.style, { position:'fixed', left:(c.x - c.w/2)+'px', top:(c.y - c.h/2)+'px',
    width:c.w+'px', height:c.h+'px', maxWidth:'none', zIndex:'9999', pointerEvents:'none', willChange:'transform' });
  document.body.append(wash, fly);
  frontImg.style.visibility = 'hidden';
  const dx = from.left + from.width/2 - c.x, dy = from.top + from.height/2 - c.y;
  const opt = { duration:460, easing:'cubic-bezier(.5,0,.15,1)', fill:'both' };
  const poly = pts => 'polygon(' + pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',') + ')';
  const start = shape ? shape.map(([x, y]) => [face.left + x, face.top + y])
    : [[face.left, face.top], [face.right, face.top], [face.right, face.bottom], [face.left, face.bottom]];
  wash.animate([
    { clipPath: poly(start) },
    { clipPath: poly([[0, 0], [innerWidth, 0], [innerWidth, innerHeight], [0, innerHeight]]) }
  ], opt);
  fly.animate([
    { transform:`translate3d(${dx}px,${dy}px,0) rotate(${rot}deg) scale(${(rot ? from.width : from.height) / c.h})` },
    { transform:'translate3d(0,0,0) rotate(0deg) scale(1)' }
  ], opt);
  setTimeout(go, 470);
  // coming back with the browser's back button restores this page as it was left
  addEventListener('pageshow', e => {
    if(e.persisted){ wash.remove(); fly.remove(); frontImg.style.visibility = ''; flying = false; }
  }, { once:true });
}

// Spot page: hold the logo at the centre while the articles load...
function holdSpotLogo(){
  const nav = document.getElementById('chanNav'), logo = document.getElementById('chanLogo');
  if(!nav || !logo || calmMotion()) return Promise.resolve();
  nav.classList.add('entering');                              // header sits above the colour wash
  const id = new URLSearchParams(location.search).get('id') || 'now';
  const place = ratio => {
    logo.style.aspectRatio = ratio;
    const r = logo.getBoundingClientRect(), c = centreBox(id, ratio);
    logo._from = `translate3d(${c.x - (r.left + r.width/2)}px,${c.y - (r.top + r.height/2)}px,0) scale(${c.h / r.height})`;
    logo.style.transform = logo._from;
    logo.style.visibility = 'visible';
  };
  let sent = null;
  try { sent = JSON.parse(sessionStorage.getItem('flowFly')); sessionStorage.removeItem('flowFly'); } catch(_){}
  if(sent && sent.id === id){
    logo.decoding = 'sync'; logo.src = sent.src;
    place(sent.w / sent.h);
    return logo.decode().catch(() => {});
  }
  return logo.decode().catch(() => {}).then(() => { if(logo.naturalWidth) place(logo.naturalWidth / logo.naturalHeight); });
}
// ...then glide that same element into its place in the header. No second image, no swap.
function landSpotLogo(){
  const nav = document.getElementById('chanNav'), logo = document.getElementById('chanLogo');
  const enter = document.getElementById('chanEnter'), main = document.getElementById('chan');
  logo.style.visibility = 'visible';
  if(!logo._from){ if(enter) enter.remove(); nav.classList.remove('entering'); return; }
  const ease = 'cubic-bezier(.6,0,.12,1)';
  const land = logo.animate([{ transform:logo._from }, { transform:'none' }], { duration:780, easing:ease });
  logo.style.transform = '';
  if(enter) enter.animate([{ opacity:1 }, { opacity:0 }], { duration:480, delay:260, easing:'ease-out', fill:'both' });
  main.animate([{ transform:'translate3d(0,36px,0)' }, { transform:'none' }], { duration:700, delay:200, easing:'cubic-bezier(.2,.7,.2,1)', fill:'backwards' });
  land.onfinish = () => { if(enter) enter.remove(); nav.classList.remove('entering'); };
}

// editorial list row — headline on the right, sharp thumbnail on the left
// The home page's opening: one lead story melting into black, then three rows.
// Topics are plain words here; the channels' colours start with the cube below.
function leadHTML(arts){
  const [a, ...rest] = arts;
  const topic = x => esc(((SPOT.topics || []).find(t => t.id === x.topic) || {}).label || '');
  const pic = (x, cls) => `<span class="ph ${cls}" data-q="${esc(x.id)}" data-q2="${esc(imgQ2(x))}" data-topic="${esc(x.topic||'')}"><img class="ph-base" src="${esc(cdnFor(x))}" alt=""></span>`;
  const meta = x => `<span class="ld-m">${readTime(x)} דק׳ קריאה</span>`;
  return `<section class="lead">
    <a class="ld-main" href="${articleUrl(a)}">${pic(a, 'ld-pic')}
      <span class="ld-t"><span class="ld-k">${topic(a)}</span><h1${a.title.length > 48 ? ' class="long"' : ''}>${esc(a.title)}</h1><span class="ld-s">${esc(a.sub)}</span></span>
    </a>
    ${rest.map(x => `<a class="ld-row" href="${articleUrl(x)}"><span class="ld-b"><span class="ld-k">${topic(x)}</span><h3>${esc(x.title)}</h3>${meta(x)}</span>${pic(x, 'ld-th')}</a>`).join('')}
  </section>`;
}
function hotCardHTML(a){
  return `<a class="lrow" href="${articleUrl(a)}">
    <span class="lr-b">${chipHTML(a)}<h3>${esc(a.title)}</h3>
    <span class="lr-m">${readTime(a)} דק׳ קריאה</span></span>
    <span class="ph lr-thumb" data-q="${esc(a.id)}" data-q2="${esc(imgQ2(a))}" data-topic="${esc(a.topic||'')}"><img class="ph-base" src="${esc(cdnFor(a))}" alt="" loading="lazy"></span>
  </a>`;
}

/* ---------- pull down to refresh ---------- */
// The page follows the finger and a circle fills in the gap; past the line it turns while we look
// for news. load() answers { n: how many new stories, draw: shows the page again }.
// over: the reels. The picture stays where it is, and the words take the place of the tabs.
function mountPull({ area, scroller, back, ink, hold = 66, load, over }){
  const box = document.createElement('div'), MAX = hold * 2.1; box.className = 'pull'; box.setAttribute('role', 'status');
  box.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle class="pl-r" cx="18" cy="18" r="15.5" pathLength="100"/></svg><b></b>';
  if(over) box.classList.add('over'); else { box.style.background = back; box.style.color = ink; }
  if(over) document.body.appendChild(box); else area.before(box);                // the gap is part of the page, right above the stories: nothing can part them
  const say = box.querySelector('b'), ring = box.querySelector('svg'), arc = box.querySelector('.pl-r'), pause = ms => new Promise(ok => setTimeout(ok, ms));
  let mode = 0, busy = false, d = 0, x0 = 0, y0 = 0;                               // mode: 0 not ours, 1 a finger is down, 2 pulling
  const put = (v, soft) => {
    d = v; const p = Math.min(1, v / hold);
    if(over){
      document.body.classList.toggle('pulling', v > 5);
      box.style.transition = soft ? 'transform .3s,opacity .2s' : 'none';
      box.style.transform = `translateY(${p * 26}px)`; box.style.opacity = Math.min(1, v / 34);
      if(!busy) say.textContent = v >= hold ? 'שחררו לרענון' : 'משכו למטה לרענון';
    } else {
    area.style.transition = box.style.transition = soft ? 'transform .34s cubic-bezier(.2,.8,.3,1)' : 'none';
    area.style.transform = v ? `translateY(${v}px)` : soft ? 'translateY(0)' : '';
    box.style.transform = `translateY(${v}px)`;
    }
    if(!busy){ ring.style.opacity = p; ring.style.transform = `rotate(${p * 200 - 90}deg)`; arc.style.strokeDashoffset = 100 - p * 86; }
  };
  const close = async () => { put(0, true); await pause(350); if(mode !== 2 && !d){ area.style.transform = area.style.transition = ''; box.style.visibility = 'hidden'; } };
  async function go(){
    busy = true; put(hold, true); box.classList.add('spin'); if(over) say.textContent = 'מרעננים';
    const [got] = await Promise.all([load().catch(() => null), pause(700)]);
    const word = !got ? 'אין חיבור כרגע' : over || !got.n ? '' : got.n === 1 ? 'סיפור חדש אחד' : got.n === 2 ? 'שני סיפורים חדשים' : got.n + ' סיפורים חדשים';
    box.classList.remove('spin'); if(word || !over) box.classList.add('said');
    say.textContent = word;
    if(got) try { got.draw(); if(!calmMotion()) area.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); } catch(e){ console.error(e); }
    if(word) await pause(1000);
    await close();
    box.classList.remove('said'); say.textContent = ''; busy = false;
  }
  document.addEventListener('touchstart', e => {
    mode = !busy && e.touches.length === 1 && (scroller ? scroller.scrollTop : scrollY) <= 0 && !document.documentElement.classList.contains('opening')
      && !e.target.closest('dialog,[role=dialog],.tabbar') ? 1 : 0;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if(!mode) return;
    const dx = Math.abs(e.touches[0].clientX - x0), dy = e.touches[0].clientY - y0;
    if(e.touches.length > 1 || (dx > dy * 1.4 && dy < 16)){ if(mode === 2) close(); mode = 0; return; }     // sideways belongs to the page
    if(mode === 1){
      if(dy <= 0){ if(dy < 0) mode = 0; return; }
      if(!e.cancelable){ mode = 0; return; }
      mode = 2; box.style.visibility = 'visible'; if(!over) box.style.top = area.offsetTop - 260 + 'px';
    }
    if(e.cancelable) e.preventDefault();
    put(dy > 0 ? MAX * (1 - Math.exp(-dy / MAX)) : 0);
  }, { passive: false });
  const up = e => { if(mode !== 2) return; mode = 0; if(e.type === 'touchend' && d >= hold) go(); else close(); };
  document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  addEventListener('pageswap', e => { if(d && e.viewTransition) e.viewTransition.skipTransition(); });   // a page left in the middle of a pull does not fade into the next
}

/* ---------- how many viewed each story, shown to the readers ---------- */
// One mark for every card in the site, wherever it is drawn: on the photo, or beside the text when there is none.
const viewsShort = n => n < 1000 ? String(n) : (n < 1e4 ? Math.floor(n / 100) / 10 : Math.floor(n / 1000)) + 'K';
const viewsHTML = n => `<span class="vws" aria-label="${n === 1 ? 'צפייה אחת' : n + ' צפיות'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>${viewsShort(n)}</span>`;
(function markViews(){
  let due = 0;
  const run = () => { due = 0;
    if(!window.SPOT || !SPOT.articles) return;
    document.querySelectorAll('a[href^="/spot/a/"]:not([data-vw]):not(.s-read)').forEach(el => {
      const a = articleOf(el.getAttribute('href').slice(8)); if(!a) return;
      el.dataset.vw = a.views || 0; if(!a.views) return;
      const ph = el.querySelector('.ph');
      if(ph) ph.insertAdjacentHTML('beforeend', viewsHTML(a.views));
      else (el.querySelector('.mm') || el.querySelector('strong') || el).insertAdjacentHTML('beforeend', ' ' + viewsHTML(a.views));
    });
  };
  new MutationObserver(() => { if(!due) due = setTimeout(run, 60); }).observe(document.documentElement, { childList: true, subtree: true });
})();

/* ---------- how many readers, what they open and how far they read ---------- */
// A random number kept on this device, hashed again in the database. No name, address or cookie.
// The editor's own phone is left out (flow_me is set by the approvals page).
(function measure(){
  const page = /\/spot\/a\//.test(location.pathname) || /article/.test(location.pathname) ? 'story' : { '': 'home', index: 'home', ch: 'mag', feed: 'feed', discover: 'discover', saved: 'saved', weather: 'weather' }[location.pathname.replace(/^\/spot\/?/, '').replace(/\.html$|\/$/g, '')];
  if(!page || navigator.webdriver || FS.get('me').length) return;
  const code = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  let v = FS.get('v')[0]; if(!v) FS.set('v', [v = code()]);
  let from = ''; try { const h = new URL(document.referrer).host; if(h !== location.host) from = h; } catch(e){}
  const send = s => fetch('https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/rpc/spot_seen', { method: 'POST', keepalive: true, headers: { apikey: 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj', 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_k: s.k, p_v: v, p_page: s.page, p_article: s.id || null, p_src: from, p_dev: innerWidth >= 1000 ? 'wide' : 'phone', p_depth: s.depth, p_secs: s.secs }) }).catch(() => {});
  const start = (page, id) => ({ k: code(), page, id, depth: 0, secs: 0, sent: '' });
  const push = s => { const now = s.depth + ',' + s.secs; if(s.sent !== now){ s.sent = now; send(s); } };
  const id = page === 'story' ? decodeURIComponent(location.pathname.split('/spot/a/')[1] || new URLSearchParams(location.search).get('id') || '').replace(/\/$/, '') : '';
  const own = start(page, id); let reel = null, on = '', held = 0;
  const depth = () => { const t = document.querySelector('.a-txt'); if(!t) return 0; const r = t.getBoundingClientRect(); return r.height ? Math.round(Math.max(0, Math.min(1, (innerHeight - r.top) / r.height)) * 100) : 0; };
  setTimeout(() => push(own), 1200);
  setInterval(() => {
    if(document.hidden) return;
    own.secs++; if(page === 'story') own.depth = Math.max(own.depth, depth());
    if(page === 'feed'){                                     // a reel counts after two seconds on the screen
      const f = document.getElementById('feed'), s = f && f.clientHeight ? f.children[Math.round(f.scrollTop / f.clientHeight)] : null, now = (s && s.dataset.id) || '';
      if(now !== on){ if(reel) push(reel); reel = null; on = now; held = 0; }
      if(now && ++held >= 2){ if(!reel) push(reel = start('reel', now)); reel.secs = held; }
    }
    if(own.secs % 20 === 0) push(own);
  }, 1000);
  document.addEventListener('visibilitychange', () => { if(document.hidden){ push(own); if(reel) push(reel); } });
})();

/* ---------- a running event: one block that keeps its place while its headline changes ---------- */
// The desk marks each new development with 'live:<name of the event>'. Three stories make a block; two quiet days close it.
function liveEvents(arts){
  const by = {};
  arts.forEach(a => (a.blocks || []).filter(b => b.startsWith('live:')).forEach(b => (by[b.slice(5)] = by[b.slice(5)] || []).push(a)));
  const at = a => +new Date(a.created_at || a.date || 0);
  return Object.entries(by).map(([name, l]) => ({ name, list: l.sort((a, b) => at(b) - at(a)), last: Math.max(...l.map(at)) }))
    .filter(e => e.list.length > 2 && Date.now() - e.last < 2 * 864e5).sort((a, b) => b.last - a.last).slice(0, 6);
}
// All running events share one section, NONSTOP: a tab for each, the one that moved last is open.
function liveRow(events, seen){
  const l = events.map(e => ({ name: e.name, body: liveHTML(e, seen), at: new Date(e.last) })).filter(e => e.body); if(!l.length) return '';
  const time = d => d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit' }) : `${d.getDate()}.${d.getMonth() + 1}`;
  return `<section class="lvs" aria-label="סיפורים שעדיין קורים"><div class="lvs-h"><i></i><b lang="en">NONSTOP</b><span>סיפורים שעדיין קורים</span></div>
    <div class="lvs-t" role="tablist">${l.map((e, i) => `<button role="tab" id="lvt${i}" aria-controls="lvp${i}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}><time>${time(e.at)}</time>${esc(e.name)}</button>`).join('')}</div>
    ${l.map((e, i) => `<div class="lv" role="tabpanel" id="lvp${i}" aria-labelledby="lvt${i}"${i ? ' hidden' : ''}>${e.body}</div>`).join('')}</section>`;
}
function liveTab(b){
  b.parentNode.querySelectorAll('button').forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
  b.parentNode.scrollTo({ left: b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.lvs-t button'); if(b) liveTab(b); });
document.addEventListener('keydown', e => {
  const b = e.target.closest && e.target.closest('.lvs-t button'), to = b && { ArrowLeft: b.nextElementSibling, ArrowRight: b.previousElementSibling }[e.key];
  if(to){ e.preventDefault(); liveTab(to); to.focus({ preventScroll: true }); }
});
function liveHTML(e, seen){
  const l = e.list.filter(a => !(seen || []).includes(a)), top = l[0]; if(!top) return '';
  const when = a => { const d = new Date(a.created_at || a.date), t = d.toLocaleTimeString('he-IL', { hour:'2-digit', minute:'2-digit' }); return d.toDateString() === new Date().toDateString() ? t : `${d.getDate()}.${d.getMonth() + 1}, ${t}`; };
  const row = a => `<a href="${articleUrl(a)}"><time>${when(a)}</time><b>${esc(a.title)}</b></a>`;
  return `<a class="lv-top" href="${articleUrl(top)}">${photoSpan(top)}<span class="lv-t"><time>עודכן ${when(top)}</time><strong>${esc(top.title)}</strong><em>${esc(top.sub || '')}</em></span></a>
    ${l.length > 1 ? `<div class="lv-l">${l.slice(1, 4).map(row).join('')}${l.length > 4 ? `<details><summary>כל ההתפתחויות (${l.length})</summary>${l.slice(4).map(row).join('')}</details>` : ''}</div>` : ''}`;
}

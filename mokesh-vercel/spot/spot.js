// SPOT: shared helpers for the home page and the article page.
// Content is served live from Supabase through /api/spot-data (no rebuild per article).
// loadSpot() fetches it and fills window.SPOT = {topics, hero, flash, articles}.
async function loadSpot(){
  const r = await fetch('/api/spot-data', { headers: { 'accept': 'application/json' } });
  if(!r.ok) throw new Error('spot-data ' + r.status);
  window.SPOT = await r.json();
  return window.SPOT;
}

const ICONS = {
  travel:'M2 16l20-8-6 12-3-5-5-1z',
  food:'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-2.5 1-4 3.5-4 7 0 2 1 3 4 3',
  tech:'M7 7h10v10H7zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
  ai:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  cars:'M3 13l2-5h14l2 5v5h-3M8 18H6v-5M6 13h12M16 18h2v-5M8 18a2 2 0 0 0 4 0',
  life:'M5 8h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2',
  trends:'M3 17l6-6 4 4 8-8M15 7h6v6',
  entertainment:'M8 5v14l11-7z',
  sport:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20',
  science:'M9 2h6M10 2v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V2M7 16h10',
  health:'M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z',
  money:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M15 9a3 3 0 0 0-3-2c-2 0-3 1-3 2.5S10 13 12 13s3 1 3 2.5S14 18 12 18a3 3 0 0 1-3-2M12 5v2M12 17v2',
  odd:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M9 9a3 3 0 0 1 6 0c0 2-3 2.2-3 4M12 17h.01',
  _default:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'
};

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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

function renderTicker(){
  const items = SPOT.flash.map(([t, h, id]) =>
    `<a href="${id && articleOf(id) ? articleUrl(articleOf(id)) : '#'}"><b>${esc(t)}</b><bdi>${esc(h)}</bdi></a>`).join('');
  document.getElementById('track').innerHTML = items + items;
}

function cardHTML(a){
  const t = topicOf(a.topic);
  return `
    <a class="card" href="${articleUrl(a)}">
      <span class="ph" data-q="${esc(a.q)}"><span class="tag">${esc(t.label)}</span></span>
      <span class="body">
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.sub)}</p>
        <span class="src">על פי ${esc(a.source)}</span>
      </span>
    </a>`;
}

// automatic images from Unsplash, through our server endpoint (the key and the download_location ping live there).
// Each slot asks only when it is about to scroll into view, so a visit doesn't burn the whole hourly Unsplash quota at once.
async function loadImage(slot){
  try{
    const r = await fetch(`/api/spot-image?q=${encodeURIComponent(slot.dataset.q)}`);
    if(!r.ok) throw new Error(r.status);
    const p = await r.json();
    slot.insertAdjacentHTML('afterbegin',
      `<img src="${esc(p.url)}" alt="${esc(p.alt)}">
       <span class="credit">Photo: <a href="${esc(p.photographerUrl)}" target="_blank" rel="noopener">${esc(p.photographer)}</a> / <a href="${esc(p.unsplashUrl)}" target="_blank" rel="noopener">Unsplash</a></span>`);
  }catch(e){
    slot.insertAdjacentHTML('afterbegin', '<span class="empty" aria-hidden="true"></span>');
  }
}

function fillImages(){
  const slots = document.querySelectorAll('.ph[data-q]');
  if(!('IntersectionObserver' in window)){ slots.forEach(loadImage); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if(e.isIntersecting){ io.unobserve(e.target); loadImage(e.target); }
  }), { rootMargin: '400px' });
  slots.forEach(s => io.observe(s));
}

// Two pages: what is hot (discover) and the stories the reader kept (saved).
(function(){
const $ = id => document.getElementById(id), by = x => new Date(x.created_at || x.date || 0);
const headline = t => `<div class="pg-line"><h2>${t}</h2><i></i></div>`;
const pic = a => `<span class="ph" data-q="${esc(a.id)}"></span>`;
const tag = a => { const m = magOf(a); return `<span class="pg-tag" style="background:${CHAN_BG[m.id]};color:${CHAN_INK[m.id]}">${m.id === 'now' ? 'חדשות' : esc(m.heb)}</span>`; };
const card = (a, more = '') => `<a class="pg-c" href="${articleUrl(a)}">${pic(a)}<span class="pg-t">${tag(a)}<strong>${esc(a.title)}</strong>${more}</span></a>`;
// hot: views first, then importance, a full story and a film; older stories cool down
const hotness = a => ((a.views || 0) * 2 + (a.rank || 3) + (a.parts && a.parts.flow ? 2 : 0) + (a.clip ? 1 : 0)) / Math.pow((Date.now() - by(a)) / 36e5 + 6, .8);
function hottest(arts, n){
  const per = {}, pics = new Set(), told = new Set();
  return arts.filter(a => a.photo).sort((a, b) => hotness(b) - hotness(a)).filter(a => {
    const m = magOf(a).id, s = a.story || a.id;
    if(pics.has(photoKey(a)) || told.has(s) || (per[m] || 0) > 1) return false;
    pics.add(photoKey(a)); told.add(s); per[m] = (per[m] || 0) + 1; return true;
  }).slice(0, n);
}

/* ---------- what is hot ---------- */
async function discover(){
  await loadSpot();
  const arts = SPOT.articles, hot = hottest(arts, 10);
  $('hot').innerHTML = `<ol class="ht">${hot.map((a, i) => `<li><a href="${articleUrl(a)}"><b class="ht-n">${i + 1}</b>${pic(a)}<span class="pg-t">${tag(a)}<strong>${esc(a.title)}</strong>${i ? '' : `<em>${esc(a.sub || '')}</em>`}</span></a></li>`).join('')}</ol>`;

  // Who and what the stories of the last days are about. A name counts only where the headline, the line under it or the
  // event's name say it: a company that only supplied the numbers is not what people talk about.
  const says = (a, e) => { const t = [a.title, a.sub, a.strap].join(' '); return t.includes(e) || e.split(' ').some(w => w.length > 3 && t.includes(w)); };
  const n = {}, days = arts.filter(a => Date.now() - by(a) < 4 * 864e5), lands = new Set(['ישראל', 'ארצות הברית', 'ארה״ב', 'איחוד האמירויות', 'סין העממית', ...COUNTRIES.map(c => c.name)]);
  days.forEach(a => new Set(a.ents || []).forEach(e => { if(!lands.has(e) && e.length < 19 && says(a, e)) n[e] = (n[e] || 0) + 1; }));
  const talk = Object.entries(n).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const places = COUNTRIES.map(c => ({ c, l: arts.filter(a => a.country === c.id && a.photo).sort((a, b) => by(b) - by(a)) })).filter(x => x.l.length > 1 && x.c.id !== 'il').sort((a, b) => b.l.length - a.l.length);
  $('rest').innerHTML = (talk.length > 3 ? headline('על מה מדברים') + `<div class="talk">${talk.map(([e, k]) => `<button data-find="${esc(e)}">${esc(e)}<i>${k}</i></button>`).join('')}</div>` : '')
    + (places.length ? headline('מה חם בכל מדינה') + `<div class="lands" role="tablist">${places.map((p, i) => `<button role="tab" aria-selected="${!i}" data-land="${p.c.id}">${flagHTML(p.c)}<b>${esc(p.c.name)}</b></button>`).join('')}</div><div id="land" class="pg-g"></div>` : '')
    + headline('כל המגזינים') + `<div class="pg-m">${CHANNELS.filter(c => c.logo).map(c => `<a href="/spot/ch?id=${c.id}" style="background:${CHAN_BG[c.id]};color:${CHAN_INK[c.id]}"><img src="${markOf(c)}" alt="${esc(c.name)}" style="height:${logoH(c.id, 20)}px"><span>${esc(c.heb)}</span></a>`).join('')}</div>`;
  const land = id => {
    const all = places.find(p => p.c.id === id).l, top = new Set(hot.map(photoKey)), l = [...onePhoto(all, top), ...onePhoto(all).filter(a => top.has(photoKey(a)))].slice(0, 4);   // what is not in the ten comes first
    $('land').innerHTML = l.map(a => card(a)).join(''); fillImages();
  };
  if(places.length) land(places[0].c.id);
  fillImages();

  /* the search: what is on the device answers at once, the whole archive follows */
  const form = document.querySelector('.find'), box = form.q, clear = form.querySelector('button'), plain = s => String(s || '').toLowerCase().replace(/["'׳״]/g, '');
  let turn = 0, wait = 0;
  const local = (q, from = SPOT.articles) => { const w = plain(q).split(/\s+/).filter(Boolean); return from.filter(a => { const t = plain([a.title, a.sub, a.strap, (a.ents || []).join(' '), a.topic, magOf(a).heb].join(' ')); return w.every(x => t.includes(x)); }); };
  const show = (q, l, done) => {
    l = l.filter(a => a.photo).sort((a, b) => by(b) - by(a)).slice(0, 60);
    $('found').innerHTML = `<div class="pg-line pg-now"><h2>${l.length ? `${l.length === 1 ? 'סיפור אחד' : l.length + ' סיפורים'} על ״${esc(q)}״` : done ? `לא מצאנו סיפור על ״${esc(q)}״` : 'מחפשים…'}</h2><button type="button" data-back>חזרה ל״מה שחם״</button></div>`
      + (l.length ? `<div class="pg-g">${l.map(a => card(a)).join('')}</div>` : done ? '<p class="pg-p">נסו מילה אחת, או שם של אדם, מקום או מותג.</p>' : '');
    fillImages();
  };
  const find = () => {
    const q = box.value.trim(), me = ++turn; clearTimeout(wait);
    const on = q.length > 1; clear.hidden = !box.value;
    $('found').hidden = !on; $('hot').hidden = $('rest').hidden = on;
    history.replaceState(null, '', on ? '?q=' + encodeURIComponent(q) : location.pathname);
    if(!on) return;
    const mine = local(q); show(q, mine, false);
    wait = setTimeout(async () => {
      let more = []; try { more = (await askSpot('?find=' + encodeURIComponent(q))).articles || []; } catch(_){}
      if(me !== turn) return;
      more = local(q, more);
      const have = new Set(SPOT.articles.map(a => a.id)); SPOT.articles.push(...more.filter(a => !have.has(a.id)));
      const ids = new Set(mine.map(a => a.id)); show(q, [...mine, ...more.filter(a => !ids.has(a.id))], true);
    }, 280);
  };
  box.addEventListener('input', find);
  form.addEventListener('submit', e => { e.preventDefault(); box.blur(); });
  clear.addEventListener('click', () => { box.value = ''; find(); box.focus(); });
  $('found').addEventListener('click', e => { if(e.target.closest('[data-back]')){ box.value = ''; find(); scrollTo(0, 0); } });
  $('rest').addEventListener('click', e => {
    const t = e.target.closest('[data-find]'), c = e.target.closest('[data-land]');
    if(t){ box.value = t.dataset.find; find(); scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' }); }
    if(c){ c.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b === c)); land(c.dataset.land); }
  });
  const asked = new URLSearchParams(location.search).get('q'); if(asked){ box.value = asked.slice(0, 60); find(); }
}

/* ---------- the reader's own list ---------- */
const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg>', HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.400c0 6.200-8.500 11.200-8.500 11.200z"/></svg>';
async function saved(){
  // stories already on the device are drawn at once; only the missing ones are fetched
  const ids = [...new Set([...FS.get('saved'), ...FS.get('liked')])].slice(-80), kept = spotKept('') || { data:{ articles: [], topics: [] } };
  window.SPOT = kept.data;
  const missing = ids.filter(id => !articleOf(id));
  if(missing.length) try { const have = SPOT.articles, got = await loadSpot('?ids=' + missing.join(',')); SPOT.articles = [...got.articles, ...have]; } catch(_){ window.SPOT = kept.data; }
  let kind = 'saved', mag = '', gone = null, timer = 0;
  const tabs = document.querySelector('.pg-tabs'), undo = document.querySelector('.undo');
  const mine = k => FS.get(k).map(articleOf).filter(Boolean).reverse();
  const row = a => `<div class="sv">${card(a, `<small>${readTime(a) === 1 ? 'דקת קריאה' : readTime(a) + ' דקות קריאה'}</small>`)}<button data-off="${esc(a.id)}" aria-label="הסרה מהרשימה">${kind === 'saved' ? MARK : HEART}</button></div>`;
  async function draw(){
    const all = mine(kind), mags = [...new Set(all.map(a => magOf(a).id))]; if(!mags.includes(mag)) mag = '';
    const l = mag ? all.filter(a => magOf(a).id === mag) : all, mins = all.reduce((s, a) => s + readTime(a), 0);
    tabs.querySelectorAll('button').forEach(b => { b.setAttribute('aria-selected', b.dataset.k === kind); b.querySelector('i').textContent = mine(b.dataset.k).length || ''; });
    $('sum').textContent = all.length ? `${mins} דקות קריאה מחכות לך` : '';
    $('mags').hidden = mags.length < 2 || all.length < 4;
    $('mags').innerHTML = `<button aria-pressed="${!mag}" data-mag="">הכול</button>` + mags.map(id => { const c = channelOf(id); return `<button aria-pressed="${mag === id}" data-mag="${id}" aria-label="${esc(c.heb)}" style="background:${CHAN_BG[id]}"><img src="${markOf(c)}" alt="" style="height:${logoH(id, 14)}px"></button>`; }).join('');
    if(l.length){ $('list').innerHTML = `<div class="sv-g">${l.map(row).join('')}</div>`; return fillImages(); }
    if(!SPOT.articles.length) try { await loadSpot(); } catch(_){}
    if(mine(kind).length) return;
    const start = hottest(SPOT.articles, 4);
    $('list').innerHTML = `<div class="sv-0">${kind === 'saved' ? MARK : HEART}<div><h2>${kind === 'saved' ? 'עוד לא שמרת כלום' : 'עוד לא סימנת אהבתי'}</h2><p>${kind === 'saved' ? 'ראית סיפור ואין זמן עכשיו? לחיצה על הסימנייה, והוא מחכה לך כאן.' : 'לחיצה על הלב בסיפור, והוא נשמר כאן.'}</p></div></div>`
      + (start.length ? headline('אפשר להתחיל מאלה') + `<div class="sv-g sv-s">${start.map(a => row(a).replace('data-off', 'data-add').replace('הסרה מהרשימה', 'שמירה')).join('')}</div>` : '');
    fillImages();
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if(b){ kind = b.dataset.k; mag = ''; undo.hidden = true; draw(); } });
  $('mags').addEventListener('click', e => { const b = e.target.closest('button'); if(b){ mag = b.dataset.mag; draw(); } });
  $('list').addEventListener('click', e => {
    const off = e.target.closest('[data-off]'), add = e.target.closest('[data-add]');
    if(add){ FS.toggle(kind, add.dataset.add); draw(); }
    if(!off) return;
    gone = { kind, was: FS.get(kind) }; FS.toggle(kind, off.dataset.off); draw();
    undo.firstChild.textContent = 'הסיפור הוסר מהרשימה'; undo.hidden = false; clearTimeout(timer); timer = setTimeout(() => undo.hidden = true, 6000);
  });
  undo.querySelector('button').addEventListener('click', () => { if(gone) FS.set(gone.kind, gone.was); undo.hidden = true; draw(); });
  draw();
}
($('hot') ? discover : saved)().catch(() => { $('page').insertAdjacentHTML('beforeend', '<p class="pg-p">הסיפורים לא נטענו. נסו לרענן את העמוד.</p>'); });
})();

// The editor's room: the top of the site as it is now, the running order of the day, every story of the site, and the readers.
// Everything is checked in the database: without a valid session it returns nothing.
const DK = { url: 'https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/rpc/spot_admin_', key: 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj' };
FS.set('me', [1]);                                            // the editor's own visits are not counted
const app = document.getElementById('app'), sayBox = document.getElementById('say');
const setup = /^#new=([a-f0-9]{48})$/.exec(location.hash)?.[1]; if(setup) history.replaceState(null, '', location.pathname);
let s = FS.get('desk')[0] || '', view = 'day', part = 'up', mag = '', stats = null, wait = [], list = [], board = null, mail = null, front = [], sayT = 0, loadedAt = 0, loading = false;
const tell = t => { (document.querySelector('dialog[open]') || document.body).append(sayBox); sayBox.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => sayBox.textContent = '', 3000); };
async function call(name, args = {}){
  const r = await fetch(DK.url + name, { method: 'POST', headers: { apikey: DK.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_s: s, ...args }) });
  if(!r.ok) throw new Error('desk ' + r.status);
  const t = await r.text(), j = t ? JSON.parse(t) : null;
  if(j && j.error === 'enter' && name !== 'enter'){ FS.set('desk', []); s = ''; document.querySelectorAll('dialog').forEach(d => d.remove()); enter(); throw new Error('enter'); }
  return j;
}

/* ---------- small things ---------- */
const ZONE = { timeZone:'Asia/Jerusalem' };
const num = n => Number(n || 0).toLocaleString('he-IL');
const clock = d => new Date(d).toLocaleTimeString('he-IL', { ...ZONE, hour:'2-digit', minute:'2-digit' });
const day = d => new Date(d).toLocaleDateString('en-CA', ZONE);
const dayName = d => day(d) === day(Date.now()) ? 'היום' : day(d) === day(Date.now() + 864e5) ? 'מחר' : new Date(d).toLocaleDateString('he-IL', { ...ZONE, weekday:'long', day:'numeric', month:'numeric' });
const span = m => m < 1 ? 'רגע' : m < 60 ? `${Math.floor(m)} דק׳` : m < 1440 ? `${Math.floor(m / 60)} שע׳` : `${Math.floor(m / 1440)} ימים`;
const ago = at => 'לפני ' + span(Math.max(1, (Date.now() - new Date(at)) / 6e4));
const okUrl = u => /^(https:\/\/|\/(spot\/)?assets\/)/.test(u || '');
const pic = u => okUrl(u) ? `<img onerror="this.style.visibility='hidden'" src="${esc(u)}" alt="" loading="lazy">` : '';
const ICON = {
  day:'<path d="M3 5h18v14H3zM3 10h18M9 10v9"/>', wait:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2.5"/>', up:'<path d="M4 6h16M4 12h16M4 18h10"/>',
  mags:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', read:'<path d="M5 20V11M12 20V4M19 20v-6"/>', mail:'<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
  find:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', x:'<path d="M5 5l14 14M19 5L5 19"/>', out:'<path d="M10 4H4v16h6M9 12h12M17 8l4 4-4 4"/>' };
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const LOGO = '<span class="logo"><img src="/assets/flow-bar2.png" alt=""><i></i></span>';
const badge = (id, letter = 14) => { const c = channelOf(id); return c.logo ? `<span class="ml m-${id}" style="background:${CHAN_BG[id]}"><img src="${markOf(c)}" alt="${esc(c.name)}" style="--h:${logoH(id, letter)}px"></span>` : ''; };
const SLOTS = ['הראשית', 'לצידה, למעלה', 'לצידה, באמצע', 'לצידה, למטה'];
const slotOf = id => (front.find(f => f.id === id) || {}).slot;
const topNow = () => { try { return window.SPOT ? planHome(SPOT.articles).lead : []; } catch(e){ return []; } };
let found = [];
const known = id => wait.find(a => a.id === id) || list.find(a => a.id === id) || found.find(a => a.id === id);

/* ---------- entry ---------- */
const ERR = { pass:'הסיסמה לא נכונה', link:'הקישור כבר נוצל או שפג תוקפו', short:'צריך סיסמה של 10 תווים לפחות', wait:'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה' };
function enter(first){
  app.innerHTML = `<div class="enter"><form>${LOGO}<h1>${first ? 'בחירת סיסמה' : 'כניסה לחדר העורכים'}</h1>
    <input type="text" name="user" autocomplete="username" value="flow" hidden>
    <label>${first ? 'סיסמה חדשה, 10 תווים לפחות' : 'סיסמה'}<input type="password" name="pass" dir="ltr" autocomplete="${first ? 'new-password' : 'current-password'}" required maxlength="72"></label>
    <p class="err" role="alert"></p><button class="bb">${first ? 'שמירה וכניסה' : 'כניסה'}</button></form></div>`;
  const f = app.querySelector('form'), b = f.querySelector('button'), e = f.querySelector('.err'); f.pass.focus();
  f.onsubmit = async ev => {
    ev.preventDefault(); b.disabled = true; e.textContent = '';
    try { const r = await call('enter', { p_s: undefined, p_pass: f.pass.value, ...(first ? { p_setup: setup } : {}) });
      if(r.s){ FS.set('desk', [s = r.s]); return load(); } e.textContent = ERR[r.error] || 'משהו השתבש'; }
    catch(x){ e.textContent = 'אין חיבור כרגע. נסו שוב'; }
    b.disabled = false;
  };
}

/* ---------- loading ---------- */
const listTab = () => mag ? 'mag:' + mag : part;
let loadTurn = 0;
async function load(){
  const mine = ++loadTurn, inMag = mag, inPart = part;        // an answer for a page that was already left is dropped
  try {
    const [w, l, b, m, f] = await Promise.all([call('list', { p_tab:'wait' }), call('list', { p_tab: view === 'up' || mag ? listTab() : 'up' }), call('board').catch(() => null), call('letters').catch(() => null), call('front').catch(() => null)]);
    if(mine !== loadTurn) return;
    wait = w.items; stats = w; list = l.items.filter(a => inMag ? magOf(a).id === inMag : inPart !== 'new' || a.status === 'published'); board = b || board; mail = m || mail; front = f ? f.items : front;
    loadedAt = Date.now(); loading = false; draw(); followFront();
  } catch(x){
    if(x.message === 'enter') return;
    if(stats) return tell('אין חיבור כרגע');
    app.innerHTML = `<div class="enter"><form>${LOGO}<h1>אין חיבור כרגע</h1><button class="bb">לנסות שוב</button></form></div>`; app.querySelector('form').onsubmit = e => { e.preventDefault(); load(); };
  }
}
const VIEWS2 = { day:'היום', wait:'בדרך לאתר', up:'באוויר', mags:'מגזינים', read:'קוראים', mail:'פניות' };
function draw(){
  const n = { wait: stats.counts.wait, mail: mail ? mail.open : 0 };
  const tabs = Object.entries(VIEWS2).filter(([k]) => k !== 'mail' || n.mail || view === 'mail');
  const y = scrollY, body = { day: dayHTML, wait: waitHTML, up: upHTML, mags: magsHTML, read: readHTML, mail: mailHTML }[view]();
  app.innerHTML = `<header class="bar"><a href="/" target="_blank" rel="noopener" aria-label="לפתוח את האתר" style="display:flex">${LOGO}</a>
    <nav class="nav" aria-label="ניהול">${tabs.map(([k, l]) => `<button data-view="${k}"${k === (mag ? 'mags' : view) ? ' aria-current="page"' : ''}>${icon(k)}${l}${n[k] ? `<em>${num(n[k])}</em>` : ''}</button>`).join('')}</nav>
    <div class="tools"><button data-find aria-label="חיפוש כתבה">${icon('find')}<span>חיפוש</span></button><button data-out aria-label="יציאה">${icon('out')}</button></div></header><main>${body}</main>`;
  scrollTo(0, y);
}
function go(v, more = {}){ view = v; mag = more.mag || ''; part = more.part || 'up'; if(v === 'up') list = []; loading = true; draw(); scrollTo(0, 0); return load(); }

/* ---------- today ---------- */
const comingUp = () => wait.filter(a => a.go_at).sort((a, b) => new Date(a.go_at) - new Date(b.go_at));
function rowHTML(a, dated){
  const w = a.status === 'waiting', when = w ? a.go_at : a.created_at, seen = (a.reads || 0) + (a.reels || 0);
  const small = w && dated !== true ? '' : day(when) === day(Date.now()) ? '' : new Date(when).toLocaleDateString('he-IL', { ...ZONE, day:'numeric', month:'numeric' });
  return `<button class="rw" data-open="${esc(a.id)}"><span class="tm">${when ? clock(when) : 'בלי שעה'}${small ? `<small>${small}</small>` : ''}</span><span class="im">${pic(a.photo)}</span>
    <span class="tt">${badge(magOf(a).id)}<h3>${esc(a.title)}</h3><p>${esc(a.sub || '')}</p></span>
    <span class="en">${w ? (a.go_at ? 'עולה לבד' : 'מחכה לאישור') : a.status === 'hidden' ? 'ירדה מהאתר' : slotOf(a.id) ? '<b>בראש</b>' : `<b>${num(seen)}</b>${seen === 1 ? 'צפייה' : 'צפיות'}`}</span></button>`;
}
let frontWas = '';
const whenUp = a => a.go_at ? `תעלה לבד ${dayName(a.go_at)} ב־${clock(a.go_at)}` : 'תעלה אחרי אישור';
function stageHTML(){
  const auto = topNow(), one = front.find(x => x.slot === 1), late = one && one.at && window.SPOT && newerSecurity(SPOT.articles, one.id, one.at), next = comingUp()[0];
  const at = i => { const got = front.find(x => x.slot === i + 1), keep = got && got.status === 'waiting' ? got : null, f = keep ? null : got, own = !f && auto[i], st = window.SPOT && SPOT.articles.find(x => x.id === (f || own || {}).id), until = !f && i === 0 && st && st.parts && new Date(st.parts.lead_until || 0) > new Date() ? st.parts.lead_until : '';
    return { f, keep, id: (f || own || {}).id, title: (f || own || {}).title || (window.SPOT ? 'האתר בוחר כתבה' : 'טוען'), sub: st ? st.sub : '', photo: f ? f.photo : own && own.photo && own.photo.url,
      note: f && f.at ? `בחירה שלך, עד ${clock(+new Date(f.at) + 36e5)}` : until ? `נשארת עד ${clock(until)}, או עד ברייקינג` : 'האתר בחר, ומתעדכן לבד' }; };
  const [a, ...rest] = [0, 1, 2, 3].map(at), free = (x, i) => x.f ? `<button class="${i ? '' : 'wb'}" data-auto="${i + 1}" aria-label="לבטל את הבחירה: ${SLOTS[i]}">לבטל</button>` : '';
  // a place kept for a story that is not on the site yet: above it is still what readers see now
  const kept = x => x.keep ? `<p class="kp"><span>המקום שמור ל: <b>${esc(x.keep.title)}</b> ${whenUp(x.keep)}</span><button data-now="${esc(x.keep.id)}">להעלות עכשיו</button><button data-auto="${x.keep.slot}">לבטל</button></p>` : '';
  return frontWas = `<section class="stage" id="front"><div class="st-h"><h1>ככה נראה האתר עכשיו</h1><p>מתעדכן לבד. לחיצה על כתבה פותחת אותה לעריכה.</p></div>
    ${late ? `<div class="late"><div><span>דיווח ביטחוני חדש נכנס אחרי הבחירה שלך</span><b>${esc(late.title)}</b></div><button class="wb" data-raise="${esc(late.id)}">להעלות לראשית</button></div>` : ''}
    <div class="st-g"><div><button class="pl"${a.id ? ` data-open="${esc(a.id)}"` : ' disabled'}>${pic(a.photo)}<div><b>${esc(a.title)}</b>${a.sub ? `<p>${esc(a.sub)}</p>` : ''}</div></button><div class="un"><span>${a.note}</span>${free(a, 0)}<button class="wb" data-choose="1">להחליף ראשית</button></div>${kept(a)}</div>
    <div class="sd">${rest.map((x, i) => `<div class="sm">${okUrl(x.photo) ? pic(x.photo) : '<i></i>'}<div><span>${x.f ? x.note : 'האתר בחר'}</span><b>${esc(x.title)}</b><button data-choose="${i + 2}" aria-label="להחליף: ${SLOTS[i + 1]}">להחליף</button>${x.id ? `<button data-open="${esc(x.id)}" aria-label="לערוך: ${esc(x.title)}">לערוך</button>` : ''}${free(x, i + 1)}</div>${kept(x)}</div>`).join('')}</div>
    ${next ? `<div class="nx"><div class="nx-t"><span>הבאה בתור, ${dayName(next.go_at)}</span><strong>${clock(next.go_at)}</strong></div><div class="nx-b"><div>${badge(magOf(next).id)}<b style="display:block">${esc(next.title)}</b></div><p><button class="bb" data-open="${esc(next.id)}">לפתוח ולערוך</button><button class="bo" data-now="${esc(next.id)}">להעלות עכשיו</button></p></div></div>`
      : '<div class="nx"><div class="nx-t"><span>הבאה בתור</span></div><div class="nx-b"><b>אין כרגע כתבות שמחכות לשעה שלהן</b></div></div>'}</div></section>`;
}
function dayHTML(){
  const t = stats.stats, soon = comingUp().slice(0, 7), up = list.filter(a => a.status === 'published').slice(0, 7);
  return `${stageHTML()}<section class="nm" aria-label="המספרים של היום"><div><b>${num(t.visitors)}</b>קוראים היום</div><div><b>${num(t.reads)}</b>כתבות נפתחו</div><div><b>${num(t.reels)}</b>נצפו בפיד רום</div><div><b>${num(board ? board.total.today : 0)}</b>עלו היום</div></section>
    <div class="pg tw2"><section class="co"><div class="co-h"><h2>עולות בהמשך</h2><button class="lk" data-view="wait">כל ה־${num(stats.counts.wait)}</button></div>${soon.map(a => rowHTML(a)).join('') || '<p class="none">אין כתבות בתור.</p>'}</section>
    <section class="co"><div class="co-h"><h2>עלו עכשיו</h2><button class="lk" data-view="up">כל מה שבאוויר</button></div>${up.map(a => rowHTML(a)).join('') || '<p class="none">עוד לא עלה כלום.</p>'}</section></div>`;
}

/* ---------- the lists ---------- */
function waitHTML(){
  const days = [], by = {}; [...comingUp(), ...wait.filter(a => !a.go_at)].forEach(a => { const k = a.go_at ? dayName(a.go_at) : 'מחכות לאישור שלך'; if(!by[k]) days.push(k); (by[k] = by[k] || []).push(a); });
  return `<div class="pg"><div class="pg-h"><div><h1>בדרך לאתר</h1><p>כל כתבה עולה לבד בשעה שלה. לחיצה פותחת אותה: לערוך, להזיז שעה או להוריד.</p></div></div>${days.map(d => `<h2 class="dy">${d}</h2>${by[d].map(a => rowHTML(a)).join('')}`).join('') || '<p class="none">אין כרגע כתבות בדרך.</p>'}</div>`;
}
function upHTML(){
  const c = mag && channelOf(mag), m = mag && board && board.mags.find(x => x.mag === mag), P = [['up', 'הכול'], ['new', `עוד לא עברת עליהן (${num(stats.counts.look)})`], ['down', `ירדו (${num(stats.counts.down)})`]];
  const soon = c ? list.filter(a => a.status === 'waiting') : [], on = c ? list.filter(a => a.status !== 'waiting') : list;
  const rows = soon.length ? `<h2 class="dy">בדרך לאתר</h2>${soon.map(a => rowHTML(a, true)).join('')}${on.length ? '<h2 class="dy">באוויר</h2>' : ''}${on.map(a => rowHTML(a)).join('')}` : on.map(a => rowHTML(a)).join('');
  return `<div class="pg"><div class="pg-h"><div><h1>${c ? `${badge(c.id, 30)}${esc(c.heb)}` : 'באוויר'}</h1><p>${m ? `${num(m.up)} כתבות באתר, ${num(m.today)} מהן מהיום` : 'מהחדשה לישנה. לחיצה פותחת את הכתבה.'}</p></div>${c ? '<button class="bo" data-view="mags">כל המגזינים</button>' : `<div class="fl">${P.map(([k, l]) => `<button data-part="${k}" aria-pressed="${k === part}">${l}</button>`).join('')}</div>`}</div>${rows || `<p class="none">${loading ? 'טוען' : 'אין כאן כלום כרגע.'}</p>`}</div>`;
}
const INK_ON = id => ({ play:'#fff', cosmos:'#fff', echo:'#fff', glam:'#fff', earth:'#fff', life:'#fff', buzz:'#fff', look:'#fff', frame:'#0E0E10' })[id] || '#0E0E10';
function magsHTML(){
  const by = Object.fromEntries((board ? board.mags : []).map(m => [m.mag, m]));
  return `<div class="pg"><div class="pg-h"><div><h1>המגזינים</h1><p>המספר הגדול: כמה עלו היום. מי שעלו בו הכי מעט מופיע ראשון.</p></div></div><div class="mg">${CHANNELS.filter(c => c.logo).map(c => ({ c, m: by[c.id] || { up:0, today:0, last:null } })).sort((a, b) => a.m.today - b.m.today || a.m.up - b.m.up).map(({ c, m }) =>
    `<button class="mt${c.id === 'now' ? ' lg' : ''}" data-mag="${c.id}" style="--b:${CHAN_BG[c.id]};--k:${INK_ON(c.id)}"><i><img src="${markOf(c)}" alt="${esc(c.name)}" style="height:${logoH(c.id, 22)}px"></i><div class="f"><div><strong>${num(m.today)}</strong><span>היום</span></div><span>${num(m.up)} באתר<br>${m.last ? `האחרונה ${ago(m.last)}` : 'עוד ריק'}</span></div></button>`).join('')}</div></div>`;
}
function readHTML(){
  const t = stats.stats, w = stats.week || [], top = Math.max(1, ...w.map(x => x.n)), b = board, li = (l, v) => `<li>${l}<b>${v}</b></li>`;
  return `<div class="pg"><div class="pg-h"><h1>הקוראים</h1></div><div class="rd"><section class="co"><h2>קוראים בכל יום</h2><div class="wk" role="img" aria-label="${w.map(x => x.d + ': ' + x.n).join(', ')}">${w.map(x => `<div><b>${num(x.n)}</b><i style="height:${Math.round(x.n / top * 68)}%"></i>${x.d}</div>`).join('')}</div></section>
    <section class="co"><h2>היום</h2><ul class="li">${li('קוראים', num(t.visitors))}${li('מהם חזרו מיום קודם', num(t.back))}${li('כתבות נפתחו', num(t.reads))}${li('נקראו עד הסוף', num(t.done))}${li('נצפו בפיד רום', num(t.reels))}</ul></section>
    ${b ? `<section class="co"><h2>הכי נצפות היום</h2>${b.top.length ? `<ul class="li">${b.top.map(a => li(`<button data-open="${esc(a.id)}">${esc(a.title)}</button>`, num(a.n))).join('')}</ul>` : '<p class="none">עוד אין צפיות היום.</p>'}</section>
    <section class="co"><h2>קצב העבודה</h2><ul class="li">${li('כתבות מלאות באתר', num(b.total.stories))}${li('קצרים בפיד רום', num(b.total.reels))}${li('מבזקים בשעה האחרונה', num(b.flash.hour))}${li('המבזק האחרון', b.flash.last ? ago(b.flash.last) : 'אין')}${li('הורדת השבוע', num(b.week.down))}${b.week.why ? li('הסיבה הנפוצה', esc(b.week.why)) : ''}</ul></section>` : ''}</div></div>`;
}
const KINDS = { story:'סיפור', fix:'טעות בכתבה', photo:'תמונה או זכויות', privacy:'פרטיות', access:'נגישות', other:'משהו אחר' };
function mailHTML(){
  const back = r => /@/.test(r) ? `<a href="mailto:${esc(r)}">${esc(r)}</a>` : r ? `<a href="tel:${esc(r.replace(/[^0-9+]/g, ''))}">${esc(r)}</a>` : 'לא השאירו פרטים';
  return `<div class="pg"><div class="pg-h"><h1>פניות מהקוראים</h1></div>${(mail ? mail.items : []).map(l => `<div class="lt" data-letter="${l.id}"><p>${KINDS[l.kind] || ''}, ${ago(l.created_at)}${l.name ? `, ${esc(l.name)}` : ''}</p><p class="lt-b">${esc(l.body)}</p><div><bdi>${back(l.reply)}</bdi><button class="bo" data-handled>טופל</button></div></div>`).join('') || '<p class="none">אין פניות פתוחות.</p>'}</div>`;
}

/* ---------- the top follows the site ---------- */
let frontBusy = false, storiesAt = 0;
async function followFront(){
  if(document.hidden || !s || !stats || frontBusy) return;
  frontBusy = true;
  try {
    if(Date.now() - storiesAt > 6e4){ const got = await refreshSpot(''); storiesAt = Date.now(); window.SPOT = got; }
    await syncFront(SPOT).catch(() => {});                 // without it the top is still drawn, from the stories
    const f = await call('front'); if(f && !f.error) front = f.items;
    const el = document.getElementById('front'), was = frontWas;
    if(el){ const html = stageHTML(); if(html !== was){
      const on = el.contains(document.activeElement) && Object.entries(document.activeElement.dataset)[0];   // the button in hand stays in hand
      el.outerHTML = html;
      if(on) document.querySelector(`#front [data-${on[0]}="${CSS.escape(on[1])}"]`)?.focus({ preventScroll: true });
    } }
    if(Date.now() - loadedAt > 9e4 && !document.querySelector('dialog')) load();
  } catch(e){}
  frontBusy = false;
}
setInterval(followFront, 8000);
document.addEventListener('visibilitychange', () => { if(!document.hidden && s && stats && Date.now() - loadedAt > 6e4 && !document.querySelector('dialog')) load(); else followFront(); });
// A story that is not on the site yet cannot be at its top. The desk asks: put it up now, or keep the place for its hour.
async function setFront(slot, id){
  const a = id && known(id);
  if(a && a.status === 'waiting'){
    const how = await askNow(a); if(!how) return false;
    if(how === 'now') try { const r = await call('set', { p_id: id, p_action:'up' }); if(r.error) throw 0; a.status = 'published'; } catch(x){ if(x.message !== 'enter') tell('לא נשמר. נסו שוב'); return false; }
    return saveFront(slot, id, how === 'now' ? '' : 'המקום נשמר. הכתבה תופיע בו כשתעלה');
  }
  return saveFront(slot, id);
}
const askNow = a => new Promise(done => {
  document.body.insertAdjacentHTML('beforeend', `<dialog class="qs"><h2>הכתבה עוד לא באתר</h2><p><b>${esc(a.title)}</b><br>${whenUp(a)}</p><button class="bb" value="now">להעלות עכשיו לאתר</button><button class="bo" value="keep">לשמור לה את המקום</button><button class="lk" value="">ביטול</button></dialog>`);
  const d = [...document.querySelectorAll('.qs')].pop(); let how = '';
  d.addEventListener('click', e => { const b = e.target.closest('button'); if(b){ how = b.value; d.close(); } });
  d.addEventListener('close', () => { d.remove(); done(how); }); d.showModal();
});
async function saveFront(slot, id, said){
  try { const r = await call('front_set', { p_slot: slot, p_id: id });
    if(r.error){ tell(r.error === 'gone' ? 'הכתבה כבר לא באתר' : 'לא נשמר. נסו שוב'); return false; }
    tell(said || id ? said || 'נשמר. עולה לאתר עכשיו' : 'הבחירה בוטלה. האתר ימשיך לבד'); await load(); return true; }
  catch(x){ if(x.message !== 'enter') tell('לא נשמר. נסו שוב'); return false; }
}

/* ---------- a window at the side: a story, or the search ---------- */
function windowOf(label, html){
  document.querySelector('.dr')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<dialog class="dr" aria-label="${esc(label)}">${html}</dialog>`);
  const d = [...document.querySelectorAll('.dr')].at(-1); document.documentElement.style.overflow = 'hidden';
  d.addEventListener('close', () => { document.body.append(sayBox); d.remove(); if(!document.querySelector('.dr')) document.documentElement.style.overflow = ''; });
  d.showModal(); return d;
}
// Search in every story of the site. With a place (slot), the chosen story goes there; without one it opens.
function finder(slot){
  const d = windowOf(slot ? 'בחירת כתבה' : 'חיפוש כתבה', `<div class="dr-h"><p>${slot ? `מי תהיה ${slot === 1 ? 'הכתבה הראשית' : SLOTS[slot - 1]}?` : 'חיפוש בכל הכתבות'}</p><button class="x" data-shut aria-label="סגירה">${icon('x')}</button></div>
    <div class="sr"><input type="search" placeholder="מילה מהכותרת או מהכתבה" aria-label="חיפוש"><select aria-label="מגזין"><option value="">כל המגזינים</option>${CHANNELS.filter(c => c.logo).map(c => `<option value="${c.id}">${esc(c.heb)}</option>`).join('')}</select></div><div class="dr-b pk-l" aria-live="polite"></div>`);
  const q = d.querySelector('input'), m = d.querySelector('select'), box = d.querySelector('.pk-l'); let turn = 0, t = 0;
  const find = async () => { const mine = ++turn;
    try { const r = await call('find', { p_q: q.value, p_mag: m.value }); if(mine !== turn) return;
      found = r.items; box.innerHTML = r.items.map(a => { const at = slotOf(a.id); return `<button class="rw" data-take="${esc(a.id)}"${slot && at === slot ? ' disabled' : ''}><span class="im">${pic(a.photo)}</span><span class="tt">${badge(magOf(a).id)}<h3>${esc(a.title)}</h3><p>${a.status === 'waiting' ? `עוד לא באתר${known(a.id).go_at ? `, ${whenUp(known(a.id))}` : ''}` : ago(a.created_at)}${at ? `, עכשיו ${SLOTS[at - 1]}` : ''}</p></span></button>`; }).join('') || '<p class="none">לא נמצאה כתבה. אפשר לנסות מילה אחרת.</p>'; box.scrollTop = 0; }
    catch(x){ if(mine === turn) box.innerHTML = '<p class="none">אין חיבור כרגע. נסו שוב.</p>'; } };
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(find, 250); }); m.addEventListener('change', find);
  d.addEventListener('click', async e => { const b = e.target.closest('button'); if(!b) return; if('shut' in b.dataset) return d.close(); if(!b.dataset.take) return;
    if(!slot) return openStory(b.dataset.take);
    b.disabled = true; if(await setFront(slot, b.dataset.take)) d.close(); else b.disabled = false; });
  find();
}
const TITLE_MAX = 52, SUB_MAX = 55, STRAP_MAX = 28;           // the lengths that fit the site's own headlines
const parasOf = a => Array.isArray(a.parts?.flow) ? a.parts.flow.filter(x => 'p' in x).map(x => x.p) : (a.body || []);
async function openStory(id){
  let a = known(id);
  try { const r = await call('one', { p_id: id }); if(r && r.item) a = r.item; } catch(x){ if(x.message === 'enter') return; }
  if(!a) return tell('הכתבה לא נמצאה. נסו שוב');
  const w = a.status === 'waiting', down = a.status === 'hidden', seen = (a.reads || 0) + (a.reels || 0), ch = magOf(a);
  const field = (n, name, v, max, cls) => `<label><span><b>${name}</b><i data-n="${n}" style="font-style:normal"></i></span><textarea name="${n}" class="${cls}" rows="1" maxlength="${{ title:120, sub:200, strap:40 }[n]}" data-max="${max}">${esc(v || '').replace(/\u00a0/g, ' ')}</textarea></label>`;
  const d = windowOf(a.title, `<div class="dr-h"><p>${w ? (a.go_at ? `עולה לבד ${dayName(a.go_at)} ב־${clock(a.go_at)}` : 'מחכה לאישור שלך') : down ? 'ירדה מהאתר' : 'באוויר'}<small>${w ? `נכתבה ${ago(a.created_at)}` : `${dayName(a.created_at)}, ${clock(a.created_at)}. ${num(seen)} ${seen === 1 ? 'צפייה' : 'צפיות'}`}</small></p>${!w && !down ? `<a class="bo" style="display:grid;place-items:center;text-decoration:none;color:inherit;min-height:44px" href="${articleUrl(a)}" target="_blank" rel="noopener">לראות באתר</a>` : ''}<button class="x" data-shut aria-label="סגירה">${icon('x')}</button></div>
    <div class="dr-b"><div class="pv">${pic(a.photo)}${badge(ch.id, 20)}<button class="pv-c" data-photo>להחליף תמונה</button><div aria-hidden="true"><span></span><b></b><p></p></div></div>
    <form class="fm">${field('title', 'כותרת', a.title, TITLE_MAX, 't1')}${field('sub', 'כותרת משנה', a.sub, SUB_MAX, 't2')}${field('strap', 'שורה צבעונית', a.strap, STRAP_MAX, 't2')}
    ${w ? `<div class="pc"><b>מתי תעלה?</b><input type="datetime-local" aria-label="שעת העלייה" value="${a.go_at ? day(a.go_at) + 'T' + clock(a.go_at) : ''}"><button class="bo" data-when>לשמור שעה</button><button class="bb" data-do="up">להעלות עכשיו</button></div>` : ''}
    ${!down && okUrl(a.photo) ? `<div class="pc"><b>מקום בראש האתר</b><div class="sl">${SLOTS.map((n, i) => `<button data-slot="${i + 1}" aria-pressed="${slotOf(a.id) === i + 1}">${n}</button>`).join('')}</div></div>` : ''}
      <h3>הכתבה</h3>${parasOf(a).map((p, i) => `<label><textarea name="p" rows="2" aria-label="פסקה ${i + 1}">${esc(p).replace(/\u00a0/g, ' ')}</textarea></label>`).join('')}
      <p class="if">${a.score_why ? `למה נבחרה: ${esc(a.score_why)}<br>` : ''}מקור: ${/^https:\/\//.test(a.url || '') ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.source || '')}</a>` : esc(a.source || '')}</p></form></div><div class="dr-f"></div>`);
  const f = d.querySelector('form'), foot = d.querySelector('.dr-f'), pv = d.querySelector('.pv div');
  const F = { title: f.querySelector('[name=title]'), sub: f.querySelector('[name=sub]'), strap: f.querySelector('[name=strap]') };
  const now = () => JSON.stringify([F.title.value, F.sub.value, F.strap.value, ...[...f.querySelectorAll('[name=p]')].map(x => x.value)]), first = now(), dirty = () => now() !== first;
  const feet = () => { foot.className = 'dr-f'; foot.innerHTML = `<button class="bb" data-save disabled>אין שינויים לשמור</button>${down ? '<button class="bo" data-do="up">להחזיר לאתר</button>' : `${!w && !a.ok_at ? '<button class="bo" data-do="keep">עברתי, בסדר</button>' : ''}<button class="bo" data-ask>${w ? 'לא להעלות' : 'להוריד'}</button>`}`; look(); };
  const look = () => { pv.children[0].textContent = F.strap.value; pv.children[1].textContent = F.title.value; pv.children[2].textContent = F.sub.value;
    for(const k in F){ const n = F[k].value.length, m = +F[k].dataset.max, c = f.querySelector(`[data-n=${k}]`); c.textContent = n > m ? `ארוך ב־${n - m} תווים` : `${n} מתוך ${m}`; c.className = n > m ? 'lo' : ''; }
    const b = foot.querySelector('[data-save]'); if(b){ b.disabled = !dirty(); b.className = 'bb' + (dirty() ? ' on' : ''); b.textContent = dirty() ? 'לשמור את השינויים' : 'אין שינויים לשמור'; } };
  const act = async (what, more, done) => { d.querySelectorAll('button').forEach(b => b.disabled = true);
    try { const r = await call(what === 'time' ? 'time' : 'set', what === 'time' ? { p_id: a.id, ...more } : { p_id: a.id, p_action: what, ...more }); if(r.error) throw new Error(r.error); d.close(); tell(done); await load(); }
    catch(x){ if(x.message === 'enter') return; d.querySelectorAll('button').forEach(b => b.disabled = false); look(); tell({ text:'חסר טקסט, או שהוא ארוך מדי', time:'צריך שעה שעוד לא עברה', night:'בין 1:00 ל־7:00 כתבות לא עולות. צריך שעה אחרת', gone:'הכתבה כבר עלתה, או שאינה באתר' }[x.message] || 'לא נשמר. נסו שוב'); } };
  const shut = () => { if(!dirty()) return d.close(); foot.className = 'dr-f ask'; foot.innerHTML = '<p class="q">יש שינויים שלא נשמרו</p><button class="bb on" data-save>לשמור</button><button class="bo" data-drop>לצאת בלי לשמור</button>'; foot.querySelector('button').focus(); };
  f.addEventListener('input', look); f.addEventListener('submit', e => e.preventDefault());
  [F.title, F.sub, F.strap].forEach(x => x.addEventListener('keydown', e => { if(e.key === 'Enter') e.preventDefault(); }));   // a headline is one line
  d.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  d.addEventListener('click', async e => {
    if(e.target === d) return shut();
    const b = e.target.closest('button'), v = b && b.dataset; if(!b) return;
    if('photo' in v) return dirty() ? tell('קודם לשמור את השינויים') : photoFor(a, () => { d.close(); openStory(a.id); });
    if('shut' in v) return shut(); if('drop' in v) return d.close(); if('back' in v) return feet();
    if('ask' in v){ foot.className = 'dr-f ask'; foot.innerHTML = `<p class="q">למה?</p><div class="fl">${['לא מעניין', 'כותרת חלשה', 'כתוב לא טוב', 'לא מדויק', 'תמונה לא מתאימה', 'כבר היה'].map(x => `<button data-why="${x}">${x}</button>`).join('')}<button data-back>ביטול</button></div>`; return foot.querySelector('button').focus(); }
    if(v.why) return act('down', { p_reason: v.why }, 'ירדה. תיעלם מהאתר בתוך כמה דקות');
    if(v.do && dirty()) return tell('קודם לשמור את השינויים');
    if(v.do === 'up') return act('up', {}, 'עולה לאתר בתוך כמה דקות');
    if(v.do === 'keep') return act('keep', {}, 'סומן');
    if('when' in v){ if(dirty()) return tell('קודם לשמור את השינויים'); const x = d.querySelector('.pc input').value; if(!x) return tell('צריך לבחור שעה'); return act('time', { p_at: x }, 'השעה נשמרה'); }
    if(v.slot){ const on = slotOf(a.id) === +v.slot; b.disabled = true; await setFront(+v.slot, on ? null : a.id); b.disabled = false; if(w && !wait.some(x => x.id === a.id)) return d.close(); d.querySelectorAll('[data-slot]').forEach(x => x.setAttribute('aria-pressed', slotOf(a.id) === +x.dataset.slot)); return; }
    if('save' in v){ const ps = [...f.querySelectorAll('[name=p]')].map(x => x.value.trim()); if(!F.title.value.trim() || !F.sub.value.trim() || ps.some(x => !x)) return tell('יש שדה ריק'); return act('edit', { p_patch: { strap: F.strap.value, title: F.title.value, sub: F.sub.value, paras: ps } }, 'נשמר. יתעדכן באתר בתוך כמה דקות'); }
  });
  feet();
}

// Another picture for the story: found in the free libraries, or by its address. No picture goes up without its credit and licence,
// and the database refuses one that another story already uses (spot_admin_photo).
const PHOTO_ERR = { url:'הכתובת צריכה להתחיל ב־https ולהוביל לתמונה עצמה', credit:'חסר שם הצלם או בעל התמונה', license:'חסר לפי מה מותר לפרסם', alt:'צריך לכתוב במילים מה רואים בתמונה', same:'זאת התמונה שכבר בכתבה', inside:'התמונה כבר מופיעה בהמשך הכתבה', text:'אחד השדות ארוך מדי או לא תקין', gone:'הכתבה לא נמצאה' };
const plain = h => new DOMParser().parseFromString(h || '', 'text/html').body.textContent.trim().replace(/\s+/g, ' ');
async function commons(q){
  const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action:'query', format:'json', origin:'*', generator:'search', gsrnamespace:6, gsrlimit:24, gsrsearch:'filetype:bitmap ' + q, prop:'imageinfo', iiprop:'url|size|extmetadata', iiurlwidth:1280, iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl' });
  const j = await (await fetch(u)).json(); if(j.error) throw new Error('busy');
  return Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).map(p => ({ p, i: p.imageinfo?.[0] })).filter(({ i }) => i && i.width >= 1000 && i.width > i.height && i.extmetadata?.LicenseShortName).map(({ p, i }) => ({
    url: i.thumburl || i.url, name: p.title.replace(/^File:|\.\w+$/g, ''), photographer: plain(i.extmetadata.Artist?.value).slice(0, 80) || 'Wikimedia Commons', photographerUrl: i.descriptionurl, source:'Wikimedia Commons', sourceUrl: i.descriptionurl, license: i.extmetadata.LicenseShortName.value.replace(/^Public domain$/i, 'נחלת הכלל'), licenseUrl: (i.extmetadata.LicenseUrl?.value || '').replace(/^http:/, 'https:') }));
}
async function unsplash(q){
  const r = await fetch('/api/spot-image?n=12&q=' + encodeURIComponent(q)); if(!r.ok) throw new Error(r.status);
  return ((await r.json()).results || []).map(x => ({ url: x.url, name: x.alt, photographer: x.photographer, photographerUrl: x.photographerUrl, unsplashUrl: x.unsplashUrl }));
}
function photoFor(a, done){
  const d = windowOf('החלפת תמונה', `<div class="dr-h"><p>החלפת תמונה<small>${esc(a.title)}</small></p><button class="x" data-shut aria-label="סגירה">${icon('x')}</button></div>
    <form class="sr" role="search"><input type="search" placeholder="מה לחפש? באנגלית יש יותר תוצאות" aria-label="חיפוש תמונה" maxlength="80"><select aria-label="מאיפה"><option value="commons">מקומות, אנשים ואירועים</option><option value="unsplash">תמונות אווירה</option></select><button class="bb">חיפוש</button></form>
    <div class="dr-b"><p class="ph-n">או <button class="ph-a" data-own>להדביק כתובת של תמונה</button></p><div class="ph-g" aria-live="polite"></div></div>`);
  const q = d.querySelector('input'), from = d.querySelector('select'), box = d.querySelector('.dr-b'); let got = [], turn = 0;
  const grid = html => { const g = d.querySelector('.ph-g'); if(g) g.innerHTML = html; };
  const list = box.innerHTML;
  d.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); const w = q.value.trim(); if(!w) return q.focus(); const mine = ++turn;
    if(!d.querySelector('.ph-g')) box.innerHTML = list; grid('<p class="none">מחפש…</p>');
    try { const l = await (from.value === 'commons' ? commons(w) : unsplash(w)); if(mine !== turn) return; got = l;
      grid(l.map((p, i) => `<button data-pick="${i}"><img src="${esc(p.url)}" alt="${esc(p.name)}" loading="lazy"><span>${esc(p.photographer)}<small>${esc(p.license || 'Unsplash')}</small></span></button>`).join('') || '<p class="none">לא נמצאו תמונות. אפשר לנסות מילה אחרת, או באנגלית.</p>'); }
    catch(x){ if(mine === turn) grid(`<p class="none">${x.message === 'busy' ? 'המאגר עמוס כרגע. נסו שוב בעוד רגע.' : 'החיפוש לא עבד. נסו שוב, או בחרו מאגר אחר.'}</p>`); } });
  const form = p => { const own = !p; p = p || {}; const f = (n, name, v, tip, ltr) => `<label><span><b>${name}</b><i style="font-style:normal">${tip}</i></span><input name="${n}" value="${esc(v || '')}"${ltr ? ' dir="ltr"' : ''} maxlength="${n === 'url' ? 900 : 160}"></label>`;
    box.innerHTML = `<div class="pv ph-v">${pic(p.url)}</div><form class="fm">${own ? f('url', 'כתובת התמונה', '', 'מתחילה ב־https', 1) : ''}${f('alt', 'מה רואים בתמונה', '', 'משפט קצר')}
      ${own ? f('photographer', 'צילום', '', 'שם הצלם או הגוף') + f('license', 'לפי מה מותר לפרסם', '', 'למשל: ברישיון רויטרס') + f('photographerUrl', 'קישור למקור', '', 'לא חובה', 1) : `<p class="if">צילום: ${esc(p.photographer)}${p.license ? `, ${esc(p.license)}` : ', Unsplash'}. הקרדיט יופיע לבד בכתבה.</p>`}
      <button class="bb ph-s">להחליף</button><button class="bo" type="button" data-again>חזרה</button></form>`;
    box.scrollTop = 0; const F = box.querySelector('form'), go = F.querySelector('.ph-s'); F.elements[0].focus();
    if(own) F.elements.url.addEventListener('change', () => { box.querySelector('.ph-v').innerHTML = pic(F.elements.url.value.trim()); });
    F.addEventListener('submit', async e => { e.preventDefault(); const v = { ...p, ...Object.fromEntries(new FormData(F)) }; delete v.name; go.disabled = true;
      try { if(own) await new Promise((ok, no) => { const i = new Image(); i.onload = () => i.naturalWidth >= 600 ? ok() : no(new Error('small')); i.onerror = () => no(new Error('url')); i.src = v.url; });
        const r = await call('photo', { p_id: a.id, p_photo: v }); if(r.error) throw new Error(r.error === 'used' ? '+' + r.title : r.error);
        d.close(); tell('התמונה הוחלפה. תתעדכן באתר בתוך כמה דקות'); done(); load(); }
      catch(x){ if(x.message === 'enter') return; go.disabled = false; tell(x.message[0] === '+' ? `התמונה כבר בכתבה אחרת: ${x.message.slice(1)}` : x.message === 'small' ? 'התמונה קטנה מדי. צריך רוחב של 600 פיקסלים לפחות' : PHOTO_ERR[x.message] || 'לא נשמר. נסו שוב'); } }); };
  d.addEventListener('click', e => { if(e.target === d) return d.close(); const b = e.target.closest('button'), v = b && b.dataset; if(!b) return;
    if('shut' in v) return d.close(); if('own' in v) return form(); if(v.pick) return form(got[+v.pick]);
    if('again' in v){ box.innerHTML = list; grid(got.map((p, i) => `<button data-pick="${i}"><img src="${esc(p.url)}" alt="${esc(p.name)}" loading="lazy"><span>${esc(p.photographer)}<small>${esc(p.license || 'Unsplash')}</small></span></button>`).join('')); } });
  q.focus();
}

/* ---------- clicks ---------- */
app.addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b || !stats) return; const v = b.dataset;
  if('out' in v){ call('leave').catch(() => {}); FS.set('desk', []); s = ''; stats = null; return enter(); }
  if('find' in v) return finder();
  if(v.view) return go(v.view); if(v.mag) return go('up', { mag: v.mag }); if(v.part) return go('up', { part: v.part });
  if(v.open) return openStory(v.open);
  if(v.choose) return finder(+v.choose);
  if(v.auto || v.raise){ b.disabled = true; await setFront(+v.auto || 1, v.raise || null); b.disabled = false; return; }
  if(v.now){ if(b.dataset.sure === undefined){ b.dataset.sure = ''; b.textContent = 'בטוח? לחיצה נוספת מעלה'; setTimeout(() => { if(b.isConnected){ delete b.dataset.sure; b.textContent = 'להעלות עכשיו'; } }, 4000); return; }
    b.disabled = true; try { const r = await call('set', { p_id: v.now, p_action:'up' }); if(r.error) throw 0; tell('עולה לאתר בתוך כמה דקות'); await load(); } catch(x){ b.disabled = false; tell('לא נשמר. נסו שוב'); } return; }
  if('handled' in v){ b.disabled = true; try { await call('letter_done', { p_id: +b.closest('[data-letter]').dataset.letter }); tell('סומן כטופל'); await load(); } catch(x){ b.disabled = false; tell('לא נשמר. נסו שוב'); } }
});
if(setup) enter(true); else if(s) load(); else enter();

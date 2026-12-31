// The editor's private page: what went up, what waits, and the readers' numbers.
// Everything is checked in the database: without a valid session it returns nothing.
const DK = { url: 'https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/rpc/spot_admin_', key: 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj' };
FS.set('me', [1]);                                            // the editor's own visits are not counted
const app = document.getElementById('app'), sayBox = document.getElementById('say');
const setup = /^#new=([a-f0-9]{48})$/.exec(location.hash)?.[1]; if(setup) history.replaceState(null, '', location.pathname);
let s = FS.get('desk')[0] || '', tab = 'new', data = null, board = null, mail = null, front = [], sayT = 0;
const tell = t => { sayBox.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => sayBox.textContent = '', 2600); };
async function call(name, args){
  const r = await fetch(DK.url + name, { method: 'POST', headers: { apikey: DK.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if(!r.ok) throw new Error('desk ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const ERR = { pass: 'הסיסמה לא נכונה', link: 'הקישור כבר נוצל או שפג תוקפו', short: 'צריך סיסמה של 10 תווים לפחות', wait: 'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה' };
function enter(first){
  app.innerHTML = `<form class="enter"><img src="/spot/assets/flow-logo-static.png" alt="FEED" height="40"><h1>${first ? 'בחירת סיסמה' : 'אישורים'}</h1>
    <input type="text" name="user" autocomplete="username" value="flow" hidden>
    <label>${first ? 'סיסמה חדשה, 10 תווים לפחות' : 'סיסמה'}<input type="password" name="pass" dir="ltr" autocomplete="${first ? 'new-password' : 'current-password'}" required maxlength="72"></label>
    <p class="err" role="alert"></p><button class="big">${first ? 'שמירה וכניסה' : 'כניסה'}</button></form>`;
  const f = app.querySelector('form'), b = f.querySelector('button'), e = f.querySelector('.err'); f.pass.focus();
  f.onsubmit = async ev => {
    ev.preventDefault(); b.disabled = true; e.textContent = '';
    try { const r = await call('enter', first ? { p_pass: f.pass.value, p_setup: setup } : { p_pass: f.pass.value });
      if(r.s){ FS.set('desk', [s = r.s]); return load(); } e.textContent = ERR[r.error] || 'משהו השתבש'; }
    catch(x){ e.textContent = 'אין חיבור כרגע. נסו שוב'; }
    b.disabled = false;
  };
}
async function load(){
  let r, b, m, f; try { [r, b, m, f] = await Promise.all([call('list', { p_s: s, p_tab: tab }), call('board', { p_s: s }).catch(() => null), call('letters', { p_s: s }).catch(() => null), call('front', { p_s: s }).catch(() => null)]); } catch(x){ if(data) return tell('אין חיבור כרגע'); app.innerHTML = '<p class="none enter">אין חיבור כרגע. רעננו את העמוד.</p>'; return; }
  if(r.error){ FS.set('desk', []); s = ''; return enter(); }
  data = r; board = b && !b.error ? b : board; mail = m && !m.error ? m : mail; front = f && !f.error ? f.items : front; draw(); followFront();
}
const ago = at => { const m = Math.max(0, (Date.now() - new Date(at)) / 6e4); return m < 60 ? `לפני ${Math.max(1, Math.floor(m))} דק׳` : m < 1440 ? `לפני ${Math.floor(m / 60)} שע׳` : new Date(at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }); };
const num = n => Number(n || 0).toLocaleString('he-IL');
// The top of the home page: four places. The editor fills them from the whole archive; an empty one is filled by the site.
const SLOTS = ['הכתבה הראשית', 'לצידה, למעלה', 'לצידה, באמצע', 'לצידה, למטה'];
const thumb = u => /^(https:\/\/|\/spot\/)/.test(u || '') ? `<img src="${esc(u)}" alt="" loading="lazy">` : '<i></i>';
const slotOf = id => (front.find(f => f.id === id) || {}).slot;
// The four stories that are at the top of the site right now, by the site's own plan
const topNow = () => { try { return window.SPOT ? planHome(SPOT.articles).lead : []; } catch(e){ return []; } };
// Kept true while the page is open: the choice every 8 seconds, the stories once a minute; only this part is drawn again
let frontBusy = false, storiesAt = 0, frontWas = '';
async function followFront(){
  if(document.hidden || !s || !data || frontBusy) return;
  frontBusy = true;
  try {
    if(Date.now() - storiesAt > 6e4){ const got = await refreshSpot(''); storiesAt = Date.now(); window.SPOT = got; }
    await syncFront(SPOT);
    const f = await call('front', { p_s: s }); if(f && !f.error) front = f.items;
    const el = document.getElementById('front'), was = frontWas, html = frontHTML();
    if(el && html !== was){
      const on = el.contains(document.activeElement) && Object.entries(document.activeElement.dataset)[0];   // the button in hand stays in hand
      el.outerHTML = html;
      if(on) document.querySelector(`#front [data-${on[0]}="${CSS.escape(on[1])}"]`)?.focus({ preventScroll: true });
    }
  } catch(e){}
  frontBusy = false;
}
setInterval(followFront, 8000); document.addEventListener('visibilitychange', followFront);
function frontHTML(){
  const auto = topNow(), one = front.find(x => x.slot === 1), late = one && one.at && window.SPOT && newerSecurity(SPOT.articles, one.id, one.at);
  return frontWas = `<section class="bd" id="front"><h2>ראש האתר</h2><p class="nt">זה מה שנמצא עכשיו באתר. מה שבחרת נשאר שעה, ואז המקום חוזר להתעדכן לבד.</p>
    ${late ? `<div class="late"><span>דיווח ביטחוני חדש נכנס אחרי הבחירה שלך</span><b>${esc(late.title)}</b><button class="k" data-raise="${esc(late.id)}">להעלות לראשית</button></div>` : ''}
    ${SLOTS.map((name, i) => { const f = front.find(x => x.slot === i + 1);
      const own = !f && auto[i];                                       // what the site chose by itself for this place
      return `<div class="ld${i ? '' : ' ld1'}">${thumb(f ? f.photo : own && own.photo && own.photo.url)}<div><span>${name}${f && f.at ? ` · עד ${new Date(+new Date(f.at) + 36e5).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}` : ' · האתר בחר לבד'}</span><b>${f ? esc(f.title) : own ? esc(own.title) : 'האתר בוחר לבד'}</b>${f && f.status === 'waiting' ? '<span>תופיע אחרי אישור</span>' : ''}</div><p><button class="k" data-choose="${i + 1}">${f ? 'להחליף' : 'לבחור'}</button>${f ? `<button data-auto="${i + 1}" aria-label="לרוקן: ${name}">לרוקן</button>` : ''}</p></div>`; }).join('')}</section>`;
}
async function setFront(slot, id){
  try { const r = await call('front_set', { p_s: s, p_slot: slot, p_id: id });
    if(r.error === 'enter'){ FS.set('desk', []); pick?.close(); return enter(); }
    if(r.error) return tell(r.error === 'gone' ? 'הכתבה כבר לא באתר' : 'לא נשמר. נסו שוב');
    pick?.close(); tell(id ? 'נשמר. עולה לאתר עכשיו' : 'הבחירה בוטלה. האתר יחליף כשתיכנס ידיעה חדשה'); await load(); }
  catch(x){ tell('לא נשמר. נסו שוב'); }
}
// The chooser: search in every story of the site, or look through one magazine.
let pick = null;
function choose(slot){
  pick?.remove();
  document.body.insertAdjacentHTML('beforeend', `<dialog class="pk" aria-label="בחירת כתבה"><header><div><h2>${SLOTS[slot - 1]}</h2><button data-shut>סגירה</button></div>
    <input type="search" placeholder="חיפוש בכל הכתבות" aria-label="חיפוש בכל הכתבות"><select aria-label="מגזין"><option value="">כל המגזינים</option>${CHANNELS.filter(c => c.logo).map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></header><div class="pk-l" aria-live="polite"></div></dialog>`);
  const box = pick = document.querySelector('.pk'), q = box.querySelector('input'), mag = box.querySelector('select'), list = box.querySelector('.pk-l'); let turn = 0, wait = 0;
  const find = async () => {
    const mine = ++turn;
    try { const r = await call('find', { p_s: s, p_q: q.value, p_mag: mag.value }); if(mine !== turn) return;
      if(r.error){ FS.set('desk', []); box.close(); return enter(); }
      list.innerHTML = r.items.map(a => { const at = slotOf(a.id);
        return `<button class="pk-i" data-take="${esc(a.id)}"${at === slot ? ' disabled' : ''}>${thumb(a.photo)}<span><b>${esc(a.title)}</b><small>${esc((channelOf(a.mag) || {}).name || '')} · ${ago(a.created_at)}${a.status === 'waiting' ? ' · מחכה לאישור' : ''}${at ? ` · עכשיו: ${SLOTS[at - 1]}` : ''}</small></span></button>`; }).join('') || '<p class="none">לא נמצאה כתבה. אפשר לנסות מילה אחרת.</p>'; list.scrollTop = 0; }
    catch(x){ if(mine === turn) list.innerHTML = '<p class="none">אין חיבור כרגע. נסו שוב.</p>'; }
  };
  q.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(find, 250); });
  mag.addEventListener('change', find);
  box.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; if('shut' in b.dataset) return box.close(); b.disabled = true; setFront(slot, b.dataset.take).then(() => { b.disabled = false; }); });
  box.addEventListener('close', () => { box.remove(); if(pick === box) pick = null; });
  box.showModal(); find();
}
// Messages from the contact page. They wait here until they are marked as handled.
const KINDS = { story: 'סיפור', fix: 'טעות בכתבה', photo: 'תמונה או זכויות', privacy: 'פרטיות', other: 'משהו אחר' };
function mailHTML(){
  if(!mail || !mail.items.length) return '';
  const back = r => /@/.test(r) ? `<a href="mailto:${esc(r)}">${esc(r)}</a>` : r ? `<a href="tel:${esc(r.replace(/[^0-9+]/g, ''))}">${esc(r)}</a>` : 'לא השאירו פרטים';
  return `<section class="bd"><h2>פניות מהקוראים <span>${num(mail.open)} פתוחות</span></h2>
    ${mail.items.map(l => `<div class="lt" data-letter="${l.id}"><p><b>${KINDS[l.kind] || ''}</b> · ${ago(l.created_at)}${l.name ? ` · ${esc(l.name)}` : ''}</p><p class="lt-b">${esc(l.body)}</p><p class="lt-r"><bdi>${back(l.reply)}</bdi><button data-handled>טופל</button></p></div>`).join('')}</section>`;
}
// What the whole site holds right now: who opens it, how full each magazine is, what is read.
function boardHTML(){
  if(!board) return '';
  const t = board.total, by = Object.fromEntries(board.mags.map(m => [m.mag, m])), d = board.week;
  const empty = { up: 0, stories: 0, reels: 0, today: 0, wait: 0, views: 0, last: null };
  const mags = CHANNELS.filter(c => c.logo).map(c => ({ c, m: by[c.id] || empty })).sort((a, b) => b.m.up - a.m.up);
  const quiet = m => !m.last || Date.now() - new Date(m.last) > 864e5;
  return `<section class="bd"><h2>המגזינים <span>${num(t.up)} באוויר</span></h2>
    <p class="nt">המספר הגדול: כמה יש באתר. כתום: לא עלה כלום ביממה האחרונה. לחיצה פותחת את הרשימה.</p>
    <div class="mg">${mags.map(({ c, m }) => `<button data-mag="${c.id}" class="${quiet(m) ? 'q' : ''}" aria-pressed="${tab === 'mag:' + c.id}"><b>${c.name}</b><strong>${num(m.up)}</strong><span>${m.today ? `${m.today} היום` : 'אין היום'}</span></button>`).join('')}</div></section>
    <div class="two"><section class="bd"><h2>הכי נצפות היום</h2>${board.top.length ? `<ol>${board.top.map(a => `<li><a href="${articleUrl(a)}" target="_blank" rel="noopener">${esc(a.title)}</a><span>${num(a.n)}</span></li>`).join('')}</ol>` : '<p class="nt">עוד אין צפיות היום.</p>'}</section>
    <section class="bd"><h2>קצב העבודה</h2><dl>
      <div><dt>כתבות מלאות באתר</dt><dd>${num(t.stories)}</dd></div><div><dt>קצרים בפיד רום</dt><dd>${num(t.reels)}</dd></div>
      <div><dt>עלו היום</dt><dd>${num(t.today)}</dd></div><div><dt>מבזקים בשעה האחרונה</dt><dd>${num(board.flash.hour)}</dd></div>
      <div><dt>המבזק האחרון</dt><dd>${board.flash.last ? ago(board.flash.last) : 'אין'}</dd></div>
      <div><dt>אישרת השבוע</dt><dd>${num(d.ok)}</dd></div><div><dt>הורדת השבוע</dt><dd>${num(d.down)}</dd></div>
      ${d.why ? `<div><dt>הסיבה הנפוצה</dt><dd>${esc(d.why)}</dd></div>` : ''}</dl></section></div>`;
}
// The line above a magazine's own list
function magLine(){
  const id = tab.slice(4), m = board?.mags.find(x => x.mag === id), c = channelOf(id);
  return `<p class="ml"><b>${esc(c.name)}</b> ${m ? `${num(m.stories)} כתבות · ${num(m.reels)} בפיד רום · ${num(m.views)} צפיות${m.wait ? ` · ${m.wait} מחכות` : ''}${m.last ? ` · האחרונה ${ago(m.last)}` : ''}` : 'עוד אין כאן כתבות'}</p>`;
}
const TABS = [['new', 'לבדיקה'], ['wait', 'בדרך לאתר'], ['up', 'באוויר'], ['down', 'ירדו']];
function draw(){
  const t = data.stats, w = data.week || [], top = Math.max(1, ...w.map(x => x.n)), c = data.counts;
  const n = { new: c.look + c.wait, wait: c.wait, down: c.down };
  app.innerHTML = `<header><div class="top"><img src="/spot/assets/flow-logo-static.png" alt="FEED"><button data-out>יציאה</button></div><h1>ניהול</h1>${c.wait + c.look ? `<button class="go" data-tab="new">${num(c.wait + c.look)} לבדיקה</button>` : ''}
    <div class="st"><div><b>${t.visitors}</b>קוראים היום</div><div><b>${t.back}</b>מהם חזרו</div><div><b>${t.reads}</b>כתבות נפתחו</div><div><b>${t.reels}</b>נצפו בפיד רום</div></div>
    <div class="wk" role="img" aria-label="קוראים בשבוע האחרון: ${w.map(x => x.d + ' ' + x.n).join(', ')}">${w.map(x => `<div>${x.n}<i style="height:${Math.round(x.n / top * 56)}px"></i>${x.d}</div>`).join('')}</div>${frontHTML()}${mailHTML()}${boardHTML()}
    <nav id="list">${TABS.map(([k, l]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${l}${n[k] !== undefined ? ` (${n[k]})` : ''}</button>`).join('')}</nav>${tab.startsWith('mag:') ? magLine() : ''}</header>
    <main>${data.items.map(card).join('') || '<p class="none">אין כאן כלום כרגע.</p>'}</main>`;
}
// A waiting story with an hour goes up by itself (scripts/spot/release.sql); one without an hour waits for the editor.
function goesUp(a){
  if(!a.go_at) return 'מחכה לאישור';
  const z = { timeZone:'Asia/Jerusalem' }, d = new Date(a.go_at), day = x => new Date(x).toLocaleDateString('he-IL', z);
  if(d <= new Date()) return 'עוד לא באתר · תעלה לבד בדקות הקרובות';
  const when = day(d) === day(Date.now()) ? 'היום' : day(d) === day(Date.now() + 864e5) ? 'מחר' : d.toLocaleDateString('he-IL', { ...z, day:'numeric', month:'numeric' });
  return `עוד לא באתר · תעלה לבד ${when} ב־${d.toLocaleTimeString('he-IL', { ...z, hour:'2-digit', minute:'2-digit' })}`;
}
function card(a){
  const ch = magOf(a), wait = a.status === 'waiting', down = a.status === 'hidden';
  const state = wait ? goesUp(a) : down ? 'ירד' : a.ok_at ? 'באוויר, אושר' : 'באוויר';
  const seen = a.reads + a.reels;                             // opened as a story, or watched in the reels
  const read = seen ? `בכתבה ${a.reads} · בפיד רום ${a.reels}${a.reads ? ` · קראו עד הסוף ${Math.round(a.done / a.reads * 100)}%` : ''}` : 'עוד לא נצפה מאז שהתחלנו למדוד';
  const buttons = wait ? `<button class="k" data-do="up">${a.go_at ? 'פרסם עכשיו' : 'פרסם'}</button><button data-do="edit">תקן</button><button data-do="down">מחק</button>`
    : down ? '<button class="k" data-do="up">החזר לאוויר</button><button data-do="edit">תקן</button>'
    : `${a.ok_at ? '' : '<button class="k" data-do="keep">השאר</button>'}<button data-do="edit">תקן</button><button data-do="down">הורד</button>`;
  const lead = a.photo && !down ? `<button class="op${slotOf(a.id) ? ' on' : ''}" data-top>${slotOf(a.id) ? `בראש האתר: ${SLOTS[slotOf(a.id) - 1]}` : 'להפוך לכתבה הראשית'}</button>` : '';
  return `<article data-id="${esc(a.id)}" class="${wait ? 'w' : ''}"><div class="im">${/^(https:\/\/|\/spot\/)/.test(a.photo || '') ? `<img src="${esc(a.photo)}" alt="" loading="lazy">` : ''}${ch && ch.logo ? `<img class="lg" src="/spot/assets/${ch.logo}" alt="${esc(ch.name)}">` : ''}<p class="vw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><b>${seen.toLocaleString('he-IL')}</b> ${seen === 1 ? 'צפייה' : 'צפיות'}</p></div>
    <div class="tx"><p class="me"><b>${state}</b> · ${wait ? 'נכתבה ' : ''}${ago(a.created_at)}${a.score ? ` · ציון ${a.score}` : ''}</p>${a.strap ? `<span class="sp">${esc(a.strap)}</span>` : ''}
    <h2>${wait || down ? esc(a.title) : `<a href="${articleUrl(a)}" target="_blank" rel="noopener">${esc(a.title)}</a>`}</h2><p>${esc(a.sub)}</p>
    <p class="wy">${a.score_why ? `למה נבחר: ${esc(a.score_why)}<br>` : ''}${read}<br>מקור: ${esc(a.source)}</p></div>${lead}<div class="bt">${buttons}</div></article>`;
}
const parasOf = a => Array.isArray(a.parts?.flow) ? a.parts.flow.filter(x => 'p' in x).map(x => x.p) : (a.body || []);
async function act(a, what, more, done){
  const el = [...app.querySelectorAll('article')].find(x => x.dataset.id === a.id); el?.querySelectorAll('button').forEach(b => b.disabled = true);
  try { const r = await call('set', { p_s: s, p_id: a.id, p_action: what, ...more });
    if(r.error === 'enter'){ FS.set('desk', []); return enter(); }
    if(r.error) throw new Error(r.error);
    tell(done); await load(); }
  catch(x){ el?.querySelectorAll('button').forEach(b => b.disabled = false); tell(x.message === 'text' ? 'חסר טקסט, או שהוא ארוך מדי' : 'לא נשמר. נסו שוב'); }
}
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b || !data) return;
  if('out' in b.dataset){ call('leave', { p_s: s }).catch(() => {}); FS.set('desk', []); s = ''; data = null; return enter(); }
  if(b.dataset.tab || b.dataset.mag){ tab = b.dataset.tab || 'mag:' + b.dataset.mag; const jump = b.dataset.mag || b.className === 'go';
    return load().then(() => jump && document.getElementById('list')?.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth' })); }
  if('handled' in b.dataset){ b.disabled = true; return call('letter_done', { p_s: s, p_id: +b.closest('[data-letter]').dataset.letter }).then(r => { if(r.error){ FS.set('desk', []); return enter(); } tell('סומן כטופל'); return load(); }).catch(() => { b.disabled = false; tell('לא נשמר. נסו שוב'); }); }
  if(b.dataset.choose) return choose(+b.dataset.choose);
  if(b.dataset.auto){ b.disabled = true; return setFront(+b.dataset.auto, null).then(() => { b.disabled = false; }); }
  if('raise' in b.dataset){ b.disabled = true; return setFront(1, b.dataset.raise); }
  const box = b.closest('article'), a = box && data.items.find(x => x.id === box.dataset.id); if(!a) return;
  if('top' in b.dataset){ if(slotOf(a.id)) return document.getElementById('front').scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth' }); b.disabled = true; return setFront(1, a.id).then(() => { b.disabled = false; }); }
  if('back' in b.dataset){ box.outerHTML = card(a); return; }
  if(b.dataset.why) return act(a, 'down', { p_reason: b.dataset.why }, 'ירד. ייעלם מהאתר בתוך כמה דקות');
  const what = b.dataset.do; if(!what) return;
  if(what === 'keep') return act(a, 'keep', {}, 'אושר');
  if(what === 'up') return act(a, 'up', {}, 'עולה לאתר בתוך כמה דקות');
  if(what === 'down'){ box.querySelector('.bt').outerHTML = `<div class="why"><p>למה להוריד?</p>${['לא מעניין', 'כותרת חלשה', 'כתוב לא טוב', 'לא מדויק', 'תמונה לא מתאימה', 'כבר היה'].map(x => `<button data-why="${x}">${x}</button>`).join('')}<button data-back>ביטול</button></div>`; return box.querySelector('[data-why]').focus(); }
  if(what === 'edit'){
    box.innerHTML = `<form class="tx"><label>שורה צבעונית<input name="strap" maxlength="40" value="${esc(a.strap || '')}"></label><label>כותרת<input name="title" maxlength="120" required value="${esc(a.title)}"></label><label>כותרת משנה<input name="sub" maxlength="200" required value="${esc(a.sub)}"></label>
      ${parasOf(a).map((p, i) => `<label>פסקה ${i + 1}<textarea name="p" required>${esc(p)}</textarea></label>`).join('')}</form><div class="bt"><button class="k" data-save>שמירה</button><button data-back>ביטול</button></div>`;
    box.querySelector('[name=title]').focus();
  }
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-save]'); if(!b) return;
  const box = b.closest('article'), a = data.items.find(x => x.id === box.dataset.id), f = box.querySelector('form'); if(!f.reportValidity()) return;
  act(a, 'edit', { p_patch: { strap: f.strap.value, title: f.title.value, sub: f.sub.value, paras: [...f.querySelectorAll('[name=p]')].map(x => x.value.trim()) } }, 'נשמר. יתעדכן באתר בתוך כמה דקות');
});
// Opened from the home screen there is no reload button: coming back after a minute brings the list up to date,
// unless something is being edited or taken down.
let left = 0;
document.addEventListener('visibilitychange', () => {
  if(document.hidden){ left = Date.now(); return; }
  if(left && s && data && Date.now() - left > 6e4 && !pick && !app.querySelector('article form, .why')) load();
});
if(setup) enter(true); else if(s) load(); else enter();

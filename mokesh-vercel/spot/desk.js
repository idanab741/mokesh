// The editor's private page: what went up, what waits, and the readers' numbers.
// Everything is checked in the database: without a valid session it returns nothing.
const DK = { url: 'https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/rpc/spot_admin_', key: 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj' };
FS.set('me', [1]);                                            // the editor's own visits are not counted
const app = document.getElementById('app'), sayBox = document.getElementById('say');
const setup = /^#new=([a-f0-9]{48})$/.exec(location.hash)?.[1]; if(setup) history.replaceState(null, '', location.pathname);
let s = FS.get('desk')[0] || '', tab = 'new', data = null, board = null, mail = null, sayT = 0;
const tell = t => { sayBox.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => sayBox.textContent = '', 2600); };
async function call(name, args){
  const r = await fetch(DK.url + name, { method: 'POST', headers: { apikey: DK.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if(!r.ok) throw new Error('desk ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const ERR = { pass: 'הסיסמה לא נכונה', link: 'הקישור כבר נוצל או שפג תוקפו', short: 'צריך סיסמה של 10 תווים לפחות', wait: 'יותר מדי ניסיונות. נסו שוב בעוד רבע שעה' };
function enter(first){
  app.innerHTML = `<form class="enter"><img src="/spot/assets/flow-logo-static.png" alt="FLOW" height="40"><h1>${first ? 'בחירת סיסמה' : 'אישורים'}</h1>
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
  let r, b, m; try { [r, b, m] = await Promise.all([call('list', { p_s: s, p_tab: tab }), call('board', { p_s: s }).catch(() => null), call('letters', { p_s: s }).catch(() => null)]); } catch(x){ if(data) return tell('אין חיבור כרגע'); app.innerHTML = '<p class="none enter">אין חיבור כרגע. רעננו את העמוד.</p>'; return; }
  if(r.error){ FS.set('desk', []); s = ''; return enter(); }
  data = r; board = b && !b.error ? b : board; mail = m && !m.error ? m : mail; draw();
}
const ago = at => { const m = Math.max(0, (Date.now() - new Date(at)) / 6e4); return m < 60 ? `לפני ${Math.max(1, Math.floor(m))} דק׳` : m < 1440 ? `לפני ${Math.floor(m / 60)} שע׳` : new Date(at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }); };
const num = n => Number(n || 0).toLocaleString('he-IL');
const LEADS = 3;                                              // as in the database: this many stories open the site at once
const canLead = a => !!a.photo && (a.status === 'waiting' || a.status === 'published' && Date.now() - new Date(a.created_at) < 2 * 864e5);
const isLead = a => (a.blocks || []).includes('home-lead') && canLead(a);
const leftOf = at => { const h = Math.max(1, Math.round(48 - (Date.now() - new Date(at)) / 36e5)); return h === 1 ? 'עוד שעה' : `עוד ${h} שעות`; };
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
  const t = board.total, L = board.leads, by = Object.fromEntries(board.mags.map(m => [m.mag, m])), d = board.week;
  const empty = { up: 0, stories: 0, reels: 0, today: 0, wait: 0, views: 0, last: null };
  const mags = CHANNELS.filter(c => c.logo).map(c => ({ c, m: by[c.id] || empty })).sort((a, b) => b.m.up - a.m.up);
  const quiet = m => !m.last || Date.now() - new Date(m.last) > 864e5;
  const live = L.filter(a => a.status === 'published'), next = L.filter(a => a.status === 'waiting');
  return `<section class="bd"><h2>פותחות את האתר <span>${live.length} מתוך ${LEADS}</span></h2>
    <p class="nt">${live.length ? 'רק הכתבות האלה מתחלפות בכותרת הראשית.' : 'לא סומנה כתבה פותחת, אז נבחרת לבד הכתבה הגדולה של NOW.'}</p>
    ${[...live, ...next].map(a => `<div class="ld" data-lead="${esc(a.id)}">${/^(https:\/\/|\/spot\/)/.test(a.photo || '') ? `<img src="${esc(a.photo)}" alt="">` : '<i></i>'}<div><b>${esc(a.title)}</b><span>${esc(magOf(a).name)} · ${a.status === 'waiting' ? 'תפתח אחרי אישור' : leftOf(a.created_at)}</span></div><button data-unlead>להוריד</button></div>`).join('')}</section>
    <section class="bd"><h2>המגזינים <span>${num(t.up)} באוויר</span></h2>
    <p class="nt">המספר הגדול: כמה יש באתר. כתום: לא עלה כלום ביממה האחרונה. לחיצה פותחת את הרשימה.</p>
    <div class="mg">${mags.map(({ c, m }) => `<button data-mag="${c.id}" class="${quiet(m) ? 'q' : ''}" aria-pressed="${tab === 'mag:' + c.id}"><b>${c.name}</b><strong>${num(m.up)}</strong><span>${m.today ? `${m.today} היום` : 'אין היום'}</span></button>`).join('')}</div></section>
    <div class="two"><section class="bd"><h2>הכי נצפות היום</h2>${board.top.length ? `<ol>${board.top.map(a => `<li><a href="${articleUrl(a)}" target="_blank" rel="noopener">${esc(a.title)}</a><span>${num(a.n)}</span></li>`).join('')}</ol>` : '<p class="nt">עוד אין צפיות היום.</p>'}</section>
    <section class="bd"><h2>קצב העבודה</h2><dl>
      <div><dt>כתבות מלאות באתר</dt><dd>${num(t.stories)}</dd></div><div><dt>רילס באתר</dt><dd>${num(t.reels)}</dd></div>
      <div><dt>עלו היום</dt><dd>${num(t.today)}</dd></div><div><dt>מבזקים בשעה האחרונה</dt><dd>${num(board.flash.hour)}</dd></div>
      <div><dt>המבזק האחרון</dt><dd>${board.flash.last ? ago(board.flash.last) : 'אין'}</dd></div>
      <div><dt>אישרת השבוע</dt><dd>${num(d.ok)}</dd></div><div><dt>הורדת השבוע</dt><dd>${num(d.down)}</dd></div>
      ${d.why ? `<div><dt>הסיבה הנפוצה</dt><dd>${esc(d.why)}</dd></div>` : ''}</dl></section></div>`;
}
// The line above a magazine's own list
function magLine(){
  const id = tab.slice(4), m = board?.mags.find(x => x.mag === id), c = channelOf(id);
  return `<p class="ml"><b>${esc(c.name)}</b> ${m ? `${num(m.stories)} כתבות · ${num(m.reels)} רילס · ${num(m.views)} צפיות${m.wait ? ` · ${m.wait} מחכות` : ''}${m.last ? ` · האחרונה ${ago(m.last)}` : ''}` : 'עוד אין כאן כתבות'}</p>`;
}
const TABS = [['new', 'לבדיקה'], ['wait', 'מחכה לאישור'], ['up', 'באוויר'], ['down', 'ירדו']];
function draw(){
  const t = data.stats, w = data.week || [], top = Math.max(1, ...w.map(x => x.n)), c = data.counts;
  const n = { new: c.look + c.wait, wait: c.wait, down: c.down };
  app.innerHTML = `<header><div class="top"><img src="/spot/assets/flow-logo-static.png" alt="FLOW"><button data-out>יציאה</button></div><h1>ניהול</h1>${c.wait + c.look ? `<button class="go" data-tab="new">${num(c.wait + c.look)} לבדיקה</button>` : ''}
    <div class="st"><div><b>${t.visitors}</b>קוראים היום</div><div><b>${t.back}</b>מהם חזרו</div><div><b>${t.reads}</b>כתבות נפתחו</div><div><b>${t.reels}</b>רילס נצפו</div></div>
    <div class="wk" role="img" aria-label="קוראים בשבוע האחרון: ${w.map(x => x.d + ' ' + x.n).join(', ')}">${w.map(x => `<div>${x.n}<i style="height:${Math.round(x.n / top * 56)}px"></i>${x.d}</div>`).join('')}</div>${mailHTML()}${boardHTML()}
    <nav id="list">${TABS.map(([k, l]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${l}${n[k] !== undefined ? ` (${n[k]})` : ''}</button>`).join('')}</nav>${tab.startsWith('mag:') ? magLine() : ''}</header>
    <main>${data.items.map(card).join('') || '<p class="none">אין כאן כלום כרגע.</p>'}</main>`;
}
function card(a){
  const ch = magOf(a), wait = a.status === 'waiting', down = a.status === 'hidden';
  const state = wait ? 'מחכה לאישור' : down ? 'ירד' : a.ok_at ? 'באוויר, אושר' : 'באוויר';
  const seen = a.reads + a.reels;                             // opened as a story, or watched in the reels
  const read = seen ? `בכתבה ${a.reads} · ברילס ${a.reels}${a.reads ? ` · קראו עד הסוף ${Math.round(a.done / a.reads * 100)}%` : ''}` : 'עוד לא נצפה מאז שהתחלנו למדוד';
  const buttons = wait ? '<button class="k" data-do="up">פרסם</button><button data-do="edit">תקן</button><button data-do="down">מחק</button>'
    : down ? '<button class="k" data-do="up">החזר לאוויר</button><button data-do="edit">תקן</button>'
    : `${a.ok_at ? '' : '<button class="k" data-do="keep">השאר</button>'}<button data-do="edit">תקן</button><button data-do="down">הורד</button>`;
  const lead = canLead(a) ? `<button class="op${isLead(a) ? ' on' : ''}" data-lead-set="${isLead(a) ? '' : 1}">${isLead(a) ? 'פותחת את האתר. להוריד מהפתיחה' : 'לסמן ככתבה פותחת'}</button>` : '';
  return `<article data-id="${esc(a.id)}" class="${wait ? 'w' : ''}"><div class="im">${/^(https:\/\/|\/spot\/)/.test(a.photo || '') ? `<img src="${esc(a.photo)}" alt="" loading="lazy">` : ''}${ch && ch.logo ? `<img class="lg" src="/spot/assets/${ch.logo}" alt="${esc(ch.name)}">` : ''}<p class="vw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><b>${seen.toLocaleString('he-IL')}</b> ${seen === 1 ? 'צפייה' : 'צפיות'}</p></div>
    <div class="tx"><p class="me"><b>${state}</b> · ${ago(a.created_at)}${a.score ? ` · ציון ${a.score}` : ''}</p>${a.strap ? `<span class="sp">${esc(a.strap)}</span>` : ''}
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
async function setLead(id, on, b){
  b.disabled = true;
  try { const r = await call('lead', { p_s: s, p_id: id, p_on: on });
    if(r.error === 'enter'){ FS.set('desk', []); return enter(); }
    if(r.error){ b.disabled = false; return tell(r.error === 'full' ? `כבר יש ${LEADS} פותחות. צריך להוריד אחת קודם` : r.error === 'old' ? 'הכתבה ישנה מדי לפתיחה' : 'לא נשמר. נסו שוב'); }
    tell(on ? 'סומנה ככתבה פותחת' : 'ירדה מהפתיחה'); await load(); }
  catch(x){ b.disabled = false; tell('לא נשמר. נסו שוב'); }
}
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b || !data) return;
  if('out' in b.dataset){ call('leave', { p_s: s }).catch(() => {}); FS.set('desk', []); s = ''; data = null; return enter(); }
  if(b.dataset.tab || b.dataset.mag){ tab = b.dataset.tab || 'mag:' + b.dataset.mag; const jump = b.dataset.mag || b.className === 'go';
    return load().then(() => jump && document.getElementById('list')?.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth' })); }
  if('handled' in b.dataset){ b.disabled = true; return call('letter_done', { p_s: s, p_id: +b.closest('[data-letter]').dataset.letter }).then(r => { if(r.error){ FS.set('desk', []); return enter(); } tell('סומן כטופל'); return load(); }).catch(() => { b.disabled = false; tell('לא נשמר. נסו שוב'); }); }
  if('unlead' in b.dataset) return setLead(b.closest('[data-lead]').dataset.lead, false, b);
  const box = b.closest('article'), a = box && data.items.find(x => x.id === box.dataset.id); if(!a) return;
  if('leadSet' in b.dataset) return setLead(a.id, !!b.dataset.leadSet, b);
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
  if(left && s && data && Date.now() - left > 6e4 && !app.querySelector('article form, .why')) load();
});
if(setup) enter(true); else if(s) load(); else enter();

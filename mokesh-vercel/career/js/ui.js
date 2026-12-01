// מסלול — החיים בתוך הטלפון.
// כל אירוע מגיע כהתראה. אנשים כותבים בוואטסאפ, עבודות מגיעות ב"דרושים", לימודים בפורטל, כסף בבנק, זיכרונות בגלריה.
import * as E from './engine.js';
import { countCareers, DOMAINS, QUALS, SECTORS } from './careers.js';
import { CITIES } from './events.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const SAVE = 'maslul-save-v4';
let S = null;
let V = { app: 'home' };            // מה פתוח בטלפון
let typing = false;                 // "מקליד/ה..." לפני הודעה חדשה
let lightbox = null;

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = n => E.kshekel(n);
const G = (a, b) => (S && S.gender === 'f' ? b : a);
const IMG = k => `img/${k}.webp`;

function save() { try { if (S) localStorage.setItem(SAVE, JSON.stringify({ S, V })); } catch (e) {} }
function load() { try { const t = localStorage.getItem(SAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }

// ---------- עזרים ----------
function av(p, cls = '') {
  if (!p) return `<span class="av ${cls}">?</span>`;
  if (p.img) return `<img class="av ${cls}" src="${IMG(p.img)}" alt="">`;
  return `<span class="av ${cls}">${esc((p.name || '?')[0])}</span>`;
}
function personByKey(key) {
  if (!key) return null;
  if (key.startsWith('kid')) return S.children[+key.slice(3)] || null;
  return S.people[key] || null;
}
const chat = key => (S.chats[key] ||= []);
function pushMsg(key, f, x, extra = {}) { if (x) chat(key).push({ f, x, a: S.age, ...extra }); }

function circle() {
  const out = [];
  for (const r of ['partner', 'mom', 'dad', 'sib', 'friend', 'pet']) { const p = S.people[r]; if (p && p.alive !== false) out.push({ key: r, ...p }); }
  S.children.forEach((k, i) => out.push({ key: 'kid' + i, ...k }));
  return out;
}

// מה מחכה עכשיו, ובאיזו אפליקציה
function pending() {
  const sc = S.screen;
  if (!sc || sc.kind === 'end') return null;
  if (sc.kind === 'offers') return { app: 'jobs', icon: '💼', from: 'דרושים', text: sc.offers.length ? `${sc.offers.length} משרות מחכות לתשובה שלך` : 'אין משרות חדשות' };
  if (sc.kind === 'study') return { app: 'study', icon: '🎓', from: 'פורטל הקבלה', text: 'ההרשמה ללימודים נפתחה' };
  if (sc.kind === 'outcome') return { app: V.app === 'home' ? 'scene' : V.app, icon: '✨', from: '', text: sc.text };
  const v = E.storyView(S);
  if (v.id === 'dating') return { app: 'dating', icon: '💘', from: 'Match', text: 'יש לך 2 התאמות חדשות 🔥', v };
  if (v.who && (v.msg || (v.moment && ['mom', 'dad', 'sib', 'friend', 'partner', 'coworker'].includes(v.who.role)))) return { app: 'chat', key: v.who.key, who: v.who, from: v.who.name, text: v.msg || v.title, v };
  const bank = ['debt', 'recession', 'recovery', 'buy_home', 'loan_repay', 'inheritance', 'business_year', 'business_crash'].includes(v.id);
  return { app: 'scene', icon: bank ? '🏦' : v.e, from: bank ? 'בנק הפועלים שלי' : v.moment ? 'רגע' : 'החיים', text: v.title, v };
}

// ---------- מסך פתיחה: "הגדרת טלפון חדש" ----------
function renderStart() {
  const saved = load();
  const cities = Object.keys(CITIES).sort((a, b) => a.localeCompare(b, 'he'));
  app.innerHTML = `<div class="phone"><div class="screen setup">
    <div class="setup-hero"><img src="${IMG('m_release')}" alt=""><div class="shade"></div>
      <div class="hello"><span class="tiny">שלום 👋</span><h1>מסלול</h1><p><b class="num">${countCareers().toLocaleString('he-IL')}</b> קריירות. חיים אחד. הכול קורה בטלפון.</p></div></div>
    <form id="create" autocomplete="off">
      <label class="lbl" for="name">הגדרת הטלפון החדש</label>
      <input id="name" maxlength="30" placeholder="שם מלא">
      <div class="seg" role="radiogroup" aria-label="מגדר">
        <label><input type="radio" name="gender" value="m" checked><span>זכר</span></label>
        <label><input type="radio" name="gender" value="f"><span>נקבה</span></label>
      </div>
      <select id="city" aria-label="מקום מגורים"><option value="" disabled selected>מקום מגורים</option>${cities.map(c => `<option>${c}</option>`).join('')}</select>
      <button class="cta" type="submit">להדליק את הטלפון</button>
      ${saved && saved.S && !saved.S.ended ? `<button type="button" class="ghost" id="resume">להמשיך עם ${esc(saved.S.name)} · גיל ${saved.S.age}</button>` : ''}
    </form>
  </div></div>`;
  const r = $('#resume'); if (r) r.onclick = () => { S = saved.S; V = saved.V || { app: 'home' }; render(); };
  $('#create').onsubmit = ev => {
    ev.preventDefault();
    const city = $('#city').value;
    if (!city) { $('#city').classList.add('shake'); setTimeout(() => $('#city').classList.remove('shake'), 400); return; }
    S = E.createCharacter({ name: $('#name').value, gender: app.querySelector('input[name=gender]:checked').value, city });
    V = { app: 'home' };
    save(); render();
  };
}

// ---------- פס סטטוס ----------
function statusbar(dark) {
  const bars = Math.max(1, Math.round(S.network / 25));
  const bat = Math.round(S.health);
  return `<div class="status ${dark ? 'dark' : ''}">
    <span class="num">${S.year}</span>
    <span class="notch"></span>
    <span class="right"><i class="sig">${[1, 2, 3, 4].map(n => `<u class="${n <= bars ? 'on' : ''}"></u>`).join('')}</i>
      <i class="bat ${bat < 35 ? 'low' : ''}"><u style="width:${bat}%"></u></i><b class="num">${bat}%</b></span>
  </div>`;
}

// ---------- מסך הבית ----------
function home() {
  const p = pending();
  const wall = (S.memories.filter(m => m.img).slice(-1)[0] || {}).img || 'm_release';
  const ring = (v, n, c, inv) => `<div class="ring ${inv ? (v > 65 ? 'bad' : '') : v < 35 ? 'bad' : ''}" style="--v:${Math.round(v)};--c:${c}"><span>${n}</span></div>`;
  const j = S.job;
  const now = j ? `${DOMAINS[j.d].e} ${esc(j.spec)} · ${esc(E.levelTitle(S, j))}` : S.study ? `${QUALS[S.study.q].e} ${esc(QUALS[S.study.q].s)}` : !S.track ? '🪖 בשירות' : G('🔎 מחפש עבודה', '🔎 מחפשת עבודה');
  const unread = p && p.app === 'chat' ? 1 : 0;
  const apps = [
    ['chats', '💬', 'וואטסאפ', unread], ['gallery', '🖼️', 'גלריה', 0], ['bank', '🏦', 'בנק', S.money < 0 ? '!' : 0],
    ['work', '💼', 'עבודה', p && p.app === 'jobs' ? 1 : 0],
  ];
  return `<div class="screen home" style="--wall:url('${IMG(wall)}')">
    ${statusbar(true)}
    <div class="clock"><b class="num">${S.age}</b><span>${esc(S.city)} · ${S.year}</span></div>
    ${p ? `<button class="banner" id="open">
      ${p.who ? av(p.who) : `<span class="bi">${p.icon}</span>`}
      <span class="bt"><b>${esc(p.from || '')}</b><small>${esc(p.text)}</small></span><em>עכשיו</em></button>` : ''}
    <div class="widget">
      <div class="rings">${ring(S.health, '❤️', '#e2557a')}${ring(S.happiness, '😊', '#e9b13c')}${ring(S.stress, '🔥', '#e2703a', true)}${ring(S.network, '🤝', '#5c8f6e')}</div>
      <div class="now">${now}</div>
      ${circle().length ? `<div class="faces">${circle().map(x => `<span title="${esc(x.name)}">${av(x, 'sm ' + (x.close >= 65 ? 'warm' : x.close < 35 ? 'cold' : ''))}</span>`).join('')}</div>` : ''}
    </div>
    <div class="dock">${apps.map(([k, i, n, b]) => `<button class="appicon" data-app="${k}"><span class="ic ic-${k}">${i}${b ? `<em>${b}</em>` : ''}</span><small>${n}</small></button>`).join('')}</div>
  </div>`;
}

// ---------- וואטסאפ ----------
function chatHeader(p, back = 'chats') {
  return `<div class="bar wa"><button class="back" data-go="${back}" aria-label="חזרה">→</button>${av(p)}
    <span class="who"><b>${esc(p.name)}</b><small>${typing ? (p.g === 'f' ? 'מקלידה...' : 'מקליד...') : (p.g === 'f' ? 'מחוברת' : 'מחובר')}</small></span></div>`;
}
function bubbles(key) {
  let last = null;
  return chat(key).slice(-40).map(m => {
    const div = m.a !== last ? `<div class="day">גיל ${m.a}</div>` : '';
    last = m.a;
    if (m.f === 'n') return div + `<div class="note">${esc(m.x)}${m.d ? `<div class="dl">${m.d}</div>` : ''}</div>`;
    if (m.f === 'p') return div + `<div class="msg them photo"><img src="${IMG(m.img)}" alt=""><span>${esc(m.x)}</span></div>`;
    return div + `<div class="msg ${m.f === 'm' ? 'me' : 'them'}">${esc(m.x)}</div>`;
  }).join('');
}
function chatView() {
  const key = V.key, p = personByKey(key) || { name: '?' };
  const sc = S.screen;
  const pd = pending();
  const mine = pd && pd.app === 'chat' && pd.key === key && S.screen.logged;
  let foot = '';
  if (sc.kind === 'story' && !typing && mine) {
    const v = E.storyView(S);
    foot = `<div class="replies">${choicesHtml(v.choices)}</div>`;
  } else if (sc.kind === 'outcome' && !typing && !V.readonly) {
    foot = `<div class="replies"><button class="cta" data-next="1">סגור ←</button></div>`;
  } else if (!typing && V.readonly) foot = '';
  return `<div class="screen chat">${statusbar()}${chatHeader(p)}
    <div class="thread" id="thread">${bubbles(key)}${typing ? '<div class="msg them typing"><i></i><i></i><i></i></div>' : ''}</div>
    ${foot}</div>`;
}
function chatsList() {
  const rows = Object.entries(S.chats).filter(([, m]) => m.length).map(([k, m]) => {
    const p = personByKey(k) || S.people.oldfriend || S.people.ex || { name: '?' };
    const last = m[m.length - 1];
    return { k, p, last };
  }).sort((a, b) => b.last.a - a.last.a);
  return `<div class="screen list">${statusbar()}<div class="bar wa"><button class="back" data-go="home">→</button><b class="ttl">וואטסאפ</b></div>
    <div class="rows">${rows.length ? rows.map(r => `<button class="row" data-chat="${r.k}">${av(r.p)}<span><b>${esc(r.p.name)}</b><small>${esc(r.last.x)}</small></span><em class="num">${r.last.a}</em></button>`).join('') : '<p class="empty">עוד אין שיחות.</p>'}</div></div>`;
}

// ---------- סצנה (רגע בלי הודעה) ----------
function choicesHtml(choices) {
  return choices.map((c, i) => `<button class="choice" data-i="${i}" ${c.off ? 'disabled' : ''}><span class="ce">${c.e || '•'}</span><span class="ct">${esc(c.t)}</span>${
    c.off ? `<em class="pill">${esc(c.need)}</em>` : c.p != null ? `<em class="pill ${c.p >= 0.65 ? 'good' : c.p >= 0.4 ? 'mid' : 'bad'}">🎲 ${Math.round(c.p * 100)}%</em>` : c.cost ? `<em class="pill">${K(c.cost)}</em>` : ''}</button>`).join('');
}
function sceneView() {
  const sc = S.screen;
  let v = V.lastView;
  if (sc.kind === 'story') { v = E.storyView(S); V.lastView = { e: v.e, img: v.img, title: v.title, text: v.text, tone: v.tone }; }
  const top = v && v.img ? `<div class="hero"><img src="${IMG(v.img)}" alt=""></div>` : `<div class="hero emo"><span>${v ? v.e : '✨'}</span></div>`;
  let body;
  if (sc.kind === 'story') {
    body = `<h2>${esc(v.title)}</h2>${v.text ? `<p>${esc(v.text)}</p>` : ''}<div class="choices ${v.grid ? 'grid' : ''}">${choicesHtml(v.choices)}</div>`;
  } else {
    body = `<h2 class="muted">${esc(v ? v.title : '')}</h2><div class="result"><span class="re">${sc.e || '✨'}</span><p>${esc(sc.text)}</p></div><div class="dls">${deltas(sc.before)}</div>${memToast()}
      <button class="cta" data-next="1">${sc.year ? `גיל ${S.age + 1} ←` : 'המשך ←'}</button>`;
  }
  return `<div class="screen scene t-${v ? v.tone : ''}">${statusbar(true)}${top}<div class="sheet"><button class="back light" data-go="home">→</button>${body}</div></div>`;
}

// ---------- דרושים ----------
const LOGO_C = ['#2b5ea7', '#e2703a', '#5c8f6e', '#8a4fb0', '#c4486b', '#2f8f9d', '#b08a2e'];
const logo = name => `<span class="logo" style="background:${LOGO_C[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % LOGO_C.length]}">${esc(name.replace(/^(קבוצת|עמותת|בית החולים|המרכז הרפואי)\s*/, '')[0] || '•')}</span>`;
function jobsView() {
  const sc = S.screen;
  const me = `<div class="profile"><img class="av" src="${IMG(S.img)}" alt=""><span><b>${esc(S.fullName)}</b><small>${S.job ? esc(E.jobTitle(S, S.job)) + ' · ' + esc(S.job.company) : esc(S.city)}</small></span></div>`;
  let body = '';
  if (sc.kind === 'offers') {
    body = `<h3>משרות בשבילך</h3>${sc.offers.map((j, i) => `<div class="job">${logo(j.company)}<span class="jt"><b>${esc(j.spec)}</b><small>${esc(j.company)} · ${esc(SECTORS[j.sector].n)}</small><small>${esc(E.levelTitle(S, j))} · ${DOMAINS[j.d].e} ${esc(DOMAINS[j.d].n)}</small></span>
      <span class="jr"><b class="num">${K(j.salary)}</b><button class="apply" data-i="${i}">להגיש</button></span></div>`).join('')}
      <button class="ghost" data-i="${sc.offers.length}">לא מעוניין/ת כרגע</button>`.replace('מעוניין/ת', G('מעוניין', 'מעוניינת'));
  } else if (sc.kind === 'outcome' && V.app === 'jobs') {
    const j = S.job;
    body = `<div class="hired">${j && sc.job ? `${logo(j.company)}<h2>${esc(sc.text)}</h2><p><b>${esc(j.spec)}</b><br>${esc(j.company)} · <span class="num">${K(j.salary)}</span> לחודש</p>` : `<h2>${esc(sc.text)}</h2>`}</div><div class="dls">${deltas(sc.before)}</div>${memToast()}<button class="cta" data-next="1">גיל ${S.age + 1} ←</button>`;
  } else {
    const cv = [...S.jobsHeld].reverse();
    body = `<h3>ניסיון</h3>${S.job ? `<div class="job">${logo(S.job.company)}<span class="jt"><b>${esc(S.job.spec)}</b><small>${esc(S.job.company)} · מגיל ${S.job.startAge}</small></span><span class="jr"><b class="num">${K(S.job.salary)}</b></span></div>` : ''}
      ${cv.map(j => `<div class="job past">${logo(j.company)}<span class="jt"><b>${esc(j.title.split(' · ')[0])}</b><small>${esc(j.company)} · ${j.from}–${j.to}</small></span></div>`).join('') || (S.job ? '' : '<p class="empty">עוד אין ניסיון.</p>')}
      ${S.quals.length ? `<h3>השכלה</h3>${S.quals.map(q => `<div class="job past"><span class="logo edu">${QUALS[q].e}</span><span class="jt"><b>${esc(QUALS[q].s)}</b></span></div>`).join('')}` : ''}`;
  }
  return `<div class="screen jobs">${statusbar()}<div class="bar li"><button class="back" data-go="home">→</button><b class="ttl">דרושים</b></div><div class="scroll">${me}${body}</div></div>`;
}

// ---------- פורטל לימודים ----------
function studyView() {
  const sc = S.screen;
  let body;
  if (sc.kind === 'study') {
    body = `<p class="sub">הסיכוי להתקבל לפי הבגרות והפסיכומטרי שלך</p><div class="quals">${sc.options.map((q, i) => {
      const Q = QUALS[q], p = E.admitChance(S, q);
      return `<button class="qual" data-i="${i}"><span class="qe">${Q.e}</span><b>${esc(Q.s)}</b><small>${Q.years} ${Q.years === 1 ? 'שנה' : 'שנים'} · ${K(Q.cost)}/שנה</small>${p < 0.95 ? `<em class="pill ${p >= 0.65 ? 'good' : p >= 0.4 ? 'mid' : 'bad'}">${Math.round(p * 100)}%</em>` : '<em class="pill good">פתוח</em>'}</button>`;
    }).join('')}</div><button class="ghost" data-i="${sc.options.length}">לא עכשיו</button>`;
  } else {
    body = `<div class="hired"><span class="re">${sc.e || '🎓'}</span><h2>${esc(sc.text)}</h2></div><div class="dls">${deltas(sc.before)}</div><button class="cta" data-next="1">גיל ${S.age + 1} ←</button>`;
  }
  return `<div class="screen study">${statusbar()}<div class="bar uni"><button class="back" data-go="home">→</button><b class="ttl">🎓 פורטל הקבלה</b></div><div class="scroll">${body}</div></div>`;
}

// ---------- היכרויות ----------
function datingView() {
  const sc = S.screen;
  if (sc.kind === 'story') {
    const v = E.storyView(S), c = v.data.c || [];
    V.lastView = { e: '💘', img: 'm_date', title: 'דייט', tone: 'life' };
    return `<div class="screen dating">${statusbar()}<div class="bar match"><button class="back" data-go="home">→</button><b class="ttl">Match 🔥</b></div>
      <div class="cards">${c.map((p, i) => `<div class="pcard"><img src="${IMG(p.img)}" alt=""><div class="pinfo"><b>${esc(p.name)}, ${S.age + (i ? 1 : -1)}</b><small>📍 ${esc(S.city)} · ${['ים, פלאפל וספרים 📚', 'טיולים, קפה ומוזיקה 🎶', 'כלבים > אנשים 🐶', 'שקשוקה של שישי 🍳'][(p.name.length + i * 2 + 1) % 4]}</small></div>
        <button class="like" data-i="${i}">💬 לצאת לדייט <em class="pill mid">🎲 ${Math.round((v.choices[i]?.p || 0.6) * 100)}%</em></button></div>`).join('')}</div>
      <button class="ghost" data-i="${c.length}">לא עכשיו</button></div>`;
  }
  return sceneView();
}

// ---------- בנק ----------
function bankView() {
  const b = S.lastBudget;
  const row = (n, v) => `<div class="brow"><span>${n}</span><b class="num ${v < 0 ? 'neg' : ''}">${v < 0 ? '−' : ''}${K(Math.abs(v))}</b></div>`;
  return `<div class="screen bank">${statusbar(true)}<div class="bankhead"><button class="back light" data-go="home">→</button><small>יתרה בחשבון</small><b class="num ${S.money < 0 ? 'neg' : ''}">${K(S.money)}</b><span>שווי נקי <b class="num">${K(E.netWorth(S))}</b></span></div>
    <div class="scroll">${b ? `<h3>השנה שעברה</h3>${row('הכנסות', b.income)}${row('דיור', -b.housing)}${row('מחיה', -b.living)}${b.tuition ? row('שכר לימוד', -b.tuition) : ''}` : '<p class="empty">עוד אין תנועות.</p>'}
    ${S.property ? `<h3>נכסים</h3>${row('דירה', S.property)}${row('משכנתא', -S.mortgage)}` : ''}
    ${S.job ? `<h3>משכורת</h3>${row(S.job.company, S.job.salary)}` : ''}</div></div>`;
}

// ---------- גלריה ----------
function galleryView() {
  const m = [...S.memories].reverse();
  return `<div class="screen gallery">${statusbar()}<div class="bar"><button class="back" data-go="home">→</button><b class="ttl">גלריה</b><small class="cnt">${m.length} רגעים</small></div>
    <div class="grid">${m.length ? m.map((x, i) => `<button class="ph" data-ph="${S.memories.length - 1 - i}">${x.img ? `<img src="${IMG(x.img)}" alt="">` : `<span class="pe">${x.e}</span>`}<small>${esc(x.text)}</small><em class="num">${x.age}</em></button>`).join('') : '<p class="empty">החיים רק מתחילים.</p>'}</div></div>`;
}

// ---------- סיכום ----------
function deltas(b) {
  if (!b) return '';
  const now = { money: E.netWorth(S), health: S.health, happiness: S.happiness, stress: S.stress };
  const icon = { money: '💰', health: '❤️', happiness: '😊', stress: '🔥' };
  let out = Object.keys(icon).map(k => {
    const d = now[k] - b[k];
    if (Math.abs(d) < (k === 'money' ? 1000 : 1)) return '';
    const good = k === 'stress' ? d < 0 : d > 0;
    return `<span class="d ${good ? 'good' : 'bad'}">${icon[k]} <b class="num">${d > 0 ? '+' : '−'}${k === 'money' ? K(Math.abs(d)) : Math.round(Math.abs(d))}</b></span>`;
  }).join('');
  const nowP = {};
  for (const [r, p] of Object.entries(S.people)) if (p && p.alive !== false && r !== 'fallen') nowP[r] = p;
  S.children.forEach((k, i) => { nowP['kid' + i] = k; });
  for (const [r, p] of Object.entries(nowP)) {
    const was = b.ppl && b.ppl[r];
    if (!was) { if (/^kid|partner|pet|friend/.test(r)) out += `<span class="d new">${av(p, 'xs')} ${esc(p.name)} ✨</span>`; continue; }
    const d = Math.round(p.close - was.close);
    if ((Math.abs(d) >= 2 && r !== 'boss' && r !== 'coworker') || Math.abs(d) >= 5) out += `<span class="d ${d > 0 ? 'good' : 'bad'}">${av(p, 'xs')} <b class="num">${d > 0 ? '❤️+' + d : '💔' + d}</b></span>`;
  }
  return out;
}
let memBefore = 0;
const memToast = () => (S.memories.length > memBefore ? `<div class="toast">📸 נשמר בגלריה</div>` : '');
const deltaText = b => deltas(b);

function renderEnd() {
  const L = E.lifeSummary(S);
  const ppl = L.people.map(p => {
    const real = circle().find(x => x.name === p.name);
    return `<div class="pp">${av(real || p)}<b>${esc(p.name)}</b><small>${esc(p.note)}</small><i class="heart"><u style="width:${Math.round(p.close)}%"></u></i></div>`;
  }).join('');
  const photos = L.memories.map(m => `<div class="ph">${m.img ? `<img src="${IMG(m.img)}" alt="">` : `<span class="pe">${m.e}</span>`}<small>${esc(m.text)}</small><em class="num">${m.age}</em></div>`).join('');
  const cv = L.jobs.filter(j => j.company !== 'חברת אבטחה').map(j => esc(j.title.split(' · ')[0])).join(' ← ');
  app.innerHTML = `<div class="phone"><div class="screen album">
    <div class="hero"><img src="${IMG('m_retire')}" alt=""><div class="shade"></div><div class="hello"><span class="tiny">${esc(S.fullName)} · ${esc(S.city)} · גיל ${S.age}</span><h1>${esc(L.headline)}</h1></div></div>
    <div class="scroll">
      ${ppl ? `<h3>מי לידך</h3><div class="ppl">${ppl}</div>` : '<p class="empty">אף אחד לא נשאר קרוב.</p>'}
      ${photos ? `<h3>האלבום</h3><div class="grid">${photos}</div>` : ''}
      <div class="tiles"><div><span>💰</span><b class="num">${K(L.nw)}</b><small>שווי נקי</small></div><div><span>😊</span><b class="num">${Math.round(S.happiness)}</b><small>אושר</small></div><div><span>❤️</span><b class="num">${Math.round(S.health)}</b><small>בריאות</small></div></div>
      ${cv ? `<p class="cvline">💼 ${cv}</p>` : ''}
      <button class="cta" id="again">לחיות חיים אחרים</button>
    </div></div></div>`;
  $('#again').onclick = () => { clearSave(); S = null; V = { app: 'home' }; renderStart(); };
}

// ---------- ניווט ופעולות ----------
function openPending() {
  const p = pending();
  if (!p) return;
  memBefore = S.memories.length;
  if (p.app === 'chat') {
    V = { app: 'chat', key: p.key };
    if (!S.screen.logged) {
      S.screen.logged = true;
      if (p.v.img) pushMsg(p.key, 'p', p.v.msg || p.v.title, { img: p.v.img });
      else pushMsg(p.key, 't', p.v.msg || [p.v.title, p.v.text].filter(Boolean).join('. ').replace(/\?\./g, '?').replace(/!\./g, '!'));
      typing = true; render();
      setTimeout(() => { typing = false; save(); render(); }, 750);
      return;
    }
  } else V = { app: p.app };
  save(); render();
}

function act(i) {
  const sc = S.screen;
  memBefore = S.memories.length;
  if (V.app === 'chat' && sc.kind === 'story') {
    const v = E.storyView(S);
    const c = v.choices[i];
    if (!c || c.off) return;
    pushMsg(V.key, 'm', `${c.e || ''} ${c.t}`.trim());
    E.choose(S, i);
    if (S.screen.kind === 'offers') { V = { app: 'jobs' }; save(); return render(); }
    if (S.screen.kind === 'study') { V = { app: 'study' }; save(); return render(); }
    if (S.screen.kind === 'outcome') {
      typing = true; render();
      setTimeout(() => {
        typing = false;
        const o = S.screen;
        pushMsg(V.key, 'n', o.text || '👍', { d: deltaText(o.before) });
        save(); render();
      }, 650);
      return;
    }
    // הסיפור נגמר בלי תוצאה (לדוגמה: עובר מיד לכרטיס הבא)
    V = { app: 'home' }; save(); return render();
  }
  E.choose(S, i);
  if (S.screen.kind === 'offers') V = { app: 'jobs' };
  else if (S.screen.kind === 'study') V = { app: 'study' };
  else if (S.screen.kind === 'story' || S.screen.kind === 'end') V = { app: 'home' };
  save(); render();
}

function next() {
  E.choose(S, 0);   // סוף התוצאה: השנה עוברת
  V = { app: 'home' };
  save(); render();
}

function render() {
  if (!S) return renderStart();
  if (S.screen.kind === 'end') { save(); return renderEnd(); }
  let html;
  switch (V.app) {
    case 'chat': html = chatView(); break;
    case 'chats': html = chatsList(); break;
    case 'scene': html = sceneView(); break;
    case 'jobs': case 'work': html = jobsView(); break;
    case 'study': html = studyView(); break;
    case 'dating': html = datingView(); break;
    case 'bank': html = bankView(); break;
    case 'gallery': html = galleryView(); break;
    default: html = home();
  }
  app.innerHTML = `<div class="phone">${html}${lightbox != null ? lightboxHtml() : ''}</div>`;
  bind();
  const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight;
}

function lightboxHtml() {
  const m = S.memories[lightbox];
  return `<div class="lb" id="lb">${m.img ? `<img src="${IMG(m.img)}" alt="">` : `<span class="pe">${m.e}</span>`}<p><b class="num">גיל ${m.age}</b> · ${esc(m.text)}</p></div>`;
}

function bind() {
  const o = $('#open'); if (o) o.onclick = openPending;
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => act(+b.dataset.i));
  app.querySelectorAll('[data-next]').forEach(b => b.onclick = next);
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    // לא לברוח מהחלטה פתוחה: חזרה מהשיחה/סצנה מחזירה הביתה, וההתראה נשארת
    V = { app: b.dataset.go }; save(); render();
  });
  app.querySelectorAll('[data-app]').forEach(b => b.onclick = () => {
    const k = b.dataset.app, p = pending();
    if (k === 'work' && p && p.app === 'jobs') return openPending();
    if (k === 'chats' && p && p.app === 'chat') return openPending();
    V = { app: k }; save(); render();
  });
  app.querySelectorAll('[data-chat]').forEach(b => b.onclick = () => { V = { app: 'chat', key: b.dataset.chat, readonly: true }; render(); });
  app.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { lightbox = +b.dataset.ph; render(); });
  const lb = $('#lb'); if (lb) lb.onclick = () => { lightbox = null; render(); };
}

window.claude?.hot?.snapshot?.(() => ({ S, V }));
const boot = data => { if (data && data.S) { S = data.S; V = data.V || { app: 'home' }; } render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

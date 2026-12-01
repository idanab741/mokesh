// מסלול — החיים בתוך הטלפון.
// כל שנה: מתכננים את השבוע, עונים לאנשים בוואטסאפ, מחליטים את ההחלטות הגדולות, ובסוף מקבלים סיכום שנה.
import * as E from './engine.js';
import { countCareers, DOMAINS, QUALS, SECTORS, ROLES, ARMY_RANKS, CLUSTERS, clusterOf } from './careers.js';
import { REGIONS } from './events.js';
import { DREAMS, ACH, achTitle, lifeScore, dreamTitle } from './goals.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const SAVE = 'maslul-save-v6';
let S = null;
let V = { app: 'home' };      // איזו אפליקציה פתוחה
let typing = false;           // "מקליד/ה..."
let lightbox = null;
let sel = null;               // בחירה מסומנת בגיליון החלטה
let draft = null;             // טיוטת תכנון / משכנתא / משא ומתן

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
const BANK_IDS = ['debt', 'recession', 'recovery', 'buy_home', 'loan_repay', 'inheritance', 'business_year', 'business_crash', 'bankruptcy'];

// התראה לכל פריט בתיבה
function itemInfo(it) {
  if (it.kind === 'plan') return { icon: '🗓️', from: 'יומן', text: 'הגיע הזמן לתכנן את השבוע שלך', must: true };
  const e = E.storyById(it.id);
  const v = E.viewOf(S, e, it.data);
  if (it.kind === 'chat') return { who: v.who, from: v.who.name, text: v.msg, chat: true };
  if (v.id === 'dating') return { icon: '💘', from: 'Match', text: 'יש לך 2 התאמות חדשות 🔥', must: true };
  if (BANK_IDS.includes(v.id)) return { icon: '🏦', from: 'הבנק שלי', text: v.title, must: true };
  return { icon: v.e, img: v.img, from: v.tone === 'career' ? 'קריירה' : v.tone === 'crisis' ? 'דחוף' : 'החיים', text: v.title, must: true, crisis: v.tone === 'crisis' };
}

// ---------- פתיחה ----------
function renderStart() {
  const saved = load();
  app.innerHTML = `<div class="phone"><div class="screen setup">
    <div class="setup-hero"><img src="${IMG('m_release')}" alt=""><div class="shade"></div>
      <div class="hello"><span class="tiny">שלום 👋</span><h1>מסלול</h1><p><b class="num">${countCareers().toLocaleString('he-IL')}</b> קריירות. חיים אחד. הכול קורה בטלפון.</p></div></div>
    <form id="create" autocomplete="off">
      <input id="name" maxlength="30" placeholder="שם מלא" aria-label="שם מלא">
      <div class="seg" role="radiogroup" aria-label="מגדר">
        <label><input type="radio" name="gender" value="m" checked><span>זכר</span></label>
        <label><input type="radio" name="gender" value="f"><span>נקבה</span></label>
      </div>
      <span class="lbl">איפה גדלת?</span>
      <div class="regions">${Object.entries(REGIONS).map(([k, R], i) => `<label class="reg"><input type="radio" name="region" value="${k}" ${i === 0 ? 'checked' : ''}><span style="--bg:url('${IMG(R.img)}')"><b>${R.e} ${esc(R.n)}</b><small>${esc(R.desc)}</small></span></label>`).join('')}</div>
      <button class="cta" type="submit">להדליק את הטלפון</button>
      ${saved && saved.S && !saved.S.ended ? `<button type="button" class="ghost" id="resume">להמשיך עם ${esc(saved.S.name)} · גיל ${saved.S.age}</button>` : ''}
    </form>
  </div></div>`;
  const r = $('#resume'); if (r) r.onclick = () => { S = saved.S; V = saved.V || { app: 'home' }; render(); };
  $('#create').onsubmit = ev => {
    ev.preventDefault();
    const val = n => app.querySelector(`input[name=${n}]:checked`).value;
    S = E.createCharacter({ name: $('#name').value, gender: val('gender'), region: val('region') });
    V = { app: 'home' };
    save(); render();
  };
}

// ---------- פס סטטוס ----------
function statusbar(dark) {
  const bars = Math.max(1, Math.round(S.network / 25));
  const bat = Math.round(S.health);
  return `<div class="status ${dark ? 'dark' : ''}"><span class="num">${S.year}</span><span class="notch"></span>
    <span class="right"><i class="sig">${[1, 2, 3, 4].map(n => `<u class="${n <= bars ? 'on' : ''}"></u>`).join('')}</i><i class="bat ${bat < 35 ? 'low' : ''}"><u style="width:${bat}%"></u></i><b class="num">${bat}%</b></span></div>`;
}

// ---------- בית ----------
function warnings() {
  const w = [];
  const lim = E.creditLimit(S);
  if (S.money < -lim * 0.6) w.push(['💸', S.money < -lim ? 'חרגת מהמסגרת' : 'קרוב לקצה המסגרת']);
  if (S.stress > 75) w.push(['🔥', 'סכנת קריסה']);
  if (S.health < 35) w.push(['❤️', 'הבריאות בסכנה']);
  if (S.people.partner && S.people.partner.close < 35) w.push(['💔', 'הזוגיות בסכנה']);
  return w;
}
function home() {
  const R = REGIONS[S.region];
  const ring = (v, n, c, inv) => `<div class="ring ${inv ? (v > 65 ? 'bad' : '') : v < 35 ? 'bad' : ''}" style="--v:${Math.round(v)};--c:${c}"><span>${n}</span></div>`;
  const j = S.job;
  const now = j ? `${DOMAINS[j.d].e} ${esc(j.spec)} · ${esc(E.levelTitle(S, j))}` : S.study ? `${QUALS[S.study.q].e} ${esc(QUALS[S.study.q].s)}` : !S.track ? '🪖 בשירות' : G('🔎 מחפש עבודה', '🔎 מחפשת עבודה');
  const D = S.dream && DREAMS[S.dream];
  const dp = D ? Math.max(0, Math.min(1, D.p(S))) : 0;
  const warn = warnings();
  const items = (S.inbox || []).map((it, i) => ({ it, i, info: itemInfo(it) }));
  const left = E.forksLeft(S);
  const chats = items.filter(x => x.it.kind === 'chat').length;
  const apps = [
    ['chats', '💬', 'וואטסאפ', chats], ['work', '💼', 'קריירה', 0], ['plan', '🗓️', 'יומן', 0],
    ['bank', '🏦', 'בנק', S.money < 0 ? '!' : 0], ['gallery', '🖼️', 'גלריה', 0], ['trophies', '🏅', 'הישגים', (S.newAch || []).length || 0],
  ];
  return `<div class="screen home" style="--wall:url('${IMG(R.img)}')">
    ${statusbar(true)}
    <div class="clock"><b class="num">${S.age}</b><span>${R.e} ${esc(R.n)} · ${S.year}</span></div>
    ${warn.length ? `<div class="warns">${warn.map(([i, t]) => `<span>${i} ${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="feedarea">
      ${items.map(({ it, i, info }) => `<button class="banner ${info.crisis ? 'crisis' : ''} ${info.chat ? 'chatn' : ''}" data-open="${i}">
        ${info.who ? av(info.who) : `<span class="bi">${info.icon}</span>`}
        <span class="bt"><b>${esc(info.from || '')}</b><small>${esc(info.text)}</small></span><em>${info.chat ? '💬' : '●'}</em></button>`).join('')}
      ${S.track ? `<button class="endyear ${left ? 'locked' : ''}" id="endyear">${left ? `נשארו ${left} החלטות לשנה הזו` : chats ? `סיום השנה ←<small>${chats} ${chats === 1 ? 'הודעה תישאר' : 'הודעות יישארו'} בלי מענה</small>` : `סיום השנה ←`}</button>` : ''}
    </div>
    <div class="widget">
      ${D ? `<div class="dream"><span>${D.e} ${esc(dreamTitle(S, S.dream))}</span><i><u style="width:${Math.round(dp * 100)}%"></u></i><b class="num">${Math.round(dp * 100)}%</b></div>` : ''}
      <div class="rings">${ring(S.health, '❤️', '#e2557a')}${ring(S.happiness, '😊', '#e9b13c')}${ring(S.stress, '🔥', '#e2703a', true)}${ring(S.network, '🤝', '#5c8f6e')}</div>
      <div class="now">${now} · <b class="num">${K(S.money)}</b></div>
      ${circle().length ? `<div class="faces">${circle().map(x => `<span title="${esc(x.name)}">${av(x, 'sm ' + (x.close >= 65 ? 'warm' : x.close < 35 ? 'cold' : ''))}</span>`).join('')}</div>` : ''}
    </div>
    <div class="dock">${apps.map(([k, i, n, b]) => `<button class="appicon" data-app="${k}"><span class="ic ic-${k}">${i}${b ? `<em>${b}</em>` : ''}</span><small>${n}</small></button>`).join('')}</div>
  </div>`;
}

// ---------- וואטסאפ ----------
function bubbles(key) {
  let last = null;
  return chat(key).slice(-50).map(m => {
    const div = m.a !== last ? `<div class="day">גיל ${m.a}</div>` : '';
    last = m.a;
    if (m.f === 'n') return div + `<div class="note">${esc(m.x)}${m.d ? `<div class="dl">${m.d}</div>` : ''}</div>`;
    if (m.f === 'p') return div + `<div class="msg them photo"><img src="${IMG(m.img)}" alt=""><span>${esc(m.x)}</span></div>`;
    return div + `<div class="msg ${m.f === 'm' ? 'me' : 'them'}">${esc(m.x)}</div>`;
  }).join('');
}
function chatView() {
  const key = V.key, p = personByKey(key) || S.people.ex || S.people.oldfriend || { name: '?' };
  const sc = S.screen;
  let foot = '';
  if (!V.readonly && sc && sc.kind === 'story' && !typing) foot = `<div class="replies">${E.storyView(S).choices.map((c, i) => `<button class="reply" data-i="${i}" ${c.off ? 'disabled' : ''}>${c.e || ''} ${esc(c.t)}${c.off ? ` <em class="pill">${esc(c.need)}</em>` : c.p != null ? ` <em class="pill ${c.p >= 0.65 ? 'good' : c.p >= 0.4 ? 'mid' : 'bad'}">🎲 ${Math.round(c.p * 100)}%</em>` : ''}</button>`).join('')}</div>`;
  else if (!V.readonly && sc && sc.kind === 'outcome' && !typing) foot = `<div class="replies"><button class="cta" data-next="1">סגור ←</button></div>`;
  return `<div class="screen chat">${statusbar()}<div class="bar wa"><button class="back" data-go="${V.readonly ? 'chats' : 'home'}" aria-label="חזרה">→</button>${av(p)}
    <span class="who"><b>${esc(p.name)}</b><small>${typing ? (p.g === 'f' ? 'מקלידה...' : 'מקליד...') : (p.g === 'f' ? 'מחוברת' : 'מחובר')}</small></span></div>
    <div class="thread" id="thread">${bubbles(key)}${typing ? '<div class="msg them typing"><i></i><i></i><i></i></div>' : ''}</div>${foot}</div>`;
}
function chatsList() {
  const rows = Object.entries(S.chats).filter(([, m]) => m.length).map(([k, m]) => ({ k, p: personByKey(k) || S.people.oldfriend || S.people.ex || { name: '?' }, last: m[m.length - 1] }))
    .sort((a, b) => b.last.a - a.last.a);
  const waiting = (S.inbox || []).map((it, i) => ({ it, i })).filter(x => x.it.kind === 'chat');
  return `<div class="screen list">${statusbar()}<div class="bar wa"><button class="back" data-go="home">→</button><b class="ttl">וואטסאפ</b></div>
    <div class="rows">${waiting.map(({ it, i }) => { const inf = itemInfo(it); return `<button class="row unread" data-open="${i}">${av(inf.who)}<span><b>${esc(inf.from)}</b><small>${esc(inf.text)}</small></span><em class="dot">1</em></button>`; }).join('')}
    ${rows.map(r => `<button class="row" data-chat="${r.k}">${av(r.p)}<span><b>${esc(r.p.name)}</b><small>${esc(r.last.x)}</small></span><em class="num">${r.last.a}</em></button>`).join('')}
    ${!rows.length && !waiting.length ? '<p class="empty">עוד אין שיחות.</p>' : ''}</div></div>`;
}

// ---------- גיליון החלטה ----------
function chips(d) {
  if (!d) return '';
  const out = [];
  if (d.money) out.push(`<span class="d ${d.money > 0 ? 'good' : 'bad'}">💰 ${d.money > 0 ? '+' : '−'}${K(Math.abs(d.money))}</span>`);
  if (d.health) out.push(`<span class="d ${d.health > 0 ? 'good' : 'bad'}">❤️ ${d.health > 0 ? '+' : ''}${d.health}</span>`);
  if (d.happiness) out.push(`<span class="d ${d.happiness > 0 ? 'good' : 'bad'}">😊 ${d.happiness > 0 ? '+' : ''}${d.happiness}</span>`);
  if (d.stress) out.push(`<span class="d ${d.stress < 0 ? 'good' : 'bad'}">🔥 ${d.stress > 0 ? '+' : ''}${d.stress}</span>`);
  if (d.reputation) out.push(`<span class="d ${d.reputation > 0 ? 'good' : 'bad'}">⭐ ${d.reputation > 0 ? '+' : ''}${d.reputation}</span>`);
  for (const p of d.ppl || []) out.push(p.d === 'new' ? `<span class="d new">✨ ${esc(p.name)}</span>` : `<span class="d ${p.d > 0 ? 'good' : 'bad'}">${esc(p.name)} ${p.d > 0 ? '❤️+' + p.d : '💔' + p.d}</span>`);
  if (d.job) out.push(`<span class="d new">💼 ${esc(d.job.split(' · ')[0])}</span>`);
  if (d.breakup) out.push(`<span class="d bad">💔 פרידה מ${esc(d.breakup)}</span>`);
  if (d.region) out.push(`<span class="d new">📍 ${esc(d.region)}</span>`);
  if (d.home) out.push(`<span class="d new">🏠 ${{ parents: 'אצל ההורים', shared: 'דירת שותפים', rent: 'שכירות', own: 'דירה משלך' }[d.home] || ''}</span>`);
  return out.join('');
}
const OPENS = { offers: '📨 נפתחות הצעות עבודה', study: '🎓 נפתח פורטל הלימודים', mortgage: '🏦 נפתח מחשבון משכנתא' };
function forecast(c, data) {
  const pv = E.previewChoice(S, c, data);
  if (pv.res) return `<div class="fc">${pv.res.opens ? `<span class="d new">${OPENS[pv.res.opens]}</span>` : ''}${chips(pv.res.d) || '<span class="d">בלי שינוי משמעותי</span>'}</div>`;
  return `<div class="fc two"><div><b>אם יצליח · ${Math.round(c.p * 100)}%</b>${pv.win.opens ? `<span class="d new">${OPENS[pv.win.opens]}</span>` : ''}${chips(pv.win.d) || '<span class="d">—</span>'}</div>
    <div><b>אם לא · ${100 - Math.round(c.p * 100)}%</b>${chips(pv.lose.d) || '<span class="d">—</span>'}</div></div>`;
}
function sheetView() {
  const sc = S.screen;
  let v = V.last;
  if (sc.kind === 'story') { v = E.storyView(S); V.last = { e: v.e, img: v.img, title: v.title, text: v.text, tone: v.tone, id: v.id }; }
  const fail = v && ['bankruptcy', 'collapse', 'health_crisis', 'debt'].includes(v.id);
  const top = v && v.img ? `<div class="hero"><img src="${IMG(v.img)}" alt=""></div>` : `<div class="hero emo"><span>${v ? v.e : '✨'}</span></div>`;
  let body;
  if (sc.kind === 'story') {
    const cands = v.data && v.data.c && v.id !== 'dating' ? `<div class="cands">${v.data.c.map(p => `<div class="cand"><img src="${IMG(p.img)}" alt=""><b>${esc(p.name)}</b></div>`).join('')}</div>` : '';
    const ctx = [];
    if (v.who) ctx.push(`${av(v.who, 'xs')} ${esc(v.who.name)}`);
    if (S.job && v.tone === 'career') ctx.push(`💼 ${esc(S.job.company)}`);
    if (BANK_IDS.includes(v.id) || v.choices.some(c => c.cost)) ctx.push(`💳 ${K(S.money)} · מסגרת ${K(E.creditLimit(S))}`);
    body = `<h2>${esc(v.title)}</h2>${v.text ? `<p>${esc(v.text)}</p>` : ''}${ctx.length ? `<div class="ctx">${ctx.map(x => `<span>${x}</span>`).join('')}</div>` : ''}${cands}
      <div class="opts ${v.grid ? 'grid' : ''}">${v.choices.map((c, i) => `<button class="opt ${sel === i ? 'sel' : ''}" data-sel="${i}" ${c.off ? 'disabled' : ''}>
        <span class="oh"><span class="ce">${c.e || '•'}</span><span class="ct">${esc(c.t)}${c.hint ? `<small>${esc(c.hint)}</small>` : ''}</span>${c.off ? `<em class="pill">${esc(c.need)}</em>` : c.p != null ? `<em class="pill ${c.p >= 0.65 ? 'good' : c.p >= 0.4 ? 'mid' : 'bad'}">🎲 ${Math.round(c.p * 100)}%</em>` : c.cost ? `<em class="pill">${K(c.cost)}</em>` : ''}</span>
        ${sel === i && !v.grid ? forecast(c, v.data) : ''}</button>`).join('')}</div>
      ${v.grid ? '' : `<button class="cta" id="decide" ${sel == null ? 'disabled' : ''}>${sel == null ? 'בחר/י אפשרות כדי לראות מה צפוי'.replace('בחר/י', G('בחר', 'בחרי')) : 'להחליט ←'}</button>`}`;
  } else {
    body = `<h2 class="muted">${esc(v ? v.title : '')}</h2><div class="result"><span class="re">${sc.e || '✨'}</span><p>${esc(sc.text)}</p></div><div class="dls">${deltas(sc.before)}</div>${memToast()}${achToast()}
      <button class="cta" data-next="1">המשך ←</button>`;
  }
  return `<div class="screen scene t-${v ? v.tone : ''} ${fail ? 'fail' : ''}">${statusbar(true)}${top}<div class="sheet"><button class="back light" data-go="home">→</button>${body}</div></div>`;
}

// ---------- היכרויות ----------
function datingView() {
  const sc = S.screen;
  if (sc.kind !== 'story') { V.last = { e: '💘', img: 'm_date', title: 'דייט', tone: 'life' }; return sheetView(); }
  const v = E.storyView(S), c = v.data.c || [];
  const bios = ['ים, פלאפל וספרים 📚', 'טיולים, קפה ומוזיקה 🎶', 'כלבים > אנשים 🐶', 'שקשוקה של שישי 🍳', 'מחפש/ת שותף/ה לסופ"שים'.replace(/\/ת|\/ה/g, ''), 'יוגה בבוקר, בירה בערב 🍺'];
  return `<div class="screen dating">${statusbar()}<div class="bar match"><button class="back" data-go="home">→</button><b class="ttl">Match 🔥</b></div>
    <div class="cards">${c.map((p, i) => `<div class="pcard"><img src="${IMG(p.img)}" alt=""><div class="pinfo"><b>${esc(p.name)}, ${S.age + [-1, 1, 2, 0][i % 4]}</b><small>📍 ${esc(S.city)} · ${bios[(p.name.length + i * 3) % bios.length]}</small></div>
      <button class="like" data-i="${i}">💬 לצאת לדייט <em class="pill mid">🎲 ${Math.round((v.choices[i]?.p || 0.6) * 100)}%</em></button></div>`).join('')}</div>
    <button class="ghost" data-i="${c.length}">לא עכשיו</button></div>`;
}

// ---------- תכנון השבוע ----------
const PLAN_UI = [['work', '💼', 'עבודה ולימודים'], ['love', '❤️', 'משפחה וזוגיות'], ['friends', '🍻', 'חברים'], ['health', '🏃', 'ספורט ובריאות'], ['me', '🧘', 'זמן לעצמי']];
function planView() {
  draft ||= { ...S.plan };
  const tmp = { ...S, plan: draft };
  const b = E.yearBudget(tmp);
  const net = (b.income - b.housing - b.living - b.tuition) / 12;
  const tip = [];
  if (draft.work >= 50) tip.push('💼 הרבה עבודה: קידום מהיר יותר, אבל יותר לחץ ופחות זמן לאנשים.');
  if (draft.work <= 25) tip.push('💼 מעט עבודה: פחות לחץ, התקדמות איטית.');
  if (draft.love <= 12) tip.push('❤️ מעט זמן למשפחה: הקשרים ייחלשו.');
  if (draft.friends <= 8) tip.push('🍻 כמעט בלי חברים: החבר מהצבא עלול להתרחק.');
  if (draft.health >= 18) tip.push('🏃 ספורט קבוע: בריאות טובה יותר לאורך שנים.');
  if (draft.me >= 22) tip.push('🧘 הרבה זמן לעצמך: פחות לחץ, יותר אושר.');
  const hours = v => Math.round(v * 0.7);
  return `<div class="screen planner">${statusbar()}<div class="bar"><button class="back" data-go="home">→</button><b class="ttl">🗓️ השבוע שלי</b><small class="cnt">גיל ${S.age}</small></div>
    <div class="scroll">
      <p class="sub">איך מתחלקות 70 השעות הפנויות שלך בשבוע? זה מה שיקבע את השנה.</p>
      ${PLAN_UI.map(([k, e, n]) => `<div class="slider"><label for="pl-${k}"><span>${e} ${n}</span><b class="num">${hours(draft[k])} ש׳</b></label>
        <input type="range" id="pl-${k}" min="0" max="70" step="5" value="${draft[k]}" data-plan="${k}"></div>`).join('')}
      <h3>רמת חיים</h3>
      <div class="seg four">${E.LIFESTYLE.map((L, i) => `<button class="${draft.life === i ? 'on' : ''}" data-life="${i}">${L.n}</button>`).join('')}</div>
      <div class="budget"><div><span>הכנסה בחודש</span><b class="num">${K(b.income / 12)}</b></div><div><span>הוצאות בחודש</span><b class="num">${K((b.housing + b.living + b.tuition) / 12)}</b></div><div class="${net < 0 ? 'neg' : 'pos'}"><span>${net < 0 ? 'חסר בכל חודש' : 'נשאר בכל חודש'}</span><b class="num">${K(Math.abs(net))}</b></div></div>
      ${tip.length ? `<ul class="tips">${tip.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <button class="cta" id="saveplan">לשמור את התוכנית</button>
    </div></div>`;
}
function setPlanValue(k, v) {
  v = +v;
  const others = PLAN_UI.map(x => x[0]).filter(x => x !== k);
  const rest = others.reduce((a, x) => a + draft[x], 0);
  const target = 100 - v;
  others.forEach(x => { draft[x] = rest ? Math.max(0, Math.round(draft[x] / rest * target / 5) * 5) : Math.round(target / 4 / 5) * 5; });
  draft[k] = v;
  const sum = PLAN_UI.reduce((a, x) => a + draft[x[0]], 0);
  if (sum !== 100) { const fix = others.find(x => draft[x] + (100 - sum) >= 0); if (fix) draft[fix] += 100 - sum; }
}

// ---------- סיכום שנה ----------
function recapView() {
  const sc = S.screen;
  return `<div class="screen recap">${statusbar(true)}
    <div class="rhead" style="--bg:url('${IMG(REGIONS[S.region].img)}')"><span>השנה שלך</span><b class="num">גיל ${sc.age}</b><small>${S.year - 1} · ${esc(REGIONS[S.region].n)}</small></div>
    <div class="scroll">${sc.feed.map(f => `<div class="fi">${f.img ? `<img src="${IMG(f.img)}" alt="">` : ''}<div class="fb"><b>${f.e} ${esc(f.t)}</b><p>${esc(f.x).replace(/\n/g, '<br>')}</p>${f.d ? `<div class="dl">${chips(f.d)}</div>` : ''}</div></div>`).join('')}
      ${achToast()}
      <button class="cta" data-next="1">לשנה הבאה · גיל ${S.age} ←</button></div></div>`;
}

// ---------- קריירה ----------
const LOGO_C = ['#2b5ea7', '#e2703a', '#5c8f6e', '#8a4fb0', '#c4486b', '#2f8f9d', '#b08a2e'];
const logo = name => `<span class="logo" style="background:${LOGO_C[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % LOGO_C.length]}">${esc(name.replace(/^(קבוצת|עמותת|בית החולים|המרכז הרפואי)\s*/, '')[0] || '•')}</span>`;
function ladder() {
  const j = S.job;
  if (!j) return `<div class="ladder empty"><b>🪜 עוד אין סולם</b><small>כשתתחיל לעבוד, כאן יופיע המסלול לפסגה.</small></div>`.replace('תתחיל', G('תתחיל', 'תתחילי'));
  const cl = CLUSTERS[clusterOf(j)];
  const steps = j.sector === 'army' ? ARMY_RANKS[j.ladder || 'nco'] : ROLES[j.role].lv;
  const gl = t => t.split('|')[S.gender === 'f' ? 1 : 0];
  const needSkill = Math.min(100, 20 + (j.lvl + 1) * 15);
  const sk = Math.round(E.skill(S, j.d));
  return `<div class="ladder"><div class="lh"><b>🪜 הסולם שלך</b><small>${esc(cl.n)} · הפסגה: ${esc(cl.top)}</small></div>
    <ol>${steps.map((t, i) => `<li class="${i < j.lvl ? 'done' : i === j.lvl ? 'here' : ''}">${i === steps.length - 1 ? '🏆 ' : ''}${esc(gl(t))}${i === j.lvl ? ` <em>${G('אתה', 'את')} כאן</em>` : ''}</li>`).reverse().join('')}</ol>
    ${j.lvl < 5 ? `<div class="need"><span>מה צריך לשלב הבא</span>
      <div class="nb"><small>מיומנות</small><i><u style="width:${Math.min(100, sk / needSkill * 100)}%"></u></i><b class="num">${sk}/${needSkill}</b></div>
      <div class="nb"><small>מוניטין</small><i><u style="width:${Math.min(100, S.reputation)}%"></u></i><b class="num">${Math.round(S.reputation)}</b></div>
      <div class="nb"><small>ותק</small><i><u style="width:${Math.min(100, j.years / 3 * 100)}%"></u></i><b class="num">${j.years}/3</b></div>
      <small class="tipline">💡 יותר שעות עבודה ביומן = התקדמות מהירה יותר.</small></div>` : '<div class="need top">🏆 הגעת לפסגה</div>'}
  </div>`;
}
function negoChance(j, pct) { return Math.max(0.08, Math.min(0.95, 0.9 - pct / 35 * 0.75 + (E.skill(S, j.d) - 35) / 250 + S.reputation / 500)); }
function jobsView() {
  const sc = S.screen;
  const me = `<div class="profile"><img class="av" src="${IMG(S.img)}" alt=""><span><b>${esc(S.fullName)}</b><small>${S.job ? esc(E.jobTitle(S, S.job)) + ' · ' + esc(S.job.company) : esc(S.city)}</small></span></div>`;
  let body = '';
  if (sc && sc.kind === 'offers') {
    body = `${sc.prevText ? `<p class="sub">${esc(sc.prevText)}</p>` : ''}<h3>משרות בשבילך</h3>${sc.offers.map((j, i) => `<div class="job">${logo(j.company)}<span class="jt"><b>${esc(j.spec)}</b><small>${esc(j.company)} · ${esc(SECTORS[j.sector].n)}</small><small>${esc(E.levelTitle(S, j))} · ${DOMAINS[j.d].e} ${esc(DOMAINS[j.d].n)}</small></span>
      <span class="jr"><b class="num">${K(j.salary)}</b><button class="apply" data-i="${i}">לראיון</button></span></div>`).join('')}
      <button class="ghost" data-i="${sc.offers.length}">${G('לא מעוניין', 'לא מעוניינת')} כרגע</button>`;
  } else if (sc && sc.kind === 'negotiate') {
    const j = sc.offer;
    draft ||= { pct: 0 };
    const pct = draft.pct, p = negoChance(j, pct), sal = Math.round(j.salary * (1 + pct / 100) / 50) * 50;
    body = `<div class="hired">${logo(j.company)}<h2>הם רוצים ${G('אותך', 'אותך')}</h2><p><b>${esc(j.spec)}</b> · ${esc(j.company)}<br>${esc(E.levelTitle(S, j))} · ${esc(SECTORS[j.sector].n)}</p></div>
      <div class="nego"><div class="row2"><span>ההצעה שלהם</span><b class="num">${K(j.salary)}</b></div>
        <label for="nego">כמה לבקש מעבר? <b class="num">+${pct}%</b></label><input type="range" id="nego" min="0" max="30" step="1" value="${pct}">
        <div class="row2"><span>מה שתבקש/י</span><b class="num big">${K(sal)}</b></div>`.replace('תבקש/י', G('תבקש', 'תבקשי')) + `
        <div class="gauge"><i style="width:${Math.round(p * 100)}%"></i><span>סיכוי שיסכימו: <b class="num">${Math.round(p * 100)}%</b></span></div>
        <small class="sub">אם מבקשים יותר מדי, הם עלולים למשוך את ההצעה.</small></div>
      <button class="cta" data-nego="1" ${pct === 0 ? 'disabled' : ''}>לשלוח הצעה נגדית</button>
      <button class="ghost" data-nego="0">לחתום על ההצעה כמו שהיא</button>`;
  } else if (sc && sc.kind === 'outcome' && V.app === 'jobs') {
    const j = S.job;
    body = `<div class="hired">${j && sc.job ? `${logo(j.company)}<h2>${esc(sc.text)}</h2><p><b>${esc(j.spec)}</b><br>${esc(j.company)} · <span class="num">${K(j.salary)}</span> לחודש</p>` : `<span class="re">${sc.e || '✨'}</span><h2>${esc(sc.text)}</h2>`}</div><div class="dls">${deltas(sc.before)}</div>${memToast()}${achToast()}<button class="cta" data-next="1">המשך ←</button>`;
  } else {
    const cv = [...S.jobsHeld].reverse();
    body = ladder() + `<h3>ניסיון</h3>${S.job ? `<div class="job">${logo(S.job.company)}<span class="jt"><b>${esc(S.job.spec)}</b><small>${esc(S.job.company)} · מגיל ${S.job.startAge}</small></span><span class="jr"><b class="num">${K(S.job.salary)}</b></span></div>` : ''}
      ${cv.map(j => `<div class="job past">${logo(j.company)}<span class="jt"><b>${esc(j.title.split(' · ')[0])}</b><small>${esc(j.company)} · ${j.from}–${j.to}</small></span></div>`).join('') || (S.job ? '' : '<p class="empty">עוד אין ניסיון.</p>')}
      ${S.quals.length ? `<h3>השכלה</h3>${S.quals.map(q => `<div class="job past"><span class="logo edu">${QUALS[q].e}</span><span class="jt"><b>${esc(QUALS[q].s)}</b></span></div>`).join('')}` : ''}`;
  }
  return `<div class="screen jobs">${statusbar()}<div class="bar li"><button class="back" data-go="home">→</button><b class="ttl">קריירה</b></div><div class="scroll">${me}${body}</div></div>`;
}

// ---------- לימודים ----------
function studyView() {
  const sc = S.screen;
  let body;
  if (sc.kind === 'study') {
    body = `${sc.prevText ? `<p class="sub">${esc(sc.prevText)}</p>` : ''}<p class="sub">הסיכוי להתקבל לפי הבגרות והפסיכומטרי שלך. שכר הלימוד יוצא מהחשבון כל שנה.</p><div class="quals">${sc.options.map((q, i) => {
      const Q = QUALS[q], p = E.admitChance(S, q);
      return `<button class="qual" data-i="${i}"><span class="qe">${Q.e}</span><b>${esc(Q.s)}</b><small>${Q.years} ${Q.years === 1 ? 'שנה' : 'שנים'} · ${K(Q.cost)}/שנה</small>${p < 0.95 ? `<em class="pill ${p >= 0.65 ? 'good' : p >= 0.4 ? 'mid' : 'bad'}">${Math.round(p * 100)}%</em>` : '<em class="pill good">פתוח</em>'}</button>`;
    }).join('')}</div><button class="ghost" data-i="${sc.options.length}">לא עכשיו</button>`;
  } else body = `<div class="hired"><span class="re">${sc.e || '🎓'}</span><h2>${esc(sc.text)}</h2></div><div class="dls">${deltas(sc.before)}</div><button class="cta" data-next="1">המשך ←</button>`;
  return `<div class="screen study">${statusbar()}<div class="bar uni"><button class="back" data-go="home">→</button><b class="ttl">🎓 פורטל הקבלה</b></div><div class="scroll">${body}</div></div>`;
}

// ---------- בנק ומשכנתא ----------
function bankView() {
  const sc = S.screen;
  if (sc && sc.kind === 'mortgage') {
    draft ||= { down: 25, years: 25 };
    const m = E.mortgageCalc(S, sc.price, sc.help, draft);
    const rent = S.home === 'rent' ? 4400 * REGIONS[S.region].cost : S.home === 'shared' ? 2600 * REGIONS[S.region].cost : 0;
    return `<div class="screen bank">${statusbar(true)}<div class="bankhead"><button class="back light" data-go="home">→</button><small>דירה ב${esc(REGIONS[S.region].n)}</small><b class="num">${K(sc.price)}</b><span>בחשבון: <b class="num">${K(S.money)}</b></span></div>
      <div class="scroll">
        <div class="slider"><label for="mdown"><span>הון עצמי</span><b class="num">${m.downPct}% · ${K(m.down)}</b></label><input type="range" id="mdown" min="25" max="70" step="5" value="${m.downPct}"></div>
        <h3>תקופה</h3><div class="seg four">${[15, 20, 25, 30].map(y => `<button class="${m.years === y ? 'on' : ''}" data-years="${y}">${y} שנה</button>`).join('')}</div>
        ${row2('מזומן שצריך עכשיו', m.cash)}${sc.help ? row2('עזרה מההורים', sc.help) : ''}${row2('הלוואה', m.loan)}
        <div class="bigrow"><span>החזר חודשי</span><b class="num">${K(m.monthly)}</b>${rent ? `<small>במקום שכירות של כ-${K(rent)}</small>` : ''}</div>
        ${m.ok ? '' : '<p class="warnline">אין מספיק הון עצמי. נסה/י פחות הון עצמי, או חכה/י.</p>'.replace('נסה/י', G('נסה', 'נסי')).replace('חכה/י', G('חכה', 'חכי'))}
        <button class="cta" data-mort="0" ${m.ok ? '' : 'disabled'}>לחתום על המשכנתא</button>
        <button class="ghost" data-mort="1">לא עכשיו</button>
      </div></div>`;
  }
  if (sc && sc.kind === 'outcome' && V.app === 'bank') return `<div class="screen bank">${statusbar(true)}<div class="bankhead"><small>יתרה</small><b class="num">${K(S.money)}</b></div><div class="scroll"><div class="hired"><span class="re">${sc.e}</span><h2>${esc(sc.text)}</h2></div><div class="dls">${deltas(sc.before)}</div>${memToast()}${achToast()}<button class="cta" data-next="1">המשך ←</button></div></div>`;
  const b = S.lastBudget;
  const row = (n, v) => `<div class="brow"><span>${n}</span><b class="num ${v < 0 ? 'neg' : ''}">${v < 0 ? '−' : ''}${K(Math.abs(v))}</b></div>`;
  return `<div class="screen bank">${statusbar(true)}<div class="bankhead"><button class="back light" data-go="home">→</button><small>יתרה בחשבון</small><b class="num ${S.money < 0 ? 'neg' : ''}">${K(S.money)}</b><span>מסגרת אשראי <b class="num">${K(E.creditLimit(S))}</b> · שווי נקי <b class="num">${K(E.netWorth(S))}</b></span></div>
    <div class="scroll">${b ? `<h3>השנה שעברה</h3>${b.salary ? row('משכורת', b.salary) : ''}${b.side ? row(S.study ? 'עבודה בזמן לימודים' : 'עבודות מזדמנות', b.side) : ''}${b.partner ? row('הכנסה של בן/בת הזוג', b.partner) : ''}${b.other ? row('פנסיה והכנסות צד', b.other) : ''}${row('דיור', -b.housing)}${row('מחיה', -b.living)}${b.tuition ? row('שכר לימוד', -b.tuition) : ''}` : '<p class="empty">עוד אין תנועות.</p>'}
    ${S.property ? `<h3>נכסים</h3>${row('דירה', S.property)}${row('משכנתא', -S.mortgage)}${row('החזר חודשי', -S.mortgagePay)}` : ''}
    <h3>רמת חיים</h3><p class="sub">${E.LIFESTYLE[S.plan.life].n}. אפשר לשנות ביומן.</p></div></div>`;
}
const row2 = (n, v) => `<div class="brow"><span>${n}</span><b class="num">${K(v)}</b></div>`;

// ---------- גלריה, הישגים ----------
function galleryView() {
  const m = [...S.memories].reverse();
  return `<div class="screen gallery">${statusbar()}<div class="bar"><button class="back" data-go="home">→</button><b class="ttl">גלריה</b><small class="cnt">${m.length} רגעים</small></div>
    <div class="grid">${m.length ? m.map((x, i) => `<button class="ph" data-ph="${S.memories.length - 1 - i}">${x.img ? `<img src="${IMG(x.img)}" alt="">` : `<span class="pe">${x.e}</span>`}<small>${esc(x.text)}</small><em class="num">${x.age}</em></button>`).join('') : '<p class="empty">החיים רק מתחילים.</p>'}</div></div>`;
}
function trophiesView() {
  const L = lifeScore(S), D = S.dream && DREAMS[S.dream];
  const got = id => (S.ach || []).includes(id);
  const good = ACH.filter(a => !a.bad), bad = ACH.filter(a => a.bad && got(a.id));
  S.newAch = [];
  return `<div class="screen trophies">${statusbar()}<div class="bar"><button class="back" data-go="home">→</button><b class="ttl">הישגים</b></div><div class="scroll">
    <div class="score"><b class="num">${L.score}</b><span>ציון החיים עד עכשיו<small>${esc(L.grade)}</small></span></div>
    ${D ? `<div class="dreamcard"><span>${D.e}</span><div><b>${esc(dreamTitle(S, S.dream))}</b><small>${esc(D.goal)}</small><i><u style="width:${Math.round(Math.min(1, Math.max(0, D.p(S))) * 100)}%"></u></i></div></div>` : ''}
    <h3>הישגים · ${good.filter(a => got(a.id)).length}/${good.length}</h3>
    <div class="trs">${good.map(a => `<div class="tr ${got(a.id) ? 'on' : ''}"><span>${got(a.id) ? a.e : '🔒'}</span><small>${esc(achTitle(S, a))}</small></div>`).join('')}</div>
    ${bad.length ? `<h3>צלקות</h3><div class="trs">${bad.map(a => `<div class="tr scar"><span>${a.e}</span><small>${esc(achTitle(S, a))}</small></div>`).join('')}</div>` : ''}
  </div></div>`;
}

// ---------- שינויים ----------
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
function achToast() {
  const n = S.newAch || [];
  if (!n.length) return '';
  const html = n.map(id => { const a = ACH.find(x => x.id === id); return `<div class="ach ${a.bad ? 'bad' : ''}">${a.e} ${a.bad ? 'צלקת' : 'הישג חדש'}: <b>${esc(achTitle(S, a))}</b></div>`; }).join('');
  S.newAch = [];
  return html;
}

// ---------- סוף ----------
function renderEnd() {
  const L = E.lifeSummary(S), SC = lifeScore(S), D = S.dream && DREAMS[S.dream];
  const ppl = L.people.map(p => { const real = circle().find(x => x.name === p.name); return `<div class="pp">${av(real || p)}<b>${esc(p.name)}</b><small>${esc(p.note)}</small><i class="heart"><u style="width:${Math.round(p.close)}%"></u></i></div>`; }).join('');
  const photos = L.memories.map(m => `<div class="ph">${m.img ? `<img src="${IMG(m.img)}" alt="">` : `<span class="pe">${m.e}</span>`}<small>${esc(m.text)}</small><em class="num">${m.age}</em></div>`).join('');
  const cv = L.jobs.filter(j => j.company !== 'חברת אבטחה').map(j => esc(j.title.split(' · ')[0])).join(' ← ');
  const got = ACH.filter(a => (S.ach || []).includes(a.id));
  const why = { early: 'פרישה מוקדמת', health: 'פרישה מסיבות בריאות', health_end: 'הגוף אמר די', retire: 'פנסיה' }[S.endWhy] || '';
  const heroImg = S.endWhy === 'health_end' ? 'f_burnout' : SC.score >= 70 ? 's_top' : 'm_retire';
  app.innerHTML = `<div class="phone"><div class="screen album">
    <div class="hero"><img src="${IMG(heroImg)}" alt=""><div class="shade"></div><div class="hello"><span class="tiny">${esc(S.fullName)} · ${esc(S.city)} · ${why} בגיל ${S.age}</span><h1>${esc(L.headline)}</h1></div></div>
    <div class="scroll">
      <div class="score big"><b class="num">${SC.score}</b><span>ציון החיים<small>${esc(SC.grade)}</small></span></div>
      ${D ? `<div class="dreamcard ${SC.dreamDone ? 'won' : 'lost'}"><span>${D.e}</span><div><b>${SC.dreamDone ? 'החלום הוגשם' : 'החלום לא הוגשם'}</b><small>${esc(dreamTitle(S, S.dream))} · ${esc(D.goal)}</small></div><em>${SC.dreamDone ? '✓' : '✗'}</em></div>` : ''}
      ${got.length ? `<div class="trs">${got.map(a => `<div class="tr on ${a.bad ? 'scar' : ''}"><span>${a.e}</span><small>${esc(achTitle(S, a))}</small></div>`).join('')}</div>` : ''}
      ${ppl ? `<h3>מי לידך</h3><div class="ppl">${ppl}</div>` : '<p class="empty">אף אחד לא נשאר קרוב.</p>'}
      ${photos ? `<h3>האלבום</h3><div class="grid">${photos}</div>` : ''}
      <div class="tiles"><div><span>💰</span><b class="num">${K(L.nw)}</b><small>שווי נקי</small></div><div><span>😊</span><b class="num">${Math.round(S.happiness)}</b><small>אושר</small></div><div><span>❤️</span><b class="num">${Math.round(S.health)}</b><small>בריאות</small></div></div>
      ${cv ? `<p class="cvline">💼 ${cv}</p>` : ''}
      <button class="cta" id="again">לחיות חיים אחרים</button>
    </div></div></div>`;
  $('#again').onclick = () => { clearSave(); S = null; V = { app: 'home' }; renderStart(); };
}

// ---------- פעולות ----------
function openItem(i) {
  const it = S.inbox[i];
  if (!it) return;
  memBefore = S.memories.length; sel = null; draft = null;
  E.openItem(S, i);
  if (it.kind === 'plan') { V = { app: 'plan' }; save(); return render(); }
  if (it.kind === 'chat') {
    const v = E.storyView(S);
    V = { app: 'chat', key: v.who.key };
    if (it.logged) { save(); return render(); }
    it.logged = true;
    if (v.img) pushMsg(V.key, 'p', v.msg, { img: v.img }); else pushMsg(V.key, 't', v.msg);
    typing = true; render();
    setTimeout(() => { typing = false; save(); render(); }, 700);
    return;
  }
  V = { app: it.id === 'dating' ? 'dating' : 'sheet' };
  save(); render();
}
function routeAfter() {
  const k = S.screen && S.screen.kind;
  if (k === 'offers' || k === 'negotiate') V = { app: 'jobs' };
  else if (k === 'study') V = { app: 'study' };
  else if (k === 'mortgage') V = { app: 'bank' };
  else if (!k) V = { app: 'home' };
}
function act(i) {
  const sc = S.screen;
  if (!sc) return;
  memBefore = S.memories.length;
  if (V.app === 'chat' && sc.kind === 'story') {
    const c = E.storyView(S).choices[i];
    if (!c || c.off) return;
    pushMsg(V.key, 'm', `${c.e || ''} ${c.t}`.trim());
    E.choose(S, i);
    if (S.screen && S.screen.kind === 'outcome') {
      typing = true; render();
      setTimeout(() => { typing = false; const o = S.screen; pushMsg(V.key, 'n', o.text || '👍', { d: deltas(o.before) + achToast() }); save(); render(); }, 650);
      return;
    }
    routeAfter(); save(); return render();
  }
  draft = null; sel = null;
  E.choose(S, i);
  if (S.ended) { save(); return render(); }
  routeAfter(); save(); render();
}
function next() {
  const wasRecap = S.screen && S.screen.kind === 'recap';
  E.choose(S, 0);
  V = { app: 'home' }; sel = null; draft = null;
  if (wasRecap) V = { app: 'home' };
  save(); render();
}

function render() {
  if (!S) return renderStart();
  if (S.ended || (S.screen && S.screen.kind === 'end')) { save(); return renderEnd(); }
  const sc = S.screen;
  let html;
  if (sc && sc.kind === 'recap') html = recapView();
  else if (sc && sc.kind === 'plan') html = planView();
  else if (sc && (sc.kind === 'offers' || sc.kind === 'negotiate')) html = jobsView();
  else if (sc && sc.kind === 'study') html = studyView();
  else if (sc && sc.kind === 'mortgage') html = bankView();
  else if (sc && (sc.kind === 'story' || sc.kind === 'outcome')) {
    html = V.app === 'chat' ? chatView() : V.app === 'dating' ? datingView() : V.app === 'jobs' ? jobsView() : V.app === 'study' ? studyView() : V.app === 'bank' ? bankView() : sheetView();
  } else {
    switch (V.app) {
      case 'chat': html = chatView(); break;
      case 'chats': html = chatsList(); break;
      case 'work': html = jobsView(); break;
      case 'plan': html = planView(); break;
      case 'bank': html = bankView(); break;
      case 'gallery': html = galleryView(); break;
      case 'trophies': html = trophiesView(); break;
      default: html = home();
    }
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
  app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openItem(+b.dataset.open));
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => act(+b.dataset.i));
  app.querySelectorAll('[data-next]').forEach(b => b.onclick = next);
  app.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => {
    const i = +b.dataset.sel;
    const v = E.storyView(S);
    if (v.grid) return act(i);
    sel = sel === i ? null : i; render();
  });
  const dec = $('#decide'); if (dec) dec.onclick = () => { if (sel != null) act(sel); };
  const ey = $('#endyear'); if (ey) ey.onclick = () => { if (E.forksLeft(S)) { ey.classList.add('shake'); setTimeout(() => ey.classList.remove('shake'), 400); return; } E.endTurn(S); V = { app: 'home' }; save(); render(); };
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    // חזרה מהחלטה פתוחה: ההחלטה נשארת בתיבה
    if (S.screen && ['story', 'plan'].includes(S.screen.kind)) S.screen = null;
    sel = null; draft = null; V = { app: b.dataset.go }; save(); render();
  });
  app.querySelectorAll('[data-app]').forEach(b => b.onclick = () => { draft = null; V = { app: b.dataset.app }; save(); render(); });
  app.querySelectorAll('[data-chat]').forEach(b => b.onclick = () => { V = { app: 'chat', key: b.dataset.chat, readonly: true }; render(); });
  app.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { lightbox = +b.dataset.ph; render(); });
  const lb = $('#lb'); if (lb) lb.onclick = () => { lightbox = null; render(); };
  // יומן
  app.querySelectorAll('[data-plan]').forEach(r => r.oninput = () => { setPlanValue(r.dataset.plan, r.value); render(); const el = $(`#pl-${r.dataset.plan}`); if (el) el.focus(); });
  app.querySelectorAll('[data-life]').forEach(b => b.onclick = () => { draft.life = +b.dataset.life; render(); });
  const sp = $('#saveplan'); if (sp) sp.onclick = () => { E.setPlan(S, draft); draft = null; if (S.screen && S.screen.kind === 'plan') S.screen = null; V = { app: 'home' }; save(); render(); };
  // משא ומתן
  const ng = $('#nego'); if (ng) ng.oninput = () => { draft.pct = +ng.value; render(); $('#nego').focus(); };
  app.querySelectorAll('[data-nego]').forEach(b => b.onclick = () => { const pct = draft ? draft.pct : 0; memBefore = S.memories.length; E.choose(S, +b.dataset.nego, pct); draft = null; V = { app: 'jobs' }; save(); render(); });
  // משכנתא
  const md = $('#mdown'); if (md) md.oninput = () => { draft.down = +md.value; render(); $('#mdown').focus(); };
  app.querySelectorAll('[data-years]').forEach(b => b.onclick = () => { draft.years = +b.dataset.years; render(); });
  app.querySelectorAll('[data-mort]').forEach(b => b.onclick = () => { memBefore = S.memories.length; E.choose(S, +b.dataset.mort, draft); draft = null; V = { app: 'bank' }; save(); render(); });
}

window.claude?.hot?.snapshot?.(() => ({ S, V }));
const boot = data => { if (data && data.S) { S = data.S; V = data.V || { app: 'home' }; } render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

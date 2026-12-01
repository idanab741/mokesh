import * as E from './engine.js';
import { countCareers, DOMAINS, QUALS, SECTORS } from './careers.js';
import { CITIES } from './events.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const SAVE = 'maslul-save-v3';
let S = null;

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = n => E.kshekel(n);
const G = (a, b) => (S && S.gender === 'f' ? b : a);

function save() { try { if (S) localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
function load() { try { const t = localStorage.getItem(SAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }

// ---------- פתיחה: שם, מגדר, עיר ----------
function renderStart() {
  const saved = load();
  const cities = Object.keys(CITIES).sort((a, b) => a.localeCompare(b, 'he'));
  app.className = 'start';
  app.innerHTML = `
  <div class="hero">
    <div class="logo" aria-hidden="true">🧭</div>
    <h1>מסלול</h1>
    <p class="tag"><b class="num">${countCareers().toLocaleString('he-IL')}</b> קריירות. חיים אחד.</p>
  </div>
  <form id="create" autocomplete="off">
    <input id="name" maxlength="30" placeholder="שם מלא" aria-label="שם מלא">
    <div class="seg" role="radiogroup" aria-label="מגדר">
      <label><input type="radio" name="gender" value="m" checked><span>זכר</span></label>
      <label><input type="radio" name="gender" value="f"><span>נקבה</span></label>
    </div>
    <select id="city" aria-label="מקום מגורים">
      <option value="" disabled selected>מקום מגורים</option>
      ${cities.map(c => `<option>${c}</option>`).join('')}
    </select>
    <button class="go" type="submit">יאללה</button>
  </form>
  ${saved && !saved.ended ? `<button class="resume" id="resume">להמשיך עם ${esc(saved.name)} · גיל ${saved.age}</button>` : ''}`;
  const r = $('#resume'); if (r) r.onclick = () => { S = saved; render(); };
  $('#create').onsubmit = ev => {
    ev.preventDefault();
    const city = $('#city').value;
    if (!city) { $('#city').classList.add('shake'); setTimeout(() => $('#city').classList.remove('shake'), 400); return; }
    S = E.createCharacter({ name: $('#name').value, gender: app.querySelector('input[name=gender]:checked').value, city });
    save(); render();
  };
}

// ---------- אנשים ----------
const ROLE = { mom: 'אמא', dad: 'אבא', sib: S2 => (S2.people.sib.g === 'f' ? 'אחות' : 'אח'), friend: 'חבר מהצבא', partner: 'זוגיות', boss: 'בוס', coworker: 'מהעבודה', pet: 'כלבה', ex: 'אקס' };
function circle() {
  const out = [];
  const P = S.people || {};
  for (const r of ['partner', 'mom', 'dad', 'sib', 'friend', 'pet']) { const p = P[r]; if (p && p.alive !== false) out.push({ r, name: p.name, close: p.close, g: p.g }); }
  (S.children || []).forEach((k, i) => out.push({ r: 'kid', i, name: k.name, close: k.close, g: k.g }));
  return out;
}
const ring = c => (c >= 65 ? 'warm' : c >= 35 ? 'mid' : 'cold');
const roleName = p => p.r === 'kid' ? (p.g === 'f' ? 'בת' : 'בן') : p.r === 'friend' ? (p.g === 'f' ? 'חברה מהצבא' : 'חבר מהצבא') : typeof ROLE[p.r] === 'function' ? ROLE[p.r](S) : ROLE[p.r] || '';
function face(p, big) {
  const init = p.r === 'pet' ? '🐶' : p.r === 'mom' ? '👩' : p.r === 'dad' ? '👨' : p.name[0];
  return `<span class="face ${ring(p.close)} ${big ? 'big' : ''}" title="${esc(p.name)}"><b>${esc(init)}</b></span>`;
}

// ---------- לוח עליון ----------
const STATS = [['health', '❤️', 'בריאות'], ['happiness', '😊', 'אושר'], ['stress', '🔥', 'לחץ'], ['network', '🤝', 'קשרים']];
function top() {
  const j = S.job;
  const now = j ? `${DOMAINS[j.d].e} ${esc(j.spec)} · ${esc(E.levelTitle(S, j))}`
    : S.study ? `${QUALS[S.study.q].e} ${esc(QUALS[S.study.q].s)}` : !S.track ? G('🪖 בשירות', '🪖 בשירות') : G('🔎 מחפש עבודה', '🔎 מחפשת עבודה');
  const life = ((S.age - 20) / (E.END_AGE - 20)) * 100;
  return `<header class="top">
    <div class="life" style="--p:${life}%"></div>
    <div class="row">
      <button class="me" id="drawer" aria-label="היומן שלי"><span class="av">${esc(S.name[0] || '?')}</span><span><b>${esc(S.name)}</b><small>${esc(S.city)}</small></span></button>
      <div class="age"><b class="num">${S.age}</b><small>גיל</small></div>
      <div class="cash ${S.money < 0 ? 'neg' : ''}"><b class="num">${K(S.money)}</b><small>בחשבון</small></div>
    </div>
    <div class="stats">${STATS.map(([k, i, n]) => {
      const v = Math.round(S[k]), bad = k === 'stress' ? v > 65 : v < (k === 'network' ? 12 : 35);
      return `<div class="st ${bad ? 'bad' : ''}" title="${n} ${v}"><span>${i}</span><i><u style="width:${v}%"></u></i></div>`; }).join('')}</div>
    <div class="now">${now}</div>
    ${circle().length ? `<button class="circle" id="drawer2" aria-label="האנשים שלי">${circle().map(p => `<span class="pf">${face(p)}<small>${esc(p.name)}</small></span>`).join('')}</button>` : ''}
  </header>`;
}

// ---------- כרטיסים ----------
function chanceTag(p) {
  const pc = Math.round(p * 100);
  return `<em class="pill ${pc >= 65 ? 'good' : pc >= 40 ? 'mid' : 'bad'}">🎲 ${pc}%</em>`;
}
function card() {
  const sc = S.screen;
  if (sc.kind === 'story') {
    const v = E.storyView(S);
    return `<article class="card t-${v.tone} ${v.moment ? 'moment' : ''}">
      ${v.moment ? '<span class="kicker">רגע</span>' : ''}
      <div class="emo">${v.e}${v.who ? `<span class="whob">${face({ r: v.who.role, name: v.who.name, close: v.who.close })}</span>` : ''}</div>
      <h2>${esc(v.title)}</h2>
      ${v.text ? `<p>${esc(v.text)}</p>` : ''}
      <div class="ch ${v.grid ? 'grid' : ''}">${v.choices.map((c, i) => `
        <button data-i="${i}" ${c.off ? 'disabled' : ''}><span class="ce">${c.e || '•'}</span><span class="ct">${esc(c.t)}</span>
          ${c.off ? `<em class="pill">${esc(c.need)}</em>` : c.p != null ? chanceTag(c.p) : c.cost ? `<em class="pill">${K(c.cost)}</em>` : ''}</button>`).join('')}</div>
    </article>`;
  }
  if (sc.kind === 'offers') {
    return `<article class="card t-career">
      <div class="emo">📨</div>
      <h2>${sc.offers.length ? 'הצעות עבודה' : 'אין הצעות'}</h2>
      <div class="offers">${sc.offers.map((j, i) => `
        <button class="offer" data-i="${i}">
          <span class="oe">${DOMAINS[j.d].e}</span>
          <b>${esc(j.spec)}</b>
          <small>${esc(E.levelTitle(S, j))}</small>
          <small>${esc(j.company)}</small>
          <span class="sal num">${K(j.salary)}<small>/חודש</small></span>
        </button>`).join('')}</div>
      <button class="skip" data-i="${sc.offers.length}">לא, תודה</button>
    </article>`;
  }
  if (sc.kind === 'study') {
    return `<article class="card t-study">
      <div class="emo">🎓</div>
      <h2>מה ללמוד?</h2>
      <div class="studies">${sc.options.map((q, i) => {
        const Q = QUALS[q], p = E.admitChance(S, q);
        return `<button class="sq" data-i="${i}"><span class="oe">${Q.e}</span><b>${esc(Q.s)}</b><small>${Q.years} ${Q.years === 1 ? 'שנה' : 'שנים'}</small>${p < 0.95 ? chanceTag(p) : ''}</button>`;
      }).join('')}</div>
      <button class="skip" data-i="${sc.options.length}">לא עכשיו</button>
    </article>`;
  }
  if (sc.kind === 'outcome') {
    const j = S.job;
    return `<article class="card out">
      <div class="emo pop">${sc.e || '✨'}</div>
      ${sc.text ? `<h2>${esc(sc.text)}</h2>` : ''}
      ${sc.job && j ? `<div class="jobpill">${DOMAINS[j.d].e} <b>${esc(j.spec)}</b><small>${esc(j.company)} · <span class="num">${K(j.salary)}</span></small></div>` : ''}
      <div class="deltas">${deltas(sc.before)}</div>
      <button class="go" data-i="0">${sc.year ? `גיל ${S.age + 1} ←` : 'המשך ←'}</button>
    </article>`;
  }
  return '';
}

function deltas(b) {
  if (!b) return '';
  const now = { money: E.netWorth(S), health: S.health, happiness: S.happiness, stress: S.stress, network: S.network, reputation: S.reputation };
  const icon = { money: '💰', health: '❤️', happiness: '😊', stress: '🔥', network: '🤝', reputation: '⭐' };
  return Object.keys(icon).map(k => {
    const d = now[k] - b[k];
    if (Math.abs(d) < (k === 'money' ? 1000 : 1)) return '';
    const good = k === 'stress' ? d < 0 : d > 0;
    const v = k === 'money' ? K(Math.abs(d)) : Math.round(Math.abs(d));
    return `<span class="d ${good ? 'good' : 'bad'}">${icon[k]} <b class="num">${d > 0 ? '+' : '−'}${v}</b></span>`;
  }).join('') + peopleDeltas(b.ppl);
}
function peopleDeltas(before) {
  if (!before) return '';
  const now = {};
  for (const [r, p] of Object.entries(S.people || {})) if (p && p.alive !== false && r !== 'fallen') now[r] = p;
  (S.children || []).forEach((k, i) => { now['kid' + i] = k; });
  let out = '';
  for (const [r, p] of Object.entries(now)) {
    if (!before[r]) { if (r.startsWith('kid') || r === 'partner' || r === 'pet' || r === 'friend') out += `<span class="d new">✨ ${esc(p.name)}</span>`; continue; }
    const d = Math.round(p.close - before[r].close);
    if (Math.abs(d) >= 2 && r !== 'boss' && r !== 'coworker' || Math.abs(d) >= 5) out += `<span class="d ${d > 0 ? 'good' : 'bad'}">${esc(p.name)} <b class="num">${d > 0 ? '❤️+' + d : '💔' + d}</b></span>`;
  }
  for (const r of Object.keys(before)) if (!now[r] && (r === 'partner' || r === 'friend' || r === 'dad' || r === 'mom')) out += `<span class="d bad">${esc(before[r].name)} 🕊️</span>`;
  return out;
}

// ---------- מגירה: היומן ----------
function drawer() {
  const log = [...S.log].reverse().map(l => `<li><b class="num">${l.age}</b><span>${esc(l.text)}</span></li>`).join('');
  const quals = S.quals.map(q => `<span class="chip">${QUALS[q].e} ${esc(QUALS[q].s)}</span>`).join('');
  return `<div class="sheet" id="sheet" hidden><div class="panel" role="dialog" aria-label="היומן">
    <button class="x" id="close" aria-label="סגירה">✕</button>
    <h2>${esc(S.fullName)}</h2>
    <p class="sub">שווי נקי <b class="num">${K(E.netWorth(S))}</b> · ⭐ <span class="num">${Math.round(S.reputation)}</span></p>
    <h3>האנשים שלך</h3>
    <ul class="ppl">${circle().map(p => `<li>${face(p, true)}<span><b>${esc(p.name)}</b><small>${esc(roleName(p))}${p.r === 'kid' ? ' · ' + E.kidAge(S, S.children[p.i]) : ''}</small></span><i class="heart"><u style="width:${Math.round(p.close)}%"></u></i></li>`).join('')}</ul>
    ${(S.memories || []).length ? `<h3>רגעים</h3><ol class="log mem">${[...S.memories].reverse().map(m => `<li><b class="num">${m.age}</b><span>${m.e} ${esc(m.text)}</span></li>`).join('')}</ol>` : ''}
    ${quals ? `<h3>תעודות</h3><div class="chips">${quals}</div>` : ''}
    <h3>עבודה</h3>
    <ol class="log">${log}</ol>
    <button class="skip" id="restart">משחק חדש</button>
  </div></div>`;
}

// ---------- סוף ----------
function renderEnd() {
  const L = E.lifeSummary(S);
  app.className = 'end';
  const cv = L.jobs.filter(j => j.company !== 'חברת אבטחה').map(j => esc(j.title.split(' · ')[0])).join(' ← ');
  const ppl = L.people.map(p => `<li><span class="pe">${p.e}</span><span><b>${esc(p.name)}</b><small>${esc(p.note)}</small></span><i class="heart"><u style="width:${Math.round(p.close)}%"></u></i></li>`).join('');
  const mems = L.memories.map(m => `<li><b class="num">${m.age}</b><span>${m.e} ${esc(m.text)}</span></li>`).join('');
  app.innerHTML = `<article class="card out">
    <div class="emo pop">${S.endWhy === 'early' ? '🏖️' : S.endWhy === 'health' ? '🌅' : '🏁'}</div>
    <h2>${esc(L.headline)}</h2>
    <p>${esc(S.fullName)} · ${esc(S.city)} · גיל ${S.age}</p>
    ${ppl ? `<h3>מי לידך</h3><ul class="ppl">${ppl}</ul>` : '<p class="lonely">אף אחד לא נשאר קרוב.</p>'}
    ${mems ? `<h3>מה {תזכור|תזכרי}</h3><ol class="log mem">${mems}</ol>`.replace('{תזכור|תזכרי}', S.gender === 'f' ? 'תזכרי' : 'תזכור') : ''}
    <div class="tiles">
      <div><span>💰</span><b class="num">${K(L.nw)}</b><small>שווי נקי</small></div>
      <div><span>😊</span><b class="num">${Math.round(S.happiness)}</b><small>אושר</small></div>
      <div><span>❤️</span><b class="num">${Math.round(S.health)}</b><small>בריאות</small></div>
    </div>
    ${cv ? `<p class="cvline">💼 ${cv}</p>` : ''}
    <button class="go" id="again">לחיות חיים אחרים</button>
  </article>`;
  $('#again').onclick = () => { clearSave(); S = null; renderStart(); };
}

// ---------- רינדור ----------
function render() {
  if (!S) return renderStart();
  if (S.screen.kind === 'end') { save(); return renderEnd(); }
  app.className = 'game';
  app.innerHTML = top() + card() + drawer();
  app.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => {
    E.choose(S, +b.dataset.i);
    save(); render(); window.scrollTo({ top: 0 });
  }));
  const sheet = $('#sheet');
  $('#drawer').onclick = () => { sheet.hidden = false; };
  const d2 = $('#drawer2'); if (d2) d2.onclick = () => { sheet.hidden = false; };
  $('#close').onclick = () => { sheet.hidden = true; };
  sheet.onclick = e => { if (e.target === sheet) sheet.hidden = true; };
  const rs = $('#restart');
  rs.onclick = () => {
    if (rs.dataset.armed) { clearSave(); S = null; renderStart(); return; }
    rs.dataset.armed = '1'; rs.textContent = 'בטוח? לחיצה נוספת מוחקת';
  };
}

window.claude?.hot?.snapshot?.(() => ({ S }));
const boot = data => { if (data && data.S) S = data.S; render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

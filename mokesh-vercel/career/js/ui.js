import * as E from './engine.js';
import { countCareers, DOMAINS, QUALS, SECTORS, ROLES } from './careers.js';
import { ARMY_TRACKS, REGIONS, FAMILIES, BAGRUT } from './events.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const SAVE = 'maslul-save-v1';
let S = null;

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => E.shekel(n);

function save() { try { if (S) localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
function load() { try { const t = localStorage.getItem(SAVE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }

// ---------- מסך פתיחה ----------
function renderStart() {
  const saved = load();
  const total = countCareers().toLocaleString('he-IL');
  const tracks = Object.entries(ARMY_TRACKS).map(([k, t], i) =>
    `<label class="track"><input type="radio" name="army" value="${k}" ${i === 0 ? 'checked' : ''}><span>${esc(t.n)}</span></label>`).join('');
  const opts = (obj, key = 'n') => Object.entries(obj).map(([k, v]) => `<option value="${k}">${esc(v[key])}</option>`).join('');
  app.innerHTML = `
  <section class="intro">
    <p class="eyebrow">משחק קריירה · מהשחרור ועד הפנסיה</p>
    <h1>מסלול</h1>
    <p class="lede">כל שנה, החלטה. כל החלטה פותחת דלתות וסוגרת אחרות. במאגר <b class="num">${total}</b> קריירות אפשריות, ולאן שתגיעו תלוי רק בבחירות שלכם.</p>
    ${saved && !saved.ended ? `<div class="resume"><div><b>${esc(saved.name)}</b>, גיל ${saved.age}${saved.job ? ' · ' + esc(E.jobTitle(saved, saved.job)) : ''}</div><button class="btn primary" id="resume">להמשיך את המשחק</button></div>` : ''}
  </section>
  <form id="create" class="card create" autocomplete="off">
    <h2>הדמות שלך</h2>
    <div class="grid2">
      <div class="field"><label for="name">שם</label><input id="name" maxlength="20" placeholder="למשל: נועה"></div>
      <div class="field"><span class="lbl">פנייה</span>
        <div class="seg" role="radiogroup"><label><input type="radio" name="gender" value="m" checked><span>זכר</span></label><label><input type="radio" name="gender" value="f"><span>נקבה</span></label></div></div>
      <div class="field"><label for="region">גדלת ב…</label><select id="region">${opts(REGIONS)}</select></div>
      <div class="field"><label for="family">רקע משפחתי</label><select id="family">${Object.entries(FAMILIES).map(([k, v]) => `<option value="${k}" ${k === 'mid' ? 'selected' : ''}>${esc(v.n)}</option>`).join('')}</select></div>
      <div class="field"><label for="bagrut">תעודת בגרות</label><select id="bagrut">${BAGRUT.map((b, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${esc(b.n)}</option>`).join('')}</select></div>
      <div class="field"><span class="lbl">פיקוד</span><label class="check"><input type="checkbox" id="officer"> <span>יצאתי לקורס קצינים</span></label></div>
    </div>
    <fieldset class="tracks"><legend>השירות שלך</legend>${tracks}</fieldset>
    <button class="btn primary big" type="submit">לקבל את דף השחרור</button>
  </form>`;
  const syncOfficer = () => {
    const a = app.querySelector('input[name=army]:checked').value, o = $('#officer');
    o.disabled = a === 'national' || a === 'pilot';
    if (a === 'national') o.checked = false; if (a === 'pilot') o.checked = true;
  };
  app.querySelectorAll('input[name=army]').forEach(r => r.addEventListener('change', syncOfficer));
  const r = $('#resume'); if (r) r.onclick = () => { S = saved; render(); };
  $('#create').onsubmit = ev => {
    ev.preventDefault();
    const gender = app.querySelector('input[name=gender]:checked').value;
    S = E.createCharacter({
      name: $('#name').value.trim() || (gender === 'f' ? 'נועה' : 'איתי'), gender,
      region: $('#region').value, family: $('#family').value, bagrut: +$('#bagrut').value,
      army: app.querySelector('input[name=army]:checked').value, officer: $('#officer').checked,
    });
    save(); render(); window.scrollTo(0, 0);
  };
}

// ---------- לוח מצב ----------
function meter(label, v, invert) {
  const lvl = invert ? (v > 70 ? 'bad' : v > 50 ? 'warn' : 'ok') : (v < 30 ? 'bad' : v < 50 ? 'warn' : 'ok');
  return `<div class="meter ${lvl}"><div class="mlabel"><span>${label}</span><b class="num">${Math.round(v)}</b></div><div class="bar"><i style="width:${Math.round(v)}%"></i></div></div>`;
}
function hud() {
  const j = S.job;
  const status = j ? `${esc(E.jobTitle(S, j))}<small>${esc(j.company)} · ${esc(SECTORS[j.sector].n)} · ${fmt(j.salary)} ברוטו</small>`
    : S.study ? `${S.gender === 'f' ? 'סטודנטית' : 'סטודנט'}: ${esc(QUALS[S.study.q].n)}<small>עוד ${S.study.left} ${S.study.left === 1 ? 'שנה' : 'שנים'}</small>`
    : `${S.gender === 'f' ? 'לא עובדת' : 'לא עובד'} כרגע<small>${esc(REGIONS[S.region].n)}</small>`;
  const fam = [S.married ? (S.gender === 'f' ? 'נשואה' : 'נשוי') : S.partner ? 'בזוגיות' : (S.gender === 'f' ? 'רווקה' : 'רווק'), S.kids ? `${S.kids} ${S.kids === 1 ? 'ילד' : 'ילדים'}` : '', S.home === 'own' ? 'בעלי דירה' : S.home === 'parents' ? 'אצל ההורים' : S.home === 'shared' ? 'דירת שותפים' : 'בשכירות'].filter(Boolean).join(' · ');
  return `<header class="hud">
    <div class="who"><div class="name">${esc(S.name)} <span class="age">גיל <b class="num">${S.age}</b> · ${S.year}</span></div><div class="status">${status}</div><div class="fam">${fam}</div></div>
    <div class="money"><div><span>בחשבון</span><b class="num ${S.money < 0 ? 'neg' : ''}">${fmt(S.money)}</b></div><div><span>שווי נקי</span><b class="num">${fmt(E.netWorth(S))}</b></div></div>
    <div class="meters">${meter('בריאות', S.health)}${meter('אושר', S.happiness)}${meter('לחץ', S.stress, true)}${meter('קשרים', S.network)}${meter('מוניטין', S.reputation)}</div>
  </header>`;
}

const TONE = { career: 'קריירה', life: 'חיים', study: 'לימודים', crisis: 'משבר' };

function deltas(before) {
  if (!before) return '';
  const now = { money: E.netWorth(S), health: S.health, happiness: S.happiness, network: S.network, reputation: S.reputation, stress: S.stress };
  const names = { money: 'שווי', health: 'בריאות', happiness: 'אושר', network: 'קשרים', reputation: 'מוניטין', stress: 'לחץ' };
  return Object.keys(names).map(k => {
    const d = now[k] - before[k];
    if (Math.abs(d) < (k === 'money' ? 500 : 1)) return '';
    const good = k === 'stress' ? d < 0 : d > 0;
    const val = k === 'money' ? (d > 0 ? '+' : '−') + fmt(Math.abs(d)).replace('-', '') : (d > 0 ? '+' : '−') + Math.round(Math.abs(d));
    return `<span class="chip ${good ? 'good' : 'bad'}">${names[k]} <b class="num">${val}</b></span>`;
  }).join('');
}

function offerCard(j, i) {
  const D = DOMAINS[j.d];
  return `<button class="offer" data-i="${i}">
    <span class="o-dom">${esc(D.n)}</span>
    <span class="o-title">${esc(j.spec)}</span>
    <span class="o-meta">${esc(E.levelTitle(S, j))} · ${esc(ROLES[j.role].n.split('|')[S.gender === 'f' ? 1 : 0])}</span>
    <span class="o-co">${esc(j.company)} · ${esc(SECTORS[j.sector].n)}</span>
    <span class="o-sal"><b class="num">${fmt(j.salary)}</b> ברוטו לחודש</span>
  </button>`;
}

function main() {
  const sc = S.screen;
  if (sc.kind === 'story') {
    const v = E.storyView(S);
    return `<article class="card event tone-${v.tone}">
      <span class="tag">${TONE[v.tone] || ''}</span>
      <h2>${esc(v.title)}</h2>
      <p>${esc(v.text)}</p>
      <div class="choices">${v.choices.map((c, i) => `<button class="choice" data-i="${i}" ${c.off ? 'disabled' : ''}><span>${esc(c.t)}</span>${c.hint ? `<small>${esc(c.hint)}</small>` : ''}</button>`).join('')}</div>
    </article>`;
  }
  if (sc.kind === 'offers') {
    return `<article class="card event tone-career">
      <span class="tag">הצעות עבודה</span>
      ${sc.prevText ? `<p class="prev">${esc(sc.prevText)}</p>` : ''}
      <h2>${esc(sc.intro || 'ההצעות שהגיעו')}</h2>
      ${sc.offers.length ? `<div class="offers">${sc.offers.map(offerCard).join('')}</div>` : '<p>אף הצעה לא הגיעה הפעם.</p>'}
      <div class="choices"><button class="choice ghost" data-i="${sc.offers.length}"><span>לוותר על כולן</span></button></div>
    </article>`;
  }
  if (sc.kind === 'study') {
    const rows = sc.options.map((q, i) => {
      const Q = QUALS[q], p = E.admitChance(S, q);
      const ch = p >= 0.95 ? 'קבלה פתוחה' : p >= 0.75 ? 'סיכוי גבוה' : p >= 0.45 ? 'סיכוי סביר' : p >= 0.2 ? 'סיכוי נמוך' : 'סיכוי קלוש';
      const cls = p >= 0.75 ? 'good' : p >= 0.45 ? 'mid' : 'bad';
      return `<button class="study" data-i="${i}"><span class="s-n">${esc(Q.n)}</span><span class="s-m num">${Q.years} ${Q.years === 1 ? 'שנה' : 'שנים'} · ${fmt(Q.cost)} לשנה</span><span class="chip ${cls}">${ch}</span></button>`;
    }).join('');
    return `<article class="card event tone-study">
      <span class="tag">לימודים${sc.evening ? ' בערבים' : ''}</span>
      ${sc.prevText ? `<p class="prev">${esc(sc.prevText)}</p>` : ''}
      <h2>${esc(sc.intro || 'מה ללמוד?')}</h2>
      <div class="studies">${rows}</div>
      <div class="choices"><button class="choice ghost" data-i="${sc.options.length}"><span>לא עכשיו</span></button></div>
    </article>`;
  }
  if (sc.kind === 'outcome') {
    return `<article class="card event outcome">
      <p class="big-text">${esc(sc.text)}</p>
      <div class="chips">${deltas(sc.before)}</div>
      <div class="choices"><button class="btn primary" data-i="0">${sc.year ? `לשנה הבאה · גיל ${S.age + 1}` : 'המשך'}</button></div>
    </article>`;
  }
  return '';
}

function sidePanels() {
  const log = [...S.log].reverse().slice(0, 40).map(l => `<li><span class="num">${l.age}</span><p>${esc(l.text)}</p></li>`).join('');
  const quals = S.quals.map(q => `<li>${esc(QUALS[q].n)}</li>`).join('') || '<li class="muted">עדיין אין</li>';
  const skills = Object.entries(S.skills).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([d, v]) => `<li><span>${esc(DOMAINS[d].n)}</span><span class="sk"><i style="width:${Math.round(v)}%"></i></span></li>`).join('') || '<li class="muted">עדיין אין</li>';
  return `<div class="panels">
    <details class="card panel" open><summary>יומן חיים</summary><ol class="log">${log}</ol></details>
    <details class="card panel"><summary>השכלה ומיומנויות</summary><h3>תעודות</h3><ul class="plain">${quals}</ul><h3>מיומנויות</h3><ul class="skills">${skills}</ul></details>
  </div>`;
}

function renderEnd() {
  const L = E.lifeSummary(S);
  const why = S.endWhy === 'early' ? 'פרישה מוקדמת' : S.endWhy === 'health' ? 'פרישה מסיבות בריאות' : 'פרישה לפנסיה';
  const cv = [...L.jobs].reverse().map(j => `<li><span class="num">${j.from}–${j.to}</span><div><b>${esc(j.title)}</b><small>${esc(j.company)} · ${esc(DOMAINS[j.d].n)}</small></div></li>`).join('') || '<li class="muted">אין משרות</li>';
  app.innerHTML = `<section class="card end">
    <p class="eyebrow">${why} · גיל ${S.age}</p>
    <h1>${esc(L.headline)}</h1>
    <div class="endstats">
      <div><span>שווי נקי</span><b class="num">${fmt(L.nw)}</b></div>
      <div><span>שיא הקריירה</span><b>${S.peak ? esc(S.peak.title) : '—'}</b><small>${S.peak ? esc(S.peak.company) + ' · ' + fmt(S.peak.salary) : ''}</small></div>
      <div><span>משרות</span><b class="num">${L.jobs.length}</b><small>ב-${L.domainsSeen.length} תחומים</small></div>
      <div><span>אושר</span><b class="num">${Math.round(S.happiness)}</b><small>בריאות ${Math.round(S.health)}</small></div>
    </div>
    <h2>קורות חיים</h2>
    <ol class="cv">${cv}</ol>
    <div class="choices"><button class="btn primary big" id="again">לחיות חיים אחרים</button></div>
  </section>${sidePanels()}`;
  $('#again').onclick = () => { clearSave(); S = null; renderStart(); window.scrollTo(0, 0); };
}

function render() {
  if (!S) return renderStart();
  if (S.screen.kind === 'end') { save(); return renderEnd(); }
  app.innerHTML = hud() + main() + sidePanels() +
    `<p class="foot"><button class="link" id="restart">להתחיל מחדש</button></p>`;
  app.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => {
    E.choose(S, +b.dataset.i);
    save(); render();
    const ev = app.querySelector('.event, .end');
    if (ev && ev.getBoundingClientRect().top < 0) ev.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }));
  const rs = $('#restart');
  rs.onclick = () => {
    if (rs.dataset.armed) { clearSave(); S = null; renderStart(); return; }
    rs.dataset.armed = '1'; rs.textContent = 'בטוח? לחיצה נוספת מוחקת את המשחק';
  };
}

// עדכונים חיים בתצוגת ארטיפקט: לשמור את מצב המשחק
window.claude?.hot?.snapshot?.(() => ({ S }));
const boot = data => { if (data && data.S) S = data.S; render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

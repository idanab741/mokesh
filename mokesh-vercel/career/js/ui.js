// מסלול — החיים בתוך הטלפון.
// אפליקציות: וואטסאפ, טלפון, אינסטגרם, GPS, אנשי קשר, גלריה, בנק, קריירה, טיסות, יומן, העדפות, הישגים.
import * as E from './engine.js';
import * as SO from './social.js';
import * as AP from './apps.js';
import { SVG, EMO } from './icons.js';
import * as LD from './ladders.js';
import { CAST } from './pros.js';
import { refreshFaces } from './faces.js';
import { insignia, INSIGNIA_DEFS } from './insignia.js';
import { countCareers, DOMAINS, QUALS, SECTORS, ROLES, ARMY_RANKS, CLUSTERS, clusterOf, clusterImg, HOBBIES } from './careers.js';
import { REGIONS } from './events.js';
import { DREAMS, ACH, achTitle, lifeScore, dreamTitle } from './goals.js';
import { corpsBadge, unitBadge, unitOf, corpsOf } from './emblems.js';
import { unitName } from './army.js';
import * as FX from './sfx.js';
import * as RP from './replies.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const SAVE = 'maslul-save-v12';
// העמוד מתפרסם גם בלי תגית html שלנו, אז מוודאים כיוון מימין לשמאל
document.documentElement.dir = 'rtl'; document.documentElement.lang = 'he';
let S = null;
let V = { app: 'home' };
let typing = false, lightbox = null, sel = null, draft = null, toast = '';

// ---------- אייקונים: מחליפים אימוג'ים בגרפיקה של המשחק ----------
const EMO_N = {}; for (const [k, v] of Object.entries(EMO)) EMO_N[k.replace(/\uFE0F/g, '')] = v;
const reEsc = c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMO_RE = new RegExp('(' + Object.keys(EMO_N).sort((a, b) => b.length - a.length).map(k => [...k].map(ch => reEsc(ch) + '\uFE0F?').join('')).join('|') + ')', 'gu');
const icon = e => { const v = EMO_N[e.replace(/\uFE0F/g, '')]; return v ? `<i class="ix ix-${v[1]}" aria-hidden="true"><svg viewBox="0 0 24 24">${SVG[v[0]]}</svg></i>` : e; };
// רק בטקסט, לא בתוך תגיות, ולא בתוך הודעות של אנשים (מסומנות raw)
function iconize(html) {
  return html.split(/(<!--raw-->[\s\S]*?<!--\/raw-->)/).map(part => part.startsWith('<!--raw-->') ? part : part.split(/(<[^>]*>)/).map(t => (t.startsWith('<') ? t : t.replace(EMO_RE, icon))).join('')).join('');
}
const raw = t => `<!--raw-->${t}<!--/raw-->`;
const esc = t => noEmo(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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
  return `<span class="av ${cls}">${esc(p.icon || (p.name || '?')[0])}</span>`;
}
function personByKey(key) {
  if (!key) return null;
  if (key.startsWith('grp_')) { const g = E.GROUPS[key.slice(4)]; return g ? { name: g.n, group: true, icon: '👥', gid: key.slice(4) } : null; }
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
const BANK_IDS = ['debt', 'recession', 'recovery', 'buy_home', 'loan_repay', 'inheritance', 'business_year', 'business_crash', 'bankruptcy', 'flip'];
const REL = { mom: 'אמא', dad: 'אבא', sib: p => (p.g === 'f' ? 'אחות' : 'אח'), friend: p => (p.g === 'f' ? 'חברה מהצבא' : 'חבר מהצבא'), buddy: 'מהצוות בצבא', partner: p => (S.married ? (p.g === 'f' ? 'אשתי' : 'בעלי') : (p.g === 'f' ? 'בת זוג' : 'בן זוג')), boss: p => (p.g === 'f' ? 'המנהלת' : 'המנהל'), coworker: 'מהעבודה', ex: p => (p.g === 'f' ? 'האקסית' : 'האקס'), pet: 'הכלבה', oldfriend: p => (p.g === 'f' ? 'חברה מפעם' : 'חבר מפעם'), fling: '🤫', oldfling: 'מפעם', first: p => (p.g === 'f' ? 'האהבה הראשונה' : 'האהבה הראשונה'), oldcoworker: 'עבדנו ביחד', oldboss: p => (p.g === 'f' ? 'המנהלת הקודמת' : 'המנהל הקודם'), homie: p => (p.g === 'f' ? 'חברה מהשכונה' : 'חבר מהשכונה'), kidfriend: 'חבר מהילדות', neighbor: p => (p.g === 'f' ? 'השכנה' : 'השכן'), cpa: 'זוג חברים', cpb: 'זוג חברים' };
const relOf = (p, key) => key && key.startsWith('kid') ? (p.g === 'f' ? 'הבת שלי' : 'הבן שלי') : (typeof REL[p.role] === 'function' ? REL[p.role](p) : REL[p.role] || '');
const regionName = loc => (!loc ? '' : String(loc).startsWith('abroad') ? '✈️ ' + String(loc).split(':')[1] : REGIONS[loc] ? REGIONS[loc].n : '');

function itemInfo(it) {
  if (it.kind === 'plan') return { icon: '⚙️', from: 'העדפות', text: 'הגיע הזמן לחלק את השבוע מחדש', app: 'prefs' };
  const e = E.storyById(it.id);
  const v = E.viewOf(S, e, it.data);
  // הודעה בצ'אט: הטקסט הוא ההודעה עצמה, ואם אין, השורה הראשונה שנאמרה בשיחה (בקבוצה: עם שם הכותב)
  if (it.kind === 'chat') { const first = (v.lines || []).find(l => l[0] === 'them'); return { who: v.who && !v.who.group ? v.who : { name: v.who.name, group: true, gid: v.group }, from: v.who.name, text: v.msg || (first ? first[1] : ''), app: 'whatsapp', chat: true }; }
  if (it.kind === 'call') return { who: v.caller.img ? v.caller : { name: v.caller.name, icon: v.caller.icon }, from: (it.missed ? '📵 שיחה שלא נענתה · ' : '📞 ') + v.caller.name, text: it.missed ? 'כדאי לחזור' : 'שיחה נכנסת', app: 'phone', call: true };
  if (it.kind === 'insta') return { icon: '📸', from: 'Instagram', text: v.title, app: 'insta' };
  if (v.id === 'dating') return { icon: '💘', from: 'טינגל', text: 'יש לך התאמות חדשות', app: 'match' };
  if (BANK_IDS.includes(v.id)) return { icon: '🏦', from: 'הבנק שלי', text: v.title, app: 'bank' };
  return { icon: v.e, from: v.tone === 'career' ? 'קריירה' : v.tone === 'crisis' ? 'דחוף' : 'החיים', text: v.title, crisis: v.tone === 'crisis' };
}

// ---------- פתיחה ----------
// ---------- פתיחה: מסך פוסטר, ואז שלוש שאלות נקיות ----------
let onb = { step: -1, name: '', gender: '', region: 'center' };
const REG_IMG = { center: 'feed/bauhaus', sharon: 'feed/picnic', jlm: 'feed/jerusalem', haifa: 'feed/haifa', north: 'feed/kinneret', south: 'feed/ramon' };
function renderStart() {
  const saved = load();
  const canResume = saved && saved.S && !saved.S.ended;
  const go = st => { onb.step = st; renderStart(); };
  if (onb.step < 0) {
    // פתיחה לפי הסקיצה שאושרה: חוף בשקיעה, לוגו למעלה, הדמות בחמישה גילים, וכפתור לבן
    app.innerHTML = iconize(`<div class="phone"><div class="screen splash sp2">
      <div class="sp2-bg"></div><div class="sp2-sh"></div>
      <div class="sp2-logo"><b>מסלול</b><small>חיים שלמים, בחירה אחת בכל פעם</small></div>
      <div class="sp2-body">
        <div class="sp2-faces">${[18, 30, 48, 66, 78].map((a, i) => `<figure class="${i === 2 ? 'mid' : ''}"><img src="${IMG('hero/f_' + a)}" alt=""><figcaption>${a}</figcaption></figure>`).join('')}</div>
        <h1>מהשחרור ועד הפנסיה.<br>החיים שלך, ההחלטות שלך.</h1>
        <p>עבודה, אהבה, כסף, חברים ומשפחה. כל בחירה משנה את הדרך</p>
        <button class="sp2-go" id="spgo">להתחיל חיים חדשים</button>
        ${canResume ? `<button class="sp2-res" id="resume">להמשיך עם ${esc(saved.S.name)} · גיל ${saved.S.age}</button>` : ''}
      </div></div></div>`);
    $('#spgo').onclick = () => go(0);
    const r = $('#resume'); if (r) r.onclick = () => { S = saved.S; V = saved.V || { app: 'home' }; render(); };
    return;
  }
  // ארבעה צעדים: שם, מגדר, הדמות, ואזור
  const f = onb.gender === 'f', first = onb.name.trim().split(/\s+/)[0] || '';
  let body = '', foot = '';
  if (onb.step === 0) {
    body = `<div class="ob-q"><small>לפני הכול</small><h2>איך קוראים לך?</h2><input id="name" class="ob-in" maxlength="30" placeholder="שם פרטי ושם משפחה" aria-label="שם מלא" value="${esc(onb.name)}" autocomplete="off" enterkeyhint="done"><small class="ob-h">שם מלא</small></div>`;
    foot = `<button class="ob-go" id="qnext" ${onb.name.trim().length >= 2 ? '' : 'disabled'}>להמשיך</button>`;
  } else if (onb.step === 1) {
    body = `<div class="ob-q"><small>נעים מאוד, ${esc(onb.name.trim())}</small><h2>ואיך לפנות ${onb.gender === 'm' ? 'אליך' : onb.gender === 'f' ? 'אלייך' : 'אליך או אלייך'}?</h2></div>
      <div class="ob-gen">${[['f', 'נקבה'], ['m', 'זכר']].map(([k, n]) => `<button class="${onb.gender === k ? 'on' : ''}" data-gen="${k}"><img src="${IMG('hero/' + k + '_18')}" alt=""><b>${n}</b><i></i></button>`).join('')}</div>`;
    foot = `<button class="ob-go" id="qnext" ${onb.gender ? '' : 'disabled'}>להמשיך</button>`;
  } else if (onb.step === 2) {
    body = `<div class="ob-me"><img src="${IMG('hero/' + (onb.gender || 'm') + '_18')}" alt=""><small>${f ? 'זאת את' : 'זה אתה'}</small><h2>${esc(onb.name.trim())}</h2><p>${onb.gender === 'f' ? 20 : 21} · יום השחרור</p><div class="ob-ch"><span>${f ? 'מתבגרת' : 'מתבגר'} איתך</span><span>מיום השחרור ועד הסוף</span></div></div>`;
    foot = `<button class="ob-go" id="qnext">${f ? 'זאת אני' : 'זה אני'}</button>`;
  } else {
    const keys = Object.keys(REGIONS);
    body = `<div class="ob-q"><h2>איפה ${f ? 'גדלת' : 'גדלת'}, ${esc(first)}?</h2><small class="ob-s">העיר משנה הכול: מחירים, עבודות, אנשים וקצב חיים</small></div>
      <div class="ob-reg">${keys.map(k => { const X = REGIONS[k]; return `<button class="${onb.region === k ? 'on' : ''}" data-reg="${k}" style="--bg:url('${IMG(REG_IMG[k] || 'r_' + k)}')"><b>${esc(X.n)}</b><small>${esc(regionChips(X).map(c => c.replace(/^\S+\s/, '')).slice(0, 2).join(' · '))}</small></button>`; }).join('')}</div>`;
    foot = `<button class="ob-go" id="qgo">להתחיל את החיים</button>`;
  }
  app.innerHTML = iconize(`<div class="phone"><div class="screen home2 ob">
    <div class="ob-top"><button class="ap-bk" id="qback" aria-label="חזרה">${CHEV}</button><div class="ob-bars">${[0, 1, 2, 3].map(i => `<i class="${i <= onb.step ? 'on' : ''}"></i>`).join('')}</div></div>
    <div class="ob-body">${body}</div><div class="ob-foot">${foot}</div></div></div>`);
  $('#qback').onclick = () => go(onb.step - 1);
  const nm = $('#name');
  if (nm) {
    nm.oninput = () => { onb.name = nm.value; $('#qnext').disabled = onb.name.trim().length < 2; };
    nm.onkeydown = ev => { if (ev.key === 'Enter' && onb.name.trim().length >= 2) go(1); };
    if (!matchMedia('(pointer:coarse)').matches) nm.focus();
  }
  const nx = $('#qnext'); if (nx) nx.onclick = () => go(onb.step + 1);
  app.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => { onb.gender = b.dataset.gen; renderStart(); });
  app.querySelectorAll('[data-reg]').forEach(b => b.onclick = () => { onb.region = b.dataset.reg; renderStart(); });
  const qg = $('#qgo'); if (qg) qg.onclick = () => {
    S = E.createCharacter({ name: onb.name.trim(), gender: onb.gender || 'm', region: onb.region });
    onb = { step: -1, name: '', gender: '', region: 'center' };
    V = { app: 'home' }; save(); render();
  };
}
// איורי האיים לכל אזור (מה שעוד לא הגיע מוצג בינתיים באיור הישן)
const ISL = { center: 'isl_center', sharon: 'isl_sharon', jlm: 'isl_jlm', haifa: 'isl_haifa', north: 'isl_north', south: 'isl_south' };
function regionChips(R) {
  const c = [];
  c.push(R.sal >= 1.05 ? '💼 הרבה עבודה' : R.sal <= 0.88 ? '💼 פחות עבודה' : '💼 עבודה סבירה');
  c.push(R.cost >= 1.2 ? '🏠 יקר' : R.cost <= 0.85 ? '🏠 זול' : '🏠 מחירים בינוניים');
  if (R.dating >= 1.2) c.push('💘 קל להכיר'); else if (R.dating <= 0.7) c.push('💘 פחות היכרויות');
  if (R.nature >= 3) c.push('🌿 טבע ושקט');
  if (R.alarm >= 1.3) c.push('🚨 אזעקות');
  return c;
}

function statusbar(dark) {
  const bars = Math.max(1, Math.round(S.network / 25)), bat = Math.round(S.health);
  return `<div class="status ${dark ? 'dark' : ''}"><span class="num">${S.year}</span><span class="notch"></span>
    <span class="right"><i class="sig">${[1, 2, 3, 4].map(n => `<u class="${n <= bars ? 'on' : ''}"></u>`).join('')}</i><i class="bat ${bat < 35 ? 'low' : ''}"><u style="width:${bat}%"></u></i><b class="num">${bat}%</b></span></div>`;
}
const BAR_IC = { wa: 'wa', ph: 'phone', ig: 'ig', gp: 'maps', fl: 'fly', lt: 'luck', mt: 'meet', cal: 'cal', li: 'job', uni: 'job', match: 'match' };
const bar = (title, cls = '', back = 'home', extra = '') => `<div class="ap-nav"><button class="ap-bk" data-go="${back}" aria-label="חזרה">${CHEV}</button>${BAR_IC[cls] ? `<img class="jb-ic" src="img/ui/ic_${BAR_IC[cls]}.webp" alt="">` : ''}<h1>${String(title).replace(/^[^\p{L}@]+/u, '').replace(/\s*[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?$/u, '')}</h1>${extra ? `<span class="ap-ex">${extra}</span>` : ''}</div>`;

// ---------- בית ----------
function warnings() {
  const w = [], lim = E.creditLimit(S);
  if (S.money < -lim * 0.6) w.push(['💸', S.money < -lim ? 'חרגת מהמסגרת' : 'קרוב לקצה המסגרת']);
  if (S.stress > 75) w.push(['🔥', 'סכנת קריסה']);
  if (S.health < 35) w.push(['❤️', 'הבריאות בסכנה']);
  if (S.people.partner && S.people.partner.close < 35) w.push(['💔', 'הזוגיות בסכנה']);
  if (S.tags.includes('depressed')) w.push(['🌧️', 'תקופה קשה · ער"ן 1201']);
  return w;
}
const APPS = [['whatsapp', '💬', 'וואטסאפ'], ['phone', '📞', 'טלפון'], ['insta', '📸', 'Instagram'], ['gps', '🗺️', 'GPS'], ['contacts', '👥', 'אנשי קשר'], ['gallery', '🖼️', 'גלריה'],
  ['bank', '🏦', 'בנק'], ['work', '💼', 'קריירה'], ['flights', '✈️', 'טיסות'], ['calendar', '🗓️', 'יומן'], ['prefs', '⚙️', 'העדפות'], ['trophies', '🏅', 'הישגים']];
// מסך הבית החדש (page_home.html): ציר גילים, הדמות, איך מרגישים, האנשים, הודעות, בנק, בקרוב, ושורת אפליקציות.
const ICO = (n, c1, c2, cls = 'hg') => `<span class="${cls}" style="background:linear-gradient(150deg,${c1},${c2})"><svg viewBox="0 0 24 24">${SVG[n] || SVG.sparkles}</svg></span>`;
const RING = (cx, r, sw, v, c, op = 1) => { const C = 2 * Math.PI * r; return `<g opacity="${op}"><circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${c}" stroke-opacity=".14" stroke-width="${sw}"/><circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - Math.max(0, Math.min(100, v)) / 100)).toFixed(1)}" transform="rotate(-90 ${cx} ${cx})"/></g>`; };
const DLT = d => d == null || Math.round(d) === 0 ? '' : `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(Math.round(d))}</em>`;
const HOMEIMG = { parents: 'life/home_holiday', shared: 'life/home_shared_kitchen', rent: 'life/home_tlv_apartment', own: 'life/home_bought_keys' };
const DOCK = [['whatsapp', 'wa', 'צ׳אטים'], ['contacts', 'ppl', 'אנשי קשר'], ['apps', 'apps', 'אפליקציות'], ['prefs', 'set', 'הגדרות']];
// ---------- התראות: מה הטלפון מראה עכשיו ----------
const NIC = { insta: 'ig', news: 'news', match: 'match', lotto: 'luck', bank: 'bank', work: 'job', flights: 'fly' };
function notifList() {
  const N = (S.notifs || []).filter(n => !n.read && n.age >= S.age - 1).slice(-6).reverse();
  // טינגל: רק מה שבאמת מחכה. התאמות שעוד לא יצאת איתן, או פרופילים חדשים שעוד לא ראית
  if (S.track && S.age >= 18 && !S.people.partner) {
    const D = S.mdeck || null, wait = D ? D.matches.filter(m => !m.done) : [], left = D ? D.list.length - D.i : 8;
    if (wait.length) N.push({ id: 'match_w' + wait.length + '_' + S.age, app: 'match', t: 'טינגל', img: wait[0].img, x: wait.length === 1 ? `${wait[0].name} מחכה ${G('שתכתוב', 'שתכתבי')}. עוד לא קבעתם דייט` : `${wait.map(m => m.name).slice(0, 2).join(' ו')} מחכים ${G('שתכתוב', 'שתכתבי')}`, live: true });
    else N.push({ id: 'match_n' + S.age, app: 'match', t: 'טינגל', x: `${Math.max(left, 3)} פרופילים חדשים באזור שלך`, live: true });
  }
  if (S.track && !(S.acts && S.acts.bets) && AP.gambleLeft(S)) N.push({ id: 'lotto_' + S.age, app: 'lotto', t: 'לוטו', x: `ההגרלה הערב ב-21:45, ${AP.LOTTO_JACKPOT / 1e6} מיליון ₪. עוד לא מילאת טופס`, live: true });
  // הטופס נשלח וההגרלה עוד לא נצפתה: התראה שפותחת את ההגרלה בשידור חי
  if (S.lastLotto && S.lastLotto.age === S.age && !S.lastLotto.seen && S.lastLotto.tix) { const nt = S.lastLotto.tix.length; N.push({ id: 'lres_' + S.age + '_' + S.lastLotto.id, app: 'lotto', t: 'תוצאות הלוטו', x: `ההגרלה של הערב הסתיימה. ${nt === 1 ? 'הטופס שלך' : nt + ' הטפסים שלך'} כבר נבדק${nt === 1 ? '' : 'ו'}. לצפות בהגרלה`, lres: true }); }
  // בנק: המשכורת נכנסה, או שהחשבון במינוס. פעם בשנה, עד שפותחים
  const bid = 'bank_' + S.age;
  if (S.track && !(S.nRead || []).includes(bid) && (S.money < 0 || S.job)) N.push({ id: bid, app: 'bank', t: 'בנק', x: S.money < 0 ? `החשבון במינוס ${nis(S.money)}. כדאי לבדוק את ההוצאות` : `המשכורת נכנסה: ${nis(E.netOf(S.job.salary))} נטו`, live: true });
  return N.filter(nAllowed);
}
function openNotif(id) {
  const n = notifList().find(x => x.id === id);
  if (!n) return;
  const st = (S.notifs || []).find(x => x.id === id);
  if (st) st.read = true;
  else if (n.app === 'bank') { (S.nRead ||= []).push(id); if (S.nRead.length > 30) S.nRead = S.nRead.slice(-30); }
  if (n.app === 'lotto' && n.lres) V = { app: 'lotto', lv: 'draw', lstep: 0 };
  else if (n.story != null && (S.stories || [])[n.story]) V = { app: 'igstory', s: n.story, p: 0 };
  else V = { app: n.app };
  (S.pushSeen ||= []).push(id);
  save(); render();
}
// פוש: התראה אחת חדשה שקופצת מלמעלה, כמו באייפון
function pushBanner() {
  if (S.screen || !S.track) return '';
  const seen = new Set(S.pushSeen || []);
  // הודעות מאנשים: רק כשההתראות על הודעות פועלות
  const chats = cfg().nMsg ? (S.inbox || []).map((it, i) => ({ it, i })).filter(x => ['chat', 'call'].includes(x.it.kind)) : [];
  for (const { it, i } of chats) {
    const k = 'in_' + it.id + '_' + S.age;
    if (seen.has(k)) continue;
    (S.pushSeen ||= []).push(k);
    const info = itemInfo(it), hide = hideTxt(info.who && info.who.key);
    pushFx = it.kind;
    return `<button class="push" data-open="${i}"><img class="pi" src="img/ui/ic_${it.kind === 'call' ? 'phone' : 'wa'}.webp" alt=""><span class="t"><span class="h"><b>${esc(info.from || '')}</b><time>עכשיו</time></span><p>${hide ? (it.kind === 'call' ? 'שיחה נכנסת' : 'הודעה חדשה') : info.chat ? raw(esc(info.text)) : esc(info.text)}</p></span></button>`;
  }
  const n = notifList().find(x => !seen.has(x.id));
  if (!n) return '';
  (S.pushSeen ||= []).push(n.id);
  if (S.pushSeen.length > 200) S.pushSeen = S.pushSeen.slice(-200);
  pushFx = n.app;
  return `<button class="push" data-notif="${n.id}"><img class="pi" src="img/ui/ic_${NIC[n.app] || 'apps'}.webp" alt=""><span class="t"><span class="h"><b>${esc(n.t)}</b><time>עכשיו</time></span><p>${cfg().hidePrev ? 'התראה חדשה' : esc(n.x)}</p></span></button>`;
}

// ---------- ערימת התראות בבית (לפי הסקיצה המאושרת: כרטיס עליון צבעוני, "עוד N" שנפתח, ושעות) ----------
const STK = { msgs: false, upd: false };
const clockAt = k => { const m = ((S.age * 37 + k * 53) % 60 + 60) % 60, h = Math.max(7, 21 - k * 2); return `${h}:${String(m).padStart(2, '0')}`; };
// תווית קצרה לצ'יפ (נשלחת התשובה המלאה): עד 14 תווים, או המשפט הראשון
const chipT = t => { t = noEmo(String(t || '')).trim(); if (t.length <= 14) return t; const m = t.match(/^[^.,!?]{2,15}[.!?]?/); return m && m[0].length <= 15 ? m[0].replace(/[,.]$/, '') : null; };
// תשובות מהירות להודעה בצ'אט: התשובות הקצרות מתוך השיחה עצמה
function quickReplies(it, i) {
  const sv = S.screen; let out = [];
  S.screen = { kind: 'story', id: it.id, data: it.data };
  try { const v = E.storyView(S); out = v.choices.map((c, k) => ({ c, k, t: chipT(c.say || c.t) })).filter(({ c, t }) => !c.off && t && !c.chance).slice(0, 2).map(({ k, t }) => ({ attr: `data-qr="${i}:${k}"`, t })); } catch (e) { out = []; }
  S.screen = sv; return out;
}
function stackBlock(key, title, cards, word, app, allTxt) {
  if (!cards.length) return '';
  const open = STK[key], top = cards[0], rest = cards.slice(1);
  const card = (c, k, isTop) => `<div class="n ${isTop ? 'top' : 'sm'} ${c.cls || ''}" role="button" ${c.attr}>
      <span class="ai">${c.av}${c.badge ? `<img class="bdg" src="img/ui/ic_${c.badge}.webp" alt="">` : ''}</span>
      <span class="t"><span class="h"><b>${esc(c.name)}</b><time>${isTop ? (c.when || 'עכשיו') : (c.when || clockAt(k))}</time></span><p>${c.text}</p>
      ${isTop && c.qr.length ? `<span class="qr">${c.qr.map(q => `<button class="q" ${q.attr}>${esc(q.t)}</button>`).join('')}<button class="q hrt" aria-label="לפתוח"><svg viewBox="0 0 24 24">${SVG.heart}</svg></button></span>` : ''}</span>
      <span class="chev"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></span>${!isTop ? '<i class="un">1</i>' : ''}</div>`;
  const head = `<div class="h-st"><h3>${title}</h3>${open ? `<a class="cnt all" data-app="${app}"><i class="num">${cards.length}</i>${allTxt}</a>` : `<span class="cnt"><i class="num">${cards.length}</i>${cards.length === 1 ? word[0] : word[1]}</span>`}</div>`;
  const avs = rest.slice(0, 2).map(c => `<span class="mav">${c.av}</span>`).join('');
  const more = rest.length ? (open
    ? `${rest.slice(0, 6).map((c, k) => card(c, k + 1, false)).join('')}<button class="stk-tg up" data-stk="${key}"><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>להסתיר</button>`
    : `<button class="stk-more" data-stk="${key}"><span class="avs">${avs}</span>עוד ${rest.length} ${key === 'msgs' ? (rest.length === 1 ? 'הודעה' : 'הודעות') : (rest.length === 1 ? 'עדכון' : 'עדכונים')}<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>`) : '';
  return `${head}<div class="stk ${open ? 'open' : ''} stk-${key}">${card(top, 0, true)}${more}</div>`;
}
function home() {
  if (AP.lottoStale(S)) { AP.lottoResolve(S); save(); }
  const R = REGIONS[S.region], ys = S.yearStart || {};
  const SOCIAL = ['chat', 'call', 'insta'];
  const items = (S.inbox || []).map((it, i) => ({ it, i, info: itemInfo(it) })).filter(x => SOCIAL.includes(x.it.kind));
  if (items.length + (S.pings || []).length < 3 && S.pingTop !== S.age) { S.pingTop = S.age; E.topUpPings(S, 3 - items.length - (S.pings || []).length); save(); }
  const pings = S.pings || [];
  const chatsN = items.filter(x => x.it.kind === 'chat').length + pings.length;
  const f = S.gender === 'f', P = S.people;
  // 1. ציר גילים ודמות
  const pr = S.track ? E.yearProgress(S) : null, left = pr ? pr.total - pr.done : 0;
  const ages = Array.from({ length: 7 }, (_, i) => S.age - 3 + i);
  const strip = `<div class="h-wk"><b>גיל ${S.age} · ${S.year}</b><span>${pr ? (left ? `עוד ${left} ${left === 1 ? 'דבר' : 'דברים'} עד סוף השנה` : 'השנה נגמרת') : ''}</span></div>
    <div class="h-strip">${ages.map(a => `<span class="${a === S.age ? 'on' : a < S.age ? 'past' : ''}"><small>גיל</small><b class="num">${a}</b></span>`).join('')}</div>`;
  const j = S.job, part = P.partner;
  const chips = [
    j ? ['work', IMG(clusterImg(j)), `${esc(E.levelTitle(S, j))} ב<b>${esc(j.company)}</b>`] : S.study ? ['work', IMG('life/uni_campus'), `${G('לומד', 'לומדת')} <b>${esc(QUALS[S.study.q].s || QUALS[S.study.q].n)}</b>`] : S.track ? ['work', IMG('life/job_apply'), `${G('מחפש', 'מחפשת')} <b>עבודה</b>`] : null,
    S.abroad ? null : ['gps', IMG(HOMEIMG[S.home] || 'life/home_tlv_apartment'), `${S.home === 'parents' ? `${G('גר', 'גרה')} <b>אצל ההורים</b>` : `${G('גר', 'גרה')} ב<b>${esc(R.n)}</b>`}`],
    part ? ['contacts', IMG(part.img), `${S.married ? G('נשוי ל', 'נשואה ל') : 'בזוגיות עם '}<b>${esc(part.name)}</b>`] : null,
  ].filter(Boolean);
  const goals = (S.goals || []).map(id => E.GOALS.find(x => x.id === id)).filter(Boolean);
  const me = `<div class="h-me"><img class="h-av" src="${IMG(S.img)}" alt=""><b>${esc(S.fullName)}, <span class="num">${S.age}</span></b>
    <div class="h-ch">${chips.map(([k, im, t]) => `<button data-app="${k}"><img src="${im}" alt=""><span>${t}</span></button>`).join('')}</div>
    ${goals.length ? `<div class="h-goals">${goals.map(Gl => `<span>${ICO('target', '#a59dff', '#5b4bff', 'hgs')}${esc(Gl.t)}</span>`).join('')}</div>` : ''}</div>`;
  // 2. איך מרגישים
  const sat = E.satisfaction(S), warn = warnings();
  const FEEL = [['שמחה', S.happiness, '#9b5cff', ys.happiness], ['שקט נפשי', 100 - S.stress, '#12a58a', ys.stress != null ? 100 - ys.stress : null], ['בריאות', S.health, '#2f7bff', ys.health], ['קשרים', S.network, '#f5a623', ys.network]];
  const feel = `<div class="h-st"><h3>איך ${G('אתה מרגיש', 'את מרגישה')}</h3><a>השנה</a></div>
    <div class="h-w h-feel"><div class="h-hap"><div><small>סיפוק מהחיים</small><b class="num">${sat}<span>/100</span></b></div>${warn.length ? `<em class="dn">${esc(warn[0][1])}</em>` : ''}</div>
      <div class="h-fb"><svg viewBox="0 0 124 124">${FEEL.map((x, i) => RING(62, 57 - i * 11, 8.5, x[1], x[2])).join('')}</svg>
      <div class="h-lg">${FEEL.map(x => `<div class="r"><i style="background:${x[2]}"></i><span>${x[0]}</span><b class="num">${Math.round(x[1])}</b>${x[3] != null ? DLT(x[1] - x[3]) : '<em></em>'}</div>`).join('')}</div></div></div>`;
  // 3. האנשים
  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const grp = keys => keys.map(k => P[k]).filter(p => p && p.alive !== false);
  const famP = [...grp(['mom', 'dad', 'sib']), ...(S.children || [])], frP = grp(['friend', 'homie', 'buddy', 'oldfriend']);
  const dOf = keys => { const d = keys.filter(k => P[k] && ys.ppl && ys.ppl[k]).map(k => P[k].close - ys.ppl[k].close); return d.length ? avg(d) : null; };
  const PPL = [
    ['אהבה', part ? part.close : 0, '#ff3d71', '#ff8fb0', 'heart', part ? dOf(['partner']) : null, part ? `${part.name} · ${S.age - (part.since ?? S.age) <= 0 ? 'מהשנה' : (S.age - part.since) + ' שנים'}` : 'עוד לבד', part ? 'contacts' : 'match'],
    ['משפחה', avg(famP.map(p => p.close)) ?? 0, '#ff6a3d', '#ffae8a', 'house', dOf(['mom', 'dad', 'sib']), S.kids ? `${S.kids === 1 ? 'ילד אחד' : S.kids + ' ילדים'}` : famP.length ? 'ההורים והאחים' : 'אין משפחה קרובה', 'contacts'],
    ['חברים', avg(frP.map(p => p.close)) ?? 0, '#3fb950', '#8fe39b', 'users', dOf(['friend', 'homie', 'buddy']), frP.length ? frP.slice(0, 2).map(p => p.name).join(', ') : 'צריך חברים חדשים', 'meet'],
  ];
  const ppl = `<div class="h-st"><h3>האנשים בחיים ${G('שלך', 'שלך')}</h3><a>השנה</a></div>
    <div class="h-w h-ppl">${PPL.map(x => `<button class="pp" data-app="${x[7]}"><span class="pr"><svg viewBox="0 0 96 96">${RING(48, 44, 6, x[1], x[2])}</svg><span class="in" style="background:linear-gradient(150deg,${x[3]},${x[2]})"><svg viewBox="0 0 24 24">${SVG[x[4]]}</svg></span></span><b><span class="num">${Math.round(x[1])}</span>${DLT(x[5])}</b><span class="nm">${x[0]}</span><small>${esc(x[6])}</small></button>`).join('')}</div>`;
  // 4. הודעות
  const MS = [...pings.map((p, i) => { const who = personByKey(p.key) || { name: '?' }; return { attr: `data-ping="${i}"`, who, name: who.name, text: raw(esc(p.x)), qr: (p.r || []).map((r, k) => ({ attr: `data-pr="${i}:${k}"`, t: chipT(r) })).filter(q => q.t).slice(0, 2), key: p.key }; }),
    ...items.map(({ i, it, info }) => ({ attr: `data-open="${i}"`, who: info.who, name: info.from || '', text: info.chat ? raw(esc(info.text)) : esc(info.text), call: info.call, qr: it.kind === 'chat' ? quickReplies(it, i) : [], key: info.who && info.who.key }))];
  // הסתרת תצוגות מקדימות (או צ'אט סודי נעול): רק מי כתב
  MS.forEach(m => { if (!m.call && hideTxt(m.key)) { m.text = 'הודעה חדשה'; m.qr = []; } });
  // קבוצה: התמונה של מי שכתב אחרון (כמו בסקיצה), לא אייקון כללי
  const lastSender = m => { const nm = String(m.text || '').replace(/<[^>]*>/g, '').split(':')[0].trim(); return Object.values(S.people).find(x => x && x.name === nm && x.img) || (nm === 'אמא' && S.people.mom) || (nm === 'אבא' && S.people.dad) || null; };
  MS.forEach(m => { if (m.who && m.who.group === true && !m.who.img) { const ls = lastSender(m); const mem = ls && ls.img ? ls : Object.values(S.people).find(x => x && x.img && x.alive !== false && m.who.gid && x.group === m.who.gid); if (mem) m.who = { ...m.who, img: mem.img }; } });
  const mav = w => w && w.img ? `<img src="${IMG(w.img)}" alt="">` : w && w.group ? `<span class="ini grp"><svg viewBox="0 0 24 24">${SVG.users}</svg></span>` : `<span class="ini">${esc(((w && w.name) || '?')[0])}</span>`;
  const msgs = stackBlock('msgs', 'הודעות', MS.map(m => ({ attr: m.attr, av: mav(m.who), badge: m.call ? 'phone' : 'wa', name: m.name, text: m.text, qr: m.qr || [], cls: m.call ? 'call' : '' })), ['חדשה', 'חדשות'], 'whatsapp', 'לכל הצ׳אטים');
  // 4ב. עדכונים מהאפליקציות
  const NL = notifList();
  const upd = stackBlock('upd', 'עדכונים', NL.map(n => ({ attr: `data-notif="${n.id}"`, av: `<img class="${n.img ? '' : 'appic'}" src="${n.img ? IMG(n.img) : `img/ui/ic_${NIC[n.app] || 'apps'}.webp`}" alt="">`, badge: n.img ? (NIC[n.app] || 'apps') : '', name: n.t, text: esc(n.x), when: n.live ? 'השבוע' : null, cls: 'app-' + n.app, qr: [] })), ['חדש', 'חדשים'], 'apps', 'לכל האפליקציות');
  // 5. בנק
  const bank = bankCard();
  // 6. בקרוב: הפרק הבא בחיים, ומה אפשר לעשות השנה
  // עכשיו בחיים: הסצנות שמחכות לך. נפתחות רק כשבוחרים
  const scenes = (S.inbox || []).map((it, i) => ({ it, i })).filter(x => !SOCIAL.includes(x.it.kind));
  const now = scenes.length ? `<div class="h-st"><h3>עכשיו בחיים ${G('שלך', 'שלך')}</h3><span class="cnt"><i class="num">${scenes.length}</i>${scenes.length === 1 ? 'מחכה' : 'מחכים'}</span></div>
    <div class="h-now">${scenes.slice(0, 4).map(({ it, i }) => {
      const v = it.kind === 'plan' ? { title: 'לחלק את השבוע', who: null } : E.viewOf(S, E.storyById(it.id), it.data);
      const w = v.who && !v.who.group && v.who.img ? v.who : null, paused = S.paused && S.paused.itemId === it.id;
      const th = it.kind === 'plan' ? 'self' : E.threadOf(it.id), col = TH_COL[th] || TH_COL.career;
      return `<button class="hn" data-chapter="${i}" style="--c1:${col[0]};--c2:${col[1]}">${w ? `<img src="${IMG(w.img)}" alt="">` : v.img ? `<img src="${IMG(v.img)}" alt="">` : ICO(col[5], col[2], col[4], 'hg')}<span class="t"><small>${esc(w ? w.name + (v.sub ? ' · ' + v.sub : '') : E.THREADS[th].n)}</small><b>${esc(v.title)}</b>${paused ? `<em>${G('עצרת', 'עצרת')} באמצע · להמשיך</em>` : ''}</span><span class="go">‹</span></button>`;
    }).join('')}</div>` : '';
  const ni = -1;
  let next = '';
  if (ni >= 0) {
    const it = S.inbox[ni], e = E.storyById(it.id), v = it.kind === 'plan' ? { title: 'לחלק את השבוע' } : E.viewOf(S, e, it.data);
    const t = E.threadOf(it.id), tn = ((S.threads || {})[t] || { n: 0 }).n + 1;
    next = `<div class="h-next">${v.img ? `<img class="hgi" src="${IMG(v.img)}" alt="">` : ICO('sparkles', '#a59dff', '#5b4bff', 'hg big')}<span class="t"><small>${esc(E.THREADS[t].n)} · פרק ${tn}</small><b>${esc(v.title)}</b></span></div>
      <div class="h-eacts"><button class="p" data-chapter="${ni}">לפתוח</button></div>`;
  }
  const todo = todoList();
  const soon = next || todo.length ? `<div class="h-st"><h3>בקרוב</h3><a data-app="calendar">ליומן ‹</a></div>
    <div class="h-w h-evc">${next}<div class="h-tl">${todo.map(([k, ic, c1, c2, t, cls]) => `<button class="r ${cls || ''}" ${k.startsWith('chat:') ? `data-chat="${k.slice(5)}"` : `data-app="${k}"`}>${ICO(ic, c1, c2)}<span><b>${esc(t)}</b></span><span class="go">‹</span></button>`).join('')}</div></div>` : '';
  const dock = `<div class="h-dock">${DOCK.map(([k, ic, n]) => `<button class="tab" data-app="${k}"><span class="ti"><img src="img/ui/ic_${ic}.webp" alt=""></span>${n}${k === 'whatsapp' && chatsN ? `<em class="num">${chatsN}</em>` : ''}</button>`).join('')}</div>`;
  return `<div class="screen home2 ${apxNight() ? 'hnight' : ''}">${statusbar(apxNight())}${pushBanner()}<div class="h-scroll">${lottoLive()}${strip}${me}${now}${msgs}${upd}${feel}${ppl}${bank}${soon}</div>${dock}</div>`;
}
// כל האפליקציות (מהשורה התחתונה)
const APPIC = { news: 'news', weather: 'weather', whatsapp: 'wa', phone: 'phone', insta: 'ig', gps: 'maps', contacts: 'ppl', gallery: 'pics', bank: 'bank', work: 'job', flights: 'fly', calendar: 'cal', prefs: 'set', trophies: 'trophy', match: 'match', meet: 'meet', lotto: 'luck' };
// עמוד האפליקציות לפי sketch_apps5: שני עמודי ווידג'טים שמחליקים, ועמוד שלישי עם שאר האפליקציות
// הגדרות שהשחקן בוחר בעמוד ההגדרות (נשמרות במשחק)
const CFG0 = { pace: 1, diff: 1, romance: 0, hints: 1, recap: 1, sound: 1, music: 0, vib: 1, ping: 0, night: 0, wall: 0, text: 0, anim: 1, nMsg: 1, nEv: 1, nMoney: 1, nNews: 0, lock: 1, hidePrev: 0 };
const cfg = () => (S.cfg = { ...CFG0, ...(S.cfg || {}) });
const NIGHT_OPT = ['לפי השעה', 'תמיד', 'אף פעם'], WALL_OPT = ['פסטל', 'זכוכית'];
// כהה בערב: לפי השעה במכשיר (19:00 עד 06:00), או תמיד, או אף פעם
const apxNight = () => { const n = cfg().night, h = new Date().getHours(); return n === 1 || (n === 0 && (h >= 19 || h < 6)); };
// ---------- ההגדרות בפועל: טקסט, אנימציות, צלילים, רטט והתראות ----------
const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const cfgStill = () => (S && S.cfg && S.cfg.anim === 0) || RM();
// זמן ההקלדה בצ'אט: לפי קצב הזמן, ובלי אנימציות כמעט מיידי
const cfgMs = n => Math.round(n * (S && S.cfg ? [1.4, 1, 0.55][S.cfg.pace] ?? 1 : 1) * (cfgStill() ? 0.4 : 1));
let cfgHooked = false, pushFx = null;
function applyCfg() {
  const R = document.documentElement, c = S ? cfg() : CFG0;
  R.classList.toggle('cfg-big', c.text === 1);
  R.classList.toggle('cfg-still', c.anim === 0);
  if (!cfgHooked) {
    cfgHooked = true;
    // השמע נפתח רק אחרי נגיעה של השחקן
    document.addEventListener('pointerdown', () => { FX.unlock(); if (S && cfg().sound && cfg().music) FX.musicOn(true, S.happiness); }, { capture: true });
  }
}
// אחרי כל ציור: פוש חדש מצלצל ורוטט, והמוזיקה עוקבת אחרי מצב הרוח
function cfgAfterRender() {
  if (!S) { FX.musicOn(false); return; }
  const c = cfg();
  FX.musicOn(!!(c.sound && c.music), S.happiness);
  if (!pushFx) return;
  pushFx = null;
  if (c.sound) FX.ping(c.ping);
  if (c.vib) FX.buzz(c.ping === 2 ? [40] : [30, 60, 30]);
}
const cfgTick = () => { if (S && cfg().sound && cfg().ping !== 2) FX.tick(); };
// איזו קטגוריה כל התראה: הודעות מאנשים, אירועים קרובים, כסף, חדשות
const NCAT = { insta: 'nMsg', match: 'nMsg', lotto: 'nEv', calendar: 'nEv', flights: 'nEv', meet: 'nEv', bank: 'nMoney', news: 'nNews', work: 'nEv' };
const nAllowed = n => { const k = NCAT[n.app]; return !k || !!cfg()[k]; };
// צ'אט סודי: נעול כשהגדרת הנעילה פועלת, עד שפותחים בזיהוי פנים
const secretKey = () => (S.affair && chat(S.affair.key).some(m => m.secret) ? S.affair.key : null);
const isLocked = key => !!cfg().lock && key === secretKey() && V.unl !== key + ':' + S.age;
// בלי תצוגה מקדימה: רואים מי כתב, לא מה
const hideTxt = key => !!cfg().hidePrev || isLocked(key);
const sr = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const nis = n => `${n < 0 ? '−' : ''}₪${Math.abs(Math.round(n)).toLocaleString('he-IL')}`;
const WX_CITY = { center: 'תל אביב', sharon: 'כפר סבא', jlm: 'ירושלים', haifa: 'חיפה', north: 'קריית שמונה', south: 'באר שבע' };
const WX_T = { center: 25, sharon: 24, jlm: 20, haifa: 23, north: 21, south: 29 };
const WX_DAY = [['sunny', 'שמשי', 'night', 'בהיר'], ['sunny', 'שמשי', 'night', 'בהיר'], ['partly', 'מעונן חלקית', 'night_cloudy', 'מעונן חלקית'], ['cloudy', 'מעונן', 'cloudy', 'מעונן'], ['rain', 'גשום', 'rain', 'גשום'], ['storm', 'סופות רעמים', 'rain', 'גשום']];
function apxWeather() {
  const seed = S.year * 7 + S.age, w = WX_DAY[Math.floor(sr(seed) * WX_DAY.length)];
  const t = (WX_T[S.region] || 24) + Math.round(sr(seed + 1) * 6 - 3) - (w[0] === 'rain' || w[0] === 'storm' ? 6 : 0);
  return { city: S.abroad ? String(S.abroad) : WX_CITY[S.region] || 'תל אביב', w, t };
}
function apxWx(night) {
  const { city, w, t } = apxWeather();
  const hi = t + 2, lo = t - 8, now = night ? lo + 3 : t;
  const hrs = night ? [['22', w[2], now], ['23', w[2] === 'night' ? 'night_cloudy' : w[2], now - 1], ['00', w[2] === 'rain' ? 'cloudy' : w[2], now - 2], ['01', 'night', lo]]
    : [['12', w[0], now + 1], ['13', w[0], now + 2], ['14', w[0] === 'sunny' ? 'partly' : w[0], now + 1], ['15', w[0] === 'sunny' ? 'sunny' : 'cloudy', now - 1]];
  return `<button class="gw sq wx ${night ? '' : 'wxd'}" data-wx="${night ? 1 : 0}"><small>${esc(city)}</small><b class="num">${now}°</b><img class="wxi" src="img/ui/wxf_${night ? w[2] : w[0]}.webp" alt=""><p>${night ? w[3] : w[1]} · <span class="num">${hi}° ${lo}°</span></p><span class="hrs">${hrs.map(h => `<span><i class="num">${h[0]}</i><img src="img/ui/wxf_${h[1]}.webp" alt=""><i class="num">${h[2]}°</i></span>`).join('')}</span></button>`;
}
function apxBank() {
  const ys = S.yearStart || {}, dm = ys.cash != null ? S.money - ys.cash : 0;
  const lim = E.creditLimit(S), tone = S.money < 0 || (dm < 0 && S.money < 3000) ? 'red' : dm < 0 || S.money < Math.max(3000, lim * 0.15) ? 'orange' : '';
  // קו המגמה: מתחילת השנה ועד היום
  const a = ys.cash != null ? ys.cash : S.money, pts = Array.from({ length: 9 }, (_, i) => a + (S.money - a) * (i / 8) + (i && i < 8 ? (sr(S.age * 13 + i) - 0.5) * Math.max(800, Math.abs(S.money - a) * 0.35) : 0));
  const mn = Math.min(...pts), mx = Math.max(...pts), y = v => (mx === mn ? 26 : 44 - ((v - mn) / (mx - mn)) * 34).toFixed(1);
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${i * 20} ${y(v)}`).join(' ');
  return `<button class="gw sq bk ${tone}" data-app="bank"><small><img src="img/ui/ic_bank.webp" alt="">עו״ש</small><b class="num">${nis(S.money)}</b>${dm ? `<span class="dlt">${dm > 0 ? '▲' : '▼'} <i class="num">${Math.abs(Math.round(dm)).toLocaleString('he-IL')}</i> השנה</span>` : `<span class="dlt">מסגרת <i class="num">${K(lim)}</i></span>`}
    <svg viewBox="0 0 160 50" preserveAspectRatio="none"><path d="${line} L160 50 L0 50Z" fill="currentColor" fill-opacity=".12"/><path d="${line}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-opacity=".8"/></svg></button>`;
}
function apxBadges() {
  const inbox = S.inbox || [], md = S.mdeck;
  const match = !S.track || S.people.partner || !SO.matchOpen(S) ? 0 : md ? md.matches.filter(m => !m.done).length : 2;
  const ig = (S.notifs || []).filter(n => n.app === 'insta' && !n.read).length + inbox.filter(it => it.kind === 'insta').length;
  return { match, insta: ig, phone: inbox.filter(it => it.kind === 'call').length, flights: S.track && AP.tripsLeft(S) && !(S.acts && S.acts.trip) ? 1 : 0 };
}
const APX_N = { match: 'טינגל', insta: 'פיקסגרם', phone: 'טלפון', flights: 'טיסות', meet: 'מפגשים', gps: 'ניווט', calendar: 'יומן', gallery: 'גלריה', bank: 'בנק', work: 'קריירה', lotto: 'לוטו', news: 'חדשות', weather: 'מזג אוויר', trophies: 'הישגים', whatsapp: 'צ׳אטים' };
const apxIcons = (ks, bd = {}) => `<div class="apx-grid">${ks.map(k => `<button class="app" data-${k === 'lotto' ? 'apx' : 'app'}="${k}"><img src="img/ui/ic_${APPIC[k]}.webp" alt="">${bd[k] ? `<em class="num">${bd[k]}</em>` : ''}<b>${APX_N[k]}</b></button>`).join('')}</div>`;
function apxLotto() {
  const jp = AP.LOTTO_JACKPOT / 1e6, done = S.lastLotto && S.lastLotto.age === S.age, left = AP.gambleLeft(S);
  const foot = done ? `<span class="lbtn">${S.lastLotto.prize ? `זכית ב-${K(S.lastLotto.prize)}` : 'מילאת טופס'}</span><span class="tm">${S.lastLotto.hit === 1 ? 'פגעת במספר אחד' : `פגעת ב-${S.lastLotto.hit} מספרים`}</span>`
    : left ? `<span class="lbtn">למלא טופס · ₪6</span><span class="tm">נסגר ב-21:45</span>` : `<span class="lbtn">די להשנה</span><span class="tm">ההגרלה הבאה בשנה הבאה</span>`;
  return `<button class="gw wide lotto" data-apx="lotto"><span class="lhd"><img src="img/ui/lotto_logo.webp" alt=""><span>לוטו</span></span>
    <span class="lsum"><small>הפרס הגדול הערב</small><b class="num">${jp}<span>מיליון ₪</span></b></span><span class="lft">${foot}</span></button>`;
}
const NEWS_FB = ['סטארטאפ תל אביבי מגייס 40 עובדים', 'מחירי השכירות במרכז קפצו ב-6% השנה', 'הרכבת הקלה תפעל גם בשבת'];
const NEWS_CAT = [[/בנק|ריבית|שקל|בורסה|שכר|מיליארד|סטארטאפ|סייבר|הייטק|דלק/, 'כלכלה'], [/דיר|שכירות/, 'נדל״ן'], [/רכבת|טיס|נתב״ג|פקקים/, 'תחבורה'], [/חום|גשם|מעלות/, 'מזג אוויר'], [/נבחרת|טורניר/, 'ספורט'], [/פסטיבל|אוכל/, 'תרבות']];
function apxNews() {
  const mine = (S.notifs || []).filter(n => n.app === 'news').slice(-3).reverse().map(n => n.x);
  const L = [...mine, ...NEWS_FB.filter(x => !mine.includes(x))].slice(0, 3);
  const tm = i => { const m = 21 * 60 + 8 - i * 27 - Math.floor(sr(S.age + i) * 14); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  return `<button class="gw nw" data-app="news"><span class="nbar"><span class="logo4">חדשות<i>|</i><span class="num">24</span></span><span class="live"><i></i>מבזק</span></span>
    ${L.map((x, i) => `<span class="pu ${i ? '' : 'hot'}"><time class="num">${tm(i)}</time><span class="tx"><em>${(NEWS_CAT.find(c => c[0].test(x)) || [0, 'בארץ'])[1]}</em><b>${esc(x)}</b></span></span>`).join('')}</button>`;
}
function apxFly() {
  const tr = S.acts && S.acts.trip && AP.DESTS.find(d => d.id === S.acts.trip);
  const d = tr || AP.DESTS.filter(x => S.money >= AP.tripPrice(S, x, 'alone')).slice(-1)[0] || AP.DESTS[0];
  return `<button class="gw sq fl" data-app="flights"><small><img src="img/ui/ic_fly.webp" alt="">טיסות</small><b class="num">${d.days}</b><p>ימים ב${esc(d.n.split(',')[0])}</p><span>${tr ? 'טסת השנה' : `מ-${K(AP.tripPrice(S, d, 'alone'))} לאדם`}</span></button>`;
}
function apxHealth() {
  const ring = (v, c) => { const C = 2 * Math.PI * 23; return `<svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="23" fill="none" stroke="${c}" stroke-opacity=".25" stroke-width="6"/><circle cx="28" cy="28" r="23" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - Math.max(0, Math.min(100, v)) / 100)).toFixed(1)}" transform="rotate(-90 28 28)"/></svg>`; };
  return `<button class="gw sq hl" data-app="home"><small><img src="img/ui/ic_health.webp" alt="">בריאות</small><span class="hrg"><span>${ring(100 - S.stress, '#ff5a7a')}שינה</span><span>${ring(S.health, '#7dffa8')}כושר</span></span></button>`;
}
function apxPix() {
  const p = (S.posts || [])[0], m = [...(S.memories || [])].reverse().find(x => x.img);
  const img = p ? p.img : m ? m.img : S.img, t = p ? p.t : m ? m.text : `@${S.name}`;
  const sub = p ? `${(p.likes || 0).toLocaleString('he-IL')} לייקים` : m ? `גיל ${m.age}` : 'עוד אין פוסטים';
  return `<button class="gw sq pix" data-app="insta"><img src="${IMG(img)}" alt=""><img class="s" src="img/ui/ic_ig.webp" alt=""><p><b>${esc(t)}</b><span>${esc(sub)}</span></p></button>`;
}
function apxJob() {
  const j = S.job, st = S.study && QUALS[S.study.q];
  const t = j ? E.levelTitle(S, j) : st ? `${G('לומד', 'לומדת')} ${st.s || st.n}` : `${G('מחפש', 'מחפשת')} עבודה`;
  const p = j ? `${j.company} · ${WX_CITY[S.region] || ''}` : st ? 'לימודים' : 'הצעות חדשות באפליקציה';
  const s = j ? `${E.shekel(j.salary)} בחודש` : 'לראות משרות';
  return `<button class="gw sq jb" data-app="work"><small><img src="img/ui/ic_job.webp" alt="">קריירה</small><b>${esc(t)}</b><p>${esc(p)}</p><span>${esc(s)}</span></button>`;
}
const apxW = (w, n) => `<div class="apx-w">${w}<div class="wn">${n}</div></div>`;
function apxDock(active) {
  const T = [['whatsapp', 'wa', 'צ׳אטים'], ['contacts', 'ppl', 'אנשי קשר'], ['apps', 'apps', 'אפליקציות'], ['prefs', 'set', 'הגדרות']];
  return `<div class="h-dock apx-dock">${T.map(([k, ic, n]) => `<button class="tab ${k === active ? 'on' : ''}" data-go="${k === active ? 'home' : k}"><span class="ti"><img src="img/ui/ic_${ic}.webp" alt=""></span>${n}</button>`).join('')}</div>`;
}
function appsView() {
  const night = apxNight(), bd = apxBadges(), pg = V.apg || 0;
  const p1 = `<div class="apx-two">${apxW(apxBank(), 'בנק')}${apxW(apxWx(night), 'מזג אוויר')}</div>
    ${apxIcons(['match', 'insta', 'phone', 'flights'], bd)}${apxW(apxLotto(), 'לוטו')}${apxW(apxNews(), 'חדשות')}`;
  const p2 = `<div class="apx-two">${apxW(apxWx(false), 'מזג אוויר · ביום')}${apxW(apxWx(true), 'מזג אוויר · בלילה')}</div>
    <div class="apx-two">${apxW(apxFly(), 'טיסות')}${apxW(apxHealth(), 'בריאות')}</div><div class="apx-two">${apxW(apxPix(), 'פיקסגרם')}${apxW(apxJob(), 'קריירה')}</div>`;
  const p3 = apxIcons(['meet', 'gps', 'calendar', 'gallery', 'bank', 'work', 'lotto', 'news', 'weather', 'trophies']);
  return `<div class="screen home2 apx ${night ? 'night' : cfg().wall ? 'glass' : 'pastel'}">${statusbar(night || cfg().wall === 1)}
    <div class="apx-pages" data-pg="${pg}">${[p1, p2, p3].map(p => `<div class="apx-pg">${p}</div>`).join('')}</div>
    <div class="apx-dots">${[0, 1, 2].map(i => `<button class="${i === pg ? 'on' : ''}" data-apg="${i}" aria-label="עמוד ${i + 1}"></button>`).join('')}</div>${apxDock('apps')}</div>`;
}
// לחיצות בעמוד האפליקציות ובהגדרות (נקרא מתוך bind)
function bindApx(on) {
  on('[data-apx]', b => { draft = null; toast = ''; V = b.dataset.apx === 'lotto' ? { app: 'lotto', lt: 'lotto' } : { app: b.dataset.apx }; save(); render(); });
  const pages = app.querySelector('.apx-pages');
  if (pages) {
    const dots = [...app.querySelectorAll('[data-apg]')];
    const go = (i, smooth) => pages.scrollTo({ left: -i * pages.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
    if (V.apg) go(V.apg, false);
    pages.onscroll = () => { const i = Math.round(Math.abs(pages.scrollLeft) / pages.clientWidth); if (i !== V.apg) { V.apg = i; dots.forEach((d, k) => d.classList.toggle('on', k === i)); } };
    dots.forEach(d => { d.onclick = () => go(+d.dataset.apg, true); });
  }
  bindStg(on);
}

// מה אפשר לעשות השנה בטלפון: הכוונה לאפליקציות
function todoList() {
  if (!S.track) return [];
  const T = [];
  const A = S.affair;
  if (A && S.people.partner && chat(A.key).some(m => m.secret)) T.push(['chat:' + A.key, 'message-circle', '#ff8a9a', '#e11d48', `יש בטלפון הודעות מ${A.name}`, 'warn']);
  const ml = SO.msgsLeft(S); if (ml) T.push(['newmsg', 'message-circle', '#3ee27a', '#16ad4b', `${ml} הודעות לשלוח`]);
  if (SO.matchOpen(S)) T.push(['match', 'heart', '#ff8fb0', '#ff3d71', 'התאמות חדשות בטינגל']);
  if (E.actionsLeft(S)) T.push(['contacts', 'phone', '#8fe39b', '#3fb950', 'להתקשר למישהו']);
  if (AP.tripsLeft(S)) T.push(['flights', 'plane', '#8fc8ff', '#2f7bff', 'לתכנן טיול']);
  if (AP.meetsLeft(S)) T.push(['meet', 'party-popper', '#ffae8a', '#ff6a3d', 'לקבוע עם החבר\'ה']);
  if (E.postsLeft(S)) T.push(['insta', 'camera', '#f7a8d8', '#d946ef', 'להעלות פוסט']);
  if (!S.job && !S.study) T.push(['work', 'briefcase-business', '#a59dff', '#5b4bff', 'לחפש עבודה']);
  return T.slice(0, 5);
}
// הפרק הבא בקו הראשי של החיים: כרטיס בולט, לא התראה
function nextCard() {
  const i = (S.inbox || []).findIndex(it => !['chat', 'call', 'insta'].includes(it.kind));
  if (i < 0) return '';
  const it = S.inbox[i], e = E.storyById(it.id);
  const v = it.kind === 'plan' ? { e: '⚙️', title: 'לחלק את השבוע' } : E.viewOf(S, e, it.data);
  const t = E.threadOf(it.id), tn = ((S.threads || {})[t] || { n: 0 }).n + 1;
  return `<button class="nextch" data-chapter="${i}"><span class="nce">${v.e || '📖'}</span><span class="nct"><small>${E.THREADS[t].e} ${E.THREADS[t].n} · פרק ${tn}</small><b>${esc(v.title)}</b></span><em>←</em></button>`;
}

// הסיפור שלך עד עכשיו: איפה כל חוט עומד
function storyCard() {
  if (!S.track) return '';
  const P = S.people, p = P.partner, yrs = n => (n <= 0 ? 'מהשנה' : n === 1 ? 'שנה' : n === 2 ? 'שנתיים' : n + ' שנים');
  const love = p ? `${p.name} · ${yrs(S.age - (p.since ?? S.age))}${S.married ? ' · נשואים' : p.livesWith ? ' · גרים יחד' : ''}` : P.ex ? `לבד, אחרי ${P.ex.name}` : 'לבד';
  const j = S.job;
  const work = j ? `${E.g(S, j.spec)} · ${j.company} · שנה ${j.years + 1}` : S.study ? `סטודנט${S.gender === 'f' ? 'ית' : ''} · ${QUALS[S.study.q].s || QUALS[S.study.q].n}` : 'מחפש' + (S.gender === 'f' ? 'ת' : '') + ' עבודה';
  const home = S.abroad ? `גרים ב${S.abroad} · כבר ${S.age - (S.abroadSince ?? S.age) || 'פחות משנה'}${S.age - (S.abroadSince ?? S.age) ? ' שנים' : ''}` : `${{ parents: 'אצל ההורים', shared: 'דירת שותפים', rent: 'דירה שכורה', own: 'דירה משלך' }[S.home] || ''} · ${REGIONS[S.region].n}`;
  const par = [P.mom, P.dad].filter(Boolean), alive = par.filter(x => x.alive !== false).length;
  const fam = (S.kids ? `${S.kids === 1 ? 'ילד אחד' : S.kids + ' ילדים'}${S.children.length ? ' (' + S.children.map(k => k.name).join(', ') + ')' : ''} · ` : '') + (alive === 2 ? 'ההורים בסדר' : alive === 1 ? `רק ${P.mom && P.mom.alive !== false ? 'אמא' : 'אבא'} איתך` : 'ההורים כבר לא');
  const rows = [['love', love], ['career', work], ['home', home], ['family', fam]];
  return `<div class="story"><b>הסיפור שלך</b>${rows.map(([t, x]) => `<div class="srow"><span>${E.THREADS[t].e}</span><small>${E.THREADS[t].n}</small><i>${esc(x)}</i></div>`).join('')}</div>`;
}

// ---------- וואטסאפ ----------
// מי כתב את ההודעה: בקבוצה לפי השם בתחילת ההודעה ("אסתר: ..."), ובצ׳אט פרטי האדם עצמו
function senderOf(key, m) {
  if (m.f !== 't' && m.f !== 'p') return { p: null, x: m.x };
  if (key && key.startsWith('grp_')) {
    const mm = /^([^:\s][^:]{0,24}):\s*([\s\S]*)$/.exec(m.x || '');
    const p = mm && Object.values(S.people || {}).find(q => q && q.name === mm[1]);
    return p ? { p, x: mm[2], name: p.name } : { p: null, x: m.x };
  }
  return { p: personByKey(key), x: m.x };
}
// שעה להודעה: קבועה לכל הודעה, ועולה לאורך השיחה כמו בווטסאפ אמיתי
const hsh = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const dayLbl = a => a === S.age ? 'היום' : a === S.age - 1 ? 'בשנה שעברה' : `גיל ${a}`;
function bubbles(key) {
  let last = null, prev = null, mins = 0;
  const all = chat(key), from = Math.max(0, all.length - 60);
  return all.slice(-60).map((m, j) => {
    const i = from + j;
    if (m.a !== last) mins = 9 * 60 + (hsh(key + m.a) % (11 * 60));
    else mins = Math.min(23 * 60 + 50, mins + 1 + (hsh(key + i) % (m.f === 'm' ? 4 : 9)));
    const tm = `<i class="tm">${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}${m.f === 'm' ? '<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M1 6l3 3 6-7M7 8.5l.5.5 6-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</i>`;
    const div = m.a !== last ? `<div class="day">${dayLbl(m.a)}</div>` : '';
    if (div) prev = null;
    last = m.a;
    const sd = senderOf(key, m);
    if (sd.p && m.f === 't') {
      const first = prev !== sd.p.name; prev = sd.p.name;
      return div + `<div class="mrow ${first ? 'first' : ''}">${first ? av(sd.p, 'mav') : '<span class="mav sp"></span>'}<div class="msg them">${first && sd.name ? `<b class="mnm">${esc(sd.name)}</b>` : ''}${raw(esc(sd.x))}${tm}</div></div>`;
    }
    prev = null;
    if (m.f === 'n') return div + `<div class="note">${esc(m.x)}${m.d ? `<div class="dl">${m.d}</div>` : ''}</div>`;
    if (m.f === 'p') return div + `<div class="msg them photo"><img src="${IMG(m.img)}" alt=""><span>${raw(esc(m.x))}</span>${tm}</div>`;
    if (m.f === 'm' && m.img) return div + `<div class="msg me photo"><img src="${IMG(m.img)}" alt=""><span>${raw(esc(m.x))}</span>${tm}</div>`;
    if (m.f === 'm' && m.voice) return div + `<div class="msg me voice"><i class="gri">${GR_IC.play}</i><i class="vwave"></i><span class="num">${esc(m.voice)}</span>${tm}</div>`;
    return div + `<div class="msg ${m.f === 'm' ? 'me' : 'them'}">${raw(esc(m.x))}${tm}</div>`;
  }).join('');
}
function choiceBtns(cls) {
  return E.storyView(S).choices.map((c, i) => `<button class="${cls}" data-i="${i}" ${c.off ? 'disabled' : ''}>${cls === 'reply' ? '' : (c.e || '')} ${cls === 'reply' && c.say ? raw(esc(c.say)) : esc(c.t)}${c.off ? ` <em class="pill">${esc(c.need)}</em>` : c.p != null && cfg().hints ? ` <em class="pill ${c.p >= 0.65 ? 'good' : c.p >= 0.4 ? 'mid' : 'bad'}">סיכוי ${Math.round(c.p * 100)}%</em>` : c.cost ? ` <em class="pill">${K(c.cost)}</em>` : ''}</button>`).join('');
}
// ---------- תשובות שנוצרות (js/replies.js): עוד הרבה אפשרויות בכל שיחה ----------
const GR_IC = {
  cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  re: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
};
// mode: story (סצנה בצ׳אט), free (צ׳אט בלי סצנה), sheet (מסך החלטה עם שיחה)
const genCtx = (mode, key, view) => RP.ctxOf(S, key, mode === 'free' ? { mode: 'free', last: V.fc ? V.fc.last : undefined } : { view, side: (S.screen && S.screen.side) || 0 });
const genFresh = (mode, key, view) => { const c = genCtx(mode, key, view); return mode === 'free' && !V.fc ? RP.openers(S, c, 8) : RP.genReplies(S, c, 8); };
function genPills(mode, key, view) {
  const sig = [mode, key, S.age, S.screen ? `${S.screen.id}:${(S.screen.hist || []).length}:${S.screen.side || 0}` : '', ((S.chats || {})[key] || []).length, V.fc ? V.fc.step : 0].join('|');
  if (!V.gen || V.gen.sig !== sig) V.gen = { sig, mode, key, list: genFresh(mode, key, view) };
  const L = V.gen.list;
  return L.length ? `<div class="gpills">${L.map((r, i) => `<button class="gr k-${r.kind}" data-gr="${i}">${r.icon ? `<i class="gri">${GR_IC[r.icon]}</i>` : ''}${raw(esc(r.label))}</button>`).join('')}<button class="gr more" data-grr="1"><i class="gri">${GR_IC.re}</i>עוד תשובות</button></div>` : '';
}
function genReroll() { const G0 = V.gen; if (!G0) return; G0.list = genFresh(G0.mode, G0.key, G0.mode === 'free' ? null : E.storyView(S)); cfgTick(); render(); }
function genSend(key, r) {
  if (r.kind === 'photo') pushMsg(key, 'm', r.text, { img: r.img });
  else if (r.kind === 'voice') pushMsg(key, 'm', r.text, { voice: r.dur });
  else if (r.kind === 'read') pushMsg(key, 'n', 'ההודעה נשארה על וי כחול');
  else if (r.kind === 'call') pushMsg(key, 'n', RP.asLines(r)[0][1].replace('שיחה', 'שיחה יוצאת'));
  else pushMsg(key, 'm', r.text);
}
// אחרי בחירה כתובה דרך תשובה שנוצרה: בהיסטוריה של הסצנה הבאה רואים את מה שבאמת נכתב
function genHist(said, mine, theirs) {
  const h = S.screen && S.screen.hist;
  if (!h) return;
  for (let j = h.length - 1; j >= 0; j--) if (h[j][0] === 'me' && h[j][1] === said) { h.splice(j, 1, ...mine, ...theirs); break; }
  S.screen.hist = h.slice(-12);
}
let genAt = 0;
function genGo(i) {
  const G0 = V.gen, r = G0 && G0.list[i];
  if (!r || typing || Date.now() - genAt < 600) return;
  genAt = Date.now(); cfgTick(); V.gen = null;
  const mode = G0.mode, key = G0.key;
  const view = mode === 'free' ? null : E.storyView(S), c = genCtx(mode, key, view);
  if (mode === 'free') {
    genSend(key, r);
    const out = RP.freeTurn(S, c, r, V.fc);
    V.fc = out.fc; typing = true; save(); render();
    setTimeout(() => { typing = false; out.lines.forEach(t => pushMsg(key, 't', t)); save(); render(); }, cfgMs(850));
    return;
  }
  // סצנה: תגובה, השפעה קטנה, ואז הבחירה הכתובה בטון הכי קרוב (או שיחת צד, ראו mapChoice)
  const re = RP.react(S, c, r), m = RP.mapChoice(S, view, r.intent), sc = S.screen;
  RP.apply(S, c, r, re.eff);
  if (mode === 'sheet') {
    const mine = RP.asLines(r), theirs = re.lines.map(t => ['them', t]);
    sel = null;
    if (m < 0) { sc.side = (sc.side || 0) + 1; sc.hist = [...(sc.hist || []), ...mine, ...theirs].slice(-12); save(); return render(); }
    const ch = view.choices[m];
    memBefore = S.memories.length; draft = null;
    E.choose(S, m);
    genHist(ch.say || ch.t, mine, theirs);
    if (S.screen && S.screen.kind === 'outcome' && re.lines.length) S.screen.text = `"${re.lines.join(' ')}" ${S.screen.text || ''}`.trim();
    if (!S.ended) routeAfter();
    save(); return render();
  }
  genSend(key, r);
  if (m < 0) sc.side = (sc.side || 0) + 1;
  typing = true; save(); render();
  setTimeout(() => {
    typing = false; re.lines.forEach(t => pushMsg(key, 't', t));
    if (m >= 0 && S.screen === sc && V.app === 'chat') { const ch = view.choices[m]; memBefore = S.memories.length; return chatAfter(m, ch.say || ch.t, RP.asLines(r), re.lines.map(t => ['them', t])); }
    save(); render();
  }, cfgMs(800));
}
const cmpText = (t, p) => E.g(S, t.replace(/\[p:([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => (p.g === 'f' ? b : a)).replace(/@p\b/g, p.name));
const EFN = { close: '❤️', happiness: '😊', stress: '🔥', money: '💳', reputation: '⭐', health: '💪' };
function sentChips(r) {
  const out = [];
  for (const [k, v] of Object.entries(r.eff || {})) { if (!v || !EFN[k]) continue; const good = k === 'stress' ? v < 0 : v > 0; out.push(`<span class="d ${good ? 'up' : 'down'}">${EFN[k]} ${k === 'money' ? K(v) : (v > 0 ? '+' : '') + v}</span>`); }
  if (r.cost) out.push(`<span class="d down">💳 -${K(r.cost)}</span>`);
  return out.length ? `<div class="dls">${out.join('')}</div>` : '';
}
// It's a Match: מסך מלא בוורוד, אחוז התאמה, תחומים משותפים והודעה ראשונה
const MT_INT = [['waves', 'ים', /ים|גלישה|חוף|שקיע|גורדון/], ['utensils', 'בישול', /שף|לזניה|שקשוק|בישול|אוכל|פסטה/], ['book-open', 'ספרים', /ספר|היסטוריה|קורא|מורה/], ['music', 'מוזיקה', /מתופף|סלסה|גיטר|מוזיק|רוקד/],
  ['dog', 'חיות', /כלב|חתול/], ['mountain', 'טיולים', /טיול|טרק|הר/], ['dumbbell', 'ספורט', /רץ|רצה|יוגה|מרתון|כושר/], ['coffee', 'קפה', /קפה|בירה|בר/]];
const MT_HOB = { running: 'ספורט', surf: 'ים', cooking: 'בישול', guitar: 'מוזיקה', photo: 'טיולים', painting: 'ספרים', gaming: 'קפה', volunteer: 'חיות' };
function matchOver(m, mi) {
  const h = pxh(m.name + m.age + S.name), f = m.g === 'f';
  const got = MT_INT.filter(x => x[2].test(m.bio || ''));
  const hb = S.hobby && MT_INT.find(x => x[1] === MT_HOB[S.hobby]); if (hb && !got.includes(hb)) got.unshift(hb);
  for (let k = 0; got.length < 3 && k < MT_INT.length; k++) { const x = MT_INT[(h + k * 3) % MT_INT.length]; if (!got.includes(x)) got.push(x); }
  const ints = got.slice(0, 3), pct = 72 + (h % 24);
  const MSG = { 'ים': '"ים בבוקר? אני בפנים"', 'בישול': `"מה הדבר הכי טוב ש${f ? 'את מבשלת' : 'אתה מבשל'}?"`, 'ספרים': `"מה ${f ? 'את קוראת' : 'אתה קורא'} עכשיו?"`, 'מוזיקה': '"לאיזו הופעה הלכת לאחרונה?"',
    'חיות': `"${f ? 'ספרי' : 'ספר'} לי על החיה שלך"`, 'טיולים': '"מה המסלול הכי יפה שעשית?"', 'ספורט': '"ריצה ביחד בשבת?"', 'קפה': '"קפה השבוע?"' };
  const spk = [[30, 18, 8], [80, 82, 5], [140, 10, 6], [60, 50, 4], [220, 88, 7], [300, 5, 5]].map(q => `<span class="spk" style="top:${q[0]}px;left:${q[1]}%;width:${q[2]}px;height:${q[2]}px"></span>`).join('');
  const SEND = '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  return `<div class="mfull">${spk}<div class="duo"><img class="a" src="${IMG(S.img)}" alt=""><img class="b" src="${IMG(m.img)}" alt=""></div>
    <div class="tn" lang="en">It's a Match!</div><p class="s">${G('אתה', 'את')} ו${esc(m.name)} ${S.gender === 'f' && f ? 'עשיתן לייק אחת לשנייה' : 'עשיתם לייק אחד לשני'}</p>
    <div class="mblk"><div class="pct"><b class="num">${pct}%</b><span>התאמה ביניכם</span></div><div class="hob">${ints.map(x => `<div><span class="gc">${SV(x[0])}</span>${x[1]}</div>`).join('')}</div></div>
    <div class="first"><div class="h">הודעה ראשונה</div>${ints.slice(0, 2).map(x => `<button class="o" data-mdate="${mi}"><span>${esc(MSG[x[1]])}</span><i>${SEND}</i></button>`).join('')}<button class="later" data-mclose="1">להמשיך לגלות</button></div></div>`;
}
function matchView() {
  if (V.dres) { const r = V.dres; return `<div class="screen match">${statusbar()}${bar('טינגל', 'match')}<div class="mover ${r.ok ? '' : 'sad'}"><h2>${r.ok ? 'זה עבד!' : 'לא הפעם'}</h2><img class="msolo" src="${IMG(r.m.img)}" alt=""><p>${esc(r.text)}</p><button class="mbtn" data-mclose="1">${r.ok ? 'יש! ←' : 'ממשיכים ←'}</button></div></div>`; }
  if (S.age < 18) return `<div class="screen list">${statusbar()}${bar('טינגל', 'match')}<div class="scroll"><div class="matchempty"><b>${S.people.partner ? `${G('אתה', 'את')} בזוגיות עם ${esc(S.people.partner.name)}` : 'עוד מוקדם'}</b><small>${S.people.partner ? 'האפליקציה מחכה בצד.' : 'טינגל פתוחה מגיל 18'}</small></div></div></div>`;
  const D = SO.matchDeck(S), p = D.list[D.i];
  let over = '';
  if (V.mres && V.mres.matched) { const m = V.mres.p, mi = D.matches.findIndex(x => x.name === m.name); over = matchOver(m, mi); }
  if (V.dres) { const r = V.dres;
    over = `<div class="mover ${r.ok ? '' : 'sad'}"><h2>${r.ok ? 'זה עבד!' : 'לא הפעם'}</h2><img class="msolo" src="${IMG(r.m.img)}" alt=""><p>${esc(r.text)}</p><button class="mbtn" data-mclose="1">${r.ok ? 'יש! ←' : 'ממשיכים ←'}</button></div>`; }
  const card = p ? `<div class="mdeck">${D.list[D.i + 1] ? `<div class="mcard back" style="--bg:url('${IMG(D.list[D.i + 1].img)}')"></div>` : ''}
      <div class="mcard" id="mcard" style="--bg:url('${IMG(p.img)}')"><i class="stamp yes">LIKE</i><i class="stamp no">NOPE</i><div class="minfo"><b>${esc(p.name)}, ${p.age}</b><small>${p.km} ק״מ ממך</small><p>${esc(p.bio)}</p></div></div></div>
      <div class="mbtns"><button class="mx" data-swipe="0" aria-label="לא">✕</button><button class="mh" data-swipe="1" aria-label="כן">${raw('♥')}</button></div>`
    : `<div class="matchempty"><b>מחפשים לך עוד פרופילים</b><small>עוד רגע יהיו חדשים</small></div>`;
  const ms = D.matches.length ? `<div class="mlist"><small>ההתאמות שלך · ${D.matches.filter(m => !m.done).length ? `${D.matches.filter(m => !m.done).length} מחכים לדייט` : 'כל הכבוד, יצאת עם כולם'}</small><div>${D.matches.map((m, i) => `<button ${m.done ? 'disabled' : ''} data-mdate="${i}"><img src="${IMG(m.img)}" alt=""><b>${esc(m.name)}</b><em>${m.done ? 'היה דייט' : 'לדייט'}</em></button>`).join('')}</div></div>` : '';
  const warn = S.people.partner ? `<div class="mwarn">${G('אתה', 'את')} בזוגיות עם ${esc(S.people.partner.name)}. כל התאמה כאן היא סוד, וכל דייט הוא סיכון.</div>` : '';
  return `<div class="screen match">${statusbar()}${bar('טינגל', 'match')}<div class="mwrap">${warn}${card}${ms}</div>${over}</div>`;
}
function chatView() {
  const key = V.key, p = personByKey(key) || S.people.ex || S.people.oldfriend || { name: '?' };
  if (isLocked(key)) return lockView(key, p);
  const sc = S.screen, live = !V.readonly && sc;
  let foot = '';
  if (live && sc.kind === 'story' && !typing) foot = `<div class="replies"><small class="cmph">תשובה ל${esc(p.name)}</small>${choiceBtns('reply')}${genPills('story', key, E.storyView(S))}</div>`;
  else if (live && sc.kind === 'outcome' && !typing) foot = `<div class="replies"><button class="cta" data-next="1">לסגור</button></div>`;
  const pi = (S.pings || []).findIndex(x => x.key === key);
  if (!foot && pi >= 0) foot = `<div class="replies quick">${S.pings[pi].r.map((r, k) => `<button class="reply" data-pr="${pi}:${k}">${raw(esc(r))}</button>`).join('')}</div>`;
  // הודעה יזומה: מה אפשר לכתוב לאדם הזה השנה
  if (!foot && !live && !(p.group === true) && !typing) {
    const opts = SO.composeFor(S, key), left = SO.msgsLeft(S), done = SO.sentTo(S, key);
    if (V.sent) foot = `<div class="replies"><div class="sentnote">${V.sent.note ? `<b>${esc(V.sent.note)}</b>` : ''}${sentChips(V.sent)}</div>${(V.sent.fu || []).map((f, i) => `<button class="reply" data-fu="${i}">💬 ${esc(f.t)}</button>`).join('')}${!(V.sent.fu || []).length && !done && left ? '<button class="reply ghosty" data-more="1">✏️ לכתוב עוד משהו</button>' : ''}</div>`;
    else if (opts.length && done) foot = `<div class="replies"><p class="cmpnote">כבר ${G('כתבת', 'כתבת')} ל${esc(p.name)} השנה</p></div>`;
    else if (opts.length && !left) foot = `<div class="replies"><p class="cmpnote">נגמרו ההודעות לשנה הזאת</p></div>`;
    else if (opts.length) foot = `<div class="replies compose"><small class="cmph">✏️ מה לכתוב ל${esc(p.name)}? · נשארו ${left} הודעות השנה</small>${opts.map((o, i) => `<button class="reply" data-cm="${i}">${o.e} ${esc(cmpText(o.t, p))}${o.cost ? ` <em class="pill">${K(o.cost)}</em>` : o.chance != null && cfg().hints ? ` <em class="pill ${o.chance >= 0.6 ? 'good' : o.chance >= 0.4 ? 'mid' : 'bad'}">סיכוי ${Math.round(o.chance * 100)}%</em>` : ''}${o.flirt ? ' <em class="pill bad">סיכון</em>' : ''}</button>`).join('')}</div>`;
  }
  // צ׳אט חופשי: תמיד יש עוד מה לכתוב. באמצע שיחה רק ההמשך שלה
  if (!live && !typing && pi < 0 && personByKey(key)) {
    const gp = genPills('free', key);
    if (gp && V.fc) foot = `<div class="replies"><small class="cmph">ממשיכים לדבר עם ${esc(p.name)}</small>${gp}</div>`;
    else if (gp) foot = foot ? foot.replace(/<\/div>$/, gp + '</div>') : `<div class="replies"><small class="cmph">לכתוב ל${esc(p.name)}</small>${gp}</div>`;
  }
  const secret = S.affair && S.affair.key === key && chat(key).some(m => m.secret);
  const sbar = secret ? `<div class="secretbar"><span>🤫 ${esc(S.people.partner ? S.people.partner.name : '')} ${S.people.partner && S.people.partner.g === 'f' ? 'יודעת' : 'יודע'} את הקוד של הטלפון. ההודעות האלה עדיין כאן.</span><button data-wipe="${key}">🗑️ למחוק את הצ׳אט</button></div>` : '';
  const members = p.group === true ? ((E.GROUPS[key.slice(4)] || { members: [] }).members).map(r => S.people[r]).filter(Boolean).map(x => x.name).join(', ') : '';
  return `<div class="screen chat cv2">${statusbar()}<div class="cv-hd"><button class="ap-bk" data-go="${V.readonly ? 'whatsapp' : 'home'}" aria-label="חזרה">${CHEV}</button>
    <span class="cv-who">${avg(p)}<b>${esc(p.name)}</b><small class="${typing ? 'ty' : ''}">${typing ? (p.g === 'f' ? 'מקלידה...' : 'מקליד...') : p.group === true ? esc(members) : (p.g === 'f' ? 'מחוברת' : 'מחובר')}</small></span><span class="cv-ic">${SV('phone')}${SV('video')}</span></div>
    ${sbar}<div class="thread" id="thread">${bubbles(key)}${S.affair && S.affair.key === key && S.affair.wiped === S.age && !chat(key).some(m => m.secret) ? `<div class="note">🗑️ הצ׳אט נמחק. ${esc(S.people.partner ? S.people.partner.name : '')} לא ${S.people.partner && S.people.partner.g === 'f' ? 'תראה' : 'יראה'} כלום. בינתיים.</div>` : ''}${typing ? '<div class="msg them typing"><i></i><i></i><i></i></div>' : ''}</div>${foot}</div>`;
}
// צ'אט סודי נעול: שלב קצר של זיהוי פנים לפני שרואים משהו
function lockView(key, p) {
  return `<div class="screen chat cv2 lockv">${statusbar(true)}<div class="cv-hd"><button class="ap-bk" data-go="${V.readonly ? 'whatsapp' : 'home'}" aria-label="חזרה">${CHEV}</button>
    <span class="cv-who"><span class="av lk-av">${SV('lock')}</span><b>צ׳אט נעול</b><small>מוסתר מהרשימה</small></span><span class="lk-sp"></span></div>
    <div class="lk-body"><button class="lk-face" data-unlock="${esc(key)}" aria-label="לפתוח בזיהוי פנים"><svg viewBox="0 0 24 24">${STG_SV.scan}</svg><i></i></button>
      <b>הצ׳אט הזה נעול</b><p>${G('הסתכל', 'הסתכלי')} על המסך כדי לפתוח. ${esc(S.people.partner ? S.people.partner.name : 'אף אחד')} לא ${S.people.partner && S.people.partner.g === 'f' ? 'תראה' : 'יראה'} מה כתוב כאן.</p>
      <button class="lk-go" data-unlock="${esc(key)}">לפתוח בזיהוי פנים</button></div></div>`;
}
// ---------- טלפון ----------
function incomingView() {
  const v = E.storyView(S), c = v.caller;
  return `<div class="screen incoming">${statusbar(true)}<div class="callwho">${c.img ? `<img class="av huge" src="${IMG(c.img)}" alt="">` : `<span class="av huge">${c.icon || '📞'}</span>`}<b>${esc(c.name)}</b><small>שיחה נכנסת...</small></div>
    <div class="callbtns"><button class="decline" id="decline" aria-label="דחייה">📵<small>לא עכשיו</small></button><button class="accept" id="accept" aria-label="מענה">📞<small>לענות</small></button></div></div>`;
}
function callView() {
  const sc = S.screen;
  const c = V.caller || {};
  let body;
  if (sc.kind === 'story') { const v = E.storyView(S); body = `<p class="said">${esc(v.text)}</p><div class="callopts">${choiceBtns('copt')}</div>`; }
  else body = `<p class="said">${esc(sc.text)}</p><div class="dls">${deltas(sc.before)}</div>${memToast()}${achToast()}<button class="hang" data-next="1">📵 לנתק</button>`;
  return `<div class="screen oncall">${statusbar(true)}<div class="callwho small">${c.img ? `<img class="av" src="${IMG(c.img)}" alt="">` : `<span class="av">${c.icon || '📞'}</span>`}<b>${esc(c.name || '')}</b><small class="num">${sc.kind === 'story' ? '00:12' : '01:47'}</small></div>${body}</div>`;
}
function phoneApp() {
  const missed = (S.inbox || []).map((it, i) => ({ it, i })).filter(x => x.it.kind === 'call');
  return `<div class="screen list home2 ap lt">${statusbar()}${bar('טלפון', 'ph')}
    <div class="rows">${missed.map(({ it, i }) => { const inf = itemInfo(it); return `<button class="row unread" data-open="${i}">${av(inf.who)}<span><b>${esc(inf.from)}</b><small>${inf.chat ? raw(esc(inf.text)) : esc(inf.text)}</small></span><em>📞</em></button>`; }).join('')}
    ${(S.callLog || []).slice(0, 30).map(l => `<div class="row">${av(l)}<span><b>${l.out ? '↗️' : '↙️'} ${esc(l.name)}</b><small>${esc(l.line || '')}</small></span><em class="num">${l.age}</em></div>`).join('')}
    ${!missed.length && !(S.callLog || []).length ? '<p class="empty">עוד לא היו שיחות. אפשר להתקשר למישהו מאנשי הקשר.</p>' : ''}</div></div>`;
}

// ---------- Pixgram (האינסטגרם של המשחק): פיד, סטוריז, פרופיל, הודעות והתראות ----------
const PXI = {
  home: on => `<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="${on ? 'currentColor' : 'none'}"/></svg>`,
  plus: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
  bm: '<svg viewBox="0 0 24 24"><path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
};
// בנק התמונות של הפיד: מקום וכיתוב לכל תמונה
const PXF = {
  beach: ['חוף גורדון, תל אביב', 'מים של אוגוסט באמצע אוקטובר'], bonfire: ['חוף בית ינאי', 'מדורה, גיטרה, ואף אחד לא רוצה ללכת הביתה'], concert: ['פארק הירקון', 'עדיין לא שומעים כלום. שווה כל שנייה'],
  karaoke: ['פלורנטין', 'אל תשאלו מי בחר את השיר'], bar_cheers: ['פלורנטין', 'לחיים על כל מה שעבר השנה'], hiking: ['הר הכרמל', 'בוקר ראשון של חופש'], negev_camp: ['מכתש רמון', 'הכוכבים פה זה משהו אחר'],
  thailand: ['קו פנגן, תאילנד', 'לא חוזרים. כלומר, חוזרים בחמישי'], road_trip: ['כביש 90', 'שלוש שעות, פלייליסט אחד, אפס חרטות'], rooftop: ['גג בתל אביב', 'השקיעה של יום שישי'],
  falafel: ['שוק הכרמל', 'הפלאפל הכי טוב בעיר. ויכוח פתוח'], cafe: ['רוטשילד, תל אביב', 'קפה ראשון, ואז כל השאר'], pier: ['נמל תל אביב', 'רוח, ים ושקט'], eilat: ['אילת', 'שבוע של שמש ובלי תוכניות'],
  kinneret: ['הכנרת', 'בוקר על המים'], stadium: ['בלומפילד', 'איזה ערב. איזה גול'], amsterdam: ['אמסטרדם', 'אופניים, תעלות וגשם קל'], greece: ['סנטוריני, יוון', 'השקיעה הכי יפה בעולם'],
  jaffa_walk: ['יפו העתיקה', 'סמטאות של שבת בבוקר'], board_games: ['בבית', 'ערב משחקים. מישהו מרמה, לא אומרים מי'], run: ['פארק הירקון', '10 ק״מ לפני שהעיר מתעוררת'], carmel_market: ['שוק הכרמל', 'יום שישי בשוק'],
  wedding: ['גני התערוכה', 'רקדנו עד שלוש בבוקר'], birthday: ['בבית', 'עוד שנה. תודה על כל הברכות'], cooking: ['במטבח', 'מתכון של סבתא, ניסיון שלישי'], galilee: ['הגליל העליון', 'ירוק בכל מקום'],
  dog: ['בפארק', 'הבוס האמיתי של הבית'], paris: ['פריז', 'כן, מגדל אייפל. ככה זה'], picnic: ['פארק הירקון', 'פיקניק של שבת'], shakshuka: ['ארוחת בוקר', 'שקשוקה של שבת'], yoga: ['בבוקר', 'נשימה עמוקה לפני שבוע עמוס'],
  balcony: ['במרפסת', 'הקפה של שבע בבוקר'], dead_sea: ['ים המלח', 'צפים ולא חושבים על כלום'], champagne: ['תל אביב', 'יש סיבה לחגוג'], ski_cabin: ['האלפים', 'שלג, אח ושוקו חם'], jaffa_port: ['נמל יפו', 'שקיעה בנמל'],
  bakery: ['המאפייה השכונתית', 'חלות של יום שישי'], salad: ['בצהריים', 'מנסים לאכול בריא. בערך'], haifa: ['חיפה', 'הנוף הזה מהכרמל'], jerusalem: ['ירושלים', 'האור של ירושלים בערב'],
  grandparents: ['אצל סבא וסבתא', 'ארוחת שישי אצל סבתא'], shabbat: ['ארוחת שישי', 'כולם סביב השולחן'], seder: ['ליל הסדר', 'כל המשפחה, שולחן אחד'], sukkah: ['בסוכה', 'הסוכה של השנה'], flowers: ['בגינה', 'הוורדים פרחו'],
  painting: ['בסטודיו', 'ציור ראשון אחרי הרבה שנים'], meditation: ['בבוקר', 'שקט'], rain_window: ['בבית', 'גשם ראשון'], hanukkah: ['חנוכה', 'נר ראשון'],
  office: ['במשרד', 'עוד יום במשרד'], conference: ['כנס בתל אביב', 'הרצאה ראשונה מול 300 איש'], team_win: ['במשרד', 'הצוות הכי טוב שיש'], startup: ['מתחם הייטק', 'לילה לפני השקה'], laptop_cafe: ['בבית קפה', 'עובדים מכל מקום'],
};
const PX_AGE = [
  [30, ['beach', 'bonfire', 'concert', 'karaoke', 'bar_cheers', 'hiking', 'negev_camp', 'thailand', 'road_trip', 'rooftop', 'falafel', 'cafe', 'pier', 'eilat', 'kinneret', 'stadium', 'amsterdam', 'greece', 'jaffa_walk', 'board_games', 'run', 'carmel_market']],
  [50, ['cafe', 'wedding', 'birthday', 'cooking', 'galilee', 'dog', 'paris', 'picnic', 'shakshuka', 'yoga', 'balcony', 'dead_sea', 'champagne', 'ski_cabin', 'jaffa_port', 'bakery', 'hiking', 'haifa', 'jerusalem', 'road_trip', 'greece']],
  [999, ['grandparents', 'shabbat', 'seder', 'sukkah', 'galilee', 'kinneret', 'flowers', 'painting', 'pier', 'bakery', 'cooking', 'jerusalem', 'dead_sea', 'balcony', 'meditation', 'picnic', 'rain_window']],
];
const PX_ROLE = { mom: ['shabbat', 'flowers', 'cooking', 'bakery', 'hanukkah', 'sukkah', 'balcony', 'galilee', 'painting'], coworker: ['office', 'conference', 'team_win', 'startup', 'laptop_cafe'] };
Object.assign(PX_ROLE, { dad: PX_ROLE.mom, boss: PX_ROLE.coworker, oldboss: PX_ROLE.coworker, oldcoworker: PX_ROLE.coworker });
const pxh = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pxAgo = h => (h <= 1 ? 'לפני שעה' : h === 2 ? 'לפני שעתיים' : `לפני ${h} שעות`);
const pxN = n => n.toLocaleString('he-IL');
// האנשים בחיים שלך שיש להם Pixgram: הכי קרובים קודם
function pxPeople() {
  const out = [];
  for (const [k, p] of Object.entries(S.people || {})) {
    if (!p || !p.name || !p.img || p.alive === false || p.group === true || ['pet', 'fling', 'oldfling', 'fallen'].includes(k)) continue;
    out.push({ key: k, p });
  }
  (S.children || []).forEach((c, i) => { if (c && c.img && c.alive !== false && S.age - c.born >= 13) out.push({ key: 'kid' + i, p: c }); });
  return out.sort((a, b) => (b.p.close || 0) - (a.p.close || 0) + ((pxh(a.key + S.age) % 9) - (pxh(b.key + S.age) % 9)));
}
function pxPool(x) {
  const r = x.p.role || x.key;
  if (x.key.startsWith('kid')) return PX_AGE[0][1];
  if (PX_ROLE[r] && pxh(x.p.name + S.age) % 3) return PX_ROLE[r];
  return (PX_AGE.find(([m]) => S.age < m) || PX_AGE[2])[1];
}
// הפיד של השנה: פוסט אחד מכל אדם קרוב, קבוע לאורך השנה
function pxFeed() {
  const ppl = pxPeople().slice(0, 7), used = new Set(), out = [];
  const mine = (S.memories || []).filter(m => m.img && m.age >= S.age - 1).map(m => m.img);
  let tagged = false;
  ppl.forEach((x, n) => {
    const { key, p } = x, h = pxh(key + p.name + S.age), id = S.age + ':' + key;
    let img, loc, cap, tag = false;
    if (!tagged && mine.length && (key === 'partner' || n === 1)) {
      img = mine[h % mine.length]; tag = tagged = true;
      loc = S.abroad || (REGIONS[S.region] || {}).n || ''; cap = `עם ${firstName()}. ${p.g === 'f' ? 'שמחה' : 'שמח'} שהיית שם`;
    } else {
      const pool = pxPool(x).filter(k => !used.has(k)); const k = pool[h % pool.length] || 'cafe';
      used.add(k); img = 'feed/' + k; [loc, cap] = PXF[k] || ['', ''];
      if (String(p.loc || '').startsWith('abroad:')) loc = p.loc.split(':')[1];
    }
    const likers = pxPeople().filter(y => y.key !== key).slice(0, 4).filter((y, j) => (h >> j) & 1).slice(0, 2);
    const liked = !!(S.pxl || {})[id], cnt = 8 + (h % 140) + Math.round((p.close || 50) / 4);
    const rel = relOf(p, key), cl = p.close || 0;
    const note = tag ? (p.g === 'f' ? 'תייגה אותך' : 'תייג אותך') : p.role === 'ex' || key === 'ex' ? 'עדיין עוקבים אחד אחרי השני' : cl >= 80 ? 'קרובים מאוד' : cl < 35 ? 'התרחקתם' : !liked && cl >= 60 ? 'עוד לא עשית לייק' : '';
    out.push({ id, key, p, img, loc, cap, tag, liked, likers, cnt: cnt + (liked ? 1 : 0), cm: 2 + (h % 19), ago: 1 + (h % 20), chip: [rel, note].filter(Boolean).join(' · '), ex: p.role === 'ex' || key === 'ex' });
  });
  return out;
}
const pxRing = (img, cls = '', seen) => `<span class="pxg-ring ${seen ? 'seen' : ''} ${cls}"><img src="${IMG(img)}" alt=""></span>`;
function pxPost(x) {
  const lk = x.likers.length ? `${x.likers.map(y => `<img src="${IMG(y.p.img)}" alt="">`).join('')}<span><b>${esc(x.likers[0].p.name)}</b> ועוד ${pxN(x.cnt - 1)} אהבו את הפוסט</span>` : `<span><b>${pxN(x.cnt)}</b> לייקים</span>`;
  return `<article class="pxg-post"><div class="pxg-ph">${pxRing(x.p.img)}<div class="t"><b>${esc(x.p.name)}</b><small>${esc(x.loc)}</small></div><span class="dots">···</span></div>
    <img class="pxg-im" src="${IMG(x.img)}" alt="">
    <div class="pxg-ac"><button class="lk ${x.liked ? 'on' : ''}" data-pxlike="${x.id}" aria-label="לייק">${PXI.heart}</button><button data-chat="${x.key}" aria-label="תגובה">${PXI.chat}</button><button data-chat="${x.key}" aria-label="שליחה">${PXI.send}</button><span class="sv">${PXI.bm}</span></div>
    <div class="pxg-tx"><div class="likes">${lk}</div><b>${esc(x.p.name)}</b> ${esc(x.cap)}<div class="cm">${x.cm > 1 ? `לצפייה בכל ${x.cm} התגובות` : 'לצפייה בתגובה'} · ${pxAgo(x.ago)}</div>${x.chip ? `<span class="pxg-rel ${x.ex ? 'ex' : ''}">${esc(x.chip)}</span>` : ''}</div></article>`;
}
// הסטוריז של החברים: שתי תמונות לכל אחד, מתאימות לגיל
function pxFriendStories() {
  return pxPeople().slice(0, 9).map(x => {
    const pool = pxPool(x), h = pxh('st' + x.key + S.age);
    const a = pool[h % pool.length], b = pool[(h >>> 4) % pool.length] === a ? pool[(h % pool.length + 1) % pool.length] : pool[(h >>> 4) % pool.length];
    return { ...x, imgs: ['feed/' + a, 'feed/' + b], seen: (S.pxSeen || {})[x.key] === S.age, ago: 1 + (h % 18) };
  });
}
function pxStoriesRow() {
  const mine = S.stories || [], last = mine.length - 1, fresh = last >= 0 && !mine[last].seen;
  const me = `<button class="me" ${last >= 0 ? `data-story="${last}"` : 'data-pxtab="new"'}>${pxRing(S.img, 'me', !fresh)}<i>+</i><b>הסטורי שלך</b></button>`;
  const fs = pxFriendStories();
  return `<div class="pxg-strow">${me}${fs.filter(f => !f.seen).concat(fs.filter(f => f.seen)).map(f => `<button data-fst="${f.key}">${pxRing(f.p.img, '', f.seen)}<b>${esc(f.p.name.split(' ')[0])}</b></button>`).join('')}</div>`;
}
const pxReqs = () => (S.notifs || []).filter(n => n.req && !n.done);
function pxHead() {
  const dot = pxReqs().length || (S.inbox || []).some(x => x.kind === 'insta');
  return `<div class="pxg-h"><button class="hi" data-pxtab="act" aria-label="התראות">${PXI.heart}${dot ? '<em></em>' : ''}</button><img class="pxg-wm" src="img/ui/pixgram_logo.svg" alt="Pixgram"><button class="hi bk" data-go="home" aria-label="חזרה">${PXI.back}</button></div>`;
}
function pxTabs(t) {
  const T = [['feed', PXI.home(t === 'feed')], ['new', PXI.plus], ['dm', PXI.send], ['act', PXI.heart]];
  return `<div class="pxg-fade"></div><nav class="pxg-tabs">${T.map(([k, ic]) => `<button class="${t === k ? 'on' : ''}" data-pxtab="${k}" aria-label="${k}">${ic}${k === 'act' && pxReqs().length ? '<i></i>' : ''}</button>`).join('')}<button class="av ${t === 'me' ? 'on' : ''}" data-pxtab="me" aria-label="פרופיל"><img src="${IMG(S.img)}" alt=""></button></nav>`;
}
function pxBio() {
  const j = S.job;
  const w = j ? `${E.g(S, j.spec)} ב${j.company}` : S.study ? `${G('סטודנט', 'סטודנטית')} · ${QUALS[S.study.q].s || QUALS[S.study.q].n}` : '';
  const where = S.abroad || (REGIONS[S.region] || {}).n || '';
  const P = S.people.partner && S.people.partner.alive !== false ? S.people.partner : null;
  return [[w, where].filter(Boolean).join(' · '), P ? `${G('בזוגיות עם', 'בזוגיות עם')} ${P.name}` : ''].filter(Boolean).map(esc).join('<br>');
}
function instaView() {
  const t = V.pt || 'feed', pend = (S.inbox || []).map((it, i) => ({ it, i })).filter(x => x.it.kind === 'insta');
  const left = E.postsLeft(S);
  const pics = [...new Set((S.memories || []).filter(m => m.img).map(m => m.img))].slice(-9).reverse();
  let body = '';
  if (t === 'feed') {
    const rq = pxReqs();
    body = `${pxStoriesRow()}${rq.length ? `<button class="pxg-rq" data-pxtab="act"><span class="lt">${esc(rq[0].req.name[0])}</span><span><b>בקשות מעקב</b><small>${esc(rq[0].req.name)}${rq.length > 1 ? ` ועוד ${rq.length - 1}` : ''}</small></span><em>${rq.length}</em></button>` : ''}
      ${pxFeed().map(pxPost).join('') || `<p class="pxg-empty">עוד אין פה אף אחד. כל אדם שנכנס לחיים שלך יופיע בפיד</p>`}`;
  } else if (t === 'me') {
    // הגריד הוא היומן של החיים: הפוסטים שלך, ואחריהם כל רגע מהחיים שיש לו תמונה
    const fol = Math.round(180 + S.network * 4), mems = (S.memories || []).map((m, i) => ({ m, i })).filter(x => x.m.img);
    const pimg = new Set(S.posts.map(x => x.img));
    const grid = [...S.posts.map(x => ({ img: x.img, likes: x.likes })), ...mems.slice().reverse().filter(x => !pimg.has(x.m.img)).map(x => ({ img: x.m.img, likes: 12 + pxh(x.m.img + x.m.age) % 90 + Math.round((S.followers || 0) / 40), ph: x.i }))];
    const HLC = [[/^(love|m_date|m_wedding)/, 'אהבה'], [/wedding|chuppah/, 'חתונות'], [/^(trip|feed\/(greece|paris|amsterdam|thailand|machu|eilat|dead_sea))/, 'טיולים'], [/career|job|office/, 'עבודה'], [/kids|newborn|baby/, 'ילדים'], [/home|keys|moving/, 'בית'], [/army/, 'צבא'], [/graduat|diploma|study/, 'תואר'], [/cake|birthday|bday/, 'ימי הולדת']];
    const hl = []; for (const x of mems.slice().reverse()) { const c = HLC.find(h => h[0].test(x.m.img)); if (c && !hl.some(h => h.n === c[1])) hl.push({ n: c[1], img: x.m.img, i: x.i }); if (hl.length >= 5) break; }
    const sts = (S.stories || []).map((st, q) => [st, q]).reverse().slice(0, 3);
    body = `<div class="pxg-prof"><div class="top">${pxRing(S.img, 'big', (S.stories || []).every(s => s.seen))}<div class="nums"><div><b>${pxN(grid.length)}</b><small>פוסטים</small></div><div><b>${pxN(S.followers)}</b><small>עוקבים</small></div><div><b>${pxN(fol)}</b><small>במעקב</small></div></div></div>
      <h2>${esc(S.fullName || S.name)}</h2><p>${pxBio()}</p><div class="bt"><button data-pxtab="new">פוסט חדש</button><button data-pxtab="dm">הודעות</button></div></div>
      ${sts.length || hl.length ? `<div class="pxg-hl">${sts.map(([st, q]) => `<button data-story="${q}"><img src="${IMG(st.img || S.img)}" alt=""><b>${st.year}</b></button>`).join('')}${hl.map(h => `<button data-ph="${h.i}"><img src="${IMG(h.img)}" alt=""><b>${h.n}</b></button>`).join('')}</div>` : ''}
      ${grid.length ? `<div class="pxg-grid">${grid.map(x => `<span ${x.ph != null ? `data-ph="${x.ph}" role="button"` : ''}><img src="${IMG(x.img)}" alt=""><i>${PXI.heart}${pxN(x.likes)}</i></span>`).join('')}</div>` : `<div class="pxg-none"><b>עוד אין פוסטים</b><small>כל רגע מהחיים יכול להפוך לפוסט</small><button data-pxtab="new">לפרסם פוסט ראשון</button></div>`}`;
  } else if (t === 'new') {
    draft ||= { type: 'life', img: pics[0] || S.img };
    body = `<div class="pxg-new"><h2>פוסט חדש</h2><img class="pv" src="${IMG(draft.img)}" alt="">
      <div class="picks">${pics.map(p => `<button class="${draft.img === p ? 'on' : ''}" data-pimg="${p}"><img src="${IMG(p)}" alt=""></button>`).join('') || '<small>אין עדיין תמונות בגלריה</small>'}</div>
      <div class="types">${E.POST_TYPES.map(x => `<button class="${draft.type === x.id ? 'on' : ''}" data-ptype="${x.id}">${esc(x.n)}</button>`).join('')}</div>
      <small class="lft">${left ? `נשארו ${left} פוסטים השנה, לפי הזמן לעצמך בהעדפות` : 'אין יותר זמן לתוכן השנה'}</small>
      <button class="go" id="publish" ${left ? '' : 'disabled'}>שיתוף</button></div>`;
  } else if (t === 'dm') {
    body = `<h2 class="pxg-t">הודעות</h2><div class="pxg-list">${pxPeople().slice(0, 12).map(({ key, p }) => { const m = (S.chats || {})[key] || [], l = m[m.length - 1]; return `<button class="r" data-chat="${key}"><img src="${IMG(p.img)}" alt=""><span class="t"><b>${esc(p.name)}</b><small>${l ? esc((l.f === 'm' ? G('אתה: ', 'את: ') : '') + short(l.x || 'תמונה', 40)) : esc(relOf(p, key) || 'אפשר לשלוח הודעה')}</small></span>${l && l.f !== 'm' && l.a === S.age ? '<em></em>' : ''}</button>`; }).join('') || '<p class="pxg-empty">אין עדיין הודעות</p>'}</div>`;
  } else {
    const rq = pxReqs(), lastPost = S.posts[0], fans = pxPeople().slice(0, 3);
    const stn = (S.notifs || []).filter(n => n.app === 'insta' && n.story != null && (S.stories || [])[n.story]).slice(-3).reverse();
    body = `<h2 class="pxg-t">התראות</h2>
      ${rq.length ? `<h3 class="pxg-s">בקשות מעקב</h3><div class="pxg-list">${rq.map(n => `<div class="r"><span class="lt">${esc(n.req.name[0])}</span><span class="t"><b>${esc(n.req.name)}</b><small>${n.req.g === 'f' ? 'רוצה לעקוב אחריך' : 'רוצה לעקוב אחריך'}</small></span><button class="ok" data-igreq="${n.id}:1">אישור</button><button class="no" data-igreq="${n.id}:0">מחיקה</button></div>`).join('')}</div>` : ''}
      ${pend.length ? `<h3 class="pxg-s">מחכה לך</h3><div class="pxg-list">${pend.map(({ it, i }) => `<button class="r" data-open="${i}"><span class="lt">${PXI.heart}</span><span class="t"><b>Pixgram</b><small>${esc(itemInfo(it).text)}</small></span></button>`).join('')}</div>` : ''}
      <h3 class="pxg-s">השנה</h3><div class="pxg-list">
        ${stn.map(n => `<button class="r" data-story="${n.story}">${pxRing(S.img)}<span class="t"><b>הסטורי שלך</b><small>${esc(n.x)}</small></span></button>`).join('')}
        ${lastPost && fans.length ? `<div class="r"><img src="${IMG(fans[0].p.img)}" alt=""><span class="t"><b>${esc(fans[0].p.name)}</b><small>${fans.length > 1 ? `ועוד ${pxN(Math.max(1, lastPost.likes - 1))} ` : ''}אהבו את הפוסט שלך</small></span><img class="th" src="${IMG(lastPost.img)}" alt=""></div>` : ''}
        ${fans.slice(1).map(({ p }) => `<div class="r"><img src="${IMG(p.img)}" alt=""><span class="t"><b>${esc(p.name)}</b><small>${p.g === 'f' ? 'צפתה' : 'צפה'} בסטורי שלך</small></span></div>`).join('')}
        <div class="r"><span class="lt">${PXI.eye}</span><span class="t"><b>${pxN(S.followers)} עוקבים</b><small>${G('כל פוסט שלך מגיע אליהם', 'כל פוסט שלך מגיע אליהם')}</small></span></div></div>`;
  }
  return `<div class="screen home2 ap pxg">${statusbar()}${pxHead()}
    <div class="scroll pxg-scroll">${toast ? `<div class="pxg-toast">${esc(toast)}</div>` : ''}${body}</div>${pxTabs(t)}</div>`;
}

// ---------- GPS ----------
const PIN = { north: [60, 21], haifa: [45, 27], sharon: [42, 37], center: [41, 43], jlm: [54, 46], south: [46, 66] };
const DIST = r => (r === S.region ? 'קרוב, באותו אזור' : { 'center-sharon': '25 דק׳', 'center-jlm': '50 דק׳', 'center-haifa': 'שעה וחצי', 'center-north': 'שעתיים', 'center-south': 'שעה וחצי', 'sharon-haifa': 'שעה', 'sharon-north': 'שעה וחצי', 'jlm-south': 'שעה וחצי', 'haifa-north': '50 דק׳', 'jlm-haifa': 'שעתיים', 'jlm-north': 'שעתיים וחצי', 'haifa-south': 'שעתיים וחצי', 'north-south': '3.5 שעות', 'sharon-jlm': 'שעה', 'sharon-south': 'שעה וחצי', 'center-center': '' }[[S.region, r].sort().join('-')] || 'רחוק');
function gpsView() {
  const ppl = [{ key: 'me', name: G('אני', 'אני'), img: S.img, loc: S.region }, ...circle().filter(p => p.role !== 'pet').map(p => ({ ...p, loc: p.loc || (p.key.startsWith('kid') ? S.region : S.region) }))];
  const byLoc = {};
  ppl.forEach(p => { (byLoc[p.loc] ||= []).push(p); });
  const pins = Object.entries(byLoc).filter(([l]) => PIN[l]).map(([l, arr]) => `<div class="pin" style="right:${100 - PIN[l][0]}%;top:${PIN[l][1]}%"><div class="pstack">${arr.sort((x, y) => (x.key === 'me' ? -1 : y.key === 'me' ? 1 : 0)).slice(0, 3).map(p => av(p, 'pinav ' + (p.key === 'me' ? 'me' : ''))).join('')}${arr.length > 3 ? `<span class="pmore">+${arr.length - 3}</span>` : ''}</div><small>${esc(REGIONS[l].n)}</small></div>`).join('');
  const abroad = ppl.filter(p => String(p.loc).startsWith('abroad'));
  return `<div class="screen gps home2 ap lt">${statusbar()}${bar('GPS', 'gp')}
    <div class="scroll"><div class="map"><img src="${IMG('r_map')}" alt="מפת ישראל">${pins}</div>
      ${abroad.length ? `<h3>בחו"ל</h3>${abroad.map(p => `<div class="row">${av(p)}<span><b>${esc(p.name)}</b><small>${esc(regionName(p.loc))}</small></span></div>`).join('')}` : ''}
      <h3>כמה זמן נסיעה ממך</h3>${ppl.filter(p => p.key !== 'me' && PIN[p.loc]).map(p => `<div class="row">${av(p)}<span><b>${esc(p.name)}</b><small>${esc(REGIONS[p.loc].n)} · ${esc(DIST(p.loc))}</small></span></div>`).join('')}
      <p class="sub">מי שגר רחוק מתרחק קצת כל שנה, אלא אם מתקשרים ונפגשים.</p></div></div>`;
}

// ---------- אנשי קשר ----------
const TRAIT_TXT = { loyal: ['קשה לך עם מחויבות', 'נאמנות היא ערך עליון'], ambition: ['לא רודף/ת אחרי קריירה', 'שאפתן/ית'], social: ['אוהב/ת שקט', 'חברותי/ת מאוד'], risk: ['זהיר/ה', 'אוהב/ת סיכונים'], creative: ['מעשי/ת', 'יצירתי/ת'] };
const gs = t => t.replace(/(\S+)\/(ת|ית|ה)/g, (m, a, b) => (S.gender === 'f' ? (b === 'ה' ? a + 'ה' : b === 'ית' ? a + 'ית' : a + 'ת') : a));
// ---------- מסגרת לאפליקציות בהירות: כותרת גדולה, כרטיסים לבנים ושורה תחתונה ----------
const SV = n => `<svg viewBox="0 0 24 24">${SVG[n] || ''}</svg>`;
const CHEV = '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
function dockBar(active) {
  return `<div class="h-dock">${DOCK.map(([k, ic, n]) => `<button class="tab ${k === active ? 'on' : ''}" data-app="${k === active ? 'home' : k}"><span class="ti"><img src="img/ui/ic_${ic}.webp" alt=""></span>${n}</button>`).join('')}</div>`;
}
const apHead = (title, sub, act = '', subCls = '') => `<div class="ap-hd"><div><h1>${title}</h1>${sub ? `<small class="${subCls}">${sub}</small>` : ''}</div>${act}</div>`;
const whenAge = a => (a == null ? '' : a >= S.age ? 'השנה' : E.agoText(S.age - a));
const avg = (p, cls = '') => p && p.group === true ? `<span class="av grp ${cls}">${SV('users')}</span>` : av(p, cls);
function whatsappList() {
  const waiting = (S.inbox || []).map((it, i) => ({ it, i })).filter(x => x.it.kind === 'chat');
  const pings = S.pings || [];
  const rows = Object.entries(S.chats).filter(([, m]) => m.length).map(([k, m]) => ({ k, p: personByKey(k) || S.people.oldfriend || S.people.ex || { name: '?' }, last: m[m.length - 1] })).sort((a, b) => b.last.a - a.last.a);
  const nNew = waiting.length + pings.length, left = SO.msgsLeft(S);
  const row = (attr, p, rel, text, when, unread) => `<button class="ap-row" ${attr}>${avg(p)}<span class="t"><b>${esc(p.name)}${rel ? ` <i>· ${esc(rel)}</i>` : ''}</b><small class="${unread ? 'ty' : ''}">${text}</small></span><span class="m"><time class="${unread ? 'g' : ''}">${when}</time>${unread ? '<em>1</em>' : ''}</span></button>`;
  const fresh = [...pings.map((pg, i) => { const w = personByKey(pg.key) || { name: '?' }; return row(`data-ping="${i}"`, w, w.group ? 'קבוצה' : relOf(w, pg.key), raw(esc(pg.x)), 'עכשיו', 1); }),
    ...waiting.map(({ it, i }) => { const inf = itemInfo(it); return row(`data-open="${i}"`, inf.who || { name: inf.from }, '', inf.chat ? raw(esc(inf.text)) : esc(inf.text), 'עכשיו', 1); })].join('');
  const me = G('אתה', 'את');
  const old = rows.map(r => row(`data-chat="${r.k}"`, r.p, r.p.group === true ? 'קבוצה' : relOf(r.p, r.k), raw(esc((r.last.f === 'm' ? me + ': ' : '') + r.last.x)), whenAge(r.last.a), 0)).join('');
  return `<div class="screen home2 ap">${statusbar()}${apHead('צ׳אטים', nNew ? `${nNew} ${nNew === 1 ? 'הודעה חדשה' : 'הודעות חדשות'}` : 'אין הודעות חדשות', `<button class="ap-act" data-app="newmsg" aria-label="הודעה חדשה">${SV('pen-line')}</button>`, nNew ? 'g' : '')}
    <div class="h-scroll">${fresh ? `<div class="ap-sh"><h3>מחכות לתשובה</h3></div><div class="ap-card">${fresh}</div>` : ''}
      <div class="ap-sh"><h3>שיחות אחרונות</h3><span>${left ? `עוד ${left} הודעות יזומות השנה` : 'נגמרו ההודעות היזומות לשנה'}</span></div>
      ${old ? `<div class="ap-card">${old}</div>` : '<p class="ap-empty">עוד אין שיחות.</p>'}</div>${dockBar('whatsapp')}</div>`;
}
function newMsgView() {
  const left = SO.msgsLeft(S);
  const rows = SO.contacts(S).map(k => ({ k, p: personByKey(k) })).filter(x => x.p);
  return `<div class="screen home2 ap">${statusbar()}<div class="ap-nav"><button class="ap-bk" data-go="whatsapp" aria-label="חזרה">${CHEV}</button><h1>הודעה חדשה</h1></div>
    <div class="h-scroll"><div class="ap-sh"><h3>למי לכתוב?</h3><span>${left ? `נשארו ${left} השנה` : 'נגמרו להשנה'}</span></div>
    <div class="ap-card">${rows.map(({ k, p }) => { const d = SO.sentTo(S, k); return `<button class="ap-row" data-chat="${k}">${avg(p)}<span class="t"><b>${esc(p.name)} <i>· ${esc(relOf(p, k))}</i></b><small>${d ? G('כבר כתבת השנה', 'כבר כתבת השנה') : 'לכתוב משהו'}</small></span><span class="ap-pill ${d ? 'off' : ''}">${d ? 'נשלח' : 'לכתוב'}</span></button>`; }).join('')}</div></div>${dockBar('whatsapp')}</div>`;
}
// ---------- אנשי קשר: לאחרונה, ואז כולם לפי קבוצות ----------
const closeWord = c => c >= 80 ? ['קרובים מאוד', 'up'] : c >= 60 ? ['קרובים', 'up'] : c >= 40 ? ['בסדר', ''] : ['מתרחקים', 'dn'];
function contactsView() {
  const left = E.actionsLeft(S), P = S.people;
  const fam = ['mom', 'dad', 'sib'].map(k => P[k] && P[k].alive !== false ? { key: k, ...P[k] } : null).filter(Boolean).concat(S.children.map((k, i) => ({ key: 'kid' + i, ...k })));
  const love = P.partner ? [{ key: 'partner', ...P.partner }] : [];
  const fr = ['friend', 'buddy2', 'buddy3'].map(k => P[k] && P[k].alive !== false ? { key: k, ...P[k] } : null).filter(Boolean);
  const work = ['boss', 'coworker'].map(k => P[k] ? { key: k, ...P[k] } : null).filter(Boolean);
  const all = [...love, ...fam, ...fr, ...work];
  const lastA = k => { const m = S.chats[k] || []; return m.length ? m[m.length - 1].a : -1; };
  const recent = [...all].sort((a, b) => lastA(b.key) - lastA(a.key)).slice(0, 5);
  const sec = (title, arr) => arr.length ? `<div class="ap-sh"><h3>${title}</h3><span>${arr.length}</span></div><div class="ap-card">${arr.map(p => {
    const called = (S.acts.calls || []).includes(p.key), [w, cl] = closeWord(p.close || 0);
    const age = p.key.startsWith('kid') ? E.kidAge(S, p) : p.age;
    return `<div class="ap-row"><button class="ap-who" data-chat="${p.key}">${av(p)}<span class="t"><b>${esc(p.name)} <i>· ${esc(relOf(p, p.key))}</i></b><small><span class="${cl}">${w}</span>${age ? ` · גיל ${age}` : ''}${p.loc && p.loc !== S.region ? ' · ' + esc(regionName(p.loc)) : ''}</small></span></button>
      ${p.role !== 'pet' ? `<button class="ap-call ${called ? 'done' : ''}" data-call="${p.key}" ${called || !left ? 'disabled' : ''} aria-label="להתקשר">${SV(called ? 'check' : 'phone')}</button>` : ''}</div>`; }).join('')}</div>` : '';
  const traits = Object.entries(S.traits || {}).map(([k, v]) => gs(TRAIT_TXT[k][v >= 55 ? 1 : 0]));
  return `<div class="screen home2 ap">${statusbar()}${apHead('אנשי קשר', `${all.length} אנשים בחיים שלך · ${left ? `עוד ${left} שיחות השנה` : 'אין זמן לעוד שיחות השנה'}`)}
    <div class="h-scroll">${toast ? `<div class="ap-toast">${esc(toast)}</div>` : ''}
      ${recent.length ? `<div class="ap-sh"><h3>לאחרונה</h3></div><div class="ap-card ap-rec">${recent.map(p => `<button data-chat="${p.key}">${av(p)}<b>${esc(p.name)}</b><small>${lastA(p.key) >= 0 ? whenAge(lastA(p.key)) : relOf(p, p.key)}</small></button>`).join('')}</div>` : ''}
      ${sec('זוגיות', love)}${sec('משפחה', fam)}${sec('חברים', fr)}${sec('עבודה', work)}
      <div class="ap-sh"><h3>${G('אני', 'אני')}</h3></div><div class="ap-card"><div class="ap-row">${av({ img: S.img })}<span class="t"><b>${esc(S.fullName)}</b><small>${esc(traits.join(' · '))}${S.hobby ? ' · ' + HOBBIES[S.hobby].n : ''}</small></span></div></div>
      <p class="ap-note">כל שיחה מקרבת. כמה שיחות יש בשנה תלוי בזמן שהקדשת למשפחה ולחברים.</p></div>${dockBar('contacts')}</div>`;
}

// ---------- טיסות ----------
function flightsView() {
  const left = AP.tripsLeft(S);
  if (V.fres) { const r = V.fres; return `<div class="screen flights home2 ap lt">${statusbar()}${bar('✈️ טיסות', 'fl')}<div class="scroll"><div class="tripres" style="--bg:url('${IMG(r.d.img)}')"><div><span class="fl">${r.d.flag}</span><h2>${esc(r.d.n)}</h2><small>${r.d.days} ימים · ${K(r.cost)}</small></div></div><p class="triptext">${esc(r.text)}</p><button class="cta" data-fclose="1">חזרה הביתה ←</button></div></div>`; }
  const d = V.fd && AP.DESTS.find(x => x.id === V.fd);
  if (d) {
    const opts = [['alone', 'לבד'], ['partner', S.people.partner ? S.people.partner.name : null], ['friends', 'עם החבר\'ה'], ['family', S.kids ? 'כל המשפחה' : null], ['parents', E.who(S, 'mom') || E.who(S, 'dad') ? 'עם ההורים' : null]].filter(o => o[1]);
    if (!V.fw || !opts.find(o => o[0] === V.fw)) V.fw = S.people.partner ? 'partner' : 'alone';
    const fa = V.fa || [], cost = AP.tripPrice(S, d, V.fw), ok = E.canAfford(S, cost) && left;
    return `<div class="screen flights home2 ap lt">${statusbar()}<div class="bar fl"><button class="back" data-fd="">→</button><b class="ttl">${d.flag} ${esc(d.n)}</b></div><div class="scroll">
      <div class="triphero" style="--bg:url('${IMG(d.img)}')"><div><b>${esc(d.n)}</b><small>${d.days} ימים · ${esc(E.g(S, d.blurb))}</small></div></div>
      <h3>מה עושים שם? <small>${G('בחר', 'בחרי')} עד שניים</small></h3>
      <div class="tacts">${d.acts.map((x, i) => `<button class="${fa.includes(i) ? 'on' : ''}" data-tact="${i}"><span>${x[0]}</span><b>${esc(x[1])}</b></button>`).join('')}</div>
      <h3>עם מי?</h3><div class="ptypes">${opts.map(([k, n]) => `<button class="${V.fw === k ? 'on' : ''}" data-tw="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="bigrow"><span>טיסות, מלון, אוכל ובילויים</span><b class="num">${K(cost)}</b><small>בחשבון: ${K(S.money)}</small></div>
      <button class="cta" id="book2" ${ok && fa.length ? '' : 'disabled'}>${!left ? 'כבר טסת פעמיים השנה' : !fa.length ? G('בחר', 'בחרי') + ' מה עושים שם' : ok ? 'להזמין ולטוס ✈️' : 'אין מסגרת לטיול הזה'}</button></div></div>`;
  }
  return `<div class="screen flights home2 ap lt">${statusbar()}${bar('✈️ טיסות', 'fl', 'home', `<small class="cnt">${left ? `עוד ${left} טיולים השנה` : 'מספיק טיולים להשנה'}</small>`)}<div class="scroll">
    <div class="dgrid">${AP.DESTS.map(x => `<button class="dcard" data-fd="${x.id}" style="--bg:url('${IMG(x.img)}')"><span class="fl">${x.flag}</span><b>${esc(x.n)}</b><small>${x.days} ימים · ${K(Math.round(x.cost * E.LIFESTYLE[(S.plan || E.DEFAULT_PLAN).life].mult / 100) * 100)} לאדם</small></button>`).join('')}</div>
    <p class="sub">המחירים כוללים טיסה, מלון, אוכל ובילויים, לפי רמת החיים שבחרת.</p>
    ${!S.abroad && S.seen.ab_dream == null && S.age >= 24 ? '<button class="ghost" data-abroad="1">🌍 לעזוב הכול ולעבור לגור בחו"ל</button>' : ''}</div></div>`;
}

// ---------- הימורים: לוטו (sketch_lotto.html) וחישגד ----------
const LO_COL = ['#ff7a5a', '#ff9f1c', '#ffd23f', '#5fd38a', '#5aa9ff', '#b48cff'];
const LO_ORD = ['הראשון', 'השני', 'השלישי', 'הרביעי', 'החמישי', 'השישי'];
const loBall = (n, i, cls = '') => `<span class="ball ${cls}" style="--c:${LO_COL[i % 6]}">${n}</span>`;
const loHits = (k, sh) => (k === 0 ? (sh ? 'רק החזק' : 'עוד אין פגיעות') : (k === 1 ? 'פגיעה אחת' : `${k} פגיעות`) + (sh ? ' + החזק' : ''));
const loTix = () => { if (!Array.isArray(V.tix) || !V.tix.length) { V.tix = [{ n: [], s: 0 }]; V.ti = 0; } V.ti = Math.min(V.ti || 0, V.tix.length - 1); return V.tix; };
let loTimer = null;
function lottoView() {
  if (V.lt === 'scratch') return scratchView();
  if (AP.lottoStale(S)) AP.lottoResolve(S);
  const L = S.lastLotto, PD = AP.lottoPending(S);
  if (!V.lv && PD) V.lv = 'wait';
  if (V.lv === 'wait' && !PD) V.lv = null;
  if (!V.lv && L && !L.seen && L.age === S.age) { V.lv = 'draw'; V.lstep = 0; }
  if ((V.lv === 'draw' || V.lv === 'res') && !(L && L.tix)) V.lv = null;
  const pend = V.lv === 'draw' && L && !L.seen ? L.prize : 0;
  const hdr = `<div class="ap-nav lo-hdr"><button class="ap-bk" data-go="home" aria-label="חזרה">${CHEV}</button><img src="img/ui/lotto_logo.webp" alt=""><h1>לוטו</h1><span class="lo-bal">בחשבון: <b>${E.shekel(S.money - pend)}</b></span></div>`;
  const jack = `<b class="lo-jk">${AP.LOTTO_JACKPOT / 1e6}<span>מיליון ₪</span></b>`;
  let body = '', cta = '';
  if (V.lv === 'draw') {
    const step = V.lstep || 0, drawnSet = L.order.slice(0, Math.min(step, 6));
    const decoys = Array.from({ length: 37 }, (_, i) => i + 1).filter(x => !L.order.includes(x)).sort((a, b) => ((a * 7 + L.id * 5) % 37) - ((b * 7 + L.id * 5) % 37)).slice(0, 6);
    const drum = [...L.order, ...decoys].sort((a, b) => ((a * 11) % 37) - ((b * 11) % 37));
    const POS = [[22, 30], [130, 22], [78, 70], [160, 96], [34, 132], [104, 150], [166, 166], [60, 176], [122, 104], [14, 82], [176, 40], [92, 14]];
    const slots = L.order.map((x, i) => (i < step ? loBall(x, i, L.tix.some(t => t.n.includes(x)) ? 'hit in' : 'in') : '<span class="ball e">?</span>')).join('') + (step > 6 ? `<span class="ball g in ${L.tix.some(t => t.sh) ? 'hit' : ''}" style="--c:#f5b800">${L.ds}</span>` : '<span class="ball g e">?</span>');
    const done = step > 6;
    body = `<div class="lo-stage" id="lo-draw" data-id="${L.id}"><div class="top3"><span class="tag"><i></i>שידור חי</span><span class="jk">פרס גדול: ${AP.LOTTO_JACKPOT / 1e6} מיליון ₪</span></div>
      <h2 id="lo-h">${done ? 'ההגרלה הסתיימה' : step ? 'ההגרלה בעיצומה' : 'ההגרלה מתחילה'}</h2><p id="lo-p">${done ? 'רגע, בודקים את הטופס' : step < 6 ? `הכדור ${LO_ORD[step]} בדרך...` : 'והמספר החזק...'}</p>
      <div class="lo-spot" id="lo-spot">${step && step <= 6 ? loBall(L.order[step - 1], step - 1, 'big') : '<span class="ball big e">?</span>'}</div>
      <div class="lo-drawn" id="lo-drawn">${slots}</div></div>
      ${L.tix.map((t, k) => { const hits = t.n.filter(x => drawnSet.includes(x)).length, sh = done && t.sh; return `<div class="lo-mine"><h4><span>${L.tix.length > 1 ? `טופס ${k + 1}` : 'הטופס שלך'}</span><span data-lh="${k}">${loHits(hits, sh)}</span></h4><div class="lo-row">${[...t.n].sort((a, b) => a - b).map(x => `<span class="${drawnSet.includes(x) ? 'hit' : ''}" data-tn="${x}">${x}</span>`).join('')}<span class="st ${sh ? 'hit' : ''}" data-ts="${t.s}">${t.s}</span></div></div>`; }).join('')}`;
  } else if (V.lv === 'res') {
    const st = AP.lottoStats(S), left = AP.gambleLeft(S), paused = AP.lottoPaused(S);
    const sel = `<div class="lo-sel">${L.draw.map((x, i) => loBall(x, i)).join('')}${loBall(L.ds, 0, 'g')}</div>`;
    if (L.prize) {
      const note = L.prize >= 1000000 ? 'החיים שלך השתנו הרגע.<br>אולי כדאי לדבר עם יועץ לפני שקונים יאכטה' : L.prize >= 6000 ? 'לא המיליונים, אבל חופשה ביוון<br>יכולה להיות על חשבון הלוטו' : L.prize >= 200 ? 'ארוחה טובה בחוץ<br>על חשבון הלוטו' : 'לא משנה חיים, אבל הטופס<br>החזיר את עצמו';
      body = `<div class="lo-win"><div class="big">${L.hit} מספרים${L.sh ? ' והמספר החזק' : ''}</div><h2>זכית!</h2><div class="sum">${E.shekel(L.prize)}</div>${sel}</div>
        <div class="lo-fx"><div><em>נכנס לחשבון</em><strong>+${E.shekel(L.prize)}</strong></div><div><em>אושר</em><strong>+${L.hap}</strong></div></div>
        <p class="lo-note">${note}</p>`;
      cta = `<div class="lo-cta"><button class="a" data-lshare="1" ${L.shared ? 'disabled' : ''}>${L.shared ? 'שיתפת' : 'לשתף'}</button><button class="b" data-lbank="1">להעביר לחשבון</button></div>`;
    } else {
      const heavy = st.tickets >= 6 || L.tix.length >= 3, broke = S.money < 0;
      const warn = broke ? `${G('אתה', 'את')} במינוס, וכל טופס מעמיק אותו. הלוטו הוא בשביל הכיף, לא דרך לצאת מחובות.` : heavy ? `שמנו לב ש${G('אתה ממלא', 'את ממלאת')} יותר טפסים מהרגיל. הלוטו הוא בשביל הכיף, לא תוכנית חיסכון.` : '';
      body = `<div class="lo-lose">${sel}<h2>הפעם לא</h2><p>${L.hit === 0 ? 'אף מספר לא פגע' : L.hit === 1 ? 'פגעת במספר אחד' : `פגעת ב-${L.hit} מספרים`}${L.sh ? ' ובמספר החזק' : ''}. צריך לפחות 3 כדי לזכות</p></div>
        <div class="lo-w lo-stat"><div class="r"><span>הוצאת על לוטו החודש</span><b class="m">−${E.shekel(st.month)}</b></div><div class="r"><span>מתחילת השנה</span><b class="m">−${E.shekel(st.year)}</b></div><div class="r"><span>זכית מתחילת השנה</span><b>${E.shekel(st.wonYear)}</b></div></div>
        ${warn ? `<div class="lo-warn">${warn}</div>` : ''}`;
      cta = `<div class="lo-cta"><button class="a" data-lpause="1" ${paused ? 'disabled' : ''}>להפסיק לחודש</button><button class="b" data-lnew="1" ${left && !paused ? '' : 'disabled'}>טופס חדש · ₪${AP.LOTTO_PRICE}</button></div>`;
    }
  } else if (V.lv === 'wait') {
    // הטופס נשלח: ההגרלה רק בערב, אחרי ההחלטה הבאה (lottoStale)
    const left = AP.gambleLeft(S), more = PD.tix.length < 3 && left > 0 && !AP.lottoPaused(S);
    body = `<div class="lo-jack"><small>נשלח · ההגרלה הערב ב-21:45</small>${jack}<p>${PD.tix.length === 1 ? 'הטופס שלך בפנים' : `${PD.tix.length} טפסים בפנים`}. בהצלחה</p></div>
      ${PD.tix.map((t, k) => `<div class="lo-mine"><h4><span>${PD.tix.length > 1 ? `טופס ${k + 1}` : 'הטופס שלך'}</span><span>נשלח · ₪${AP.LOTTO_PRICE}</span></h4><div class="lo-row">${[...t.n].sort((a, b) => a - b).map(x => `<span>${x}</span>`).join('')}<span class="st">${t.s}</span></div></div>`).join('')}
      <p class="lo-note">ההגרלה בערב, אחרי מה ${G('שתחליט', 'שתחליטי')} בהמשך היום.<br>התוצאות יחכו לך בבית, עם ההגרלה המלאה</p>`;
    cta = `<div class="lo-cta"><button class="a" data-lform="1" ${more ? '' : 'disabled'}>עוד טופס</button><button class="b" data-go="home">לחזור הביתה</button></div>`;
  } else {
    const tix = loTix(), t = tix[V.ti], left = AP.gambleLeft(S), paused = AP.lottoPaused(S), pn = PD ? PD.tix.length : 0;
    const ready = tix.every(x => x.n.length === 6 && x.s), cost = AP.LOTTO_PRICE * tix.length;
    const can = ready && left >= tix.length && pn + tix.length <= 3 && !paused && E.canAfford(S, cost), more = !paused && tix.length < Math.min(3 - pn, left);
    const block = paused ? 'לקחת חודש הפסקה מהלוטו. אפשר לחזור אחרי ההחלטה הבאה' : !left ? 'מילאת את כל הטפסים של השנה. נתראה בשנה הבאה' : !E.canAfford(S, cost) ? 'אין מספיק כסף בחשבון לטופס' : '';
    const weeks = 2 + ((S.age * 5) % 7);
    body = `<div class="lo-jack"><small>ההגרלה הערב · 21:45</small>${jack}<p>${pn ? `כבר יש לך ${pn === 1 ? 'טופס אחד' : pn + ' טפסים'} בהגרלה של הערב` : `אף אחד לא זכה כבר ${weeks} שבועות`}</p></div>
      ${tix.length > 1 ? `<div class="lo-tabs">${tix.map((x, i) => `<button class="${i === V.ti ? 'on' : ''} ${x.n.length === 6 && x.s ? 'ok' : ''}" data-lti="${i}">טופס ${i + 1}</button>`).join('')}<button class="x" data-ldel="1">להסיר</button></div>` : ''}
      <div class="lo-sh"><h3>${G('בחר', 'בחרי')} 6 מספרים</h3><button data-lauto="1">מילוי אוטומטי</button></div>
      <div class="lo-w"><div class="lo-nums">${Array.from({ length: 37 }, (_, i) => i + 1).map(x => `<button class="${t.n.includes(x) ? 'on' : ''}" data-ln="${x}">${x}</button>`).join('')}</div>
        <div class="lo-sh in"><h3>המספר החזק</h3></div><div class="lo-strong">${[1, 2, 3, 4, 5, 6, 7].map(x => `<button class="${t.s === x ? 'on' : ''}" data-ls="${x}">${x}</button>`).join('')}</div></div>
      ${block ? `<div class="lo-warn">${block}</div>` : ''}
      <button class="lo-scr" data-lt="scratch"><b>חישגד</b><span>כרטיסי גירוד מ-₪10, עד ${K(1500000)}</span>${CHEV}</button>`;
    cta = `<div class="lo-cta"><button class="a" data-lmore="1" ${more ? '' : 'disabled'}>${tix.length > 1 ? `${tix.length} טפסים` : 'עוד טופס'}</button><button class="b" id="lplay" ${can ? '' : 'disabled'}>${pn ? 'להוסיף להגרלה' : tix.length > 1 ? `לשלוח ${tix.length} טפסים` : 'לשלוח טופס'} · ₪${cost}</button></div>`;
  }
  return `<div class="screen lotto home2 lo">${statusbar()}${hdr}<div class="scroll lo-scroll">${body}</div>${cta}</div>`;
}
// ההגרלה: כדור אחרי כדור, בלי לבנות את המסך מחדש. הכדורים שפגעו נדלקים בטופס
function lottoAnim() {
  clearTimeout(loTimer);
  const L = S.lastLotto, el = $('#lo-draw');
  if (!L || !el || V.lv !== 'draw') return;
  const id = String(L.id);
  const tick = () => {
    const box = $('#lo-draw');
    if (!box || box.dataset.id !== id || V.app !== 'lotto' || V.lv !== 'draw') return;
    const step = V.lstep || 0;
    if (step > 6) { L.seen = true; V.lv = 'res'; save(); render(); return; }
    const slots = box.querySelectorAll('#lo-drawn .ball');
    if (step < 6) {
      const x = L.order[step], hit = L.tix.some(t => t.n.includes(x));
      const sp = box.querySelector('#lo-spot'); if (sp) sp.innerHTML = loBall(x, step, 'big drop' + (hit ? ' hit' : ''));
      slots[step].outerHTML = loBall(x, step, hit ? 'hit in' : 'in');
      const drawn = L.order.slice(0, step + 1);
      app.querySelectorAll('.lo-mine').forEach((m, k) => { m.querySelectorAll(`[data-tn="${x}"]`).forEach(s => s.classList.add('hit')); m.querySelector('[data-lh]').textContent = loHits(L.tix[k].n.filter(n => drawn.includes(n)).length, false); });
      $('#lo-h').textContent = 'ההגרלה בעיצומה';
      $('#lo-p').textContent = step < 5 ? `הכדור ${LO_ORD[step + 1]} בדרך...` : 'והמספר החזק...';
    } else {
      { const sp = box.querySelector('#lo-spot'); if (sp) sp.innerHTML = `<span class="ball g big drop" style="--c:#f5b800">${L.ds}</span>`; }
      slots[6].outerHTML = `<span class="ball g in ${L.tix.some(t => t.sh) ? 'hit' : ''}" style="--c:#f5b800">${L.ds}</span>`;
      app.querySelectorAll('.lo-mine').forEach((m, k) => { const t = L.tix[k]; if (t.sh) m.querySelector('.st').classList.add('hit'); m.querySelector('[data-lh]').textContent = loHits(t.hit, t.sh); });
      $('#lo-h').textContent = 'ההגרלה הסתיימה';
      $('#lo-p').textContent = 'רגע, בודקים את הטופס';
    }
    V.lstep = step + 1;
    loTimer = setTimeout(tick, step < 6 ? 1500 : 2000);
  };
  loTimer = setTimeout(tick, (V.lstep || 0) ? 900 : 1600);
}
// פעילות חיה בבית (כמו באייפון): יש טופס להגרלה של הערב, ההגרלה בשידור, או התוצאה. לחיצה פותחת את הלוטו
function lottoLive() {
  if (!S.track || S.screen) return '';
  if (AP.lottoStale(S)) { AP.lottoResolve(S); save(); }
  const P = AP.lottoPending(S), L = S.lastLotto;
  const logo = '<img class="lla-lg" src="img/ui/lotto_logo.webp" alt="">';
  const row = (t, drawn) => `<span class="lla-n">${[...t.n].sort((a, b) => a - b).map(x => `<i class="${drawn && drawn.includes(x) ? 'hit' : ''}">${x}</i>`).join('')}<i class="st ${drawn && t.sh ? 'hit' : ''}">${t.s}</i></span>`;
  const more = n => (n > 1 ? `<em>ועוד ${n === 2 ? 'טופס' : (n - 1) + ' טפסים'}</em>` : '');
  if (P) {
    return `<button class="lla" data-llive="1" aria-label="לוטו: יש לך טופס בהגרלה של הערב"><span class="lla-hd">${logo}<span class="lla-t"><b>נשלח · ההגרלה הערב</b><small>${P.tix.length === 1 ? 'טופס אחד' : P.tix.length + ' טפסים'} בהגרלה</small></span><span class="lla-cd"><b class="num">21:45</b><small>${AP.LOTTO_JACKPOT / 1e6} מיליון ₪</small></span></span>
      <span class="lla-bd">${row(P.tix[0])}${more(P.tix.length)}</span></button>`;
  }
  if (!L || !L.tix || L.mk !== AP.lottoNow(S)) return '';
  const best = L.tix.reduce((a, b) => (b.prize > a.prize || (b.prize === a.prize && b.hit > a.hit) ? b : a));
  return `<button class="lla res ${L.prize ? 'won' : ''}" data-llive="1" aria-label="לוטו: תוצאות ההגרלה"><span class="lla-hd">${logo}<span class="lla-t"><b>${L.seen ? '' : '<i class="lla-dot"></i>'}${L.prize ? 'זכית בלוטו' : 'ההגרלה הסתיימה'}</b><small>${best.hit || best.sh ? loHits(best.hit, best.sh) : 'אף מספר לא פגע'}${L.tix.length > 1 ? ` · ${L.tix.length} טפסים` : ''}</small></span><span class="lla-cd"><b class="num">${L.prize ? '+' + NIS(L.prize) : 'הפעם לא'}</b><small>${L.prize ? 'נכנס לחשבון' : `שילמת ₪${L.cost}`}</small></span></span>
    <span class="lla-bd">${row(best, L.draw)}${L.seen ? `<em>${best.hit + (best.sh ? 1 : 0)} מתוך 7</em>` : '<span class="lla-go">לצפות בהגרלה</span>'}</span></button>`;
}
function scratchView() {
  const left = AP.gambleLeft(S), c = V.card;
  let body;
  if (c) {
    const done = c.rev.every(Boolean);
    body = `<div class="scard"><div class="sgrid">${c.cells.map((x, i) => `<div class="scell ${c.rev[i] ? 'rev' : ''}" data-scr="${i}">${c.rev[i] ? raw(x) : ''}</div>`).join('')}</div>
      <p class="shint">${done ? (c.prize ? `<b class="win">זכית ב-${K(c.prize)}!</b>` : 'לא הפעם. שלושה זהים זה זכייה.') : 'לגרד עם האצבע: שלושה זהים זוכים'}</p>
      ${done ? `<button class="cta" data-card="0">עוד כרטיס</button>` : ''}</div>`;
  } else body = `<div class="sbuy">${[10, 20, 50].map(p => `<button data-buy="${p}" ${left && E.canAfford(S, p) ? '' : 'disabled'}><b class="num">₪${p}</b><small>עד ${K({ 10: 100000, 20: 500000, 50: 1500000 }[p])}</small></button>`).join('')}</div><p class="sub">חישגד: קונים כרטיס, מגרדים, ומקווים. ממוצע ההחזר כ-60% ממה שמשקיעים. ${left ? `עוד ${left} הימורים השנה` : 'די להשנה'}</p>`;
  return `<div class="screen lotto home2 ap lt">${statusbar()}${bar('חישגד', 'lt', 'lotto')}<div class="scroll">${body}</div></div>`;
}

// ---------- מפגשים ----------
function meetView() {
  const left = AP.meetsLeft(S), cands = AP.meetCands(S), mp = V.mp || [], ma = V.ma;
  if (V.mres) { const r = V.mres; return `<div class="screen meet home2 ap lt">${statusbar()}${bar('🎉 מפגשים', 'mt')}<div class="scroll"><div class="meetres"><span>${r.a ? r.a.e : r.c.e}</span><h2>${esc(r.a ? r.a.n : r.c.n)}</h2>${r.names ? `<small>עם ${esc(r.names.join(', '))}</small>` : ''}<p>${esc(r.text)}</p>${r.gain ? `<div class="dls"><span class="d up">❤️ +${r.gain} קרבה</span></div>` : ''}<button class="cta" data-mclr="1">${G('סגור', 'סגרי')}</button></div></div></div>`; }
  const sel = ma && AP.MEETS.find(x => x.id === ma);
  return `<div class="screen meet home2 ap lt">${statusbar()}${bar('🎉 מפגשים', 'mt', 'home', `<small class="cnt">${left ? `עוד ${left} השנה` : 'מספיק להשנה'}</small>`)}<div class="scroll">
    <h3>עם מי? <small>עד 4</small></h3><div class="mppl">${cands.map(r => { const p = S.people[r]; return `<button class="${mp.includes(r) ? 'on' : ''}" data-mp="${r}">${av(p)}<b>${esc(p.name)}</b><small>${esc(relOf(p, r))}</small></button>`; }).join('')}</div>
    <h3>מה עושים?</h3><div class="macts">${AP.MEETS.map(x => `<button class="${ma === x.id ? 'on' : ''}" data-ma="${x.id}"><span>${x.e}</span><b>${esc(x.n)}</b><small class="num">${K(x.cost)}</small></button>`).join('')}</div>
    <button class="cta" id="meetgo" ${left && mp.length && sel ? '' : 'disabled'}>${!left ? 'אין זמן לעוד מפגשים השנה' : !mp.length ? G('בחר', 'בחרי') + ' עם מי' : !sel ? G('בחר', 'בחרי') + ' מה עושים' : `לקבוע: ${esc(sel.n)} ←`}</button>
    <h3>חוגים <small>מקום להכיר אנשים חדשים</small></h3><div class="macts">${AP.CLASSES.map(c => `<button data-cls="${c.id}" ${S.acts.cls ? 'disabled' : ''}><span>${c.e}</span><b>${esc(c.n)}</b><small class="num">${K(c.cost)}</small></button>`).join('')}</div>
    ${S.acts.cls ? `<p class="sub">השנה ${G('אתה רשום', 'את רשומה')} ל${esc(AP.CLASSES.find(c => c.id === S.acts.cls).n)}.</p>` : ''}</div></div>`;
}

// ---------- יומן ----------
function calendarView() {
  const items = (S.inbox || []).map((it, i) => ({ it, i, info: itemInfo(it) }));
  const bdays = circle().filter(p => p.age && (p.age + 1) % 10 === 0).map(p => `🎂 ${p.name} ${p.key.startsWith('kid') ? '' : `${p.g === 'f' ? 'חוגגת' : 'חוגג'} ${p.age + 1}`}`);
  const kidsB = S.children.filter(k => [5, 12, 17, 20].includes(E.kidAge(S, k))).map(k => `🎂 ${k.name} ${k.g === 'f' ? 'חוגגת' : 'חוגג'} ${E.kidAge(S, k) + 1}`);
  return `<div class="screen calendar home2 ap lt">${statusbar()}${bar(`יומן ${S.year}`, 'cal')}
    <div class="scroll">
      <h3>על הפרק השנה</h3>${items.length ? items.map(({ i, info }) => `<button class="row" data-open="${i}"><span class="bi">${info.icon || (info.call ? '📞' : '💬')}</span><span><b>${esc(info.from)}</b><small>${info.chat ? raw(esc(info.text)) : esc(info.text)}</small></span></button>`).join('') : '<p class="empty">השנה פנויה.</p>'}
      ${[...bdays, ...kidsB].length ? `<h3>ימי הולדת עגולים</h3>${[...bdays, ...kidsB].map(b => `<div class="row"><span><b>${esc(b)}</b></span></div>`).join('')}` : ''}
      <h3>השבוע שלי</h3>${PREF_UI.map(([k, e, n]) => `<div class="brow"><span>${e} ${n}</span><b class="num">${Math.round(S.plan[k] * 0.7)} ש׳</b></div>`).join('')}
      ${S.acts.trip ? `<div class="row"><span><b>✈️ טיול השנה: ${esc(E.TRIPS.find(t => t.id === S.acts.trip).n)}</b></span></div>` : '<button class="ghost" data-app="flights">✈️ עוד לא תכננת טיול השנה</button>'}
    </div></div>`;
}

// ---------- העדפות ----------
const PREF_UI = [['work', '💼', 'עבודה ולימודים', 'קידום, שכר ומיומנות. הרבה = לחץ.'], ['love', '❤️', 'משפחה וזוגיות', 'קרבה להורים, לבן/בת הזוג ולילדים.'], ['friends', '🍻', 'חברים', 'קרבה לחברים, קשרים, הזמנות.'], ['health', '🏃', 'ספורט ובריאות', 'בריאות לאורך שנים, פחות לחץ.'], ['me', '🧘', 'זמן לעצמי', 'אושר, מנוחה, תחביב ותוכן לאינסטגרם.']];
// ---------- הגדרות (sketch_settings2) ----------
const SLOTS = 'maslul-slots-v1';
const slotsGet = () => { try { return JSON.parse(localStorage.getItem(SLOTS) || '[]'); } catch (e) { return []; } };
const slotsSet = L => { try { localStorage.setItem(SLOTS, JSON.stringify(L.slice(-3))); return true; } catch (e) { return false; } };
const STG_SV = {
  'volume-2': '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  vibrate: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 9v6M21 9v6"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  save: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8M7 21v-7h10v7"/>',
  gauge: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  'fast-forward': '<path d="m13 19 9-7-9-7zM2 19l9-7-9-7z"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
  languages: '<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M17 14h.01"/>',
  chev: '<path d="m15 18-6-6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="11" r="3"/><path d="M8 17c1-1.5 2.4-2 4-2s3 .5 4 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
};
const STG_C = { purple: ['#9a8fff', '#5b4bff'], green: ['#8fe39b', '#3fb950'], orange: ['#ffae8a', '#ff6a3d'], pink: ['#ff8fb0', '#ff3d71'], blue: ['#7fb4ff', '#2f7bff'], teal: ['#6fe0c8', '#12a58a'], gray: ['#c2bfcf', '#8e8aa0'], gold: ['#ffd36b', '#f0a500'], red: ['#ff8a9a', '#e11d48'], ink: ['#6f6a85', '#2b2740'] };
const stgI = n => `<i class="ic"><svg viewBox="0 0 24 24">${STG_SV[n] || SVG[n] || ''}</svg></i>`;
const stgG = (k, c) => `<span class="g" style="background:linear-gradient(150deg,${STG_C[c][0]},${STG_C[c][1]})"><svg viewBox="0 0 24 24">${STG_SV[k] || SVG[k] || ''}</svg></span>`;
// שורה: אייקון, כותרת, הסבר, ומה שבצד (מתג, ערך או תגית). attr הופך אותה ללחיצה
const stgR = (k, c, t, s, right = '', attr = '', cls = '') => `<${attr ? 'button' : 'div'} class="r ${cls}" ${attr}>${stgG(k, c)}<span class="t"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${right}</${attr ? 'button' : 'div'}>`;
const stgV = t => `<span class="v">${t}${stgI('chev')}</span>`;
const stgT = k => `<span class="tg ${cfg()[k] ? 'on' : ''}"></span>`;
const stgTog = (k, ic, c, t, s = '') => stgR(ic, c, t, s, stgT(k), `data-stg="t:${k}" role="switch" aria-checked="${cfg()[k] ? 'true' : 'false'}"`);
const stgCyc = (k, ic, c, t, s, opts, pill) => stgR(ic, c, t, s, pill ? `<span class="pill">${opts[cfg()[k] % opts.length]}</span>` : stgV(opts[cfg()[k] % opts.length]), `data-stg="c:${k}:${opts.length}"`);
const stgSeg = (k, ic, c, t, opts, sub = '') => `<div class="r">${stgG(ic, c)}<span class="t"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}<span class="sg">${opts.map((x, j) => `<button class="${j === cfg()[k] ? 'on' : ''}" data-stg="s:${k}:${j}">${x}</button>`).join('')}</span></span></div>`;
const stgSec = (h, rows, note = '') => `<div class="sec"><div class="sh"><h3>${h}</h3>${note ? `<span>${note}</span>` : ''}</div><div class="w">${rows.join('')}</div></div>`;
function prefsView() {
  const c = cfg(), sl = slotsGet(), last = sl[sl.length - 1], n = 1 + sl.length;
  const slot = (s, on, i) => `<button class="slot ${on ? 'on' : ''}" ${on ? '' : `data-stg="load:${i}"`}><img src="${IMG(s.img)}" alt=""><b>${esc((s.name || '').split(' ')[0])}</b><small><span class="num">${s.age}</span> · ${on ? 'עכשיו' : `נשמר ב-<span class="num">${s.year}</span>`}</small></button>`;
  const help = V.stgHelp;
  const HELP = { how: `כל שנה בחיים מגיעה עם פרקים: החלטות, הודעות ושיחות. ${G('אתה בוחר', 'את בוחרת')} מה לעשות, והטלפון מראה מה קרה: הכסף בבנק, האנשים בצ׳אטים, והרגעים בפיקסגרם. בסוף כל שנה מסכמים ומתכננים את השנה הבאה.`, about: 'מסלול · משחק חיים בתוך טלפון. גרסה 1.0, נבנה ב-IA STUDIO.' };
  const helpRow = (k, ic, col, t) => stgR(ic, col, t, help === k ? HELP[k] : '', stgV(''), `data-stg="h:${k}"`, help === k ? 'open' : '');
  return `<div class="screen home2 stg ${apxNight() ? 'hnight' : ''}">${statusbar(apxNight())}<div class="h-scroll">
    <div class="top"><h1>הגדרות</h1><small>גרסה 1.0</small></div>
    <label class="srch">${stgI('search')}<input id="stgq" type="search" placeholder="חיפוש בהגדרות" autocomplete="off"></label>
    ${toast ? `<p class="stg-toast">${esc(toast)}</p>` : ''}
    <div class="sec"><div class="sh"><h3>החיים שלי</h3><span><span class="num">${n}</span> ${n === 1 ? 'שמירה' : 'שמירות'}</span></div>
    <div class="w"><div class="slots">${slot({ img: S.img, name: S.name, age: S.age }, true)}${last ? slot(last, false, sl.length - 1) : ''}<button class="slot new" id="restart"><span>${stgI('plus')}</span>חיים חדשים</button></div>
      <div class="btns"><button class="p" data-stg="save">${stgI('save')}לשמור עכשיו</button><button data-stg="load:${sl.length - 1}" ${last ? '' : 'disabled'}>${stgI('rotate-ccw')}לחזור לשמירה</button></div>
      ${stgR('trophy', 'gold', 'ההישגים בחיים האלה', `${(S.ach || []).length ? `${(S.ach || []).length} הישגים עד עכשיו` : 'עוד אין הישגים'} · גיל ${S.age}`, stgV(''), 'data-app="trophies"')}</div></div>
    ${stgSec('המשחק', [stgSeg('pace', 'fast-forward', 'purple', 'קצב הזמן', ['רגוע', 'רגיל', 'מהיר'], ['שנה מלאה: עוד פרקים ורגעים, והקלדה איטית', 'שלושה עד ארבעה פרקים בכל שנה', 'שנים קצרות: פחות פרקים, תשובות מהירות'][c.pace]),
      stgSeg('diff', 'gauge', 'orange', 'רמת קושי', ['קל', 'מציאותי', 'קשוח'], ['סיכויי הצלחה גבוהים יותר, והוצאות מחיה נמוכות', 'הסיכויים וההוצאות כמו בחיים', 'סיכויי הצלחה נמוכים יותר, והוצאות מחיה גבוהות'][c.diff]),
      stgCyc('romance', 'heart', 'red', 'תוכן רומנטי', ['בדייטים ובצ׳אט הסודי: נשיקה, ואז הדלת נסגרת', 'בדייטים ובצ׳אט הסודי: כל הפרטים'][c.romance], ['עדין', 'מלא'], true), stgTog('hints', 'bulb', 'gold', 'רמזים בהחלטות', c.hints ? 'מראה מה כל בחירה עשויה לשנות' : 'כבוי: מחליטים בלי לדעת מה יקרה'), stgTog('recap', 'film', 'blue', 'סיכום שנה', c.recap ? 'סטוריז של השנה בסוף כל שנה' : 'כבוי: הסטורי נשמר בפיקסגרם, בלי לעצור')])}
    ${stgSec('צליל ורטט', [stgTog('sound', 'volume-2', 'pink', 'צלילים', 'נקישה בהחלטות וצליל בהתראות'), stgTog('music', 'music', 'teal', 'מוזיקת רקע', c.sound ? 'שקטה, משתנה לפי מצב הרוח' : 'מתנגנת רק כשהצלילים פועלים'), stgTog('vib', 'vibrate', 'gray', 'רטט', typeof navigator !== 'undefined' && navigator.vibrate ? 'רטט קצר כשמגיעה התראה' : 'המכשיר הזה לא תומך ברטט'), stgCyc('ping', 'message-circle', 'green', 'צליל הודעה', 'לגעת כדי לשמוע', ['פופ', 'צלצול', 'שקט'])])}
    ${stgSec('תצוגה', [stgCyc('night', 'moon', 'ink', 'מצב לילה', 'הבית, האפליקציות וההגדרות כהים בערב', NIGHT_OPT), stgCyc('wall', 'image', 'purple', 'טפט', 'ביום, בעמוד האפליקציות', WALL_OPT), stgCyc('text', 'type', 'gray', 'גודל טקסט', '', ['רגיל', 'גדול']), stgTog('anim', 'sparkles', 'blue', 'אנימציות', c.anim ? 'מעברים ותנועה בכל המסכים' : 'כבוי: בלי תנועה, הכול מופיע מיד')])}
    ${stgSec('התראות', [stgTog('nMsg', 'message-circle', 'green', 'הודעות מאנשים', 'צ׳אטים, שיחות, פיקסגרם וטינגל'), stgTog('nEv', 'calendar', 'orange', 'אירועים קרובים', 'הגרלות ומה שקורה השבוע'), stgTog('nMoney', 'wallet', 'gold', 'כסף ובנק', 'משכורת, ומתי החשבון במינוס'), stgTog('nNews', 'newspaper', 'red', 'חדשות', 'מבזקים מחדשות 24')])}
    ${stgSec('פרטיות', [S.affair ? stgTog('lock', 'scan', 'ink', 'נעילה לצ׳אט הסודי', 'פתיחה בזיהוי פנים') : '', stgTog('hidePrev', 'eye-off', 'gray', 'הסתרת תצוגות מקדימות', 'בפושים ובהודעות בבית רואים רק מי כתב')].filter(Boolean))}
    ${stgSec('חשבון', [stgR('cloud', 'blue', 'שמירה אוטומטית', 'נשמר במכשיר הזה אחרי כל צעד', '<span class="v">פועלת</span>'), stgR('languages', 'teal', 'שפה', '', '<span class="v">עברית</span>'), stgR('user', 'purple', 'שחקן', esc(S.fullName || S.name || ''))])}
    ${stgSec('עזרה', [helpRow('how', 'circle-help', 'teal', 'איך משחקים'), helpRow('about', 'info', 'gray', 'אודות מסלול')])}
    <div class="sec"><div class="w red">${stgR('rotate-ccw', 'red', 'להתחיל חיים חדשים', 'החיים הנוכחיים יימחקו', '', 'id="restart2"')}${stgR('trash-2', 'red', 'למחוק את כל השמירות', 'כל החיים והשמירות יימחקו', '', 'data-stg="wipe"')}</div></div>
    <div class="ft"><b>מסלול</b> · גרסה 1.0 · IA STUDIO</div></div>
    <div class="fade"></div>${apxDock('prefs')}</div>`;
}
function bindStg(on) {
  on('[data-stg]', b => {
    const [t, k, x] = b.dataset.stg.split(':'), c = cfg();
    if (t === 't') c[k] = c[k] ? 0 : 1;
    else if (t === 'c') c[k] = (c[k] + 1) % +x;
    else if (t === 's') c[k] = +x;
    // משוב מיידי: לשמוע את הצליל, להרגיש את הרטט
    if ('tcs'.includes(t)) { FX.unlock(); if (k === 'ping' && c.sound) FX.ping(c.ping); if (k === 'sound' && c.sound) FX.tick(); if (k === 'vib' && c.vib) FX.buzz(40); }
    else if (t === 'h') V.stgHelp = V.stgHelp === k ? null : k;
    else if (t === 'save') { const L = slotsGet(); L.push({ S, V: { app: 'home' }, name: S.name, img: S.img, age: S.age, year: S.year }); toast = slotsSet(L) ? 'החיים נשמרו' : 'לא הצלחנו לשמור במכשיר'; save(); return render(); }
    else if (t === 'load') { const s = slotsGet()[+k]; if (!s || !confirm(`לחזור לשמירה של ${s.name} מגיל ${s.age}? מה שלא נשמר יימחק`)) return; S = s.S; V = { app: 'home' }; toast = ''; save(); return render(); }
    else if (t === 'wipe') { if (!confirm('למחוק את כל השמירות ואת החיים הנוכחיים?')) return; try { localStorage.removeItem(SLOTS); } catch (e) {} clearSave(); S = null; V = { app: 'home' }; return renderStart(); }
    toast = ''; save(); render();
  });
  // צ'אט סודי: סריקת פנים קצרה, ואז הצ'אט נפתח עד שיוצאים ממנו
  on('[data-unlock]', b => {
    const f = app.querySelector('.lk-face'); if (f) f.classList.add('scan');
    const key = b.dataset.unlock;
    setTimeout(() => { if (V.app !== 'chat' || V.key !== key) return; V.unl = key + ':' + S.age; if (cfg().vib) FX.buzz(20); render(); }, cfgMs(900));
  });
  const r2 = $('#restart2'); if (r2) r2.onclick = () => { const r = $('#restart'); if (r) r.click(); };
  const q = $('#stgq');
  if (q) q.oninput = () => {
    const s = q.value.trim();
    app.querySelectorAll('.stg .sec').forEach(sec => { let any = false; sec.querySelectorAll('.r').forEach(r => { const ok = !s || r.textContent.includes(s); r.hidden = !ok; any ||= ok; }); sec.hidden = !any && !!s; });
  };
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
  for (const p of d.ppl || []) out.push(p.d === 'new' ? `<span class="d new">✨ ${esc(p.name)} · ${esc(newRel(p.r || '', p))}</span>` : `<span class="d ${p.d > 0 ? 'good' : 'bad'}">${esc(p.name)} ${p.d > 0 ? '❤️+' + p.d : '💔' + p.d}</span>`);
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
  return `<div class="fc two"><div><b>אם יצליח · ${Math.round(c.p * 100)}%</b>${pv.win.opens ? `<span class="d new">${OPENS[pv.win.opens]}</span>` : ''}${chips(pv.win.d) || '<span class="d">—</span>'}</div><div><b>אם לא · ${100 - Math.round(c.p * 100)}%</b>${chips(pv.lose.d) || '<span class="d">—</span>'}</div></div>`;
}
const short = (t, n) => (t || '').length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : (t || '');
function statusLine() {
  const w = S.job ? `💼 ${E.g(S, S.job.spec)} · ${S.job.company}` : S.study ? `${QUALS[S.study.q].e} ${QUALS[S.study.q].s || QUALS[S.study.q].n}` : '🔎 בלי עבודה';
  const p = S.people.partner ? `❤️ ${S.people.partner.name}` : '';
  return `<div class="nowline"><span>${esc(w)}</span>${p ? `<span>${esc(p)}</span>` : ''}<span class="num ${S.money < 0 ? 'neg' : ''}">💳 ${K(S.money)}</span></div>`;
}
// בחירות פתיחה (צבא, חלום, שחרור): אריחים קטנים, והפרטים רק של מה שנבחר
const TILES = ['service', 'service_unit', 'dream', 'end_temp'];
function tilesView(v) {
  const c = sel != null ? v.choices[sel] : null;
  return `<div class="ctiles">${v.choices.map((x, i) => `<button class="ctile ${sel === i ? 'sel' : ''}" data-sel="${i}" ${x.off ? 'disabled' : ''}><span class="te">${x.e || '•'}</span><b>${esc(x.t)}</b>${x.off ? `<em>${esc(x.need)}</em>` : ''}</button>`).join('')}</div>
    ${c ? `<div class="ctdet"><b>${c.e || ''} ${esc(c.t)}</b>${cfg().hints ? `${c.hint ? `<p>${esc(c.hint)}</p>` : ''}${forecast(c, v.data)}` : ''}</div>` : `<p class="cthint">${G('בחר', 'בחרי')} אחד כדי לראות מה הוא נותן</p>`}`;
}
// ---------- רגע החלטה: מסך מלא בצבע התחום, הדמות או התמונה במרכז, ואפשרויות עם מה שצפוי ----------
const TH_COL = {
  career: ['#4a3bea', '#1d1470', '#9a8fff', '#3b2bd0', '#5b4bff', 'briefcase-business'],
  love: ['#f0457a', '#7d1046', '#ff9ab8', '#b8195a', '#e8336f', 'heart'],
  home: ['#11a7a0', '#0b4f60', '#7fe0d6', '#0a6f78', '#0f9a92', 'house'],
  family: ['#36b85a', '#0d4a24', '#9be8ae', '#16702f', '#1f9a45', 'users'],
  self: ['#1aa6dc', '#0b3f78', '#8fd8ff', '#0e5ea6', '#178fd0', 'sprout'],
  fail: ['#5a2a4a', '#1e0c1a', '#a0587f', '#3a1430', '#c0396b', 'heart-crack'],
};
const PRE_BASE = ['service', 'service_unit', 'dream', 'release'];
// כל סצנות הטיול הגדול (bt_) נפתחות לבד, ברצף, כמו בטיול אמיתי
const PRE_IDS = { includes: id => PRE_BASE.includes(id) || /^bt_/.test(id || '') };
const HOME_N = { parents: 'אצל ההורים', shared: 'דירת שותפים', rent: 'שכירות', own: 'דירה משלך' };
const sgn = n => (n > 0 ? '+' : '−') + Math.abs(Math.round(n));
// מה צפוי מבחירה, כתגיות קצרות: [טקסט, p טוב / m רע / n ניטרלי]
function fxPills(d) {
  if (!d) return [];
  const o = [];
  if (d.money) o.push([`${d.money > 0 ? '+' : '−'}${K(Math.abs(d.money))}`, d.money > 0 ? 'p' : 'm']);
  if (d.happiness) o.push([`שמחה ${sgn(d.happiness)}`, d.happiness > 0 ? 'p' : 'm']);
  if (d.health) o.push([`בריאות ${sgn(d.health)}`, d.health > 0 ? 'p' : 'm']);
  if (d.stress) o.push([`לחץ ${sgn(d.stress)}`, d.stress < 0 ? 'p' : 'm']);
  if (d.reputation) o.push([`מוניטין ${sgn(d.reputation)}`, d.reputation > 0 ? 'p' : 'm']);
  for (const p of d.ppl || []) o.push(p.d === 'new' ? [`${p.name} · ${newRel(p.r || '', p)}`, 'n'] : [`${p.name} ${sgn(p.d)}`, p.d > 0 ? 'p' : 'm']);
  if (d.job) o.push([`עבודה: ${d.job.split(' · ')[0]}`, 'n']);
  if (d.breakup) o.push([`פרידה מ${d.breakup}`, 'm']);
  if (d.region) o.push([`מעבר ל${d.region}`, 'n']);
  if (d.home) o.push([HOME_N[d.home] || 'מעבר דירה', 'n']);
  return o;
}
const OPEN_N = { offers: 'נפתחות הצעות עבודה', study: 'נפתח פורטל הלימודים', mortgage: 'נפתח מחשבון משכנתא' };
function choicePills(c, data) {
  if (c.off) return [[c.need, 'n']];
  const pv = E.previewChoice(S, c, data);
  if (pv.res) {
    const o = [...(pv.res.opens ? [[OPEN_N[pv.res.opens], 'n']] : []), ...fxPills(pv.res.d)];
    return o.length ? o.slice(0, 4) : [['בלי שינוי גדול', 'n']];
  }
  const w = [...(pv.win.opens ? [[OPEN_N[pv.win.opens], 'n']] : []), ...fxPills(pv.win.d)].slice(0, 2), l = fxPills(pv.lose.d).filter(x => x[1] === 'm')[0];
  return [[`סיכוי ${Math.round(c.p * 100)}%`, 'n'], ...w, ...(l ? [[`אם לא: ${l[0]}`, 'm']] : [])];
}
const PILLS = a => a.length ? `<div class="fx">${a.map(([t, c]) => `<span class="${c}">${esc(t)}</span>`).join('')}</div>` : '';
// מה השתנה בפועל, כתאים: [תווית, ערך, p/m/n]
function effCells(b) {
  if (!b) return [];
  const now = { money: E.netWorth(S), happiness: S.happiness, health: S.health, stress: S.stress }, L = { money: 'כסף', happiness: 'שמחה', health: 'בריאות', stress: 'לחץ' };
  const out = [];
  for (const k of Object.keys(L)) {
    const d = now[k] - b[k];
    if (Math.abs(d) < (k === 'money' ? 1000 : 1)) continue;
    out.push([L[k], k === 'money' ? `${d > 0 ? '+' : '−'}${K(Math.abs(d))}` : sgn(d), (k === 'stress' ? d < 0 : d > 0) ? 'p' : 'm']);
  }
  const nowP = {};
  for (const [r, p] of Object.entries(S.people)) if (p && p.alive !== false && r !== 'fallen') nowP[r] = p;
  S.children.forEach((k, i) => { nowP['kid' + i] = k; });
  for (const [r, p] of Object.entries(nowP)) {
    const was = b.ppl && b.ppl[r];
    if (!was) { if (/^kid|partner|pet|friend|buddy/.test(r)) out.push([newRel(r, p), p.name, 'n', p]); continue; }
    const d = Math.round(p.close - was.close);
    if ((Math.abs(d) >= 2 && r !== 'boss' && r !== 'coworker') || Math.abs(d) >= 5) out.push([p.name, sgn(d), d > 0 ? 'p' : 'm', p]);
  }
  return out;
}
function dmTop(label, close = true) {
  return `<div class="dm-tp"><span>${label}</span>${S && S.track ? `<button class="dm-x dm-home" data-go="home" aria-label="למסך הבית"><svg viewBox="0 0 24 24">${SVG.house}</svg></button>` : ''}</div>`;
}
function dmHero(v, small) {
  const who = v.who && !v.who.group && v.who.img ? v.who : null;
  if (who && !small) return `<div class="dm-face"><img src="${IMG(who.img)}" alt=""><b>${esc(who.name)}</b></div>`;
  if (v.img) return `<div class="dm-img ${small ? 'sm' : ''}"><img src="${IMG(v.img)}" alt="">${who ? `<img class="dm-who" src="${IMG(who.img)}" alt="">` : ''}</div>`;
  if (who) return `<img class="dm-av ${small ? 'sm' : ''}" src="${IMG(who.img)}" alt="">`;
  return `<div class="dm-ic">${ICO(TH_COL[v._th][5], '#ffffffaa', '#ffffff33', 'dg')}</div>`;
}
const emblem = (v, x) => v.id === 'service' ? corpsBadge(x.t) : v.id === 'service_unit' ? unitBadge(S._corps, x.t, S.gender) : '';
// כרטיס הפירוט של אריח שנבחר: אייקון, שם ותיאור, ואז מה זה נותן בפועל
function tileDetail(v, c) {
  const pills = choicePills(c, v.data).filter(([t]) => t !== 'בלי שינוי גדול' && !(v.id === 'service_unit' && /₪/.test(t)));
  let sub = c.hint, chips = '', stats = '';
  if (v.id === 'service') {
    const k = corpsOf(c.t);
    sub = k ? `${k.units.length} יחידות לבחירה` : '';
    chips = k ? `<div class="dt-ch">${k.units.map(u => `<span>${esc(unitName(u[0], S.gender))}</span>`).join('')}</div>` : '';
  } else if (v.id === 'service_unit') {
    const u = unitOf(S._corps, c.t, S.gender), pay = u && E.RELEASE_PAY[u[1]];
    if (pay) stats = `<div class="dt-st"><div><em>מענק שחרור</em><strong>${K(pay[0])}</strong></div><div><em>פיקדון</em><strong>${K(pay[1])}</strong></div>${u[3] ? '<div><em>יחידה</em><strong>מובחרת</strong></div>' : ''}</div>`;
  }
  // בלי רמזים: רק השם והתיאור, בלי מה שהבחירה עשויה לשנות
  if (!cfg().hints) return `<div class="dm-det"><div class="dt-hd">${emblem(v, c) || ''}<div><b>${esc(c.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>${chips}</div>`;
  return `<div class="dm-det"><div class="dt-hd">${emblem(v, c) || ''}<div><b>${esc(c.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>${chips}${stats}${pills.length ? PILLS(pills) : ''}</div>`;
}
const noEmo = t => String(t ?? '').replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]/gu, '').replace(/\s+([?!.,])/g, '$1').replace(/\s{2,}/g, ' ').trim();
function sheetView() {
  const sc = S.screen;
  let v = V.last;
  if (sc.kind === 'story') { v = E.storyView(S); V.last = { e: v.e, img: v.img, title: v.title, text: v.text, tone: v.tone, id: v.id, who: v.who && !v.who.group ? { name: v.who.name, img: v.who.img } : null }; }
  v = v || { title: '', e: '', choices: [] };
  const fail = ['bankruptcy', 'collapse', 'health_crisis', 'debt', 'partner_cheated', 'depression'].includes(v.id);
  const th = v.id ? E.threadOf(v.id) : 'career', pre = PRE_IDS.includes(v.id), ch1 = /^c1_/.test(v.id || '');
  v._th = fail ? 'fail' : th;
  const [c1, c2, c3, c4, acc] = TH_COL[v._th];
  const thn = ((S.threads || {})[th] || { n: 0 }).n + 1;
  const where = ch1 ? `הפרק הראשון · אחרי השחרור` : /^md_/.test(v.id || '') ? `טינגל · דייט · גיל ${S.age}` : pre ? `ההתחלה · גיל ${S.age}` : V.chapter ? `${E.THREADS[th].n} · פרק ${thn} · גיל ${S.age}` : `החלטה · ${E.THREADS[th].n}`;
  const label = (V.app === 'insta' ? 'Pixgram · ' : '') + where;
  const style = `--a:${acc};background:radial-gradient(70% 40% at 100% 0%,${c3} 0%,transparent 70%),radial-gradient(70% 40% at 0% 60%,${c4} 0%,transparent 70%),linear-gradient(170deg,${c1},${c2})`;
  let body;
  if (sc.kind === 'story') {
    const cands = v.data && v.data.c && v.id !== 'dating' ? `<div class="dm-cands">${v.data.c.map(p => `<div><img src="${IMG(p.img)}" alt=""><b>${esc(p.name)}</b></div>`).join('')}</div>` : '';
    const ctx = [];
    if (v.who && !v.who.group) ctx.push(esc(v.who.name));
    if (BANK_IDS.includes(v.id) || v.choices.some(c => c.cost)) ctx.push(`בחשבון ${K(S.money)} · מסגרת ${K(E.creditLimit(S))}`);
    const TL = S.track && (S.threads || {})[th] && S.threads[th].last;
    const prev = TL && !pre && !ch1 && !(sc.hist && sc.hist.length) ? `<div class="dm-prev"><small>בפרק הקודם · ${TL.age < S.age ? E.agoText(S.age - TL.age) : 'השנה'}</small><b>${esc(TL.title)}</b><span>${esc(short((TL.chose ? G('בחרת', 'בחרת') + ': ' + TL.chose + '. ' : '') + (TL.text || ''), 90))}</span></div>` : '';
    const tiles = TILES.includes(v.id) || v.grid;
    const c = sel != null ? v.choices[sel] : null;
    const opts = tiles
      ? `<div class="dm-tiles r${v.choices.length % 3}">${v.choices.map((x, i) => `<button class="dm-tile ${emblem(v, x) ? 'emt' : ''} ${sel === i ? 'on' : ''}" data-sel="${i}" ${x.off ? 'disabled' : ''}>${emblem(v, x) || `<span class="te">${x.e || ''}</span>`}<b>${esc(x.t)}</b>${x.off ? `<em>${esc(x.need)}</em>` : ''}</button>`).join('')}</div>
        ${v.grid ? '' : c ? tileDetail(v, c) : `<p class="dm-hint">${G('בחר', 'בחרי')} אחת כדי לראות מה היא נותנת</p>`}`
      : v.choices.map((x, i) => `<button class="dm-ch ${sel === i ? 'on' : ''}" data-sel="${i}" ${x.off ? 'disabled' : ''}><b>${esc(x.t)}</b>${cfg().hints ? `${x.hint ? `<small>${esc(x.hint)}</small>` : ''}${PILLS(choicePills(x, v.data))}` : x.off ? PILLS([[x.need, 'n']]) : ''}</button>`).join('');
    // שיחה: מי מדבר, מה נאמר, ואז הבחירות (לפי הסקיצה של מסך ההחלטה עם שיחה).
    // אירוע בלי שורות משלו אבל עם הודעה מאדם, או שיחת טלפון: ההודעה הופכת לבועה.
    // עוד תשובות (js/replies.js): רק בשיחה אמיתית עם שורות, לא בבחירת אריחים
    const sv0 = v, gen = sv0.lines && sv0.who && !tiles ? `<div class="dm-gen"><small>או לענות אחרת</small>${genPills('sheet', sv0.who.key === 'sp' ? null : sv0.who.key, sv0)}</div>` : '';
    if (!v.lines) {
      const person = v.who && !v.who.group && v.who.img ? v.who : null;
      if (person && v.msg) v = { ...v, lines: [['them', noEmo(v.msg)]], sub: v.sub || 'הודעה' };
      else if (v.caller && v.caller.img) v = { ...v, who: { name: v.caller.name, img: v.caller.img }, lines: v.msg ? [['them', noEmo(v.msg)]] : [], sub: 'שיחה נכנסת' };
    }
    const chat = v.lines ? `<div class="dm-spk">${v.who && v.who.img ? `<img src="${IMG(v.who.img)}" alt="">` : ''}<div><b>${esc(v.who ? v.who.name : '')}</b>${v.sub ? `<small>${esc(v.sub)}</small>` : ''}</div></div>` : '';
    // שיחה שנמשכת: מה שכבר נאמר למעלה, ואז מי מדבר עכשיו ומה נאמר
    const hn = v.histN || 0, bub = (arr, cls) => `<div class="dm-bub ${cls || ''}">${arr.map(([w, t]) => w === 'pic' ? `<p class="pic${cls ? ' old' : ''}"><img src="${IMG(t)}" alt=""></p>` : `<p class="${w === 'me' ? 'me' : w === 'nar' ? 'nr' : 'th'}${cls ? ' old' : ''}">${esc(t)}</p>`).join('')}</div>`;
    const bubbles = v.lines ? bub(v.lines.slice(hn)) : '';
    const past = v.lines && hn ? bub(v.lines.slice(0, hn), 'past') : '';
    if (v.lines) body = `<div class="dm-body talk">${prev}${past}<div class="${hn ? 'dm-now' : ''}">${chat}<h2>${esc(v.title)}</h2></div>${bubbles}${v.text ? `<p class="dm-nar">${esc(v.text)}</p>` : ''}${cands}<div class="dm-opts">${opts}${gen}</div></div>
      ${v.grid ? '' : `<button class="dm-go" id="decide" ${sel == null ? 'disabled' : ''}>${sel == null ? G('בחר', 'בחרי') + ' אפשרות' : 'להחליט'}</button>`}`;
    else body = `<div class="dm-body">${prev}${dmHero(v)}<h2>${esc(v.title)}</h2>${v.recall ? `<p class="dm-recall">${esc(v.recall)}</p>` : ''}${v.text ? `<p>${esc(v.text)}</p>` : ''}${ctx.length ? `<div class="dm-ctx">${ctx.map(x => `<span>${x}</span>`).join('')}</div>` : ''}${cands}
      <div class="dm-opts">${opts}</div></div>
      ${v.grid ? '' : `<button class="dm-go" id="decide" ${sel == null ? 'disabled' : ''}>${sel == null ? G('בחר', 'בחרי') + ' אפשרות' : 'להחליט'}</button>`}`;
  } else {
    const cells = effCells(sc.before);
    body = `<div class="dm-body res">${dmHero(v, true)}<h2 class="q2">${esc(v.title)}</h2>
      <div class="dm-res"><div class="hd">${ICO(fail ? 'heart-crack' : /^bt_/.test(v.id || '') ? 'plane' : /^service/.test(v.id || '') ? 'shield' : /^(release|crossroads)$/.test(v.id || '') ? 'compass' : TH_COL[v._th][5], c3, acc, 'hg')}<p>${esc(sc.text)}</p></div>
      ${cells.length ? `<div class="eff">${cells.map(([l, val, cl, p]) => `<div>${p ? av(p, 'xs') : ''}<em>${esc(l)}</em><strong class="${cl}">${esc(val)}</strong></div>`).join('')}</div>` : ''}
      ${memToast()}${achToast()}<button class="dm-go" data-next="1">להמשיך</button></div></div>`;
  }
  return `<div class="screen dm ${fail ? 'fail' : ''}" style="${style}">${statusbar(true)}${dmTop(label, !V.chapter)}${body}</div>`;
}
function datingView() {
  const sc = S.screen;
  if (sc.kind !== 'story') { V.last = { e: '💘', img: 'm_date', title: 'דייט', tone: 'life' }; return sheetView(); }
  const v = E.storyView(S), c = v.data.c || [];
  const bios = ['ים, פלאפל וספרים 📚', 'טיולים, קפה ומוזיקה 🎶', 'כלבים > אנשים 🐶', 'שקשוקה של שישי 🍳', 'יוגה בבוקר, בירה בערב 🍺', 'מחפש/ת שותף/ה לסופ"שים'];
  return `<div class="screen dating">${statusbar()}${V.chapter ? `<div class="bar match"><b class="ttl">טינגל</b></div>` : bar('טינגל', 'match')}
    <div class="cards">${c.map((p, i) => `<div class="pcard"><img src="${IMG(p.img)}" alt=""><div class="pinfo"><b>${esc(p.name)}, ${S.age + [-1, 1, 2, 0][i % 4]}</b><small>📍 ${esc(S.city)} · ${bios[(p.name.length + i * 3) % 5]}</small></div>
      <button class="like" data-i="${i}">לצאת לדייט <em class="pill mid">סיכוי ${Math.round((v.choices[i]?.p || 0.6) * 100)}%</em></button></div>`).join('')}</div>
    <button class="ghost" data-i="${c.length}">לא עכשיו</button></div>`;
}

// ---------- סוף שנה: עמוד סיכום אחד ועמוד אחד לשנה הבאה ----------
function yearTitle(R, age) {
  const ids = R.beats.map(b => b.id), ys = R.ys, now = R.now, f = S.gender === 'f';
  if (ids.includes('wedding')) return G('השנה שהתחתנת', 'השנה שהתחתנת');
  if (ids.includes('baby_born')) return f ? 'השנה שנהיית אמא' : 'השנה שנהיית אבא';
  if (ids.includes('affair_caught')) return 'השנה שהסוד התגלה';
  if (S.affair && S.affair.age === age) return 'שנה של סוד';
  if (ys.partner && !now.partner) return 'שנה של פרידה';
  if (!ys.partner && now.partner) return `השנה ש${G('הכרת', 'הכרת')} את ${now.partner}`;
  if (ids.includes('release')) return G('השנה שהשתחררת', 'השנה שהשתחררת');
  if (now.job && ys.job !== now.job) return !ys.job ? `העבודה הראשונה ב${S.job.company}` : ys.job.split(' · ').pop() === S.job.company ? 'שנה של קידום' : `התחלה חדשה ב${S.job.company}`;
  const names = new Set(Object.values(now.ppl).map(p => p.name));
  const mt = R.moment && R.moment.title.replace(/["״]/g, '');
  if (mt && !/\?$/.test(mt) && !names.has(mt) && mt.length < 30) return mt;
  if (ys.home !== now.home) return G('השנה שעברת דירה', 'השנה שעברת דירה');
  return yearWord(R).replace(/\.$/, '');
}
// ---------- סיכום השנה: סטוריז (פתיחה, ההחלטה, האדם, הרגע, איך היה) ואז תכנון השנה הבאה ----------
const YS_BG = {
  open: 'radial-gradient(80% 40% at 100% 0%,#ffb25c 0%,transparent 70%),radial-gradient(80% 50% at 0% 100%,#7a3df0 0%,transparent 70%),linear-gradient(170deg,#ff7a45,#e0407e 45%,#8a3be0)',
  dec: 'radial-gradient(70% 40% at 100% 0%,#9a8fff 0%,transparent 70%),radial-gradient(70% 40% at 0% 60%,#3b2bd0 0%,transparent 70%),linear-gradient(170deg,#4a3bea,#1d1470)',
  ppl: 'radial-gradient(70% 40% at 100% 0%,#8fe39b 0%,transparent 70%),radial-gradient(70% 40% at 0% 70%,#13702f 0%,transparent 70%),linear-gradient(170deg,#36b85a,#0d4a24)',
  mom: 'radial-gradient(70% 40% at 100% 0%,#ff9ab8 0%,transparent 70%),radial-gradient(70% 40% at 0% 70%,#b8195a 0%,transparent 70%),linear-gradient(170deg,#f0457a,#7d1046)',
  end: 'radial-gradient(70% 40% at 100% 0%,#8fd8ff 0%,transparent 70%),radial-gradient(70% 40% at 0% 70%,#0e5ea6 0%,transparent 70%),linear-gradient(170deg,#1aa6dc,#0b3f78)',
};
const firstName = () => (S.name || '').split(' ')[0];
const WPILL = a => a.length ? `<div class="ys-px">${a.slice(0, 4).map(([t, c]) => `<span class="${c}">${esc(t)}</span>`).join('')}</div>` : '';
function yearStories(R, age) {
  const out = [], f = S.gender === 'f';
  const w = b => (b.d ? Math.abs(b.d.money || 0) / 5000 + Math.abs(b.d.happiness || 0) + Math.abs(b.d.health || 0) + (b.d.ppl || []).length * 3 + (b.d.job ? 8 : 0) + (b.d.breakup ? 10 : 0) : 0);
  const dec = R.beats.filter(b => b.chose && !PRE_IDS.includes(b.id)).sort((a, b) => w(b) - w(a))[0] || R.beats.find(b => b.chose);
  if (dec) out.push({ k: 'dec', tag: 'ההחלטה של השנה', html: `<h1 class="ys-big">${esc(short(dec.chose, 34))}.</h1>
    ${dec.img ? `<img class="ys-ph" src="${IMG(dec.img)}" alt="">` : ''}<p class="ys-p"><b>${esc(dec.title)}</b>${dec.text ? `<br>${esc(short(dec.text, 120))}` : ''}</p>${WPILL(fxPills(dec.d))}` });
  const per = R.ppl.find(p => p.img && (p.d == null || Math.abs(p.d) >= 2));
  if (per) {
    const close = Math.round((R.now.ppl[per.r] || {}).close || 0), isNew = per.d == null;
    const rel = isNew ? newRel(per.r, per.per || {}) : per.d > 0 ? G('התקרבתם השנה', 'התקרבתם השנה') : 'התרחקתם קצת השנה';
    out.push({ k: 'ppl', tag: 'האדם של השנה', html: `<img class="ys-face" src="${IMG(per.img)}" alt=""><h1 class="ys-big c">${esc(per.name)}.</h1><p class="ys-p c">${esc(isNew ? `${rel}. ${G('הכרת', 'הכרת')} השנה.` : rel + '.')}</p>
      <div class="ys-st"><div><em>קרבה</em><strong>${close}</strong></div><div><em>${isNew ? 'חדש' : 'השינוי'}</em><strong>${isNew ? (per.g === 'f' ? 'חדשה' : 'חדש') : (per.d > 0 ? '+' : '−') + Math.abs(per.d)}</strong></div></div>` });
  }
  const mo = R.moment && R.moment !== dec ? R.moment : (S.memories || []).filter(m => m.age === S.age - 1 && m.img).pop();
  if (mo) out.push({ k: 'mom', tag: 'הרגע של השנה', html: `<h1 class="ys-big">${esc(short(mo.title || mo.text, 30))}.</h1>${mo.img ? `<img class="ys-ph r" src="${IMG(mo.img)}" alt="">` : ''}<p class="ys-p">${esc(short(mo.text || '', 120))}</p>${WPILL(fxPills(mo.d))}` });
  const sat = E.satisfaction(S), gs = [...R.grades].sort((a, b) => b.g - a.g), saved = R.now.money - R.ys.money;
  const j = S.job, P = S.people.partner;
  const rows = [
    ['briefcase-business', j ? `${E.g(S, j.spec)} ב${j.company}` : S.study ? `${G('סטודנט', 'סטודנטית')} · ${QUALS[S.study.q].s || QUALS[S.study.q].n}` : G('מחפש עבודה', 'מחפשת עבודה')],
    ['heart', P ? `${P.name}${S.married ? (P.g === 'f' ? ' · אשתך' : ' · בעלך') : P.livesWith ? ' · גרים ביחד' : ''}` : 'לבד, בינתיים'],
    ['house', S.abroad ? S.abroad : `${HOME_N[S.home] || ''} · ${REGIONS[S.region].n}`],
    ['piggy-bank', `${K(E.netWorth(S))} שווי · ${saved >= 0 ? '+' : '−'}${K(Math.abs(saved))} השנה`],
  ];
  out.push({ k: 'end', tag: 'איך היה, ומה הלאה', html: `<div class="yx-sat"><strong>${sat}</strong><span>סיפוק מהחיים</span></div>
    <div class="yx-gr">${gs.map(g => `<span class="${g.g >= 75 ? 'p' : g.g < 50 ? 'm' : ''}">${esc(g.n)} <b>${g.g}</b><small>${esc(g.note || '')}</small></span>`).join('')}</div>
    <div class="ys-rows">${rows.map(([ic, t]) => `<div>${ICO(ic, '#ffffff66', '#ffffff22', 'ysi')}<b>${esc(t)}</b></div>`).join('')}</div>${achToast()}` });
  const open = { k: 'open', tag: '', html: `<img class="ys-face big" src="${IMG(S.img)}" alt=""><div class="ys-year">${S.year - 1}</div><p class="ys-p c">${esc(firstName())}, ${age}. ${esc(yearTitle(R, age))}.</p>
    <ol class="ys-toc">${out.map((s, i) => `<li><i>${i + 1}</i>${esc(s.tag)}</li>`).join('')}</ol>` };
  return [open, ...out];
}
function recapView() {
  const sc = S.screen, R = E.yearReport(S), age = sc.age;
  if ((V.rs || 0) >= 1) return planView(age);
  const ST = yearStories(R, age), i = Math.max(0, Math.min(ST.length - 1, V.ys || 0)), s = ST[i], last = i === ST.length - 1;
  // הסיכום עולה לסטורי באינסטגרם, ונשאר שם בהיילייטס
  if (!(S.stories || []).some(x => x.age === age)) {
    (S.stories ||= []).push({ age, year: S.year - 1, me: S.img, img: (S.memories || []).filter(m => m.age === age && m.img).map(m => m.img).pop() || S.img, pages: ST.map(x => ({ k: x.k, tag: x.tag, html: x.html })) });
    if (S.stories.length > 50) S.stories = S.stories.slice(-50);
    E.notify(S, { app: 'insta', t: 'Pixgram', x: `סיכום ${S.year - 1} עלה לסטורי שלך. ${G('החברים שלך', 'החברים שלך')} כבר צופים`, story: S.stories.length - 1 });
  }
  // סיכום שנה כבוי: הסטורי עדיין נשמר בפיקסגרם, אבל עוברים ישר לתכנון השנה הבאה
  if (!cfg().recap) { V.rs = 1; save(); return planView(age); }
  return `<div class="screen ys2" style="background:${YS_BG[s.k]}">${statusbar(true)}
    <div class="ys-bars">${ST.map((_, q) => `<i class="${q < i ? 'done' : q === i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="ys-hd"><img src="${IMG(S.img)}" alt=""><div><b>${esc(firstName())}</b><small>Pixgram · הסטורי שלך · סיכום ${S.year - 1}</small></div>${i ? `<button class="ys-bk" data-ys="${i - 1}" aria-label="הקודם"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>` : ''}<button class="ys-skip" data-rs="1">דילוג</button></div>
    <button class="ys-tap" ${last ? 'data-rs="1"' : `data-ys="${i + 1}"`}>${s.tag ? `<span class="ys-tag"><i>${i}</i>${esc(s.tag)}</span>` : ''}<div class="yx-in ${s.k}">${s.html}</div></button>
    <button class="ys-go ${last ? 'w' : ''}" ${last ? 'data-rs="1"' : `data-ys="${i + 1}"`}>${last ? `לתכנן את גיל ${age + 1}` : 'להמשיך'}</button></div>`;
}
// סטורי במסך מלא, כמו ב-Pixgram: סיכום השנה שלך (5 חלקים) או הסטורי של חבר. נגיעה בצד שמאל קדימה, בצד ימין אחורה
// סטורי עם סקר: חבר מזמין, תשובה מהירה פותחת שיחה ומקרבת
const PX_POLLS = [['מי בא בשבת?', 'מדורה בחוץ בשבת'], ['מי מצטרף?', 'ארוחת שישי אצלי'], ['מי בפנים?', 'ים בשבת בבוקר'], ['מי בא?', 'הופעה ביום חמישי']];
function pxPoll(f) {
  if (f.key === 'partner' || f.key.startsWith('kid') || ['mom', 'dad', 'ex'].includes(f.key) || pxh('poll' + f.key + S.age) % 3) return null;
  return PX_POLLS[pxh(f.key + S.age) % PX_POLLS.length];
}
function pxPollHtml(f, poll) {
  const ans = (S.pxPoll || {})[f.key], done = ans && ans[0] === S.age;
  return `<span class="pxs-q">${esc(poll[0])}</span><div class="pxs-poll"><b>${esc(poll[1])}</b>${done ? `<p>${ans[1] ? G('אמרת שאתה בא', 'אמרת שאת באה') : 'אמרת שלא תגיע'.replace('תגיע', G('תגיע', 'תגיעי'))}</p>` : `<div><button data-pxpoll="${f.key}:1">${G('אני בא!', 'אני באה!')}</button><button data-pxpoll="${f.key}:0">${G('לא יכול', 'לא יכולה')}</button></div>`}</div>`;
}
function igStoryView() {
  const bars = (n, i) => `<div class="pxs-bars">${Array.from({ length: n }, (_, q) => `<i class="${q < i ? 'done' : q === i ? 'on' : ''}"></i>`).join('')}</div>`;
  if (V.f) {
    const fs = pxFriendStories(), f = fs.find(x => x.key === V.f);
    if (!f) { V = { app: 'insta' }; return instaView(); }
    const i = Math.max(0, Math.min(1, V.p || 0)), img = f.imgs[i], [loc, cap] = PXF[img.slice(5)] || ['', ''];
    (S.pxSeen ||= {})[f.key] = S.age;
    const sent = (S.pxRep || {})[f.key] === S.age, fn = f.p.name.split(' ')[0];
    const QR = [f.p.g === 'f' ? 'איזה יופי את' : 'איזה יופי אתה', 'נראה מדהים', G('מתגעגע', 'מתגעגעת')];
    const poll = pxPoll(f);
    return `<div class="screen home2 pxs"><img class="pxs-full" src="${IMG(img)}" alt=""><div class="pxs-sh"></div>${statusbar(true)}${bars(2, i)}
      <div class="pxs-hd"><img src="${IMG(f.p.img)}" alt=""><b>${esc(f.p.name)}</b><small>${pxAgo(f.ago + i)}</small><button class="x" data-go="insta" aria-label="סגירה">${PXI.x}</button></div>
      <div class="pxs-tap" data-pxs="1">${i === 0 && loc ? `<span class="pxs-loc">${PXI.pin}${esc(loc)}</span>` : ''}${i === 1 && poll ? pxPollHtml(f, poll) : i === 1 && cap ? `<span class="pxs-stk">${esc(cap)}</span>` : ''}</div>
      <div class="pxs-ft">${sent ? `<span class="pxs-sent">שלחת תגובה ל${esc(fn)}</span>` : `<div class="q">${QR.map((q, k) => `<button data-pxr="${f.key}:${k}">${esc(q)}</button>`).join('')}</div>`}
        <div class="in"><button data-chat="${f.key}">שליחת הודעה ל${esc(fn)}</button><span>${PXI.heart}</span><span>${PXI.send}</span></div></div></div>`;
  }
  const st = (S.stories || [])[V.s];
  if (!st || !(st.pages || []).length) { V = { app: 'insta' }; return instaView(); }
  st.seen = true; (S.notifs || []).forEach(x => { if (x.story === V.s) x.read = true; });
  const n = st.pages.length, i = Math.max(0, Math.min(n - 1, V.p || 0)), pg = st.pages[i];
  const im = (String(pg.html).match(/src="img\/([^"]+)\.webp"/) || [])[1] || (pg.k === 'end' ? st.img : '');
  // פתיחה: התמונה שלך על כל המסך. החלטה ורגע: התמונה שלהם על כל המסך
  const full = pg.k === 'open' ? st.me || S.img : ['dec', 'mom'].includes(pg.k) && im && !im.startsWith('people/') && !im.startsWith('hero/') ? im : '';
  const ppl = pxPeople().slice(0, 3), views = Math.max(ppl.length, Math.round((S.followers || 0) * (0.22 + (pxh(st.year) % 10) / 100)));
  return `<div class="screen home2 pxs y-${pg.k} ${full ? 'full' : ''}">${full ? `<img class="pxs-full" src="${IMG(full)}" alt=""><div class="pxs-sh"></div>` : `<div class="pxs-bg" style="background:${YS_BG[pg.k] || '#111'}">${im ? `<img src="${IMG(im)}" alt="">` : ''}</div>`}${statusbar(true)}${bars(n, i)}
    <div class="pxs-hd"><img src="${IMG(st.me || S.img)}" alt=""><b>הסטורי שלך</b><small>סיכום ${st.year} · ${i + 1}/${n}</small><button class="x" data-go="insta" aria-label="סגירה">${PXI.x}</button></div>
    <div class="pxs-tap" data-pxs="1">${pg.tag ? `<span class="pxs-tag">${esc(pg.tag)}</span>` : ''}<div class="yx-in ${pg.k}">${pg.html}</div></div>
    <div class="pxs-ft"><div class="vw">${ppl.map(x => `<img src="${IMG(x.p.img)}" alt="">`).join('')}<span><b>${pxN(views)}</b> צפו${ppl[0] ? `, ביניהם ${esc(ppl[0].p.name.split(' ')[0])}` : ''}</span>${PXI.eye}</div></div></div>`;
}
function pxStoryStep(fwd) {
  if (V.f) {
    if (fwd && (V.p || 0) < 1) V.p = 1;
    else if (!fwd && (V.p || 0) > 0) V.p = 0;
    else {
      const fs = pxFriendStories(), j = fs.findIndex(x => x.key === V.f), nx = fs[j + (fwd ? 1 : -1)];
      V = nx ? { app: 'igstory', f: nx.key, p: 0 } : { app: 'insta' };
    }
  } else {
    const st = (S.stories || [])[V.s], n = st ? st.pages.length : 0, i = V.p || 0;
    if (fwd) { if (i < n - 1) V.p = i + 1; else V = { app: 'insta' }; } else if (i > 0) V.p = i - 1;
  }
  save(); render();
}
// חדשות
// כותרת מהמנוע → קטגוריה, תמונה וגוון (r אדום, g ירוק)
const NW_MAP = [[/ריבית|שקל|דולר|בורסה|ירידות/, 'כלכלה', 'news/crisis_market_down', 'r'], [/נמכרה|מיליארד|סייבר|הייטק|סטארטאפ/, 'כלכלה', 'feed/startup', 'g'], [/דירות|שכירות/, 'נדל״ן', 'feed/bauhaus', ''],
  [/רכבת|קו הסגול/, 'תחבורה', 'feed/train', ''], [/נתב״ג|טיסות/, 'תחבורה', 'feed/airport', 'r'], [/גשם|פקקים/, 'מזג אוויר', 'feed/rain_window', ''], [/חום|מעלות/, 'מזג אוויר', 'feed/beach', 'r'],
  [/שכר המינימום|עובדים|מהבית/, 'קריירה', 'feed/office', ''], [/נבחרת|טורניר/, 'ספורט', 'news/good_stadium_win', 'g'], [/פסטיבל|אוכל/, 'תרבות', 'feed/carmel_market', ''], [/דלק/, 'כלכלה', 'feed/road_trip', 'r'], [/צעירים|ההורים/, 'חברה', 'feed/livingroom', '']];
const NW_TONE = { r: '#d40000', g: '#0f9a52' };
// מה הכותרת אומרת עלייך: רק עובדות מהמצב שלך, בלי להמציא אירועים
function nwYou(cat, x) {
  const P = S.people || {}, fr = P.friend && P.friend.alive !== false ? P.friend.name : '';
  if (cat === 'נדל״ן') return S.home === 'rent' ? ['השכירות שלך עלולה לעלות בחידוש החוזה', 'm'] : S.home === 'own' ? ['הדירה שלך שווה יותר', 'p'] : S.home === 'parents' ? ['עוד סיבה להישאר אצל ההורים', 'n'] : null;
  if (cat === 'קריירה' || /מגייס|גייס/.test(x)) return !S.job ? ['יש משרות חדשות באפליקציית הקריירה', 'p'] : null;
  if (cat === 'כלכלה' && /ריבית|בורסה|ירידות/.test(x)) return S.money < 0 ? ['הריבית על המינוס שלך', 'm'] : (S.savings || 0) > 0 ? [`יש לך ${K(S.savings)} בחיסכון`, 'n'] : null;
  if (cat === 'בריאות') return [`השינה שלך ב-${Math.round(100 - S.stress)}`, 'n'];
  if (cat === 'לוטו') return [`ההגרלה הבאה: ${AP.LOTTO_JACKPOT / 1e6} מיליון`, 'p'];
  if (cat === 'תחבורה' && /טיסות|נתב״ג/.test(x)) return S.acts && S.acts.trip ? ['הטיסה שלך השנה עלולה להתעכב', 'm'] : null;
  if (cat === 'ספורט' && fr) return [`${fr} בטח צופה עכשיו`, 'p'];
  return null;
}
// כתבות קבועות של העולם, לפי הגיל והמצב
function nwLib() {
  const L = [
    ['כלכלה', 'סטארטאפ תל אביבי גייס 80 מיליון: "מחפשים 40 עובדים עכשיו"', 'life/career_corner_office', ''],
    ['נדל״ן', `מחירי השכירות ב${(REGIONS[S.region] || {}).n || 'מרכז'} קפצו ב-6% השנה`, 'feed/bauhaus', ''],
    ['תחבורה', 'הרכבת הקלה תפעל גם בשבת', 'feed/train', ''],
    ['בריאות', 'מחקר: שינה של 7 שעות מורידה לחץ ב-20%', 'life/health_gym_bag', ''],
    ['לוטו', `זוכה מ${WX_CITY[['center', 'haifa', 'jlm', 'south'][S.age % 4]]} לקח ${AP.LOTTO_JACKPOT / 1e6 + 16} מיליון`, 'life/money_lottery_win', 'g'],
    ['קריירה', S.age < 30 ? 'דוח: צעירים מחליפים עבודה כל שנתיים' : S.age < 55 ? 'יותר חברות מאפשרות עבודה מהבית' : 'גיל הפרישה עולה בשנה', 'feed/office', ''],
  ];
  if (S.seen && S.seen.recession != null && S.age - S.seen.recession <= 1) L.unshift(['כלכלה', 'מיתון: האבטלה עלתה ל-6%', 'news/crisis_recession', 'r']);
  if (S.seen && S.seen.recovery != null && S.age - S.seen.recovery <= 1) L.unshift(['כלכלה', 'השוק חזר: שיא חדש בבורסה', 'news/good_market_up', 'g']);
  const hol = [['ראש השנה בעוד שבוע', 'news/holiday_rosh_hashana'], ['חנוכה: הסופגניות כבר בחלונות', 'news/holiday_hanukkah'], ['פסח: הפקקים לצפון התחילו', 'news/holiday_pesach'], ['שבועות: חוגגים בקיבוצים', 'news/holiday_shavuot']][S.age % 4];
  L.push(['חגים', hol[0], hol[1], 'g']);
  return L;
}
function newsView() {
  const all = (S.notifs || []).filter(n => n.app === 'news');
  all.forEach(n => { n.read = true; });
  const mine = all.slice().reverse().slice(0, 6).map(n => { const m = NW_MAP.find(c => c[0].test(n.x)) || [0, 'בארץ', 'feed/jaffa_walk', '']; return [m[1], n.x, m[2], m[3], n.age]; });
  const seen = new Set(mine.map(x => x[1]));
  const items = [...mine, ...nwLib().filter(x => !seen.has(x[1]))].map((x, i) => ({ cat: x[0], x: x[1], img: x[2], tone: x[3], i, you: nwYou(x[0], x[1]) }));
  const CATS = ['הכל', 'כלכלה', 'נדל״ן', 'קריירה', 'בריאות'], c = CATS.includes(V.nc) ? V.nc : 'הכל';
  const list = c === 'הכל' ? items : items.filter(x => x.cat === c);
  const tm = i => { const m = 21 * 60 + 4 - i * 38 - Math.floor(sr(S.age * 3 + i) * 20); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const lead = list[0], rest = list.slice(1);
  const ago = lead ? (lead.i ? `לפני ${lead.i + 1} שעות` : `לפני ${3 + (S.age % 9)} דקות`) : '';
  const hero = lead ? `<div class="nw-lead"><img src="${IMG(lead.img)}" alt=""><div class="t"><em>${lead.i === 0 && mine.length ? 'מבזק · ' : ''}${esc(lead.cat)}</em><b>${esc(lead.x)}</b><small>${ago}${lead.you ? ` · ${esc(lead.you[0])}` : ''}</small></div></div>` : '';
  const row = x => `<div class="nw-it"><time class="num">${tm(x.i)}</time><div class="t"><em style="color:${NW_TONE[x.tone] || 'var(--nr)'}">${esc(x.cat)}</em><b>${esc(x.x)}</b>${x.you ? `<span class="nw-you ${x.you[1]}">${esc(x.you[0])}</span>` : ''}</div><img src="${IMG(x.img)}" alt=""></div>`;
  return `<div class="screen home2 nw-app">${statusbar()}<div class="nw-bar"><button class="nw-bk" data-go="apps" aria-label="חזרה">${CHEV}</button><span class="logo4">חדשות<i>|</i><span class="num">24</span></span><span class="live"><i></i>מבזק</span></div>
    <div class="nw-chips">${CATS.map(k => `<button class="${k === c ? 'on' : ''}" data-nc="${k}">${k}</button>`).join('')}</div>
    <div class="scroll nw-scroll">${hero}${rest.length ? `<div class="nw-sh"><h3>עוד חדשות</h3></div><div class="nw-w">${rest.map(row).join('')}</div>` : ''}${list.length ? '' : '<p class="nw-empty">אין כרגע כתבות בנושא הזה</p>'}</div></div>`;
}
// ---------- מזג אוויר: ביום ובלילה, ומה זה אומר על השבוע שלך ----------
const WX_NIGHT = { sunny: 'night', partly: 'night_cloudy', cloudy: 'cloudy', rain: 'rain', storm: 'rain' };
const WX_N = { sunny: 'שמשי', partly: 'מעונן חלקית', cloudy: 'מעונן', rain: 'גשום', storm: 'סופות רעמים', night: 'בהיר', night_cloudy: 'מעונן חלקית' };
const WX_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function wxData() {
  const { city, w, t } = apxWeather(), seed = S.year * 7 + S.age, base = w[0];
  const turn = sr(seed + 5) < 0.45 && base !== 'rain' && base !== 'storm', later = sr(seed + 6) < 0.5 ? 'storm' : 'rain', at = 2 + Math.floor(sr(seed + 7) * 3);
  const day = Array.from({ length: 6 }, (_, i) => { const ic = turn && i > at ? (i === at + 1 ? later : i === 5 ? 'cloudy' : 'rain') : i === 2 && base === 'sunny' ? 'partly' : base; return [i ? String(12 + i) : 'עכשיו', ic, t + (i < 3 ? Math.min(i, 1) : -(i - 2) * 2) - (ic === 'rain' || ic === 'storm' ? 2 : 0)]; });
  const nRain = sr(seed + 8) < 0.5, nt = t - 6;
  const night = Array.from({ length: 6 }, (_, i) => { const ic = nRain && (i === 2 || i === 3) ? 'rain' : i === 4 && nRain ? 'cloudy' : i === 5 ? 'night' : WX_NIGHT[base]; return [i ? String((21 + i) % 24).padStart(2, '0') : 'עכשיו', ic, nt - Math.floor(i / 2)]; });
  const d0 = (S.age * 3 + S.year) % 7;
  const days = Array.from({ length: 5 }, (_, i) => { const ic = i ? WX_DAY[Math.floor(sr(seed + 20 + i) * WX_DAY.length)][0] : base; const wet = ic === 'rain' || ic === 'storm'; const hi = t + 2 + Math.round(sr(seed + 30 + i) * 4 - 2) - (wet ? 6 : 0); return { n: i ? WX_DAYS[(d0 + i) % 7] : 'היום', ic, hi, lo: hi - 7 - Math.round(sr(seed + 40 + i) * 2) }; });
  const lineD = turn ? `שמיים ${base === 'sunny' ? 'בהירים' : base === 'partly' ? 'מעוננים חלקית' : 'מעוננים'} עד ${12 + at}:00, אחר כך ${later === 'storm' ? 'סופות רעמים' : 'גשם'}` : base === 'rain' || base === 'storm' ? 'גשם לסירוגין עד הערב' : 'מזג אוויר נעים עד הערב';
  const lineN = nRain ? 'גשם צפוי אחרי חצות' : 'לילה שקט ובהיר';
  return { city, base, t, hi: t + 2, lo: t - 8, day, night, days, lineD, lineN, nt };
}
// טיפים: מזג האוויר פוגש את החיים שלך
function wxTips(D) {
  const P = S.people || {}, fr = P.friend && P.friend.alive !== false ? P.friend : null, pt = P.partner && P.partner.alive !== false ? P.partner : null;
  const wet = D.days.slice(1).find(d => d.ic === 'rain' || d.ic === 'storm'), dry = D.days.slice(1).find(d => d.ic === 'sunny');
  const out = [];
  if (wet) out.push([wet.ic, `${wet.n === 'שבת' ? 'בשבת' : `ביום ${wet.n}`} ${wet.ic === 'storm' ? 'סופה' : 'גשם'}`, S.hobby === 'running' ? 'ריצת הבוקר עלולה להתבטל' : S.hobby === 'surf' ? 'הים יהיה סוער מדי לגלישה' : S.job ? 'כדאי לצאת לעבודה מוקדם, יהיו פקקים' : 'יום טוב להישאר בבית']);
  if (dry) out.push(['sunny', `${dry.n === 'שבת' ? 'שבת' : `יום ${dry.n}`} שמשי`, fr ? `מושלם לים עם ${fr.name}` : pt ? `מושלם לפיקניק עם ${pt.name}` : 'מושלם לטיול בחוץ']);
  if (out.length < 2) out.push(['partly', 'סוף שבוע נעים', pt ? `ערב על המרפסת עם ${pt.name}` : 'זמן טוב לפגוש חברים']);
  return out.slice(0, 2);
}
function weatherView() {
  const night = V.night != null ? !!V.night : apxNight(), D = wxData();
  const nowIc = night ? WX_NIGHT[D.base] : D.base, now = night ? D.nt : D.t;
  const hrs = (night ? D.night : D.day).map(h => `<div><span>${h[0]}</span><img src="img/ui/wxf_${h[1]}.webp" alt=""><b class="num">${h[2]}°</b></div>`).join('');
  const mn = Math.min(...D.days.map(d => d.lo)), mx = Math.max(...D.days.map(d => d.hi)), sp = Math.max(1, mx - mn);
  const days = D.days.map(d => `<div class="wx-dy"><span class="wn">${d.n}</span><img src="img/ui/wxf_${d.ic}.webp" alt=""><span class="wlo num">${d.lo}°</span><span class="wrg"><u style="left:${((d.lo - mn) / sp * 100).toFixed(0)}%;right:${((mx - d.hi) / sp * 100).toFixed(0)}%"></u></span><span class="whi num">${d.hi}°</span></div>`).join('');
  const tips = wxTips(D).map(t => `<div class="wx-tip"><img src="img/ui/wxf_${t[0]}.webp" alt=""><div><b>${esc(t[1])}</b><small>${esc(t[2])}</small></div></div>`).join('');
  const ten = `<div class="wx-gl"><h4>${D.days.length} הימים הקרובים</h4>${days}</div>`;
  return `<div class="screen home2 wx-app ${night ? 'n' : ''}">${statusbar(true)}<button class="wx-bk" data-go="apps" aria-label="חזרה">${CHEV}</button><button class="wx-tg" data-wx="${night ? 0 : 1}">${night ? 'ביום' : 'בלילה'}</button>
    <div class="scroll wx-scroll"><div class="wx-now"><small>${esc(D.city)}</small><img src="img/ui/wxf_${nowIc}.webp" alt=""><b class="num">${now}°</b><p>${WX_N[nowIc]}</p><span>גבוה <i class="num">${D.hi}°</i> · נמוך <i class="num">${D.lo}°</i></span></div>
    <div class="wx-gl"><h4>${night ? D.lineN : D.lineD}</h4><div class="wx-hrs">${hrs}</div></div>
    ${night ? tips + ten : ten + tips}</div></div>`;
}
// ---------- תכנון השנה: על מה השנה, איך ייראה השבוע, איך חיים ----------
function planView(age) {
  const DR = doorsFor(S), up = E.upcoming(S);
  if (!draft) {
    const prev = DR.findIndex(d => (S.goals || []).includes(d.goal)), door = Math.max(0, prev);
    draft = { ...S.plan, hobby: S.hobby, door, goals: [DR[door].goal] };
    Object.assign(draft, WEEKS.find(w => w.id === DR[door].week).p); if (DR[door].life != null) draft.life = DR[door].life;
  }
  const D0 = DR[draft.door] || DR[0];
  const wk = (WEEKS.find(w => PREF_UI.every(([kk]) => w.p[kk] === draft[kk])) || {}).id;
  const LX = ['−20% הוצאות', 'כמו היום', '+30% הוצאות', '+70% הוצאות'];
  const nx = (() => { const th = { love: 'love', family: 'love', promo: 'career', study: 'career' }[D0.goal]; const u = up.find(x => x.th !== th); return u ? `בפרק הבא: ${u.t}` : ''; })();
  const wbar = p => `<span class="pl-bar">${PREF_UI.map(([k]) => `<i style="flex:${p[k]};background:${WCOL[k]}"></i>`).join('')}</span>`;
  const WN = { work: 'עבודה', love: 'משפחה', friends: 'חברים', health: 'גוף', me: 'אני' };
  return `<div class="screen pl2">${statusbar()}
    <div class="pl-nav"><button class="pl-bk" data-rs="0" aria-label="חזרה לסיכום"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button><div><small>השנה הבאה · גיל ${age + 1}</small><h1>על מה השנה הזאת?</h1></div></div>
    <div class="pl-scroll">${nx ? `<p class="pl-nx">${esc(nx)}</p>` : ''}
      <div class="pl-doors">${DR.map((d, q) => `<button class="pl-door ${q === draft.door ? 'on' : ''}" data-door="${q}"><img src="${IMG(d.img)}" alt=""><span class="tx"><b>${esc(d.t)}</b><small>${esc(d.p)}</small><span class="tg"><em class="p">+ ${d.plus}</em><em class="m">− ${d.minus}</em></span></span><span class="ck"></span></button>`).join('')}</div>
      <div class="pl-sh"><h3>השבוע שלך</h3><span>70 שעות פנויות</span></div>
      <div class="pl-weeks">${WEEKS.map(w => `<button class="${wk === w.id ? 'on' : ''}" data-week="${w.id}"><b>${w.n}</b><small>${w.id === D0.week ? 'מומלץ' : w.d}</small>${wbar(w.p)}</button>`).join('')}</div>
      <div class="pl-leg">${PREF_UI.map(([k]) => `<span><i style="background:${WCOL[k]}"></i>${WN[k]} ${Math.round(draft[k] * 0.7)}</span>`).join('')}</div>
      <div class="pl-sh"><h3>איך חיים</h3><span>כמה נשאר בסוף החודש</span></div>
      <div class="pl-life">${E.LIFESTYLE.map((L, q) => `<button class="${draft.life === q ? 'on' : ''}" data-life="${q}"><b>${L.n}</b><small>${LX[q]}</small></button>`).join('')}</div>
    </div>
    <button class="pl-go" id="startyear">להתחיל את גיל ${age + 1}</button></div>`;
}
// ---------- עמוד ההחלטות: שלוש דלתות → איך ייראה השבוע → המסלול והיומן ----------
function doorsFor(S) {
  const P = S.people.partner, f = S.gender === 'f', D = [];
  const ok = id => E.GOALS.some(G => G.id === id && (!G.if || G.if(S)));
  const add = (sc, d) => { if (ok(d.goal) && !D.some(x => x.goal === d.goal)) D.push({ sc, ...d }); };
  const pn = P ? P.name : '';
  if (!P) add(S.age < 45 ? 9 : 3, { goal: 'love', t: 'לפתוח את הלב', p: 'דייטים, היכרויות. אולי מישהו מיוחד.', img: 'm_date', plus: 'זוגיות', minus: 'ערבים', week: 'social' });
  else if (!S.married && !P.livesWith) add(9, { goal: 'family', t: `שנה של ${pn}`, p: 'לבנות משהו ביחד. אולי לעבור לגור יחד.', img: 'm_apartment', plus: 'זוגיות', minus: 'כסף', week: 'family' });
  else if (!S.married) add(9, { goal: 'family', t: `שנה של ${pn}`, p: 'אולי הגיע הזמן לשאלה הגדולה.', img: 'm_wedding', plus: 'זוגיות', minus: 'כסף', week: 'family' });
  else if (!S.kids && S.age < 42) add(8, { goal: 'family', t: 'לבנות משפחה', p: `השיחה על ילדים עם ${pn}.`, img: 'm_baby', plus: 'משפחה', minus: 'שינה', week: 'family' });
  else add(6, { goal: 'family', t: S.kids ? 'להיות עם הילדים' : `זמן עם ${pn}`, p: S.kids ? 'הם גדלים מהר. ארוחות ערב, טיולים, נוכחות.' : 'ערבים בבית, חופשה ביחד.', img: S.kids ? 'm_shabbat' : 'm_trip', plus: 'משפחה', minus: 'קריירה', week: 'family' });
  if (S.job) add(5 + (S.job.years >= 2 ? 3 : 0), { goal: 'promo', t: `לטפס ב${S.job.company}`, p: S.job.years >= 2 ? 'יש סיכוי לקידום. זה יעלה בשעות.' : 'להוכיח את עצמך בתפקיד.', img: clusterImg(S.job) || 's_top', plus: 'קריירה', minus: 'זמן', week: 'career' });
  else if (!S.study) add(8, { goal: 'study', t: 'לחזור ללמוד', p: 'תואר או קורס שיפתח דלתות.', img: 'm_grad', plus: 'עתיד', minus: 'כסף', week: 'career' });
  const par = S.people.dad && S.people.dad.alive !== false ? S.people.dad : S.people.mom && S.people.mom.alive !== false ? S.people.mom : null;
  if (par) add(3 + (S.age > 40 ? 4 : 0), { goal: 'family', t: 'להיות שם בשביל ההורים', p: `ימי שישי בבית, שיחות עם ${par.name}.`, img: par.img || 'mom', plus: 'משפחה', minus: 'קריירה', week: 'family' });
  add(S.stress > 55 ? 9 : 1, { goal: 'calm', t: 'לנשום קצת', p: 'פחות לחץ, יותר שינה ושקט.', img: 'm_kinneret', plus: 'נפש', minus: 'קריירה', week: 'body' });
  add(S.money < 60000 ? 7 : 3, { goal: 'save', t: S.home === 'parents' || S.home === 'rent' ? 'לחסוך לדירה' : 'לבנות כרית ביטחון', p: 'כל שקל נספר השנה.', img: 'm_apartment', plus: 'כסף', minus: 'פינוקים', week: 'balance', life: 0 });
  add(S.health < 75 ? 8 : 2, { goal: 'fit', t: 'לחזור לכושר', p: 'ריצה, אימונים, לישון כמו בן אדם.', img: 'm_north', plus: 'בריאות', minus: 'ערבים', week: 'body' });
  const fr = S.people.friend;
  add(4, { goal: 'friends', t: 'לחזור לחבר׳ה', p: fr ? `${fr.name} והחבר׳ה מחכים לך.` : 'ערבים, צחוקים, אנשים.', img: fr && fr.img ? fr.img : 'm_bday', plus: 'חברים', minus: 'זמן', week: 'social' });
  add(2 + (S.age % 3 === 0 ? 2 : 0), { goal: 'travel', t: 'לראות עולם', p: 'טיסה אחת לפחות. מגיע לך.', img: 'm_greece', plus: 'חוויות', minus: 'כסף', week: 'balance' });
  return D.sort((a, b) => b.sc - a.sc).slice(0, 3);
}
const WSHORT = { career: 'הרבה עבודה, פחות ערבים פנויים', balance: 'קצת מהכול', family: 'הבית במרכז', social: 'יוצאים, נפגשים, צוחקים', body: 'ספורט, שינה, שקט' };
function nextView(age) {
  const DR = doorsFor(S), f = S.gender === 'f', up = E.upcoming(S);
  if (!draft) {
    const prev = DR.findIndex(d => (S.goals || []).includes(d.goal));
    const door = Math.max(0, prev);
    draft = { ...S.plan, hobby: S.hobby, door, goals: [DR[door].goal] };
    Object.assign(draft, WEEKS.find(w => w.id === DR[door].week).p); if (DR[door].life != null) draft.life = DR[door].life;
  }
  const D0 = DR[draft.door] || DR[0];
  const wk = (WEEKS.find(w => PREF_UI.every(([kk]) => w.p[kk] === draft[kk])) || {}).id;
  const order = [D0.week, ...['balance', 'career', 'family', 'social', 'body'].filter(x => x !== D0.week)].slice(0, 3);
  const LX = ['‎−20%', 'כמו היום', '‎+30%', '‎+70%'];
  return `<div class="nxst">
    <div class="nxhd"><small>${(() => { const th = { love: 'love', family: 'love', promo: 'career', study: 'career' }[D0.goal]; const u = up.find(x => x.th !== th); return u ? `בפרק הבא: ${esc(u.t)}` : `גיל ${age + 1}`; })()}</small><h1>על מה השנה הזאת?</h1></div>
    <div class="nxdoors">${DR.map((d, q) => `<button class="nxdr ${q === draft.door ? 'on' : ''}" data-door="${q}" style="--bg:url('${IMG(d.img)}')"><span class="ck">${q === draft.door ? '✓' : ''}</span>
      <span class="tx"><b>${esc(d.t)}</b><small>${esc(d.p)}</small><span class="tg"><em class="p">+ ${d.plus}</em><em class="m">− ${d.minus}</em></span></span></button>`).join('')}</div>
    <div class="nxrow"><h4>השבוע שלך</h4><div class="nxchips">${order.map(id => { const w = WEEKS.find(x => x.id === id); return `<button class="${wk === id ? 'on' : ''}" data-week="${id}"><b>${w.e} ${w.n}</b><small>${id === D0.week ? 'מומלץ' : WSHORT[id]}</small></button>`; }).join('')}</div></div>
    <div class="nxrow"><h4>איך חיים</h4><div class="nxchips four">${E.LIFESTYLE.map((L, q) => `<button class="${draft.life === q ? 'on' : ''}" data-life="${q}"><b>${L.n}</b><small>${LX[q]}</small></button>`).join('')}</div></div>
  </div>`;
}
// מילה אחת שמתארת את השנה
function yearWord(R) {
  const g = Object.fromEntries(R.grades.map(x => [x.k, x.g])), ids = R.beats.map(b => b.id);
  if (ids.includes('wedding')) return 'שנה של חתונה.';
  if (ids.includes('baby_born')) return 'שנה של תינוק.';
  if (g.love != null && g.love <= 30) return 'שנה של פרידה.';
  if ((g.career || 0) >= 85) return 'שנה של קפיצה.';
  if ((g.money || 0) >= 85) return 'שנה של חיסכון.';
  if ((g.health || 100) < 45) return 'שנה של שחיקה.';
  if ((g.money || 100) < 40) return 'שנה יקרה.';
  if (!R.beats.length) return 'שנה שקטה.';
  return 'עוד שנה בדרך.';
}

// סגנונות שבוע מוכנים: אחוזים מתוך 70 השעות הפנויות
const WEEKS = [
  { id: 'career', e: '💼', n: 'קריירה קודם', d: 'הרבה עבודה, פחות חיים', p: { work: 55, love: 15, friends: 10, health: 10, me: 10 } },
  { id: 'balance', e: '⚖️', n: 'מאוזן', d: 'קצת מהכול', p: { work: 40, love: 20, friends: 15, health: 10, me: 15 } },
  { id: 'family', e: '❤️', n: 'משפחה וזוגיות', d: 'הבית במרכז', p: { work: 30, love: 40, friends: 10, health: 10, me: 10 } },
  { id: 'social', e: '🍻', n: 'חברים וחיים', d: 'יוצאים, נפגשים, צוחקים', p: { work: 30, love: 15, friends: 30, health: 10, me: 15 } },
  { id: 'body', e: '🏃', n: 'גוף ונפש', d: 'ספורט, שינה, שקט', p: { work: 30, love: 15, friends: 10, health: 25, me: 20 } },
];
const WCOL = { work: '#2b5ea7', love: '#e2557a', friends: '#e9b13c', health: '#2f8a5b', me: '#8a4fb0' };
const LIFE_D = ['כל שקל נספר. חוסכים יותר, נהנים פחות.', 'כמו כולם. בלי פינוקים מיוחדים.', 'מסעדות, חופשה בשנה. עוד 30% הוצאות.', 'בלי לספור. עוד 70% הוצאות.'];
function recWeek(goals) {
  if (goals.includes('promo')) return 'career';
  if (goals.includes('family') || goals.includes('love')) return 'family';
  if (goals.includes('friends')) return 'social';
  if (goals.includes('fit') || goals.includes('calm')) return 'body';
  return 'balance';
}
function nextYearSlides(nextAge) {
  draft ||= { ...S.plan, goals: [...(S.goals || [])].filter(id => { const Gl = E.GOALS.find(x => x.id === id); return Gl && (!Gl.if || Gl.if(S)); }), hobby: S.hobby, week: null, manual: false };
  const avail = E.GOALS.filter(Gl => !Gl.if || Gl.if(S));
  const rec = recWeek(draft.goals);
  const wk = draft.week || (draft.manual ? null : rec);
  if (wk && !draft.manual) Object.assign(draft, WEEKS.find(w => w.id === wk).p);
  const used = PREF_UI.reduce((a, [k]) => a + draft[k], 0);
  const bar = p => `<span class="wbar">${PREF_UI.map(([k]) => `<i style="flex:${p[k]};background:${WCOL[k]}"></i>`).join('')}</span>`;
  const legend = `<div class="wleg">${PREF_UI.map(([k, e, n]) => `<span><i style="background:${WCOL[k]}"></i>${n.split(' ')[0]}</span>`).join('')}</div>`;
  const manual = draft.manual ? `<div class="wman">${PREF_UI.map(([k, e, n]) => `<div class="wrow"><span>${e} ${n}</span><button data-step="${k}" data-d="-5" ${draft[k] <= 0 ? 'disabled' : ''} aria-label="פחות">−</button><b class="num">${Math.round(draft[k] * 0.7)}</b><button data-step="${k}" data-d="5" ${used >= 100 ? 'disabled' : ''} aria-label="יותר">+</button></div>`).join('')}<small class="${used === 100 ? 'ok' : ''}">${used === 100 ? '70 שעות בשבוע ✓' : `נשארו ${Math.round((100 - used) * 0.7)} שעות לחלק`}</small></div>` : '';
  return [
    { cls: 'pp', tap: false, q: 'goals', html: `<div class="ppin"><small class="qk">השנה הבאה · גיל ${nextAge}</small><h2>מה חשוב לך השנה?</h2><p class="qsub">עד שתיים. בסוף השנה נבדוק אם הצלחת.</p>
      <div class="gcards">${avail.map(Gl => `<button class="${draft.goals.includes(Gl.id) ? 'on' : ''}" data-goal="${Gl.id}"><span>${Gl.e}</span><b>${esc(Gl.t)}</b></button>`).join('')}</div></div>` },
    { cls: 'pp', tap: false, block: draft.manual && used !== 100, html: `<div class="ppin"><small class="qk">השנה הבאה · גיל ${nextAge}</small><h2>איך יתחלק השבוע?</h2><p class="qsub">70 שעות פנויות. מה שמקבל זמן, מתקדם.</p>
      <div class="weeks">${WEEKS.map(w => `<button class="${!draft.manual && wk === w.id ? 'on' : ''}" data-week="${w.id}"><span class="we">${w.e}</span><span class="wt"><b>${w.n}${w.id === rec ? ' <em>מומלץ</em>' : ''}</b><small>${w.d}</small>${bar(w.p)}</span></button>`).join('')}</div>
      ${legend}<button class="wlink" data-manual="1">${draft.manual ? 'חזרה לסגנונות מוכנים' : 'להתאים בעצמי'}</button>${manual}</div>` },
    { cls: 'pp', tap: false, html: `<div class="ppin"><small class="qk">השנה הבאה · גיל ${nextAge}</small><h2>איך חיים השנה?</h2><p class="qsub">רמת החיים קובעת כמה נשאר בסוף החודש.</p>
      <div class="lifes">${E.LIFESTYLE.map((L, i) => `<button class="${draft.life === i ? 'on' : ''}" data-life="${i}"><b>${L.n}</b><small>${LIFE_D[i]}</small></button>`).join('')}</div></div>` },
  ];
}
function goalsPicker() {
  draft ||= { ...S.plan, goals: [...(S.goals || [])].filter(id => { const Gl = E.GOALS.find(x => x.id === id); return Gl && (!Gl.if || Gl.if(S)); }), hobby: S.hobby };
  const used = PREF_UI.reduce((a, [k]) => a + draft[k], 0), freeH = Math.round((100 - used) * 0.7);
  const avail = E.GOALS.filter(Gl => !Gl.if || Gl.if(S));
  return `<div class="nextgoals"><h3>🎯 המטרות שלך לגיל ${S.age}</h3><p class="sub">עד שתיים. בסוף השנה נבדוק אם הצלחת.</p>
    <div class="ptypes">${avail.map(Gl => `<button class="${draft.goals.includes(Gl.id) ? 'on' : ''}" data-goal="${Gl.id}">${Gl.e} ${esc(Gl.t)}</button>`).join('')}</div>
    <h3>⏱️ איך יתחלקו 70 השעות הפנויות בשבוע</h3>
    <div class="hours ${used > 100 ? 'over' : ''}"><b class="num">${Math.round(used * 0.7)}/70</b><span>${used === 100 ? 'השבוע מלא ✓' : `נשארו ${freeH} שעות`}</span></div>
    ${PREF_UI.map(([k, e, n, d]) => `<div class="stepper"><span class="sl"><b>${e} ${n}</b><small>${d.replace('בן/בת הזוג', 'בן או בת הזוג')}</small></span>
      <button data-step="${k}" data-d="-5" ${draft[k] <= 0 ? 'disabled' : ''} aria-label="פחות">−</button><b class="num sv">${Math.round(draft[k] * 0.7)}</b><button data-step="${k}" data-d="5" ${used >= 100 ? 'disabled' : ''} aria-label="יותר">+</button></div>`).join('')}
    <h3>רמת חיים</h3><div class="seg four">${E.LIFESTYLE.map((L, i) => `<button class="${draft.life === i ? 'on' : ''}" data-life="${i}">${L.n}</button>`).join('')}</div>
    <h3>תחביב</h3><div class="ptypes">${Object.entries(HOBBIES).map(([k, H]) => `<button class="${draft.hobby === k ? 'on' : ''}" data-hobby="${k}">${H.e} ${H.n}</button>`).join('')}</div>
    <button class="cta" id="startyear" ${used === 100 ? '' : 'disabled'}>${used === 100 ? `להתחיל את גיל ${S.age} ←` : `צריך לחלק עוד ${freeH} שעות`}</button></div>`;
}

// ---------- קריירה, לימודים, בנק, גלריה, הישגים ----------
const LOGO_C = ['#2b5ea7', '#e2703a', '#5c8f6e', '#8a4fb0', '#c4486b', '#2f8f9d', '#b08a2e'];
const logo = name => `<span class="logo" style="background:${LOGO_C[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % LOGO_C.length]}">${esc(name.replace(/^(קבוצת|עמותת|בית החולים|המרכז הרפואי|@)\s*/, '')[0] || '•')}</span>`;
// סולם הקריירה: כרטיס דרגה עם דיוקן, וציר של שש הדרגות. שמות וסמלים מ-ladders.js, סמלי דרגות אמיתיים מ-insignia.js.
function ladder() {
  const j = S.job;
  if (!j) return `<div class="ladder empty"><b>עוד אין סולם</b><small>כשיש עבודה, כאן מופיע המסלול לפסגה.</small></div>`;
  const L = LD.ladder(j), st = LD.stepStates(j), f = S.gender === 'f', sex = f ? 'f' : 'm';
  const seed = [...(S.fullName || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
  const needSkill = Math.min(100, 20 + (j.lvl + 1) * 15), sk = Math.round(E.skill(S, j.d));
  const ready = j.lvl >= 5 ? 100 : Math.round((Math.min(1, sk / needSkill) + Math.min(1, S.reputation / 100) + Math.min(1, j.years / 3)) / 3 * 100);
  const glyph = (x, hero) => x.ins ? insignia(x.ins) : `<svg viewBox="0 0 24 24" fill="none" stroke="${x.top || hero ? 'var(--lc)' : 'url(#insGu)'}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${SVG[L.icon]}</svg>`;
  const med = (x, hero) => `<span class="lmed ${x.ins ? 'real' : ''} ${x.top && !x.ins ? 'gold' : ''}">${glyph(x, hero)}</span>`;
  const reached = i => { const h = (j.hist || []).filter(h => h.role === j.role && h.to === i).pop(); return h ? h.age : i === j.lvl && !(j.hist || []).some(h => h.role === j.role) ? j.startAge : null; };
  const cur = L.steps[j.lvl], face = L.grid ? LD.faceFor(L.grid, cur.row, sex, seed) : IMG(S.img);
  const rows = L.steps.map((x, i) => {
    const s = st[i], age = s === 'now' || s === 'done' ? reached(i) : null;
    const note = s === 'now' ? `<em>${G('אתה', 'את')} כאן</em>` : s === 'next' ? '<em class="nx">הקידום הבא</em>' : s === 'skip' ? '<em class="nx">דילגת · קפיצה של שתי דרגות</em>' : '';
    return `<li class="${s}">${med(x)}<span class="lt"><b>${esc(LD.gt(x.t, f))}</b>${age ? `<small>מגיל ${age}</small>` : ''}${note}</span>${L.grid ? `<img class="lface" src="${LD.faceFor(L.grid, x.row, sex, seed)}" alt="" loading="lazy">` : ''}</li>`;
  }).join('');
  return `${INSIGNIA_DEFS}<div class="ladder" style="--lc:${L.c};--lc2:${L.c2}">
    <div class="lhero"><span class="lpf" style="--p:${ready}"><img src="${face}" alt="">${med(cur, true)}</span>
      <span class="lhi"><em class="lpill">הדרגה ${G('שלך', 'שלך')}</em><b class="lrk">${esc(LD.gt(cur.t, f))}</b><small>${esc(E.g(S, j.spec))} · ${esc(j.company)}</small></span></span></div>
    <div class="lprog"><i style="width:${ready}%"></i></div>
    <div class="lpt"><span>ותק בדרגה · ${j.years} ${j.years === 1 ? 'שנה' : 'שנים'}</span><span>${j.lvl < 5 ? `לקידום הבא · ${ready}%` : 'הגעת לפסגה'}</span></div>
    <div class="lsh"><b>הדרך למעלה</b><span>${j.lvl + 1} מתוך ${L.steps.length}</span></div>
    <ol class="ltl" style="--done:${(j.lvl / (L.steps.length - 1)) * 100}%">${rows}</ol>
    ${j.lvl < 5 ? `<div class="need"><span>מה צריך לשלב הבא</span>
      <div class="nb"><small>מיומנות</small><i><u style="width:${Math.min(100, sk / needSkill * 100)}%"></u></i><b class="num">${sk}/${needSkill}</b></div>
      <div class="nb"><small>מוניטין</small><i><u style="width:${Math.min(100, S.reputation)}%"></u></i><b class="num">${Math.round(S.reputation)}</b></div>
      <div class="nb"><small>ותק</small><i><u style="width:${Math.min(100, j.years / 3 * 100)}%"></u></i><b class="num">${j.years}/3</b></div>
      <small class="tipline">יותר שעות עבודה בהעדפות מקדמות מהר יותר.</small></div>` : ''}</div>`;
}
function negoChance(j, pct) { return Math.max(0.08, Math.min(0.95, 0.9 - pct / 35 * 0.75 + (E.skill(S, j.d) - 35) / 250 + S.reputation / 500)); }
// ---------- קריירה, ג׳ובין ובנק: עמודים בהירים ----------
const lpage = (cls, title, body, back = 'home', extra = '') => `<div class="screen home2 ap ${cls}">${statusbar()}<div class="ap-nav"><button class="ap-bk" data-go="${back}" aria-label="חזרה">${CHEV}</button><h1>${title}</h1>${extra}</div><div class="h-scroll lp">${body}</div></div>`;
const RG3 = arr => `<div class="ap-card lp-rings">${arr.map(([v, n, s, c]) => `<div><svg viewBox="0 0 80 80">${RING(40, 33, 7, v, c)}</svg><b>${Math.round(v)}</b><span>${n}</span><small>${esc(s)}</small></div>`).join('')}</div>`;
// תוצאה בעמוד בהיר: טקסט, מה השתנה וכפתור להמשך
function lightResult(sc, head = '') {
  const cells = effCells(sc.before);
  return `${head}<div class="ap-card lp-res"><p>${esc(sc.text)}</p>${cells.length ? `<div class="eff">${cells.map(([l, val, cl, p]) => `<div>${p ? av(p, 'xs') : ''}<em>${esc(l)}</em><strong class="${cl}">${esc(val)}</strong></div>`).join('')}</div>` : ''}${memToast()}${achToast()}</div><button class="lp-go" data-next="1">להמשיך</button>`;
}
const matchPct = j => Math.max(52, Math.min(97, Math.round(55 + E.skill(S, j.d) * 0.45 + S.reputation / 10)));
function jobsView() {
  const sc = S.screen, fn = firstName();
  if (sc && sc.kind === 'offers') {
    const [top, ...rest] = sc.offers, cur = S.job ? S.job.salary : 0, hr = new Date().getHours();
    const tag = (j, i) => `<span class="jb-tg"><em class="s">${K(j.salary)}</em><em>${esc(E.levelTitle(S, j))}</em><em>${esc(SECTORS[j.sector].n)}</em></span>`;
    const body = `<div class="jb-hi"><h2>${hr < 12 ? 'בוקר טוב' : hr < 18 ? 'צהריים טובים' : 'ערב טוב'}, ${esc(fn)}</h2><small>${sc.offers.length} ${sc.offers.length === 1 ? 'משרה חדשה מתאימה' : 'משרות חדשות מתאימות'} לך</small></div>
      ${sc.prevText ? `<p class="lp-sub">${esc(sc.prevText)}</p>` : ''}
      <div class="jb-top"><span class="jb-badge">המשרה של היום · מתאים לך ${matchPct(top)}%</span><div class="jb-tt">${ICO('zap', '#a99bff', '#6b5bff', 'hg')}<div><b>${esc(E.g(S, top.spec))}</b><small>${esc(top.company)} · ${esc(DOMAINS[top.d].n)}</small></div></div>
        <div class="jb-nums"><div><em>שכר</em><strong>${K(top.salary)}</strong></div><div><em>${cur ? 'ממה שיש לך' : 'דרגה'}</em><strong>${cur ? `${top.salary >= cur ? '+' : '−'}${K(Math.abs(top.salary - cur))}` : esc(E.levelTitle(S, top))}</strong></div><div><em>תחום</em><strong class="sm">${esc(SECTORS[top.sector].n)}</strong></div></div>
        <button class="jb-apply" data-i="0">להגיש מועמדות</button></div>
      ${proCard('recruiter', `"מצאתי ${sc.offers.length === 1 ? 'משרה אחת' : sc.offers.length + ' משרות'} שנראות תפורות ${G('עליך', 'עלייך')}."`)}
      ${rest.length ? `<div class="ap-sh"><h3>עוד משרות בשבילך</h3></div>${rest.map((j, q) => `<div class="ap-card jb-card"><div class="jb-tt">${logo(j.company)}<div><b>${esc(E.g(S, j.spec))}</b><small>${esc(j.company)} · ${esc(DOMAINS[j.d].n)}</small></div><span class="jb-m"><svg viewBox="0 0 44 44">${RING(22, 18, 4, matchPct(j), '#16a34a')}</svg><b>${matchPct(j)}%</b></span></div>${tag(j)}<button class="jb-quick" data-i="${q + 1}">הגשה מהירה</button></div>`).join('')}` : ''}
      <button class="lp-ghost" data-i="${sc.offers.length}">${G('לא מעוניין', 'לא מעוניינת')} כרגע</button>`;
    return `<div class="screen home2 ap jb">${statusbar()}<div class="ap-nav"><img class="jb-ic" src="img/ui/ic_jobin.webp" alt=""><h1>ג׳ובין</h1><img class="jb-me" src="${IMG(S.img)}" alt=""></div><div class="h-scroll lp">${body}</div></div>`;
  }
  if (sc && sc.kind === 'negotiate') {
    const j = sc.offer;
    draft ||= { pct: 0 };
    const pct = draft.pct, p = negoChance(j, pct), sal = Math.round(j.salary * (1 + pct / 100) / 50) * 50;
    return `<div class="screen home2 ap jb">${statusbar()}<div class="ap-nav"><img class="jb-ic" src="img/ui/ic_jobin.webp" alt=""><h1>ג׳ובין</h1></div><div class="h-scroll lp">
      <div class="jb-top"><span class="jb-badge">הם רוצים אותך</span><div class="jb-tt">${logo(j.company)}<div><b>${esc(E.g(S, j.spec))}</b><small>${esc(j.company)} · ${esc(E.levelTitle(S, j))}</small></div></div>
        <div class="jb-nums two"><div><em>ההצעה שלהם</em><strong>${K(j.salary)}</strong></div><div><em>${G('מה שתבקש', 'מה שתבקשי')}</em><strong>${K(sal)}</strong></div></div></div>
      <div class="ap-sh"><h3>כמה לבקש מעבר?</h3><span>אם מבקשים יותר מדי, הם עלולים למשוך את ההצעה</span></div>
      <div class="ap-card lp-step"><button data-nstep="-2" ${pct <= 0 ? 'disabled' : ''} aria-label="פחות">−</button><b>+${pct}%</b><button data-nstep="2" ${pct >= 30 ? 'disabled' : ''} aria-label="יותר">+</button></div>
      <div class="ap-card lp-gauge"><span>סיכוי שיסכימו</span><b class="${p >= 0.65 ? 'up' : p < 0.4 ? 'dn' : ''}">${Math.round(p * 100)}%</b><i><u style="width:${Math.round(p * 100)}%"></u></i></div>
      <button class="lp-go" data-nego="1" ${pct === 0 ? 'disabled' : ''}>לשלוח הצעה נגדית</button><button class="lp-ghost" data-nego="0">לחתום על ההצעה כמו שהיא</button></div></div>`;
  }
  if (sc && sc.kind === 'outcome' && V.app === 'jobs') {
    const j = S.job;
    const head = j && sc.job ? `<div class="jb-top"><span class="jb-badge">חוזה חדש</span><div class="jb-tt">${logo(j.company)}<div><b>${esc(E.g(S, j.spec))}</b><small>${esc(j.company)} · ${K(j.salary)} לחודש</small></div></div></div>` : '';
    return lpage('jb', 'ג׳ובין', lightResult(sc, head));
  }
  // עמוד הקריירה
  const j = S.job, boss = S.people.boss;
  const card = j ? `<div class="cr-card"><div class="co">${logo(j.company)}${esc(j.company)} · ${esc(SECTORS[j.sector].n)} · ${esc(REGIONS[S.region].n)}</div><h2>${esc(E.levelTitle(S, j))}</h2><p>${esc(E.g(S, j.spec))} · ${j.years ? `שנה ${j.years + 1} בתפקיד` : 'שנה ראשונה'}</p><div class="nums"><div><em>משכורת</em><strong>${K(j.salary)}</strong></div><div><em>נטו</em><strong>${K(E.netOf(j.salary))}</strong></div></div></div>`
    : `<div class="cr-card none"><h2>${S.study ? G('סטודנט', 'סטודנטית') : G('בין עבודות', 'בין עבודות')}</h2><p>${S.study ? esc(QUALS[S.study.q].s || QUALS[S.study.q].n) : 'הצעות עבודה מגיעות בג׳ובין במהלך השנה'}</p></div>`;
  const rings = j ? RG3([[E.satisfaction(S), 'סיפוק', 'מהחיים', '#5b4bff'], [S.stress, 'לחץ', S.stress > 65 ? 'גבוה' : 'בשליטה', '#e8590c'], [boss ? boss.close : 50, 'הבוס', boss ? boss.name : '', '#16a34a']]) : '';
  const bossCard = boss ? `<div class="ap-sh"><h3>${boss.g === 'f' ? 'המנהלת' : 'המנהל'}</h3></div><div class="ap-card"><div class="ap-row"><button class="ap-who" data-chat="boss">${av(boss)}<span class="t"><b>${esc(boss.name)} <i>· ${esc(relOf(boss, 'boss'))}</i></b><small><span class="${closeWord(boss.close)[1]}">${closeWord(boss.close)[0]}</span></small></span></button><span class="ap-pill">לכתוב</span></div></div>` : '';
  const cv = [...S.jobsHeld].reverse();
  const hist = `${j || cv.length ? `<div class="ap-sh"><h3>קורות חיים</h3></div><div class="ap-card">${j ? `<div class="ap-row cr-now">${logo(j.company)}<span class="t"><b>${esc(E.g(S, j.spec))}</b><small>${esc(j.company)} · מגיל ${j.startAge}</small></span><time>עכשיו</time></div>` : ''}${cv.map(x => `<div class="ap-row">${logo(x.company)}<span class="t"><b>${esc(x.title.split(' · ')[0])}</b><small>${esc(x.company)}</small></span><time>${x.from}–${x.to}</time></div>`).join('')}</div>` : ''}
    ${S.quals.length ? `<div class="ap-sh"><h3>השכלה</h3></div><div class="ap-card">${S.quals.map(q => `<div class="ap-row">${ICO('graduation-cap', '#d9b36a', '#9a7428')}<span class="t"><b>${esc(QUALS[q].s)}</b></span></div>`).join('')}</div>` : ''}`;
  return lpage('cr', 'קריירה', `${card}${rings}${j ? `<div class="cr-lad">${ladder()}</div>` : ''}${bossCard}${hist}`);
}
function studyView() {
  const sc = S.screen;
  const body = sc.kind === 'study' ? `${sc.prevText ? `<p class="lp-sub">${esc(sc.prevText)}</p>` : ''}<p class="lp-sub">הסיכוי להתקבל לפי הבגרות והפסיכומטרי. שכר הלימוד יורד כל שנה.</p>
    <div class="ap-card">${sc.options.map((q, i) => { const Q = QUALS[q], p = E.admitChance(S, q); return `<button class="ap-row" data-i="${i}">${ICO('graduation-cap', '#d9b36a', '#9a7428')}<span class="t"><b>${esc(Q.s)}</b><small>${Q.years} ${Q.years === 1 ? 'שנה' : 'שנים'} · ${K(Q.cost)} לשנה</small></span><span class="ap-pill ${p < 0.4 ? 'off' : ''}">${p < 0.95 ? `סיכוי ${Math.round(p * 100)}%` : 'פתוח'}</span></button>`; }).join('')}</div><button class="lp-ghost" data-i="${sc.options.length}">לא עכשיו</button>`
    : lightResult(sc);
  return lpage('st', 'פורטל הקבלה', body);
}
// כרטיס של איש מקצוע קבוע: תמונה, שם, תפקיד ומשפט אחד
const proCard = (k, line, urg) => { const P = CAST[k]; return `<div class="ap-card lp-pro ${urg ? 'urg' : ''}"><img src="${IMG(P.img)}" alt=""><span><b>${esc(P.name)} · ${esc(P.title)}</b><small>${esc(line)}</small></span>${urg ? '<em>לדבר</em>' : ''}</div>`; };
function bankView() {
  const sc = S.screen;
  if (sc && sc.kind === 'mortgage') {
    draft ||= { down: 25, years: 25 };
    const m = E.mortgageCalc(S, sc.price, sc.help, draft), rent = S.home === 'rent' ? 4400 * REGIONS[S.region].cost : S.home === 'shared' ? 2600 * REGIONS[S.region].cost : 0;
    const r = (n, v) => `<div class="ap-row"><span class="t"><b class="w">${n}</b></span><b class="num">${K(v)}</b></div>`;
    return lpage('bk', 'משכנתא', `<div class="bk-card" style="--bg:url(img/ui/bank_bg.webp)"><small>דירה ב${esc(REGIONS[S.region].n)}</small><b>${K(sc.price)}</b><span>בחשבון: ${K(S.money)}${S.deposit ? ` · פיקדון ${K(S.deposit)}` : ''}</span></div>
      ${proCard('banker', `"${G('בוא', 'בואי')} נבנה משכנתא שלא תחנוק אותך."`)}
      <div class="ap-sh"><h3>הון עצמי</h3><span>${K(m.down)}</span></div><div class="ap-card lp-step"><button data-down="-5" ${m.downPct <= 25 ? 'disabled' : ''} aria-label="פחות">−</button><b>${m.downPct}%</b><button data-down="5" ${m.downPct >= 70 ? 'disabled' : ''} aria-label="יותר">+</button></div>
      <div class="ap-sh"><h3>תקופה</h3></div><div class="lp-seg">${[15, 20, 25, 30].map(y => `<button class="${m.years === y ? 'on' : ''}" data-years="${y}">${y} שנה</button>`).join('')}</div>
      <div class="ap-sh"><h3>החשבון</h3></div><div class="ap-card">${r('מזומן שצריך עכשיו', m.cash)}${sc.help ? r('עזרה מההורים', sc.help) : ''}${S.deposit ? r('מתוכם מהפיקדון מהצבא', Math.min(S.deposit, m.cash)) : ''}${r('הלוואה', m.loan)}<div class="ap-row lp-big"><span class="t"><b class="w">החזר חודשי</b>${rent ? `<small>במקום שכירות של כ־${K(rent)}</small>` : ''}</span><b class="num">${K(m.monthly)}</b></div></div>
      ${m.ok ? '' : `<p class="lp-warn">אין מספיק הון עצמי. ${G('נסה', 'נסי')} פחות הון עצמי, או ${G('חכה', 'חכי')}.</p>`}
      <button class="lp-go" data-mort="0" ${m.ok ? '' : 'disabled'}>לחתום על המשכנתא</button><button class="lp-ghost" data-mort="1">לא עכשיו</button>`);
  }
  if (sc && sc.kind === 'outcome' && V.app === 'bank') return lpage('bk', 'בנק', lightResult(sc, `<div class="bk-card" style="--bg:url(img/ui/${S.money < 0 ? 'bank_bg_red' : 'bank_bg'}.webp)"><small>עו״ש</small><b>${K(S.money)}</b></div>`));
  bankFlip = false;
  const B = bankData();
  if (V.bk === 'chat') return bankChatView(B);
  if (V.bk === 'alerts') return bankAlertsView(B);
  const P = CAST.banker, say = bankSay(B), L = E.LIFESTYLE[(S.plan || E.DEFAULT_PLAN).life], lb = S.lastBudget;
  const card = `<div class="bka-card ${B.tone}"><div class="bka-row"><small>עו״ש</small><span class="bka-st">${B.st}</span></div><strong class="num">${B.neg ? '−' : ''}${NIS(B.m)}</strong>
    <div class="bka-lim">${B.neg ? `${-B.m > B.lim ? `חרגת מהמסגרת ב־<span class="num">${NIS(-B.m - B.lim)}</span>` : `ניצלת <span class="num">${B.used}%</span> ממסגרת האשראי`}<i class="bka-bar"><u style="width:${B.used}%"></u></i>` : `החודש: <span class="num">+${NIS(B.inM)}</span> · <span class="num">−${NIS(B.outM)}</span>`}</div></div>`;
  const rot = `<button class="bka-rot ${say.urg ? 'urg' : ''}" data-bkchat="1"><img src="${IMG(P.img)}" alt=""><span class="t"><b>${say.urg ? `${esc(P.name)} רוצה לדבר איתך` : `${esc(P.name)} · ${esc(P.title)}`}</b><p>"${esc(say.line)}"</p></span><span class="go">${say.urg ? 'לדבר' : 'לענות'}</span></button>`;
  const qa = `<div class="bka-qa">${BK_QA.map(q => `<button class="${V.bkt === q[0] ? 'on' : ''}" ${q[0] === 'send' ? 'data-bks="send"' : `data-bkt="${q[0]}"`}>${ICO(q[1], q[2], q[3], 'bka-g')}<span>${q[4]}</span></button>`).join('')}</div>`;
  const kv = (n, s, v, cls = '') => `<div class="bka-kv"><span class="t"><b>${n}</b>${s ? `<small>${s}</small>` : ''}</span><strong class="num ${cls}">${v}</strong></div>`;
  const yrs = n => n === 1 ? 'שנה אחרונה' : `עוד ${n} שנים`;
  const LN = S.loan && S.loan.left > 0 ? S.loan : null, room = E.loanRoom(S), sv = S.savings || 0;
  const loans = [LN && kv('הלוואה מהבנק', `${NIS(LN.pay)} בשנה · ${LN.years <= 1 ? 'שנה אחרונה' : `עוד ${LN.years} שנים`}${LN.missed ? ' · היה פיגור' : ''}`, '−' + NIS(LN.left), 'dn'), S.mortgage > 0 && kv('משכנתא', `החזר של ${NIS(S.mortgagePay)} בחודש`, '−' + NIS(S.mortgage), 'dn'), S.loanYears > 0 && kv('הלוואת סטודנט', yrs(S.loanYears), '−' + NIS(S.loanPerYear * S.loanYears), 'dn')].filter(Boolean);
  const acts = (...a) => `<div class="bka-acts">${a.map(([k, t, ok, cls]) => `<button class="${cls || ''}" data-bks="${k}" ${ok ? '' : 'disabled'}>${t}</button>`).join('')}</div>`;
  const PAN = {
    fixed: ['הוראות קבע · כל חודש', bankRows(B.fixed, false) + (lb ? `<div class="bka-sub">השנה שעברה</div>` + [kv('הכנסות', 'כל מה שנכנס', '+' + NIS(lb.income), 'up'), kv('דיור', HOME_N[S.home] || '', '−' + NIS(lb.housing)), kv('מחיה', `רמת חיים ${L.n}`, '−' + NIS(lb.living)), lb.tuition && kv('שכר לימוד', '', '−' + NIS(lb.tuition))].filter(Boolean).join('') : '')],
    loan: ['הלוואות ואשראי', loans.join('') + kv('מסגרת אשראי', B.neg ? `ניצלת ${B.used}%` : 'לא בשימוש', NIS(B.lim)) + kv('אפשר ללוות עוד', room ? `${E.LOAN_RATE * 100}% בשנה, החזר פעם בשנה` : 'כרגע הבנק לא מאשר', NIS(room)) + acts(['loan', 'הלוואה חדשה', room >= 1000, 'p'], ['repay', 'להחזיר מוקדם', LN && S.money > 0])],
    save: ['חיסכון ונכסים', [kv('חשבון חיסכון', `${E.SAVE_RATE * 100}% בשנה, נזקף בסוף השנה`, NIS(sv), sv ? 'up' : ''), S.deposit && kv('פיקדון מהצבא', 'נשמר בצד עד שמשתחרר', NIS(S.deposit)), S.property && kv('דירה', 'שווי מוערך', NIS(S.property)), kv('שווי נקי', 'כל מה שיש, פחות חובות', SNIS(E.netWorth(S)), E.netWorth(S) < 0 ? 'dn' : ''), kv('נשאר כל חודש', 'הכנסות פחות הוצאות קבועות', SNIS(B.net), B.net < 0 ? 'dn' : 'up')].filter(Boolean).join('') + acts(['dep', 'להפקיד', S.money >= 100, 'p'], ['wd', 'למשוך', sv >= 1])],
  };
  const pan = PAN[V.bkt] ? `<div class="bka-sh"><h3>${PAN[V.bkt][0]}</h3></div><div class="bka-w">${PAN[V.bkt][1]}</div>` : '';
  const ok = bankOk ? `<div class="bka-ok" role="status">${SV('check')}<span>${esc(bankOk)}</span></div>` : ''; bankOk = '';
  const rows = bankRows([...B.tx, ...B.ev, ...B.fixed], false);
  const txl = `<div class="bka-sh"><h3>תנועות אחרונות</h3><span>${B.ev.length ? 'השנה וכל חודש' : 'כל חודש'}</span></div>${rows ? `<div class="bka-w">${rows}</div>` : '<p class="bka-empty">עוד אין תנועות.</p>'}`;
  return `<div class="screen home2 ap bka">${statusbar()}<div class="bka-hd"><button class="ap-bk" data-go="home" aria-label="חזרה">${CHEV}</button><img class="bka-lg" src="img/ui/ic_bank.webp" alt=""><h1>בנק<small>שלום, ${esc(firstName())}</small></h1>${bankBell(B)}<img class="bka-me" src="${IMG(S.img)}" alt=""></div><div class="h-scroll lp">
    ${ok}${card}${say.urg ? rot + qa : qa + rot}${pan}${txl}
    <p class="ap-note">את רמת החיים אפשר לשנות בתכנון השנה.</p></div>${bankSheet()}</div>`;
}
// ---------- פעולות בבנק: חלון מלמטה עם סכומים, סיכום ואישור ----------
let bankOk = '';
const LNIS = n => `<span dir="ltr">${NIS(n)}</span>`;
const bkPeople = () => [...E.TRANSFER_ROLES.map(k => [k, S.people[k]]).filter(([, p]) => p && p.alive !== false && !(p.blocked != null && S.age - p.blocked < 4)),
  ...(S.children || []).map((k, i) => [`kid${i}`, k]).filter(([, k]) => E.kidAge(S, k) >= 18)];
function bankSheet() {
  const k = V.bks; if (!k) return '';
  const fn = firstName(), a = V.bka || 0, P = CAST.banker;
  const chips = (list, cur, attr) => `<div class="bks-ch">${list.map(([v, t, ok]) => `<button class="${cur === v ? 'on' : ''}" data-${attr}="${v}" ${ok === false ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
  const amt = (vals, max) => { const L = vals.filter(v => v <= max).map(v => [v, LNIS(v)]); if (max >= 100 && !vals.includes(Math.floor(max)) && max < vals[vals.length - 1] * 4) L.push([Math.floor(max), `הכל · ${LNIS(max)}`]); return L.length ? chips(L, a, 'bkam') : ''; };
  const sum = rows => `<div class="bks-sum">${rows.filter(Boolean).map(([n, v, cls]) => `<div><span>${n}</span><b class="num ${cls || ''}">${v}</b></div>`).join('')}</div>`;
  const rot = x => `<div class="bks-rot"><img src="${IMG(P.img)}" alt=""><p><b>${esc(P.name)}:</b> ${esc(x)}</p></div>`;
  let ic, title, sub, body = '', go = '', can = false, warn = '';
  if (k === 'send') {
    const ppl = bkPeople(), left = E.transfersLeft(S), who = V.bkp && ppl.find(([key]) => key === V.bkp);
    ic = ['hand-heart', '#7fb4ff', '#2f7bff']; title = 'העברה'; sub = left ? `עוד ${left} ${left === 1 ? 'העברה' : 'העברות'} השנה` : 'השנה כבר העברת מספיק';
    body = `<div class="bks-l">למי</div><div class="bks-pp">${ppl.map(([key, p]) => `<button class="${V.bkp === key ? 'on' : ''}" data-bkpp="${key}">${av(p)}<b>${esc(p.name)}</b><small>${esc(relOf(p, key) || '')}</small></button>`).join('') || '<p class="bka-empty">אין למי להעביר כרגע.</p>'}</div>
      <div class="bks-l">כמה</div>${chips([200, 500, 1000, 2500, 5000].map(v => [v, LNIS(v), E.canAfford(S, v)]), a, 'bkam')}`;
    if (who && a) body += sum([['יורד מהעו״ש', '−' + NIS(a), 'dn'], ['יתרה אחרי', (S.money - a < 0 ? '−' : '') + NIS(S.money - a), S.money - a < 0 ? 'dn' : '']]);
    if (S.money - a < 0 && a) warn = `ההעברה תכניס אותך למינוס. ${G('תחשוב', 'תחשבי')} פעמיים.`;
    can = !!(who && a && left && E.canAfford(S, a));
    go = who && a ? `להעביר ${NIS(a)} ל${esc(who[1].name)}` : 'להעביר';
  } else if (k === 'dep') {
    const max = Math.max(0, Math.floor(S.money / 100) * 100);
    ic = ['piggy-bank', '#ff8fb0', '#ff3d71']; title = 'הפקדה לחיסכון'; sub = `${E.SAVE_RATE * 100}% בשנה · בעו״ש מקבלים 2.5%`;
    body = `<div class="bks-l">כמה להפקיד</div>${amt([1000, 2500, 5000, 10000, 25000, 50000], max) || '<p class="bka-empty">אין כרגע כסף פנוי בעו״ש.</p>'}`;
    if (a) body += sum([['בחיסכון אחרי', NIS((S.savings || 0) + a), 'up'], ['ריבית בסוף השנה', '+' + NIS(((S.savings || 0) + a) * E.SAVE_RATE), 'up'], ['נשאר בעו״ש', NIS(S.money - a)]]);
    can = a > 0 && a <= S.money; go = a ? `להפקיד ${NIS(a)}` : 'להפקיד';
  } else if (k === 'wd') {
    const max = Math.floor(S.savings || 0);
    ic = ['piggy-bank', '#ff8fb0', '#ff3d71']; title = 'משיכה מהחיסכון'; sub = `בחיסכון: ${NIS(max)} · בלי קנס`;
    body = `<div class="bks-l">כמה למשוך</div>${amt([1000, 2500, 5000, 10000, 25000], max) || '<p class="bka-empty">החיסכון ריק.</p>'}`;
    if (a) body += sum([['נכנס לעו״ש', '+' + NIS(a), 'up'], ['נשאר בחיסכון', NIS(max - a)]]);
    can = a > 0 && a <= max; go = a ? `למשוך ${NIS(a)}` : 'למשוך';
  } else if (k === 'loan') {
    const room = E.loanRoom(S), y = V.bky || 3;
    ic = ['landmark', '#ffd36b', '#f0a500']; title = 'הלוואה חדשה'; sub = `${E.LOAN_RATE * 100}% בשנה · אפשר עד ${NIS(room)}`;
    if (!room) body = rot(S.loan && S.loan.missed >= 2 ? `${fn}, היו פיגורים בהחזרים. עד שההלוואה הקיימת תיסגר, אני לא יכולה לאשר עוד.` : S.money < -B_lim() * 0.6 ? `${fn}, המינוס עמוק מדי. הלוואה עכשיו רק תגדיל את הבור. ${G('בוא', 'בואי')} קודם נצמצם הוצאות.` : 'כבר לקחת את כל מה שאפשר כרגע. נדבר כשההכנסה תעלה, או כשתחזיר חלק.'.replace('תחזיר', G('תחזיר', 'תחזירי')));
    else {
      body = `<div class="bks-l">סכום</div>${chips([5000, 10000, 25000, 50000, 100000, 150000].filter(v => v <= room).map(v => [v, LNIS(v)]).concat(room < 5000 ? [[room, LNIS(room)]] : []), a, 'bkam')}
        <div class="bks-l">החזר במשך</div>${chips([1, 2, 3, 5].map(v => [v, v === 1 ? 'שנה' : `${v} שנים`]), y, 'bkyy')}`;
      if (a) {
        const q = E.loanQuote(a + (S.loan && S.loan.left > 0 ? S.loan.left : 0), Math.max(y, S.loan && S.loan.left > 0 ? S.loan.years : 0)), q1 = E.loanQuote(a, y);
        body += sum([['נכנס לעו״ש עכשיו', '+' + NIS(a), 'up'], ['החזר שנתי' + (S.loan && S.loan.left > 0 ? ' (עם ההלוואה הקיימת)' : ''), '−' + NIS(q.pay), 'dn'], ['ריבית על ההלוואה', NIS(q1.interest)], ['סך הכל תחזיר'.replace('תחזיר', G('תחזיר', 'תחזירי')), NIS(q1.total)]]);
        const heavy = q.pay > Math.max(B_net() * 12 * 0.5, 4000);
        body += rot(heavy ? `${fn}, ${NIS(q.pay)} בשנה זה יותר מחצי ממה שנשאר לך בסוף כל חודש. אם לא יהיה כסף בדצמבר, יש ריבית פיגורים.` : a >= 50000 ? `${NIS(a)} זה סכום רציני. ההחזר הראשון יורד בסוף השנה, ${G('תוודא', 'תוודאי')} שהוא שם.` : 'נראה סביר. ההחזר יורד אוטומטית בסוף כל שנה.');
      }
      can = a >= 1000 && a <= room; go = a ? `לקחת ${NIS(a)}` : 'לקחת הלוואה';
    }
  } else if (k === 'repay') {
    const left = S.loan && S.loan.left > 0 ? S.loan.left : 0, max = Math.min(left, Math.max(0, Math.floor(S.money)));
    ic = ['landmark', '#ffd36b', '#f0a500']; title = 'החזר מוקדם'; sub = `נשאר לשלם ${NIS(left)} · בלי עמלה`;
    body = `<div class="bks-l">כמה להחזיר</div>${amt([2000, 5000, 10000, 25000, 50000], max) || '<p class="bka-empty">אין מספיק כסף בעו״ש להחזר.</p>'}`;
    if (a) body += sum([['יורד מהעו״ש', '−' + NIS(a), 'dn'], ['נשאר לשלם', NIS(left - a), left - a ? '' : 'up'], left - a > 0 && ['החזר שנתי חדש', NIS(E.loanQuote(left - a, S.loan.years).pay)]]);
    can = a > 0 && a <= max; go = a ? (a >= left ? 'לסגור את ההלוואה' : `להחזיר ${NIS(a)}`) : 'להחזיר';
  }
  return `<div class="bks-ov"><button class="bks-bg" data-bks="" aria-label="סגירה"></button><div class="bks" role="dialog" aria-modal="true" aria-label="${esc(title)}"><i class="bks-gr"></i>
    <div class="bks-hd">${ICO(ic[0], ic[1], ic[2], 'bka-g')}<span class="bks-tt"><b>${esc(title)}</b><small>${esc(sub)}</small></span><button class="bks-x" data-bks="" aria-label="סגירה">${SV('x')}</button></div>
    ${body}${warn ? `<p class="bks-w">${esc(warn)}</p>` : ''}<button class="bks-go" data-bkgo="1" ${can ? '' : 'disabled'}>${go}</button></div></div>`;
}
const B_lim = () => E.creditLimit(S);
const B_net = () => bankData().net;
// ביצוע הפעולה מהחלון: מעדכן את המצב, הודעת אישור, ולפעמים מילה מרותם
function bankDo() {
  const k = V.bks, a = V.bka || 0, fn = firstName();
  const note = x => { S.bankNote = { a: S.age, x }; };
  let done = '';
  if (k === 'send') {
    const r = E.transfer(S, V.bkp, a); if (!r) return;
    done = `${NIS(a)} הועברו ל${r.p.name}`;
    const key = V.bkp, par = key === 'mom' || key === 'dad';
    pushMsg(key, 't', par ? `קיבלתי את ההעברה. לא היית ${G('צריך', 'צריכה')}, אבל תודה ${G('חמוד', 'חמודה')} שלי` : /^kid\d/.test(key) ? `קיבלתי! תודה ${G('אבא', 'אמא')}, הצלת לי את החודש` : key === 'partner' ? `ראיתי את ההעברה. תודה, ${G('אהוב', 'אהובה')}` : `ראיתי את ההעברה. תודה, ${G('אחי', 'אחותי')}. לא אשכח`);
    if (a >= 2500) note(`העברה יפה ל${r.p.name}. רק ${G('שים', 'שימי')} לב שזה לא בא על חשבון החודש שלך.`);
  } else if (k === 'dep') { if (!E.saveIn(S, a)) return; done = `${NIS(a)} הופקדו לחיסכון`; if (a >= 5000) note(`יפה, ${fn}. ${NIS(S.savings)} בחיסכון עובדים בשבילך, ${E.SAVE_RATE * 100}% בשנה.`); }
  else if (k === 'wd') { if (!E.saveOut(S, a)) return; done = `${NIS(a)} עברו לעו״ש`; if (a >= 10000) note(`משכת ${NIS(a)} מהחיסכון. מקווה שזה למשהו ששווה את זה.`); }
  else if (k === 'loan') {
    const L = E.takeLoan(S, a, V.bky || 3); if (!L) return;
    done = `ההלוואה אושרה: ${NIS(a)} בעו״ש`;
    note(a >= 50000 ? `${fn}, לקחת ${NIS(a)}. ההחזר ${NIS(L.pay)} בשנה, ויורד בסוף כל שנה. ${G('תשמור', 'תשמרי')} עליו מקום.` : `ההלוואה בחשבון. ההחזר הראשון, ${NIS(L.pay)}, יורד בסוף השנה.`);
  } else if (k === 'repay') {
    const r = E.repayLoan(S, a); if (!r) return;
    done = r.closed ? 'ההלוואה נסגרה' : `החזרת ${NIS(a)} מההלוואה`;
    if (r.closed) note(`סגרת את ההלוואה, ${fn}. כל הכבוד. עכשיו כל שקל שנשאר הוא שלך.`);
  } else return;
  bankOk = done; V.bks = null; V.bka = null; V.bkp = null;
  save(); render();
}
// ---------- בנק: כרטיס מתהפך בבית, אפליקציה ושיחה עם רותם. הכל מחושב מהמצב החי ----------
let bankFlip = false, bankChat = [];
const NIS = n => '₪' + Math.abs(Math.round(n)).toLocaleString('he-IL');
const SNIS = n => (n < 0 ? '−' : '+') + NIS(n);
const BK_CAT = { salary: ['briefcase-business', '#8fe39b', '#16a34a'], side: ['coins', '#ffd36b', '#f0a020'], partner: ['heart', '#ff9ab8', '#e8336f'], other: ['piggy-bank', '#8fd8ff', '#178fd0'],
  housing: ['house', '#7fe0d6', '#0f9a92'], living: ['shopping-cart', '#ffc58a', '#ff9500'], tuition: ['graduation-cap', '#d9b36a', '#9a7428'], loan: ['landmark', '#c2bfcf', '#8e8aa0'] };
const BK_QA = [['send', 'hand-heart', '#7fb4ff', '#2f7bff', 'העברה'], ['save', 'piggy-bank', '#ff8fb0', '#ff3d71', 'חיסכון'], ['loan', 'landmark', '#ffd36b', '#f0a500', 'הלוואות'], ['fixed', 'repeat', '#4fd69a', '#0f8a5f', 'הוראות קבע']];
const BK_TXC = { 'hand-heart': ['#7fb4ff', '#2f7bff'], 'piggy-bank': ['#ff8fb0', '#ff3d71'], landmark: ['#ffd36b', '#f0a500'] };
const BK_FLIP = '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>';
const BK_HOUSE = { own: 'משכנתא', rent: 'שכירות', shared: 'שכירות בדירת שותפים', parents: 'השתתפות בבית' };
// יתרה, מגמה (יתרת פתיחה של כל שנה), תקציב חודשי ותנועות השנה מתוך הפרקים
function bankData() {
  const ys = S.yearStart || {}, m = S.money, lim = E.creditLimit(S), neg = m < 0;
  const hist = (S.bankHist ||= {});
  if (ys.cash != null) hist[S.age] = Math.round(ys.cash);
  const pts = [...Object.keys(hist).map(Number).filter(a => a <= S.age).sort((a, b) => a - b).slice(-9).map(a => hist[a]), m];
  const prev = hist[S.age - 1], ref = prev ?? ys.cash, refLbl = prev != null ? 'מלפני שנה' : 'השנה';
  const dm = ref != null ? m - ref : 0, pct = ref > 0 && m >= 0 ? Math.round(dm / ref * 100) : null;
  const bu = E.yearBudget(S), L = E.LIFESTYLE[(S.plan || E.DEFAULT_PLAN).life], part = S.people && S.people.partner, mo = v => Math.round((v || 0) / 12);
  const fixed = [
    ['salary', 'משכורת', S.job ? S.job.company : 'כל חודש', mo(bu.salary)],
    ['side', S.study ? 'עבודה בזמן הלימודים' : 'עבודות מזדמנות', 'כל חודש', mo(bu.side)],
    ['partner', part ? `ההכנסה של ${part.name}` : 'הכנסה של בן או בת הזוג', 'כל חודש', mo(bu.partner)],
    ['other', 'פנסיה והכנסות צד', 'כל חודש', mo(bu.other)],
    ['housing', BK_HOUSE[S.home] || 'דיור', REGIONS[S.region] ? REGIONS[S.region].n : 'כל חודש', -mo(bu.housing)],
    ['living', 'מחיה', `רמת חיים ${L.n}`, -mo(bu.living)],
    ['tuition', 'שכר לימוד', S.study ? QUALS[S.study.q].s : 'כל חודש', -mo(bu.tuition)],
    ['loan', 'החזר הלוואת סטודנט', S.loanYears === 1 ? 'שנה אחרונה' : `עוד ${S.loanYears} שנים`, S.loanYears > 0 ? -mo(S.loanPerYear) : 0],
  ].filter(r => r[3]).map(([k, n, s, v]) => ({ ic: BK_CAT[k][0], c1: BK_CAT[k][1], c2: BK_CAT[k][2], n, s, v }));
  const ev = (S.beats || []).filter(b => b.d && b.d.money).slice(-12).reverse().map(b => {
    const th = E.threadOf(b.id), c = TH_COL[th] || TH_COL.self;
    return { ic: c[5], c1: c[2], c2: c[4], n: b.title, s: (E.THREADS[th] || {}).n || 'השנה', v: b.d.money, ev: 1 };
  });
  const tx = (S.bankTx || []).filter(t => t.v && t.a >= S.age - 1).slice(-10).reverse().map(t => ({ ic: t.ic, c1: (BK_TXC[t.ic] || BK_TXC.landmark)[0], c2: (BK_TXC[t.ic] || BK_TXC.landmark)[1], n: t.n, s: (t.a === S.age ? 'השנה' : 'סוף השנה שעברה') + (t.s ? ' · ' + t.s : ''), v: t.v, now: t.a === S.age }));
  const inM = fixed.reduce((a, t) => a + Math.max(0, t.v), 0), outM = -fixed.reduce((a, t) => a + Math.min(0, t.v), 0), net = inM - outM;
  const drop = dm < -Math.max(3000, Math.abs(ref || 0) * 0.1), tight = net < inM * 0.08;
  const tone = neg || drop ? 'red' : tight || dm < 0 ? 'or' : 'gr';
  const used = neg ? Math.min(100, Math.round(-m / Math.max(1, lim) * 100)) : 0;
  const st = neg ? 'במינוס' : tone === 'red' ? 'בירידה' : tone === 'or' ? 'לחוץ' : 'יציב';
  return { m, lim, neg, used, pts, dm, pct, refLbl, fixed, ev, tx, inM, outM, net, tone, tight, st };
}
// גרף המגמה: מימין הישן, משמאל היום (כמו בסקיצה)
function bankLine(pts, w = 338, h = 70) {
  if (pts.length < 2) pts = [pts[0], pts[0]];
  const lo = Math.min(...pts), hi = Math.max(...pts), X = i => w - 4 - i * ((w - 8) / (pts.length - 1)), Y = v => (hi === lo ? h / 2 : 8 + (hi - v) / (hi - lo) * (h - 16));
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  return `<svg class="hbk-l" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d} L4 ${h} L${w - 4} ${h}Z" fill="rgba(255,255,255,.12)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4" cy="${Y(pts.at(-1)).toFixed(1)}" r="4.5" fill="#fff"/></svg>`;
}
// שורות תנועה: בכרטיס (סמל בצבע הקטגוריה) או באפליקציה (עיגול צבעוני)
function bankRows(list, card) {
  return list.map(t => card
    ? `<div class="hbk-r ${t.v > 0 ? 'in' : ''}"><span class="hbk-ic" style="--k:${t.c2}"><svg viewBox="0 0 24 24">${SVG[t.ic] || SVG.sparkles}</svg></span><span class="hbk-t"><b>${esc(t.n)}</b><small>${esc(t.s)}</small></span><em class="num">${SNIS(t.v)}</em></div>`
    : `<div class="bka-tx">${ICO(t.ic, t.c1, t.c2, 'bka-g')}<span class="t"><b>${esc(t.n)}</b><small>${esc(t.ev ? 'השנה · ' + t.s : t.s)}</small></span><strong class="num ${t.v > 0 ? 'up' : ''}">${SNIS(t.v)}</strong></div>`).join('');
}
// הכרטיס בבית: שני ריבועים, לחיצה הופכת אותו (ראו bind)
function bankCard() {
  const B = bankData();
  const pill = B.dm ? `<span class="hbk-u">${B.dm > 0 ? '▲' : '▼'} <span class="num">${B.pct != null && Math.abs(B.pct) <= 300 ? Math.abs(B.pct) + '%' : NIS(B.dm)}</span> ${B.refLbl}</span>` : `<span class="hbk-u">${B.st}</span>`;
  const grp = (h, a) => a.length ? `<div class="hbk-g"><div class="hbk-day"><span>${h}</span></div>${bankRows(a, true)}</div>` : '';
  const front = `<div class="hbk-face hbk-front ${B.tone}"><span class="hbk-tap">${BK_FLIP}</span><small>יתרה בעו״ש</small><span class="hbk-n num">${B.neg ? '−' : ''}${NIS(B.m)}</span>${pill}${bankLine(B.pts)}</div>`;
  const back = `<div class="hbk-face hbk-back" data-f="all"><div class="hbk-hd"><b>החודש</b><div class="hbk-seg">${[['all', 'הכל'], ['in', 'הכנסות'], ['out', 'הוצאות']].map((x, i) => `<button data-bkf="${x[0]}" class="${i ? '' : 'on'}">${x[1]}</button>`).join('')}</div></div>
    <div class="hbk-sum"><div class="hbk-in"><small>נכנס</small><b class="num">+${NIS(B.inM)}</b></div><button class="hbk-to" data-app="bank">לבנק ‹</button><div class="hbk-out"><small>יוצא</small><b class="num">−${NIS(B.outM)}</b></div><div class="hbk-bal"><i style="flex:${B.inM || 1}"></i><i style="flex:${B.outM || 1}"></i></div></div>
    <div class="hbk-list">${grp('השנה', [...B.tx.filter(t => t.now).map(t => ({ ...t, s: t.s.replace(/^השנה · /, '') })), ...B.ev])}${grp('כל חודש', B.fixed)}</div></div>`;
  return `<div class="h-st"><h3>בנק</h3><a data-app="bank">לאפליקציה ‹</a></div>
    <div class="hbk-scene" role="button" tabindex="0" aria-label="כרטיס הבנק, לחיצה הופכת"><div class="hbk-flip ${bankFlip ? 'on' : ''}">${front}${back}</div></div>`;
}
// מה רותם אומרת עכשיו, לפי מצב החשבון
function bankSay(B) {
  const fn = firstName(), nt = S.bankNote;
  if (nt && nt.a === S.age && !(B.neg && -B.m > B.lim * 0.5)) return { line: nt.x };
  if (B.neg) return { urg: 1, line: `${fn}, החשבון במינוס. ${G('בוא', 'בואי')} נמצא פתרון לפני שזה מסתבך` };
  if (B.tone === 'red') return { urg: 1, line: `${fn}, היתרה ירדה ב־${NIS(B.dm)} ${B.refLbl}. ${G('בוא', 'בואי')} נעבור על ההוצאות` };
  if (B.net < 0) return { line: `כל חודש יוצאים ${NIS(-B.net)} יותר ממה שנכנס. כדאי לעצור את זה עכשיו` };
  if (B.tight) return { line: `נשארים לך רק ${NIS(B.net)} בחודש. אין הרבה מקום לטעויות` };
  if (B.dm < 0) return { line: `היתרה ירדה קצת ${B.refLbl}. כדאי לשים עין על ההוצאות` };
  if (S.job) return { line: `המשכורת נכנסה. נשארים לך ${NIS(B.net)} בחודש, אולי כדאי להעביר חלק לחיסכון?` };
  return { line: `נשארים לך ${NIS(B.net)} בחודש. אני כאן אם צריך משהו` };
}
// שאלות לרותם ותשובות מהמספרים האמיתיים
function bankQs(B) {
  const half = Math.round(B.net / 2 / 100) * 100, top = [...B.fixed].filter(t => t.v < 0).sort((a, b) => a.v - b.v)[0], life = (S.plan || E.DEFAULT_PLAN).life;
  const loans = [S.loan && S.loan.left > 0 && `הלוואה מהבנק, נשאר ${NIS(S.loan.left)} ו-${NIS(S.loan.pay)} בשנה`, S.mortgage > 0 && `משכנתא של ${NIS(S.mortgage)}, ${NIS(S.mortgagePay)} בחודש`, S.loanYears > 0 && `הלוואת סטודנט, ${S.loanYears === 1 ? 'בשנה האחרונה שלה' : `עוד ${S.loanYears} שנים`}`].filter(Boolean);
  return [
    [`איך אני ${G('עומד', 'עומדת')}?`, `${B.neg ? `יש לך מינוס של ${NIS(B.m)} בעו״ש, ומסגרת האשראי שלך ${NIS(B.lim)}` : `יש לך ${NIS(B.m)} בעו״ש`}. כל חודש נכנסים ${NIS(B.inM)} ויוצאים ${NIS(B.outM)}, ${B.net >= 0 ? `כלומר נשארים לך ${NIS(B.net)}.` : `כלומר חסרים לך ${NIS(-B.net)}.`}`],
    ['כדאי לי לחסוך?', B.neg ? 'קודם סוגרים את המינוס. עליו משלמים 8% בשנה, והכסף בעו״ש מרוויח רק 2.5%.' : half >= 100 ? `כן. אם ${G('תשים', 'תשימי')} בצד ${NIS(half)} כל חודש, בעוד שנה יהיו לך עוד ${NIS(half * 12)}.` : 'כרגע אין ממה. קודם צריך שיישאר משהו בסוף החודש.'],
    ['מה עם הלוואות?', loans.length ? `יש לך ${loans.join(', ו')}. מסגרת האשראי שלך ${NIS(B.lim)}${B.neg ? `, וניצלת ${B.used}% ממנה` : ''}.` : `אין לך הלוואות פתוחות. מסגרת האשראי שלך ${NIS(B.lim)}${B.neg ? `, וניצלת ${B.used}% ממנה` : ''}.`],
    [`איך ${G('אני מוריד', 'אני מורידה')} הוצאות?`, top ? `ההוצאה הכי גדולה שלך היא ${top.n}, ${NIS(top.v)} בחודש. ${life > 0 ? `גם רמת חיים ${E.LIFESTYLE[life].n} עולה, ואפשר להוריד אותה בתכנון השנה.` : 'רמת החיים כבר חסכונית, אז הדיור הוא המקום לבדוק.'}` : 'אין לך כמעט הוצאות קבועות. יפה.'],
  ];
}
// ---------- מרכז ההתראות של הבנק: לפי דחיפות, לכל התראה פעולה, ומד מצב למעלה ----------
const BK_LV = [['יציב', '#3fb950'], ['לחוץ', '#f0a500'], ['במינוס', '#ff6a3d'], ['חובות', '#e11d48'], ['קריסה', '#7a0f2e']];
const BK_SEV = { u: ['דחוף', '#e11d48', 'עכשיו'], i: ['חשוב', '#f0a500', 'היום'], n: ['מידע', '#8e8aa0', 'החודש'] };
function bankAlerts(B) {
  const LN = S.loan && S.loan.left > 0 ? S.loan : null, sv = S.savings || 0, over = B.neg && -B.m > B.lim, fn = CAST.banker.name, out = [];
  const A = (sev, ic, c1, c2, b, p, acts = []) => out.push({ sev, ic, c1, c2, b, p, acts });
  if (over) A('u', 'siren', '#ff8a9a', '#e11d48', 'חרגת ממסגרת האשראי', `${NIS(-B.m - B.lim)} מעל המסגרת. הבנק עלול להגביל את החשבון`, [['הלוואה לסגירה', 'loan', 'r'], [`לדבר עם ${fn}`, 'chat', '']]);
  else if (B.neg) A('i', 'credit-card', '#ffae8a', '#ff6a3d', `ניצלת ${B.used}% מהמסגרת`, `עוד ${NIS(B.lim + B.m)} והחשבון יוגבל`, [['הלוואה לסגירת המינוס', 'loan', 'p']]);
  if (B.net < 0) A('u', 'trending-down', '#ff8a9a', '#e11d48', 'כל חודש יוצא יותר ממה שנכנס', `חסרים לך ${NIS(-B.net)} בחודש`, [[`לדבר עם ${fn}`, 'chat', '']]);
  else if (B.tight) A('i', 'scale', '#ffd36b', '#f0a500', 'נשאר מעט מאוד בסוף החודש', `רק ${NIS(B.net)} בחודש`, [[`לדבר עם ${fn}`, 'chat', '']]);
  if (!B.neg && B.tone === 'red') A('i', 'chart-line', '#ffae8a', '#ff6a3d', 'היתרה ירדה', `${NIS(-B.dm)} ${B.refLbl}`, []);
  if (LN) A('i', 'landmark', '#ffd36b', '#f0a500', 'החזר הלוואה מהבנק', `${NIS(LN.pay)} בשנה · נשאר ${NIS(LN.left)}`, S.money > 0 ? [['להחזיר מוקדם', 'repay', 'p']] : []);
  if (!sv && B.net >= 500 && !B.neg) A('i', 'piggy-bank', '#ff8fb0', '#ff3d71', 'אין לך חיסכון', `נשארים לך ${NIS(B.net)} בחודש. אפשר להתחיל לחסוך`, [['להפקיד', 'dep', 'p']]);
  const sal = B.fixed.find(t => t.n === 'משכורת');
  if (sal) A('n', 'briefcase-business', '#9a8fff', '#5b4bff', 'המשכורת נכנסת כל חודש', `+${NIS(sal.v)} מ${S.job ? S.job.company : 'העבודה'}`);
  if (sv) A('n', 'piggy-bank', '#ff8fb0', '#ff3d71', 'החיסכון שלך', `${NIS(sv)} · ${E.SAVE_RATE * 100}% בשנה`, [['להפקיד עוד', 'dep', '']]);
  const hs = B.fixed.find(t => t.v < 0 && t.ic === (BK_CAT.housing || [])[0]);
  if (hs) A('n', hs.ic, hs.c1, hs.c2, hs.n, `${NIS(-hs.v)} יוצא כל חודש`);
  if (S.mortgage > 0) A('n', 'house', '#4fd69a', '#0f8a5f', 'משכנתא', `${NIS(S.mortgagePay)} בחודש · נשאר ${NIS(S.mortgage)}`);
  const ls = AP.lottoStats(S); if (ls.month) A('n', 'ticket', '#ffd36b', '#f0a500', 'לוטו', `הוצאת ${NIS(ls.month)} החודש`);
  const lv = over ? 4 : (LN || S.mortgage > 0 || S.loanYears > 0) && (B.neg || B.net < 0) ? 3 : B.neg ? 2 : B.tone !== 'gr' ? 1 : 0;
  return { list: out.sort((a, b) => 'uin'.indexOf(a.sev) - 'uin'.indexOf(b.sev)), lv };
}
function bankBell(B) {
  const n = bankAlerts(B).list.filter(a => a.sev !== 'n').length;
  return `<button class="bka-bell" data-bkal="1" aria-label="התראות">${SV('bell')}${n ? `<em class="num">${n}</em>` : ''}</button>`;
}
function bankAlertsView(B) {
  const { list, lv } = bankAlerts(B), f = BK_SEV[V.bkf2] ? V.bkf2 : '', cnt = k => list.filter(a => a.sev === k).length;
  const chips = `<div class="bkn-sev"><button class="${f ? '' : 'on'}" data-bkf2="">הכל · <span class="num">${list.length}</span></button>${Object.entries(BK_SEV).map(([k, v]) => `<button class="${f === k ? 'on' : ''}" data-bkf2="${k}"><i style="background:${v[1]}"></i>${v[0]}${cnt(k) ? ` · <span class="num">${cnt(k)}</span>` : ''}</button>`).join('')}</div>`;
  const meter = `<div class="bkn-meter">${BK_LV.map((l, i) => `<div class="${i === lv ? 'on' : ''}"><i style="background:${l[1]}"></i>${l[0]}</div>`).join('')}</div>`;
  const rows = list.filter(a => !f || a.sev === f).map(a => `<div class="bkn-al">${ICO(a.ic, a.c1, a.c2, 'bka-g')}<div class="t"><b>${esc(a.b)}</b>${a.p ? `<p>${esc(a.p)}</p>` : ''}${a.acts.length ? `<div class="acts">${a.acts.map(x => `<button class="${x[2]}" ${x[1] === 'chat' ? 'data-bkchat="1"' : `data-bks="${x[1]}"`}>${esc(x[0])}</button>`).join('')}</div>` : ''}</div><time>${BK_SEV[a.sev][2]}</time></div>`).join('');
  return `<div class="screen home2 ap bka">${statusbar()}<div class="bka-hd"><button class="ap-bk" data-bkal="0" aria-label="חזרה">${CHEV}</button><h1>התראות</h1></div><div class="h-scroll lp">
    ${chips}<div class="bka-sh"><h3>מצב החשבון</h3></div><div class="bka-w bkn-mw">${meter}</div>
    <div class="bka-sh"><h3>השנה</h3></div>${rows ? `<div class="bka-w">${rows}</div>` : '<p class="bka-empty">אין התראות בנושא הזה.</p>'}</div>${bankSheet()}</div>`;
}
function bankChatView(B) {
  const P = CAST.banker, say = bankSay(B), Q = bankQs(B);
  const th = [`<div class="bkc-bb them">${esc(say.line)}</div>`,
    `<div class="bkc-offer"><b>המצב החודשי</b><div class="kv"><div><em>נכנס</em><strong class="num">${NIS(B.inM)}</strong></div><div><em>יוצא</em><strong class="num">${NIS(B.outM)}</strong></div><div><em>מצב</em><strong class="${B.tone}">${B.st}</strong></div></div></div>`,
    ...bankChat.map(i => `<div class="bkc-bb me">${esc(Q[i][0])}</div><div class="bkc-bb them">${esc(Q[i][1])}</div>`)].join('');
  const left = Q.map((q, i) => [q, i]).filter(([, i]) => !bankChat.includes(i)).slice(0, 3);
  const SEND = '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  return `<div class="screen home2 ap bka bkc">${statusbar()}<div class="bkc-top"><button class="ap-bk" data-bkchat="0" aria-label="חזרה">${CHEV}</button><img class="bkc-av" src="${IMG(P.img)}" alt=""><span><b>${esc(P.name)} · ${esc(P.title)}</b><small>מחוברת</small></span></div>
    <div class="bkc-th" id="thread">${th}</div>
    <div class="bkc-dock"><div class="h">תשובה ל${esc(P.name)}</div>${left.map(([q, i]) => `<button class="o" data-bkq="${i}"><span>${esc(q[0])}</span><i>${SEND}</i></button>`).join('')}<button class="o" data-bkchat="0"><span>תודה, ${esc(P.name)}</span><i>${SEND}</i></button></div></div>`;
}
function galleryView() {
  const m = [...S.memories].reverse();
  return `<div class="screen gallery home2 ap lt">${statusbar()}${bar('גלריה', '', 'home', `<small class="cnt">${m.length} רגעים</small>`)}
    <div class="grid">${m.length ? m.map((x, i) => `<button class="ph" data-ph="${S.memories.length - 1 - i}">${x.img ? `<img src="${IMG(x.img)}" alt="">` : `<span class="pe">${x.e}</span>`}<small>${esc(x.text)}</small><em class="num">${x.age}</em></button>`).join('') : '<p class="empty">החיים רק מתחילים.</p>'}</div></div>`;
}
function trophiesView() {
  const L = lifeScore(S), D = S.dream && DREAMS[S.dream], got = id => (S.ach || []).includes(id);
  const good = ACH.filter(a => !a.bad), bad = ACH.filter(a => a.bad && got(a.id));
  S.newAch = [];
  return `<div class="screen trophies home2 ap lt">${statusbar()}${bar('הישגים')}<div class="scroll">
    <div class="score"><b class="num">${E.satisfaction(S)}</b><span>סיפוק מהחיים עכשיו<small>ציון חיים: ${L.score} · ${esc(L.grade)}</small></span></div>
    ${D ? `<div class="dreamcard"><span>${D.e}</span><div><b>${esc(dreamTitle(S, S.dream))}</b><small>${esc(D.goal)}</small><i><u style="width:${Math.round(Math.min(1, Math.max(0, D.p(S))) * 100)}%"></u></i></div></div>` : ''}
    <h3>הישגים · ${good.filter(a => got(a.id)).length}/${good.length}</h3><div class="trs">${good.map(a => `<div class="tr ${got(a.id) ? 'on' : ''}"><span>${got(a.id) ? a.e : '🔒'}</span><small>${esc(achTitle(S, a))}</small></div>`).join('')}</div>
    ${bad.length ? `<h3>צלקות</h3><div class="trs">${bad.map(a => `<div class="tr scar"><span>${a.e}</span><small>${esc(achTitle(S, a))}</small></div>`).join('')}</div>` : ''}</div></div>`;
}

// ---------- שינויים, טוסטים, סוף ----------
// איך לקרוא לאדם חדש שנכנס לחיים
function newRel(r, p) {
  const f = p.g === 'f';
  if (r === 'partner') return f ? 'בת זוג' : 'בן זוג';
  if (/^kid/.test(r)) return f ? 'בת' : 'בן';
  if (r === 'pet') return 'כלב';
  if (r === 'buddy2' || r === 'buddy3') return f ? 'חברה מהצוות' : 'חבר מהצוות';
  if (r === 'friend') return p.fromArmy ? (f ? 'החברה הכי טובה מהצבא' : 'החבר הכי טוב מהצבא') : (f ? 'חברה חדשה' : 'חבר חדש');
  return 'חדש';
}
function deltas(b) {
  if (!b) return '';
  const now = { money: E.netWorth(S), health: S.health, happiness: S.happiness, stress: S.stress }, icon = { money: '💰', health: '❤️', happiness: '😊', stress: '🔥' };
  let out = Object.keys(icon).map(k => { const d = now[k] - b[k]; if (Math.abs(d) < (k === 'money' ? 1000 : 1)) return ''; const good = k === 'stress' ? d < 0 : d > 0; return `<span class="d ${good ? 'good' : 'bad'}">${icon[k]} <b class="num">${d > 0 ? '+' : '−'}${k === 'money' ? K(Math.abs(d)) : Math.round(Math.abs(d))}</b></span>`; }).join('');
  const nowP = {};
  for (const [r, p] of Object.entries(S.people)) if (p && p.alive !== false && r !== 'fallen') nowP[r] = p;
  S.children.forEach((k, i) => { nowP['kid' + i] = k; });
  for (const [r, p] of Object.entries(nowP)) {
    const was = b.ppl && b.ppl[r];
    if (!was) { if (/^kid|partner|pet|friend|buddy/.test(r)) out += `<span class="d new">${av(p, 'xs')} ${esc(p.name)} · ${esc(newRel(r, p))}</span>`; continue; }
    const d = Math.round(p.close - was.close);
    if ((Math.abs(d) >= 2 && r !== 'boss' && r !== 'coworker') || Math.abs(d) >= 5) out += `<span class="d ${d > 0 ? 'good' : 'bad'}">${av(p, 'xs')} ${esc(p.name)} <b class="num">${d > 0 ? '❤️+' + d : '💔' + d}</b></span>`;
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
function renderEnd() {
  const L = E.lifeSummary(S), SC = lifeScore(S), D = S.dream && DREAMS[S.dream], P = S.people;
  const avgC = arr => { const v = arr.filter(Boolean).map(p => p.close); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 25; };
  const alive = k => P[k] && P[k].alive !== false ? P[k] : null;
  const lvl = Math.max(S.job ? S.job.lvl : 0, ...S.jobsHeld.map(j => j.lvl || 0));
  const dom = [
    ['love', 'אהבה', 'heart', '#ff8ab0', '#e8336f', P.partner ? Math.min(100, P.partner.close + (S.married ? 8 : 0)) : 28],
    ['family', 'משפחה', 'users', '#ffae8a', '#ff6a3d', avgC([alive('mom'), alive('dad'), alive('sib'), ...S.children])],
    ['career', 'קריירה', 'briefcase-business', '#a99bff', '#5b4bff', S.jobsHeld.length || S.job ? 35 + lvl * 13 : 25],
    ['friends', 'חברים', 'users-round', '#8fe39b', '#3fb950', avgC([alive('friend'), alive('buddy2'), alive('buddy3')])],
    ['money', 'כסף', 'piggy-bank', '#ffd36b', '#f0a020', 30 + SC.parts.wealth * 7],
    ['home', 'מגורים', 'house', '#7fe0d6', '#0f9a92', { own: 90, rent: 66, shared: 50, parents: 35 }[S.home] || 50],
    ['health', 'בריאות', 'heart-pulse', '#8fd8ff', '#178fd0', S.health],
  ].map(d => [...d.slice(0, 5), Math.round(Math.max(5, Math.min(100, d[5])))]).sort((a, b) => b[5] - a[5]);
  const [g1, g2, g3] = dom, rest = dom.slice(3), worst = dom[dom.length - 1];
  const HARD = { love: 'הלב נשאר קצת לבד', family: 'המשפחה התרחקה עם השנים', career: 'הקריירה לא המריאה', friends: 'החברים התפזרו', money: 'הכסף תמיד היה לחוץ', home: 'לא היה בית משלך', health: 'הגוף שילם את המחיר' };
  const pod = (d, n, h) => `<div class="en-p p${n}"><div class="en-ic">${n === 1 ? '<i class="crown"></i>' : ''}${ICO(d[2], d[3], d[4], 'hg big')}<em>${n}</em></div><b>${d[1]}</b><div class="en-bar" style="height:${h}px;background:linear-gradient(180deg,${d[3]},${d[4]})">${d[5]}</div></div>`;
  const ppl = L.people.map(p => { const real = circle().find(x => x.name === p.name); return `<div class="ap-row">${av(real || p)}<span class="t"><b>${esc(p.name)}</b><small>${esc(p.note)}</small></span><span class="${p.close >= 60 ? 'up' : p.close < 35 ? 'dn' : ''} en-c">${Math.round(p.close)}</span></div>`; }).join('');
  const moms = L.memories.slice(0, 8).map(m => `<div class="ap-row">${m.img ? `<img class="en-m" src="${IMG(m.img)}" alt="">` : ICO('sparkles', '#ffd36b', '#f0a020')}<span class="t"><b class="w">${esc(m.text)}</b></span><span class="en-age"><b>${m.age}</b><small>גיל</small></span></div>`).join('');
  const got = ACH.filter(a => (S.ach || []).includes(a.id));
  const cv = L.jobs.filter(j => j.company !== 'חברת אבטחה').map(j => esc(j.title.split(' · ')[0])).join(' ← ');
  const why = { early: 'פרישה מוקדמת', health: 'פרישה מסיבות בריאות', health_end: 'הגוף אמר די', retire: 'פנסיה' }[S.endWhy] || '';
  app.innerHTML = iconize(`<div class="phone"><div class="screen home2 ap en">${statusbar()}
    <div class="ap-nav en-nav"><img class="en-me" src="${IMG(S.img)}" alt=""><div><h1>סיכום החיים</h1><small class="en-sub">${esc(firstName())} · ${S.age} שנים${why ? ' · ' + why : ''}</small></div></div>
    <div class="h-scroll lp">
      <div class="ap-card en-pod"><div class="en-top"><span>${esc(L.headline)}</span><b><em>${SC.score}</em> ציון החיים</b></div>
        <div class="en-stage">${pod(g2, 2, 118)}${pod(g1, 1, 150)}${pod(g3, 3, 92)}</div></div>
      <div class="en-rest">${rest.map(d => `<div class="${d === worst ? 'lo' : ''}">${ICO(d[2], d[3], d[4], 'ysi')}<b>${d[5]}</b><small>${d[1]}</small></div>`).join('')}</div>
      <div class="ap-card en-hard">${ICO(worst[2], worst[3], worst[4])}<span><b>איפה היה קשה: ${worst[1]}</b><small>${HARD[worst[0]]}</small></span></div>
      ${D ? `<div class="ap-card en-hard ${SC.dreamDone ? 'won' : ''}">${ICO(SC.dreamDone ? 'trophy' : 'target', '#ffd36b', '#f0a020')}<span><b>${SC.dreamDone ? 'החלום הוגשם' : 'החלום לא הוגשם'}: ${esc(dreamTitle(S, S.dream))}</b><small>${esc(D.goal)}</small></span></div>` : ''}
      ${moms ? `<div class="ap-sh"><h3>הרגעים הגדולים</h3><span>${L.memories.length}</span></div><div class="ap-card">${moms}</div>` : ''}
      ${ppl ? `<div class="ap-sh"><h3>מי ${G('נשאר', 'נשאר')} לידך</h3></div><div class="ap-card">${ppl}</div>` : '<p class="ap-empty">אף אחד לא נשאר קרוב.</p>'}
      <div class="ap-card bk-sum"><div><em>שווי נקי</em><b>${K(L.nw)}</b></div><div><em>עוקבים</em><b>${S.followers.toLocaleString('he-IL')}</b></div><div><em>סיפוק</em><b>${E.satisfaction(S)}</b></div></div>
      ${cv ? `<div class="ap-sh"><h3>הדרך בעבודה</h3></div><p class="en-cv">${cv}</p>` : ''}
      ${got.length ? `<div class="ap-sh"><h3>הישגים</h3><span>${got.length}</span></div><div class="en-ach">${got.map(a => `<span class="${a.bad ? 'bad' : ''}">${esc(achTitle(S, a))}</span>`).join('')}</div>` : ''}
      <button class="en-go" id="again">לחיות חיים חדשים</button></div></div></div>`);
  $('#again').onclick = () => { clearSave(); S = null; V = { app: 'home' }; renderStart(); };
}

// ---------- פעולות ----------
function chatKeyOf(it) {
  if (it.key) return it.key;
  const sv = S.screen; let k = null;
  S.screen = { kind: 'story', id: it.id, data: it.data };
  try { const v = E.storyView(S); k = v.who ? v.who.key : null; } catch (e) { k = null; }
  S.screen = sv; return (it.key = k);
}
function openItem(i, chapter) {
  const it = S.inbox[i];
  if (!it) return;
  V.chapter = !!chapter;
  memBefore = S.memories.length; sel = null; draft = null; toast = '';
  E.openItem(S, i);
  if (it.kind === 'plan') { V = { app: 'prefs', chapter: !!chapter }; save(); return render(); }
  if (it.kind === 'call') { const v = E.storyView(S); V = { app: 'incoming', caller: v.caller }; save(); return render(); }
  if (it.kind === 'chat') {
    const v = E.storyView(S);
    V = { app: 'chat', key: v.who.key };
    if (it.logged) { save(); return render(); }
    it.logged = true;
    if (v.recall) pushMsg(V.key, 'n', '💭 ' + v.recall);
    if (v.lines && v.lines.length) v.lines.forEach(([w, t]) => w === 'pic' ? pushMsg(V.key, 'p', '', { img: t }) : pushMsg(V.key, w === 'me' ? 'm' : w === 'nar' ? 'n' : 't', t));
    else if (v.img) pushMsg(V.key, 'p', v.msg, { img: v.img }); else pushMsg(V.key, 't', v.msg);
    typing = true; render();
    setTimeout(() => { typing = false; save(); render(); }, cfgMs(700));
    return;
  }
  V = { app: it.kind === 'insta' ? 'insta' : it.id === 'dating' ? 'dating' : 'sheet', chapter: !!chapter };
  save(); render();
}
function routeAfter() {
  const k = S.screen && S.screen.kind;
  if (k === 'offers' || k === 'negotiate') V = { app: 'jobs' };
  else if (k === 'study') V = { app: 'study' };
  else if (k === 'mortgage') V = { app: 'bank' };
  else if (!k) V = { app: 'home' };
}
let actAt = 0, actSc = null, actN = -1;
function act(i) {
  const sc = S.screen;
  if (!sc) return;
  // הקשה כפולה לא מפעילה את אותה בחירה פעמיים
  const hn = sc.hist ? sc.hist.length : 0;
  if (sc === actSc && hn === actN && Date.now() - actAt < 700) return;
  actAt = Date.now(); actSc = sc; actN = hn;
  cfgTick();
  memBefore = S.memories.length;
  if (V.app === 'chat' && sc.kind === 'story') {
    const c = E.storyView(S).choices[i];
    if (!c || c.off) return;
    pushMsg(V.key, 'm', c.say || c.t);
    return chatAfter(i);
  }
  chatOther(i);
}
// בחירה בצ׳אט: הסצנה ממשיכה בשיחה. said/mine/theirs: כשהגענו מתשובה שנוצרה (genGo)
function chatAfter(i, said, mine, theirs) {
  E.choose(S, i);
  if (said) genHist(said, mine, theirs);
  if (S.screen && S.screen.kind === 'story' && S.screen.hist) {
    const nv = E.storyView(S), own = (nv.lines || []).slice(nv.histN || 0), last = S.screen.hist[S.screen.hist.length - 1];
    if (last && last[0] === 'nar') pushMsg(V.key, 'n', last[1]);
    typing = true; save(); render();
    setTimeout(() => { typing = false; own.forEach(([w, t]) => w === 'pic' ? pushMsg(V.key, 'p', '', { img: t }) : pushMsg(V.key, w === 'me' ? 'm' : w === 'nar' ? 'n' : 't', t)); save(); render(); }, cfgMs(750));
    return;
  }
  if (S.screen && S.screen.kind === 'outcome') { typing = true; render(); setTimeout(() => { typing = false; const o = S.screen; pushMsg(V.key, 'n', o.text || '👍', { d: deltas(o.before) + achToast() }); save(); render(); }, cfgMs(650)); return; }
  routeAfter(); save(); return render();
}
function chatOther(i) {
  const sc = S.screen;
  if (V.app === 'call' && sc.kind === 'story') {
    const c = E.storyView(S).choices[i];
    S.callLog.unshift({ name: V.caller.name, img: V.caller.img, icon: V.caller.icon, age: S.age, out: false, line: c ? c.t : '' });
  }
  draft = null; sel = null;
  E.choose(S, i);
  if (S.ended) { save(); return render(); }
  const keep = V.app === 'call' ? V : null;
  routeAfter();
  if (keep && S.screen && S.screen.kind === 'outcome') V = keep;
  save(); render();
}
function next() { E.choose(S, 0); V = { app: 'home' }; sel = null; draft = null; save(); render(); }

// החלטות חיים לא מגיעות כהתראה: הן נפתחות כפרק במסך מלא כשחוזרים למסך הבית
function nextChapter() {
  if (S.screen || V.app !== 'home') return false;
  // אחרי הפתיחה, השחקן מחליט מתי לפתוח: הסצנות מחכות בבית, והטלפון פתוח
  if (S.track && !(S.inbox || []).some(it => PRE_IDS.includes(it.id) && it.id !== 'dream')) return false;
  if ((S.pings || []).length || (S.inbox || []).some(it => ['chat', 'call', 'insta'].includes(it.kind))) return false;
  const i = (S.inbox || []).findIndex(it => !['chat', 'call', 'insta'].includes(it.kind));
  if (i < 0) return false;
  openItem(i, true);
  return true;
}
function render() {
  refreshFaces(S);
  applyCfg();
  if (!S) return renderStart();
  if (S.ended || (S.screen && S.screen.kind === 'end')) { save(); return renderEnd(); }
  // רשת ביטחון: אם השנה נגמרה ואין יותר אירועים, לעבור לסיכום השנה
  if (!S.screen && S.track && !(S.inbox || []).length) { E.endTurn(S); V = { app: 'home' }; save(); }
  if (nextChapter()) return;
  const sc = S.screen;
  let html;
  if (sc && sc.kind === 'recap') html = recapView();
  else if (sc && sc.kind === 'plan') html = prefsView();
  else if (sc && (sc.kind === 'offers' || sc.kind === 'negotiate')) html = jobsView();
  else if (sc && sc.kind === 'study') html = studyView();
  else if (sc && sc.kind === 'mortgage') html = bankView();
  else if (sc && (sc.kind === 'story' || sc.kind === 'outcome')) {
    html = V.app === 'chat' ? chatView() : V.app === 'incoming' ? incomingView() : V.app === 'call' ? callView() : V.app === 'dating' ? datingView() : V.app === 'jobs' ? jobsView() : V.app === 'study' ? studyView() : V.app === 'bank' ? bankView() : sheetView();
  } else {
    html = ({ chat: chatView, newmsg: newMsgView, match: matchView, lotto: lottoView, meet: meetView, whatsapp: whatsappList, phone: phoneApp, insta: instaView, gps: gpsView, contacts: contactsView, flights: flightsView, calendar: calendarView, news: newsView, weather: weatherView, igstory: igStoryView, prefs: prefsView, work: jobsView, bank: bankView, gallery: galleryView, trophies: trophiesView, apps: appsView }[V.app] || home)();
  }
  // לשמור על מיקום הגלילה כשמשנים משהו באותו מסך
  const sig = (V.app || '') + '|' + (sc ? sc.kind + (sc.id || '') : '');
  const scEl = app.querySelector('.scroll, .homescroll, .h-scroll, .dm-body, .pl-scroll');
  const keep = scEl && render._sig === sig ? scEl.scrollTop : 0;
  app.innerHTML = iconize(`<div class="phone">${html}${lightbox != null ? lightboxHtml() : ''}</div>`);
  render._sig = sig;
  const scEl2 = app.querySelector('.scroll, .homescroll, .h-scroll, .dm-body, .pl-scroll'); if (scEl2 && keep) scEl2.scrollTop = keep;
  bind();
  const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight;
  const onEl = app.querySelector('.dm-body .dm-ch.on'); if (onEl) onEl.scrollIntoView({ block: 'nearest', behavior: cfgStill() ? 'auto' : 'smooth' });
  cfgAfterRender();
  const nb = !keep && app.querySelector('.dm-now'); if (nb) nb.scrollIntoView({ block: 'start' });
}
function lightboxHtml() { const m = S.memories[lightbox]; return `<div class="lb" id="lb">${m.img ? `<img src="${IMG(m.img)}" alt="">` : `<span class="pe">${m.e}</span>`}<p><b class="num">גיל ${m.age}</b> · ${esc(m.text)}</p></div>`; }

function doSwipe(right) {
  const mc = $('#mcard');
  const go = () => { V.mres = SO.swipe(S, !!right); if (V.mres && !V.mres.matched) V.mres = null; save(); render(); };
  if (mc) { mc.style.transition = 'transform .25s ease-in'; mc.style.transform = `translateX(${right ? 420 : -420}px) rotate(${right ? 24 : -24}deg)`; mc.classList.add(right ? 'yes' : 'no'); setTimeout(go, 220); } else go();
}
function bind() {
  const on = (sel_, fn) => app.querySelectorAll(sel_).forEach(b => b.onclick = () => fn(b));
  on('[data-open]', b => openItem(+b.dataset.open));
  app.querySelectorAll('[data-rs]').forEach(b => b.onclick = ev => { ev.stopPropagation(); V.rs = +b.dataset.rs; render(); });
  on('[data-ys]', b => { V.ys = +b.dataset.ys; render(); });
  on('[data-chapter]', b => openItem(+b.dataset.chapter, true));
  on('[data-notif]', b => openNotif(b.dataset.notif));
  on('[data-igreq]', b => { const [id, ok] = b.dataset.igreq.split(':'); const n = (S.notifs || []).find(x => x.id === id); if (n) { n.read = true; n.done = ok === '1' ? 'ok' : 'no'; if (ok === '1') { S.followers = (S.followers || 0) + 1; S.network = Math.min(100, S.network + 1); } } save(); render(); });
  on('[data-story]', b => { V = { app: 'igstory', s: +b.dataset.story, p: 0 }; render(); });
  on('[data-sp]', b => { V.p = +b.dataset.sp; render(); });
  // Pixgram
  on('[data-pxtab]', b => { V = { app: 'insta', pt: b.dataset.pxtab }; if (b.dataset.pxtab !== 'new') draft = null; toast = ''; render(); const sc = app.querySelector('.pxg-scroll'); if (sc) sc.scrollTop = 0; });
  on('[data-pxlike]', b => { const id = b.dataset.pxlike, L = (S.pxl ||= {}); if (L[id]) delete L[id]; else { L[id] = 1; const k = id.split(':')[1], p = k.startsWith('kid') ? (S.children || [])[+k.slice(3)] : S.people[k]; if (p && !(S.pxlc || {})[id]) { p.close = Math.min(100, (p.close || 50) + 1); (S.pxlc ||= {})[id] = 1; } } for (const o of [S.pxl, S.pxlc || {}]) for (const x of Object.keys(o)) if (!x.startsWith(S.age + ':')) delete o[x]; save(); render(); });
  on('[data-fst]', b => { V = { app: 'igstory', f: b.dataset.fst, p: 0 }; save(); render(); });
  on('[data-pxpoll]', b => { const [k, y] = b.dataset.pxpoll.split(':'), p = personByKey(k); if (!p) return; (S.pxPoll ||= {})[k] = [S.age, +y]; if (+y) p.close = Math.min(100, (p.close || 50) + 3); pushMsg(k, 'n', 'תשובה לסקר בסטורי'); pushMsg(k, 'm', b.textContent); pushMsg(k, 't', +y ? 'יש! נתראה שם' : 'חבל, בפעם הבאה'); save(); render(); });
  on('[data-pxr]', b => { const [k, q] = b.dataset.pxr.split(':'), p = personByKey(k); if (!p || (S.pxRep || {})[k] === S.age) return; const t = b.textContent; (S.pxRep ||= {})[k] = S.age; p.close = Math.min(100, (p.close || 50) + 2); pushMsg(k, 'n', 'תגובה לסטורי'); pushMsg(k, 'm', t); pushMsg(k, 't', +q === 2 ? 'גם אני! בוא/י נקבע'.replace('בוא/י', G('בוא', 'בואי')) : 'תודה!'); save(); render(); });
  app.querySelectorAll('[data-pxs]').forEach(el => el.onclick = ev => { if (ev.target.closest('button')) return; const r = el.getBoundingClientRect(); pxStoryStep(ev.clientX < r.left + r.width * 0.62); });
  on('[data-ping]', b => { const p = (S.pings || [])[+b.dataset.ping]; if (!p) return; V = { app: 'chat', key: p.key }; save(); render(); });
  app.querySelectorAll('[data-stk]').forEach(b => b.onclick = ev => { ev.stopPropagation(); STK[b.dataset.stk] = !STK[b.dataset.stk]; render(); });
  // תשובה מהירה מהבית: פותחים את השיחה, ורגע אחרי שולחים את התשובה
  app.querySelectorAll('[data-qr]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const [i, k] = b.dataset.qr.split(':').map(Number); openItem(i); setTimeout(() => { if (S.screen && S.screen.kind === 'story') act(k); }, 700); });
  on('[data-pr]', b => { const [i, k] = b.dataset.pr.split(':').map(Number); const key = V.key; E.answerPing(S, i, k); save(); render(); setTimeout(() => { if (V.app === 'chat' && V.key === key && !S.screen) { V = { app: 'home' }; render(); } }, 900); });
  app.querySelectorAll('.stk .q[data-pr]').forEach(b => { const f = b.onclick; b.onclick = ev => { ev.stopPropagation(); f(); }; });
  on('[data-i]', b => act(+b.dataset.i));
  on('[data-gr]', b => genGo(+b.dataset.gr));
  on('[data-grr]', () => genReroll());
  on('[data-next]', next);
  on('[data-sel]', b => { const i = +b.dataset.sel; if (E.storyView(S).grid) return act(i); sel = sel === i ? null : i; render(); });
  const dec = $('#decide'); if (dec) dec.onclick = () => { if (sel != null) act(sel); };
  on('[data-goal]', b => { const id = b.dataset.goal; const on = !draft.goals.includes(id); draft.goals = on ? [...draft.goals, id].slice(-2) : draft.goals.filter(x => x !== id); const Gl = E.GOALS.find(x => x.id === id); if (on && Gl && Gl.life != null) draft.life = Gl.life; render(); });
  const rs = $('#restart'); if (rs) rs.onclick = () => { if (confirm('למחוק את המשחק הנוכחי ולהתחיל מההתחלה?')) { clearSave(); S = null; V = { app: 'home' }; renderStart(); } };
  const sy = $('#startyear'); if (sy) sy.onclick = () => {
    const plan = { ...draft };
    E.setPlan(S, plan); E.setHobby(S, draft.hobby); E.setGoals(S, draft.goals); draft = null; next();
  };
  on('[data-go]', b => { if (S.screen && S.screen.kind === 'plan') S.screen = null; else if (S.screen && b.dataset.go === 'home') E.pauseScreen(S); else if (S.screen && S.screen.kind === 'story') E.pauseScreen(S); sel = null; draft = null; toast = ''; V = { app: b.dataset.go }; save(); render(); });
  on('[data-app]', b => { draft = null; toast = ''; V = { app: b.dataset.app }; save(); render(); });
  on('[data-wx]', b => { V = { app: 'weather', night: +b.dataset.wx }; save(); render(); });
  on('[data-nc]', b => { V.nc = b.dataset.nc; render(); });
  bindApx(on);
  // שיחה שמחכה לתשובה (גם כזאת שיצאת ממנה באמצע) נפתחת חיה גם מרשימת הצ'אטים
  on('[data-chat]', b => { const i = S.screen ? -1 : S.inbox.findIndex(it => it.kind === 'chat' && chatKeyOf(it) === b.dataset.chat); if (i >= 0) return openItem(i); V = { app: 'chat', key: b.dataset.chat, readonly: true }; render(); });
  on('[data-ph]', b => { lightbox = +b.dataset.ph; render(); });
  const lb = $('#lb'); if (lb) lb.onclick = () => { lightbox = null; render(); };
  // שיחה נכנסת
  const acc = $('#accept'); if (acc) acc.onclick = () => { V = { app: 'call', caller: V.caller }; render(); };
  const dcl = $('#decline'); if (dcl) dcl.onclick = () => { const it = S.inbox[S.screen.item]; if (it) it.missed = true; S.screen = null; V = { app: 'home' }; save(); render(); };
  // העדפות
  on('[data-step]', b => { const k = b.dataset.step, d = +b.dataset.d; draft[k] = Math.max(0, Math.min(100, draft[k] + d)); render(); });
  on('[data-life]', b => { draft.life = +b.dataset.life; render(); });
  on('[data-allgoals]', () => { V.allGoals = !V.allGoals; render(); });
  on('[data-cm]', b => { const r = SO.sendMsg(S, V.key, +b.dataset.cm); if (!r) return; save(); typing = true; V.sent = null; render(); setTimeout(() => { typing = false; V.sent = r; save(); render(); }, cfgMs(900)); });
  on('[data-swipe]', b => doSwipe(+b.dataset.swipe));
  on('[data-mclose]', () => { V.mres = null; V.dres = null; save(); render(); });
  on('[data-mdate]', b => { const r = SO.dateMatch(S, +b.dataset.mdate); if (!r) return; if (r.scene != null) { V.mres = null; return openItem(r.scene); } V.mres = null; V.dres = r; save(); render(); });
  const mc = $('#mcard'); if (mc) {
    let x0 = null, dx = 0;
    mc.onpointerdown = ev => { x0 = ev.clientX; dx = 0; mc.setPointerCapture(ev.pointerId); mc.style.transition = 'none'; };
    mc.onpointermove = ev => { if (x0 == null) return; dx = ev.clientX - x0; mc.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; mc.classList.toggle('yes', dx > 40); mc.classList.toggle('no', dx < -40); };
    mc.onpointerup = () => { if (x0 == null) return; x0 = null; mc.style.transition = ''; if (Math.abs(dx) > 90) doSwipe(dx > 0 ? 1 : 0); else { mc.style.transform = ''; mc.classList.remove('yes', 'no'); } };
  }
  // טיסות
  on('[data-abroad]', () => { const i = E.openEvent(S, 'ab_dream'); if (i >= 0) openItem(i, false); });
  on('[data-fd]', b => { V.fd = b.dataset.fd || null; V.fa = []; render(); });
  on('[data-tact]', b => { const i = +b.dataset.tact; V.fa = (V.fa || []).includes(i) ? V.fa.filter(x => x !== i) : [...(V.fa || []), i].slice(-2); render(); });
  on('[data-tw]', b => { V.fw = b.dataset.tw; render(); });
  const b2 = $('#book2'); if (b2) b2.onclick = () => { const r = AP.bookTrip2(S, V.fd, V.fw, V.fa); if (r) { V.fres = r; save(); render(); } };
  on('[data-fclose]', () => { V = { app: 'home' }; save(); render(); });
  // הימורים
  on('[data-lt]', b => { V.lt = b.dataset.lt; render(); });
  on('[data-buy]', b => { const r = AP.scratch(S, +b.dataset.buy); if (r) { V.card = { ...r, rev: r.cells.map(() => false) }; save(); render(); } });
  on('[data-card]', () => { V.card = null; render(); });
  app.querySelectorAll('[data-scr]').forEach(el => { const go = () => { const i = +el.dataset.scr; if (V.card && !V.card.rev[i]) { V.card.rev[i] = true; render(); } }; el.onpointerdown = go; el.onpointerenter = ev => { if (ev.buttons) go(); }; });
  // לוטו: כמה טפסים, הגרלה, תוצאה
  const loT = () => loTix()[V.ti];
  on('[data-ln]', b => { const x = +b.dataset.ln, t = loT(); t.n = t.n.includes(x) ? t.n.filter(y => y !== x) : t.n.length < 6 ? [...t.n, x] : t.n; render(); });
  on('[data-ls]', b => { loT().s = +b.dataset.ls; render(); });
  on('[data-lauto]', () => { const t = loT(), p = Array.from({ length: 37 }, (_, i) => i + 1).sort(() => Math.random() - 0.5); t.n = p.slice(0, 6); t.s = 1 + Math.floor(Math.random() * 7); render(); });
  on('[data-lti]', b => { V.ti = +b.dataset.lti; render(); });
  on('[data-lmore]', () => { const tix = loTix(); if (tix.length < Math.min(3, AP.gambleLeft(S))) { tix.push({ n: [], s: 0 }); V.ti = tix.length - 1; } render(); });
  on('[data-ldel]', () => { const tix = loTix(); if (tix.length > 1) { tix.splice(V.ti, 1); V.ti = Math.max(0, V.ti - 1); } render(); });
  const lp = $('#lplay'); if (lp) lp.onclick = () => { const r = AP.lottoSubmit(S, loTix()); if (r) { V.tix = null; V.ti = 0; V.lv = 'wait'; save(); render(); } };
  on('[data-lform]', () => { V.lv = 'form'; V.tix = null; render(); });
  on('[data-llive]', () => { const L = S.lastLotto; V = AP.lottoPending(S) ? { app: 'lotto', lv: 'wait' } : L && !L.seen ? { app: 'lotto', lv: 'draw', lstep: 0 } : { app: 'lotto', lv: 'res' }; save(); render(); });
  on('[data-lshare]', () => { if (AP.lottoShare(S)) { save(); render(); } });
  on('[data-lbank]', () => { V = { app: 'bank' }; save(); render(); });
  on('[data-lnew]', () => { V.lv = null; V.tix = null; save(); render(); });
  on('[data-lpause]', () => { AP.lottoPause(S); V.lv = null; V.tix = null; save(); render(); });
  if ($('#lo-draw')) lottoAnim();
  // מפגשים
  on('[data-mp]', b => { const r = b.dataset.mp, m = V.mp || []; V.mp = m.includes(r) ? m.filter(x => x !== r) : [...m, r].slice(-4); render(); });
  on('[data-ma]', b => { V.ma = b.dataset.ma; render(); });
  const mg = $('#meetgo'); if (mg) mg.onclick = () => { const r = AP.meetup(S, V.ma, V.mp || []); if (r) { V.mres = r; V.mp = []; V.ma = null; save(); render(); } };
  on('[data-cls]', b => { const r = AP.joinClass(S, b.dataset.cls); if (r) { V.mres = r; save(); render(); } });
  on('[data-mclr]', () => { V.mres = null; render(); });
  on('[data-fu]', b => { const f = V.sent && V.sent.fu[+b.dataset.fu]; if (!f) return; SO.followUp(S, V.key, f); V.sent = { ...V.sent, fu: [], note: '' , eff: {} }; typing = true; save(); render(); setTimeout(() => { typing = false; render(); }, cfgMs(800)); });
  on('[data-more]', () => { V.sent = null; render(); });
  on('[data-wipe]', b => { SO.wipeChat(S, b.dataset.wipe); save(); render(); });
  on('[data-door]', b => { const DR = doorsFor(S), q = +b.dataset.door, d = DR[q]; if (!d || !draft) return; draft.door = q; draft.goals = [d.goal]; Object.assign(draft, WEEKS.find(w => w.id === d.week).p); if (d.life != null) draft.life = d.life; render(); });
  on('[data-week]', b => { const w = WEEKS.find(x => x.id === b.dataset.week); if (w) Object.assign(draft, w.p); render(); });
  app.querySelectorAll('[data-mix]').forEach(tr => tr.onpointerdown = ev => {
    const r = tr.getBoundingClientRect(), key = tr.dataset.mix;
    const v = Math.max(0, Math.min(60, Math.round((r.bottom - ev.clientY) / r.height * 60 / 5) * 5));
    const others = PREF_UI.map(([kk]) => kk).filter(kk => kk !== key);
    let rest = 100 - v; const sumO = others.reduce((a2, kk) => a2 + draft[kk], 0) || 1;
    others.forEach(kk => { draft[kk] = Math.round(draft[kk] / sumO * rest / 5) * 5; });
    draft[key] = v;
    const diff = 100 - PREF_UI.reduce((a2, [kk]) => a2 + draft[kk], 0);
    if (diff) { const big = others.sort((a2, b2) => draft[b2] - draft[a2])[0]; draft[big] = Math.max(0, draft[big] + diff); }
    render();
  });
  on('[data-manual]', b => { draft.manual = !draft.manual; if (!draft.manual) draft.week = null; render(); });
  on('[data-hobby]', b => { draft.hobby = draft.hobby === b.dataset.hobby ? null : b.dataset.hobby; render(); });
  const sp = $('#saveplan'); if (sp) sp.onclick = () => { E.setPlan(S, draft); E.setHobby(S, draft.hobby); draft = null; if (S.screen && S.screen.kind === 'plan') S.screen = null; V = { app: 'home' }; save(); render(); };
  // משא ומתן ומשכנתא
  on('[data-nstep]', b => { draft.pct = Math.max(0, Math.min(30, draft.pct + +b.dataset.nstep)); render(); });
  on('[data-nego]', b => { memBefore = S.memories.length; E.choose(S, +b.dataset.nego, draft ? draft.pct : 0); draft = null; V = { app: 'jobs' }; save(); render(); });
  on('[data-down]', b => { draft.down = Math.max(25, Math.min(70, (draft.down || 25) + +b.dataset.down)); render(); });
  on('[data-years]', b => { draft.years = +b.dataset.years; render(); });
  on('[data-mort]', b => { memBefore = S.memories.length; E.choose(S, +b.dataset.mort, draft); draft = null; V = { app: 'bank' }; save(); render(); });
  // בנק: הכרטיס בבית מתהפך בלי לרנדר מחדש (אנימציה ב-CSS), הלשוניות מאחור מסננות; באפליקציה לשוניות ושיחה עם רותם
  app.querySelectorAll('.hbk-scene').forEach(c => {
    c.onclick = e => {
      const f = e.target.closest('[data-bkf]');
      if (f) { c.querySelector('.hbk-back').dataset.f = f.dataset.bkf; c.querySelectorAll('[data-bkf]').forEach(x => x.classList.toggle('on', x === f)); return; }
      if (e.target.closest('[data-app]')) return;
      bankFlip = !bankFlip; c.querySelector('.hbk-flip').classList.toggle('on', bankFlip);
    };
    c.onkeydown = e => { if (e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); } };
  });
  on('[data-bkt]', b => { V.bkt = V.bkt === b.dataset.bkt ? null : b.dataset.bkt; render(); });
  on('[data-bks]', b => { V.bks = b.dataset.bks || null; V.bka = null; V.bkp = null; V.bky = 3; render(); });
  on('[data-bkam]', b => { V.bka = +b.dataset.bkam; render(); });
  on('[data-bkpp]', b => { V.bkp = b.dataset.bkpp; render(); });
  on('[data-bkyy]', b => { V.bky = +b.dataset.bkyy; render(); });
  on('[data-bkgo]', bankDo);
  on('[data-bkal]', b => { V.bk = b.dataset.bkal === '1' ? 'alerts' : null; V.bkf2 = ''; save(); render(); });
  on('[data-bkf2]', b => { V.bkf2 = b.dataset.bkf2; render(); });
  on('[data-bkchat]', b => { V.bk = b.dataset.bkchat === '1' ? 'chat' : null; bankChat = []; save(); render(); });
  on('[data-bkq]', b => { bankChat.push(+b.dataset.bkq); render(); });
  // פעולות יזומות
  on('[data-call]', b => { const r = E.callPerson(S, b.dataset.call); if (r) toast = `📞 ${r.name}: ${r.line}  ❤️+${r.gain}`; save(); render(); });
  on('[data-trip]', b => { draft.trip = b.dataset.trip; render(); });
  on('[data-with]', b => { draft.w = b.dataset.with; render(); });
  const bk = $('#book'); if (bk) bk.onclick = () => { memBefore = S.memories.length; E.bookTrip(S, draft.trip, draft.w); draft = null; save(); render(); };
  on('[data-pimg]', b => { draft.img = b.dataset.pimg; render(); });
  on('[data-ptype]', b => { draft.type = b.dataset.ptype; render(); });
  const pb = $('#publish'); if (pb) pb.onclick = () => { const r = E.post(S, draft.type, draft.img); toast = r ? (r.viral ? 'ויראלי! ' : '') + `+${r.gain.toLocaleString('he-IL')} עוקבים` : ''; if (r && V.app === 'insta') { V.pt = 'me'; draft = null; } render(); save(); };
}

window.claude?.hot?.snapshot?.(() => ({ S, V }));
const boot = data => { if (data && data.S) { S = data.S; V = data.V || { app: 'home' }; } render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

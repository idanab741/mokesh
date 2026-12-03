// מנוע המשחק — בלי DOM, כדי שאפשר יהיה להריץ אותו גם בבדיקות ובאפליקציה בעתיד.
import { DOMAINS, ROLES, SECTORS, ARMY_RANKS, QUALS, ANY_DEGREE, specName, specReq, clusterOf, clusterImg, HOBBIES } from './careers.js';
import * as LD from './ladders.js';
import * as PR from './pros.js';
export { HOBBIES };
import { checkAch, DREAMS } from './goals.js';
import { PINGS } from './pings.js';
import { STORY, ARMY_TRACKS, REGIONS, FAMILIES, BAGRUT } from './events.js';
import { affairMsgs } from './social.js';
import { sagaSync } from './sagas.js';

export const END_AGE = 67;

// ---------- עזרים ----------
export const rnd = () => Math.random();
export const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
export const pick = arr => arr[Math.floor(rnd() * arr.length)];
export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export function wpick(items, w) {
  const ws = items.map(w), tot = ws.reduce((a, b) => a + b, 0);
  if (tot <= 0) return null;
  let r = rnd() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
export const kshekel = n => { const a = Math.abs(n), sg = n < 0 ? '-' : ''; return a >= 1e6 ? `${sg}₪${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : a >= 1000 ? `${sg}₪${(a / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '')}K` : sg + '₪' + Math.round(a); };
export const shekel = n => (n < 0 ? '-' : '') + '₪' + Math.round(Math.abs(n)).toLocaleString('he-IL');

// מגדר: "{אתה|את}" → לפי הדמות. גם "חזק|חזקה" בכותרות דרגה.
export function g(S, text) {
  if (!text) return '';
  const i = S.gender === 'f' ? 1 : 0;
  return text
    .replace(/\[(\w+):([^|\]]*)\|([^\]]*)\]/g, (_, r, a, b) => (who(S, r)?.g === 'f' ? b : a))
    .replace(/@(\w+)/g, (_, r) => who(S, r)?.name || '')
    .replace(/\{([^{}|]*)\|([^{}]*)\}/g, (_, a, b) => (i ? b : a))
    // {ה} בלי קו: תוספת רק בלשון זכר (את{ה} = אתה / את)
    .replace(/\{([^{}|]*)\}/g, (_, a) => (i ? '' : a))
    .replace(/%(\w+)%/g, (_, k) => fill(S, k))
    // תפקידים כמו "אנליסט/ית" או "מנהל/ת": לפי המגדר של השחקן
    .replace(/([\u05d0-\u05ea]+)\/([\u05d0-\u05ea]+)(?![\u05d0-\u05ea\/])/g, (_, a, b) => (!i ? a : SUF.has(b) ? a.replace(/[ךםןףץ]$/, c => UNFIN[c]) + b : b))
    // אות סופית: תבנית כמו מזמינ{|ה} משאירה בזכר "מזמינ". מתקנים לאות סופית בסוף מילה
    .replace(/([\u05d0-\u05ea])([כמנפצ])(?![\u05d0-\u05ea"'\u05f3\u05f4\w])/g, (_, x, c) => x + FIN[c]);
}
const FIN = { 'כ': 'ך', 'מ': 'ם', 'נ': 'ן', 'פ': 'ף', 'צ': 'ץ' }, UNFIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const SUF = new Set(['ית', 'ת', 'ה', 'י', 'יות', 'ות']);

// ---------- אנשים ----------
export const NAMES = {
  m: ['עומר', 'איתי', 'יונתן', 'דניאל', 'אורי', 'עידו', 'רועי', 'אלון', 'תומר', 'יואב', 'אמיר', 'מתן', 'גיא', 'אסף', 'ניר', 'יאיר', 'אדם', 'נדב', 'דוד', 'איתמר', 'אלעד', 'ערן', 'בועז', 'רפאל', 'יוסף', 'משה', 'אבי', 'אסי', 'שמעון', 'ברק'],
  f: ['נועה', 'מאיה', 'שירה', 'תמר', 'יעל', 'מיכל', 'אביגיל', 'ענבל', 'קרן', 'ליה', 'הילה', 'אלה', 'עלמה', 'רחל', 'שרה', 'דנה', 'אפרת', 'לימור', 'אורית', 'סיון', 'רונית', 'אלינור', 'מירב', 'רבקה', 'אסתר', 'חן', 'יפית', 'נטע', 'שלומית', 'גלית'],
};
const AV = { sib: ['sib_m', 'sib_f'], friend: ['friend_m', 'friend_f'], boss: ['boss_m', 'boss_f'], coworker: ['co_m', 'co_f'], rm: ['co_m', 'co_f'], oldfriend: ['friend_m', 'friend_f'], buddy: ['co_m', 'co_f'] };
export const avatarFor = (role, gg) => (AV[role] ? AV[role][gg === 'f' ? 1 : 0] : null);
export function newPerson(S, role, gender, extra = {}) {
  // בוס בעבודה: דמות מבנק אנשי המקצוע שמתאימה לתחום (רופא בבית חולים, קצין בצבא, גיל במשרד)
  const bp = role === 'boss' && S.job ? PR.bossFor(S.job, S.people && S.people.boss && S.people.boss.img, gender) : null;
  const gg = bp ? bp.g : gender || pick(['m', 'f']);
  extra = { img: bp ? bp.img : avatarFor(role, gg), ...(bp && bp.name ? { name: bp.name } : {}), ...extra };
  const used = new Set([S.name, ...Object.values(S.people || {}).filter(Boolean).map(p => p.name), ...(S.children || []).map(k => k.name)]);
  const pool = NAMES[gg].filter(n => !used.has(n));
  return { role, g: gg, name: pick(pool.length ? pool : NAMES[gg]), close: 60, alive: true, ...extra };
}
export function who(S, r) {
  if (r === 'kid') { const k = S.children || []; return k[S._kid ?? k.length - 1]; }
  const p = S.people && S.people[r];
  return p && p.alive !== false ? p : null;
}
export const kidAge = (S, k) => S.age - k.born;
export function closeAdd(S, key, n) {
  const list = key === 'parents' ? ['mom', 'dad'] : key === 'kids' ? null : [key];
  if (key === 'kids') { (S.children || []).forEach(k => { k.close = clamp(k.close + n); }); return; }
  for (const r of list) { const p = who(S, r); if (p) p.close = clamp(p.close + n); }
}
export function remember(S, e, text, img) { (S.memories ||= []).push({ age: S.age, e, text: g(S, text), img: img || null }); }
function fill(S, k) {
  const j = S.job;
  switch (k) {
    case 'name': return S.name;
    case 'title': return j ? jobTitle(S, j) : '';
    case 'company': return j ? j.company : '';
    case 'spec': return j ? j.spec : '';
    case 'domain': return j ? DOMAINS[j.d].n : '';
    case 'sector': return j ? SECTORS[j.sector].n : '';
    case 'qual': return S.lastQual ? QUALS[S.lastQual].n : '';
    case 'study': return S.study ? QUALS[S.study.q].n : '';
    case 'region': return REGIONS[S.region].n;
    case 'city': return S.city;
    case 'one': return { m: 'מישהו', f: 'מישהי' }[S.attract] || 'מישהו או מישהי';
    case 'spouse': return { m: 'בן זוג', f: 'בת זוג' }[S.attract] || 'בן או בת זוג';
    case 'salary': return j ? shekel(j.salary) : '';
    default: return '';
  }
}
const gl = (S, pair) => pair.split('|')[S.gender === 'f' ? 1 : 0];

export function levelTitle(S, j) {
  return gl(S, LD.ladder(j).steps[j.lvl].t);
}
export function jobTitle(S, j) { return `${j.spec} · ${levelTitle(S, j)}`; }

// ---------- דמות ----------
// רק שם, מגדר ועיר. הבגרות והרקע המשפחתי נקבעים באקראי, והשירות הצבאי הוא הכרטיס הראשון במשחק.
export function createCharacter(o) {
  const region = REGIONS[o.region] ? o.region : 'center';
  const family = wpick(['rich', 'mid', 'poor'], k => ({ rich: 1, mid: 3, poor: 1.4 }[k]));
  const bagrut = wpick([0, 1, 2], k => [1.2, 3, 1.3][k]);
  const full = (o.name || '').trim();
  const S = {
    v: 2, fullName: full || (o.gender === 'f' ? 'נועה כהן' : 'איתי לוי'),
    name: (full.split(/\s+/)[0]) || (o.gender === 'f' ? 'נועה' : 'איתי'), gender: o.gender,
    city: REGIONS[region].n, region, family, bagrut, track: null, attract: o.attract || null,
    charm: ri(40, 72), dream: null, ach: [], fails: [],
    age: o.gender === 'f' ? 20 : 21, year: 2026,
    money: 10000, deposit: 0, grant: 0, apt: BAGRUT[bagrut].apt + ri(-8, 8),
    health: 82, happiness: 62, network: 15, reputation: 8, stress: 22,
    skills: {}, quals: [], tags: [],
    job: null, study: null, studentJob: null, home: 'parents', partner: false, married: false, kids: 0,
    property: 0, mortgage: 0, mortgagePay: 0, pension: 0, sideIncome: 0,
    jobsHeld: [], log: [], seen: {}, queue: ['service'], screen: null, ended: false, peak: null,
    people: {}, children: [], memories: [], momentDone: false,
  };
  // אופי: לא נשאל, נקבע בלידה ומשפיע על החיים
  const t = () => ri(15, 90);
  S.traits = { loyal: t(), ambition: t(), social: t(), risk: t(), creative: t() };
  const or = rnd();
  S.orient = or < 0.9 ? 'straight' : or < 0.96 ? 'gay' : 'bi';
  S.attract = S.orient === 'straight' ? (S.gender === 'f' ? 'm' : 'f') : S.orient === 'gay' ? S.gender : 'b';
  S.followers = ri(150, 600); S.posts = []; S.hobby = null; S.acts = { calls: [], trip: null, posts: 0 }; S.callLog = [];
  S.people.mom = { role: 'mom', g: 'f', name: 'אמא', close: 72, alive: true, img: 'mom', loc: region, age: S.age + 27 };
  S.people.dad = { role: 'dad', g: 'm', name: 'אבא', close: 64, alive: true, img: 'dad', loc: region, age: S.age + 30 };
  S.img = o.gender === 'f' ? 'me_f' : 'me_m';
  S.chats = {};
  S.people.sib = newPerson(S, 'sib', null, { close: 58, older: rnd() < 0.5, loc: rnd() < 0.6 ? region : pick(Object.keys(REGIONS)) });
  S.people.sib.age = S.age + (S.people.sib.older ? ri(2, 5) : -ri(2, 4));
  S.plan = { ...DEFAULT_PLAN };
  startYear(S);
  return S;
}

// מענק ופיקדון לפי סוג השירות (בקירוב, בשקלים)
export const RELEASE_PAY = { combat: [9000, 22000], pilot: [9000, 22000], medic: [7000, 16000], maint: [7000, 16000], intel: [5500, 12000], tech: [5500, 12000], admin: [5500, 12000], edu: [5500, 12000], media: [5500, 12000], national: [4000, 9000] };
export function useDeposit(S, why) {
  if (!S.deposit) return '';
  const n = S.deposit; S.money += n; S.deposit = 0; S.depositUsed = why;
  return ` הפיקדון מהצבא, ${kshekel(n)}, שוחרר ${why}.`;
}
export function applyTrack(S, key) {
  const t = ARMY_TRACKS[key];
  S.track = key;
  S.age += t.extraYears || 0;
  // ביום השחרור: מענק שחרור נכנס לחשבון, והפיקדון נעול ללימודים, דירה, עסק, או חמש שנים
  const [gr, dp] = RELEASE_PAY[key] || RELEASE_PAY.admin;
  S.grant = gr; S.deposit = dp; S.money += gr;
  S.health = clamp(S.health + (t.health || 0));
  S.network = clamp(S.network + (t.network || 0));
  S.tags.push('army:' + key, ...(t.tags || []));
  if (t.officer || (key !== 'national' && rnd() < 0.2)) { S.tags.push('officer'); S.age += t.officer ? 0 : 1; S.network = clamp(S.network + 8); S.reputation += 5; }
  for (const [d, v] of Object.entries(t.skills || {})) S.skills[d] = v;
  S.people.friend = newPerson(S, 'friend', rnd() < 0.65 ? S.gender : null, { close: 75, loc: rnd() < 0.5 ? S.region : pick(Object.keys(REGIONS)), age: S.age, fromArmy: key !== 'national' });
  S.releaseAge = S.age;
  S.people.homie = newPerson(S, 'homie', S.gender, { close: 68, loc: S.region, age: S.age, fromHome: true, img: avatarFor('friend', S.gender === 'f' ? 'm' : 'f') && null });
  S.people.homie.img = avatarFor('friend', S.people.homie.g);
  S.people.buddy2 = newPerson(S, 'buddy', null, { close: 55, loc: pick(Object.keys(REGIONS)), age: S.age, group: 'unit' });
  S.people.buddy3 = newPerson(S, 'buddy', null, { close: 50, loc: pick(Object.keys(REGIONS)), age: S.age + 1, group: 'unit' });
  if (key === 'combat' || key === 'pilot') S.people.fallen = newPerson(S, 'fallen', S.gender, { close: 0 });
  addLog(S, g(S, `שירות: ${t.n}${has(S, 'officer') && !t.officer ? ' · {קצין|קצינה}' : ''}`));
}

export const has = (S, tag) => S.tags.includes(tag);
// לאיזה מגדר הדמות נמשכת (לדמויות רומנטיות חדשות)
export const loveG = S => (S.attract === 'm' || S.attract === 'f' ? S.attract : S.people.partner ? S.people.partner.g : S.gender === 'f' ? 'm' : 'f');
export const tag = (S, t) => { if (!has(S, t)) S.tags.push(t); };
export const untag = (S, t) => { S.tags = S.tags.filter(x => x !== t); };
export const hasQual = (S, q) => S.quals.includes(q);
export const hasDegree = S => ANY_DEGREE.some(q => S.quals.includes(q));
export const skill = (S, d) => S.skills[d] || 0;
export function addSkill(S, d, n) { S.skills[d] = clamp(skill(S, d) + n); }
export function addLog(S, text) { S.log.push({ age: S.age, year: S.year, text }); }

export function hasReq(S, r) {
  const [k, a, b] = r.split(':');
  if (k === 'tag') return has(S, a);
  if (k === 'skill') return skill(S, a) >= +b;
  return hasQual(S, r);
}
export function eligibleSpec(S, d, s) {
  const req = specReq(DOMAINS[d], s);
  return !req || req.some(r => hasReq(S, r));
}

export function netWorth(S) { return S.money + (S.deposit || 0) + (S.savings || 0) - (S.loan && S.loan.left > 0 ? S.loan.left : 0) + S.property - S.mortgage; }

// ---------- משרות ----------
export function salaryOf(j) {
  const d = DOMAINS[j.d], r = ROLES[j.role], sc = SECTORS[j.sector];
  return Math.round(d.base * r.mult[j.lvl] * sc.mult * (j.bonus || 1) / 50) * 50;
}

const CITIES_ABROAD = ['לונדון', 'ניו יורק', 'ברלין', 'טורונטו', 'סינגפור', 'אמסטרדם', 'סן פרנסיסקו', 'פריז', 'מלבורן', 'ציריך'];
const START_A = ['נובה', 'קוונטה', 'לומן', 'ספירה', 'אורביט', 'פלקס', 'טרה', 'אלגו', 'מוזאיק', 'פולס', 'קודקס', 'זנית', 'אפיק', 'נבט', 'רקיע', 'סיגנל'];
const START_B = ['Labs', 'AI', 'Tech', 'Data', 'Systems', 'Health', 'Pay', 'Cloud'];
const CORP = ['קבוצת אופק', 'כרמל תעשיות', 'מרום אחזקות', 'תבור מערכות', 'השרון גלובל', 'רימון קבוצה', 'איתן תעשיות', 'גלבוע אחזקות', 'ארבל טכנולוגיות', 'נחשון קבוצה', 'חרמון גרופ', 'צור תעשיות'];
const SMALL = ['לוי ושות׳', 'בן דוד ובניו', 'אחים כהן', 'מזרחי ושות׳', 'פרץ את פרץ', 'אברהמי', 'ביטון ושות׳', 'גולן', 'שושן ושות׳', 'אלון ושות׳', 'דהן ובניו', 'פרידמן'];
const NPO = ['עמותת יד ביד', 'עמותת גשר', 'עמותת מעגלים', 'עמותת אור לדרך', 'עמותת קהילה בונה', 'עמותת שורשים', 'עמותת מרחב'];
const PUB = {
  medicine: ['המרכז הרפואי הדר', 'בית החולים גליל מערבי', 'המרכז הרפואי שער הנגב', 'בית החולים הר הצופים', 'המרכז הרפואי השרון', 'קופת חולים'],
  health: ['המרכז הרפואי הדר', 'בית החולים גליל מערבי', 'קופת חולים', 'מד"א', 'המרכז הרפואי השרון'],
  education: ['משרד החינוך', 'תיכון אורט', 'בית ספר יסודי במרכז', 'רשת חינוך עירונית', 'בית ספר בפריפריה'],
  government: ['משרד האוצר', 'משרד החוץ', 'רשות המסים', 'משרד הבריאות', 'הכנסת', 'מינהל התכנון', 'ביטוח לאומי', 'משרד החינוך', 'משרד הכלכלה'],
  security: ['משטרת ישראל', 'שירות בתי הסוהר', 'כבאות והצלה', 'משרד הביטחון'],
  academia: ['האוניברסיטה העברית', 'אוניברסיטת תל אביב', 'הטכניון', 'אוניברסיטת בן-גוריון', 'אוניברסיטת חיפה', 'מכון ויצמן', 'אוניברסיטת בר-אילן'],
};
const CO_CITIES = ['תל אביב', 'ירושלים', 'חיפה', 'באר שבע', 'ראשון לציון', 'נתניה', 'אשדוד', 'פתח תקווה', 'כרמיאל', 'אילת'];

function companyName(S, d, role, sector) {
  if (sector === 'army') return 'צה"ל';
  if (role === 'ind') return S.gender === 'f' ? 'עצמאית' : 'עצמאי';
  if (role === 'own') return pick(['', 'סטודיו ', 'קבוצת ']) + pick(START_A) + (sector === 'start' ? ' ' + pick(START_B) : '');
  if (role === 'acad') return pick(PUB.academia);
  switch (sector) {
    case 'start': return pick(START_A) + ' ' + pick(START_B);
    case 'corp': return pick(CORP);
    case 'small': return pick(SMALL);
    case 'npo': return pick(NPO);
    case 'abroad': return pick([...CORP, ...START_A.map(a => a + ' ' + pick(START_B))]) + ' · ' + pick(CITIES_ABROAD);
    case 'pub': return pick(PUB[d] || ['עיריית ' + pick(CO_CITIES), 'רשות מקומית', 'חברה ממשלתית']);
  }
  return pick(CORP);
}

// מייצר הצעת עבודה מתוך מרחב 50,000 הקריירות לפי מה שהדמות יכולה
export function makeOffer(S, o = {}) {
  let domains = o.domains || Object.keys(DOMAINS);
  domains = domains.filter(d => {
    const D = DOMAINS[d];
    if (o.exclude && o.exclude.includes(d)) return false;
    return D.specs.some(s => eligibleSpec(S, d, s));
  });
  const region = REGIONS[S.region];
  const d = wpick(domains, d => {
    const D = DOMAINS[d];
    let w = 0.6 + skill(S, d) / 6;
    if (D.req && D.req.some(r => hasReq(S, r))) w += 5;
    if (['hitech_dev', 'cyber', 'data', 'product'].includes(d)) w *= region.tech;
    w *= (region.dom && region.dom[d]) || 1;
    if (o.prefer && o.prefer.includes(d)) w *= 4;
    return w;
  });
  if (!d) return null;
  const D = DOMAINS[d];
  const specs = D.specs.filter(s => eligibleSpec(S, d, s)).map(specName);
  const spec = o.spec && specs.includes(o.spec) && rnd() < 0.6 ? o.spec : pick(specs);

  let role = o.role;
  if (!role) {
    if (d === 'academia') role = 'acad';
    else if (skill(S, d) >= 55 && S.network >= 35 && rnd() < 0.3 && D.roles.includes('mgr')) role = 'mgr';
    else role = 'pro';
  }
  if (!D.roles.includes(role)) role = D.roles[0];

  let sectors = D.sectors.filter(s => s !== 'army');
  if (o.sector) sectors = [o.sector];
  else if (!has(S, 'abroad_ok') && skill(S, d) < 50) sectors = sectors.filter(s => s !== 'abroad');
  if (o.notSector) sectors = sectors.filter(s => s !== o.notSector);
  if (!sectors.length) sectors = D.sectors.filter(s => s !== 'army');
  const sector = wpick(sectors, s => (s === 'start' ? region.tech : s === 'pub' ? region.pub : 1));

  const sk = skill(S, d);
  let lvl = role === 'mgr' ? clamp(Math.floor((sk - 50) / 14), 0, 5)
          : role === 'acad' ? (hasQual(S, 'adv:phd') ? 1 : 0)
          : clamp(Math.floor((sk - 8) / 16) + ri(-1, 0), 0, 5);
  if (o.minLvl != null) lvl = Math.max(lvl, o.minLvl);
  if (o.maxLvl != null) lvl = Math.min(lvl, o.maxLvl);
  lvl = clamp(lvl, 0, 5);
  const j = { d, spec, role, lvl, sector, bonus: (0.92 + rnd() * 0.2) * (sector === 'abroad' ? 1 : region.sal), years: 0, like: ri(-8, 14) };
  if (sk >= 40) j.like += 4;
  j.company = companyName(S, d, role, sector);
  j.salary = salaryOf(j);
  return j;
}

export function makeOffers(S, n = 3, o = {}) {
  const out = [], seen = new Set();
  for (let i = 0; i < n * 6 && out.length < n; i++) {
    const j = makeOffer(S, o);
    if (!j) break;
    const key = j.d + j.spec + j.sector + j.role;
    if (seen.has(key)) continue;
    seen.add(key); out.push(j);
  }
  return out;
}

export function moveChat(S, from, to) { if (!S.chats) return; S.chats[to] = S.chats[from] || []; S.chats[from] = []; }
export function setJob(S, j) {
  // עסק משלך: הפיקדון מהצבא משתחרר להקמה
  if (j.role === 'own' && S.deposit) { const dep = useDeposit(S, 'להקמת העסק'); addLog(S, dep.trim()); }
  const prev = S.job ? `${S.job.spec} ב${S.job.company}` : '';
  if (S.job) leaveJob(S, null);
  if (S.track && S.age > 20) feed(S, '💼', 'עבודה חדשה', prev ? `סגרת פרק: ${prev}. מהיום: ${j.spec} ב${j.company}.` : `מהיום: ${j.spec} ב${j.company}.`);
  S.job = { ...j, years: 0, startAge: S.age };
  S.people.boss = (j.role === 'ind' || j.role === 'own') ? null : newPerson(S, 'boss', null, { close: 50, loc: S.region, age: S.age + ri(8, 20) });
  S.people.coworker = (j.role === 'ind' || j.sector === 'army') ? null : newPerson(S, 'coworker', null, { close: 45, loc: S.region, age: S.age + ri(-3, 4) });
  S.job.salary = salaryOf(S.job);
  if (j.d === 'law' && !has(S, 'bar')) tag(S, 'bar_pending');
  if (j.d === 'accounting' && hasQual(S, 'deg:acc') && !has(S, 'cpa')) tag(S, 'cpa_pending');
  addLog(S, `${S.job.spec} · ${S.job.company}`);
  if (!S.jobsHeld.some(x => x.sector !== 'army' && x.company !== 'חברת אבטחה') && j.company !== 'חברת אבטחה') remember(S, '💼', `העבודה הראשונה: ${S.job.spec}, ${S.job.company}`, 'm_firstjob');
  trackPeak(S);
}
export function leaveJob(S, why) {
  if (!S.job) return;
  S.jobsHeld.push({ title: jobTitle(S, S.job), company: S.job.company, d: S.job.d, from: S.job.startAge, to: S.age, sector: S.job.sector });
  if (why) addLog(S, g(S, why));
  S.job = null;
  // מי שעזב עבודה כבר לא מקבל הודעות מהבוס והצוות, והכנסה שקשורה לעבודה נגמרת
  if (S.people.boss) { S.people.oldboss = { ...S.people.boss, role: 'oldboss' }; moveChat(S, 'boss', 'oldboss'); }
  if (S.people.coworker) { S.people.oldcoworker = { ...S.people.coworker, role: 'oldcoworker' }; moveChat(S, 'coworker', 'oldcoworker'); }
  S.people.boss = null; S.people.coworker = null;
  if (S.sideJob) { S.sideIncome = Math.max(0, S.sideIncome - S.sideJob); S.sideJob = 0; }
}
export function promote(S, n = 1) {
  const j = S.job; if (!j) return;
  const from = j.lvl;
  j.lvl = clamp(j.lvl + n, 0, 5);
  // היסטוריית דרגות: קפיצות (דילוג על דרגה) וירידות נשמרות כדי שהסולם יציג אותן
  if (j.lvl !== from) (j.hist ||= []).push({ from, to: j.lvl, role: j.role, age: S.age });
  j.salary = salaryOf(j);
  j.like += 3;
  trackPeak(S);
}
export function trackPeak(S) {
  const j = S.job; if (!j) return;
  if (j.company !== 'חברת אבטחה') S.maxLvl = Math.max(S.maxLvl || 0, j.lvl);
  const score = j.salary;
  if (!S.peak || score > S.peak.salary) S.peak = { title: jobTitle(S, j), company: j.company, salary: j.salary, age: S.age, d: j.d };
}

// ---------- לימודים ----------
export function canStudy(S, q) {
  const Q = QUALS[q];
  if (hasQual(S, q)) return false;
  if (Q.needs && !Q.needs.some(x => hasQual(S, x))) return false;
  return true;
}
export function admitChance(S, q) {
  const Q = QUALS[q];
  if (Q.diff === 0) return 1;
  const need = 30 + Q.diff * 13;
  return clamp(0.5 + (S.apt - need) / 30, 0.05, 0.98);
}
export function startStudy(S, q, evening = false) {
  const Q = QUALS[q];
  S.study = { q, left: Q.years + (evening && Q.years > 1 ? 1 : 0), evening };
  S.studentJob = null;
  addLog(S, `לימודים: ${Q.s || Q.n}${evening ? ' (ערב)' : ''}`);
}

// ---------- זיכרון: כל החלטה נשמרת, ואירועים מאוחרים יכולים לחזור אליה ----------
export function setFact(S, id, c, i, won) {
  const F = (S.facts ||= {}), was = F[id];
  F[id] = { c: c.t, e: c.e || '', i, won: won ?? null, age: S.age, n: (was ? was.n : 0) + 1, kid: S._kid ?? null, prev: was ? { c: was.c, age: was.age, won: was.won } : null };
}
export const fact = (S, id) => (S.facts || {})[id] || null;
// chose(S, 'sib_loan', /לתת/) → האם בחרת באפשרות שמתאימה
export const chose = (S, id, re) => { const f = fact(S, id); return !!f && (!re || re.test(f.c)); };
export const yearsAgo = (S, id) => { const f = fact(S, id); return f ? S.age - f.age : null; };
export const agoText = n => (n == null ? '' : n <= 0 ? 'השנה' : n === 1 ? 'לפני שנה' : n === 2 ? 'לפני שנתיים' : `לפני ${n} שנים`);

// ---------- אירועים ----------
function condOk(S, c) {
  if (!c) return true;
  if (c.fact && !c.fact.every(f => (Array.isArray(f) ? chose(S, f[0], f[1]) : chose(S, f)))) return false;
  if (c.noFact && c.noFact.some(id => fact(S, id))) return false;
  const j = S.job;
  if (c.age && (S.age < c.age[0] || S.age > c.age[1])) return false;
  if (c.employed != null && !!j !== c.employed) return false;
  if (c.studying != null && !!S.study !== c.studying) return false;
  if (c.sector && (!j || !c.sector.includes(j.sector))) return false;
  if (c.notSector && j && c.notSector.includes(j.sector)) return false;
  if (c.role && (!j || !c.role.includes(j.role))) return false;
  if (c.domain && (!j || !c.domain.includes(j.d))) return false;
  if (c.lvl && (!j || j.lvl < c.lvl[0] || j.lvl > c.lvl[1])) return false;
  if (c.jobYears && (!j || j.years < c.jobYears)) return false;
  if (c.tags && !c.tags.every(t => has(S, t))) return false;
  if (c.anyTag && !c.anyTag.some(t => has(S, t))) return false;
  if (c.notTags && c.notTags.some(t => has(S, t))) return false;
  if (c.partner != null && S.partner !== c.partner) return false;
  if (c.married != null && S.married !== c.married) return false;
  if (c.kids && (S.kids < c.kids[0] || S.kids > c.kids[1])) return false;
  if (c.home && !c.home.includes(S.home)) return false;
  if (c.money && (S.money < c.money[0] || S.money > c.money[1])) return false;
  if (c.stress && S.stress < c.stress) return false;
  if (c.happyBelow && S.happiness >= c.happyBelow) return false;
  if (c.skillJob && (!j || skill(S, j.d) < c.skillJob)) return false;
  if (c.who && !c.who.every(r => who(S, r))) return false;
  if (c.no && c.no.some(r => who(S, r))) return false;
  if (c.closeBelow && Object.entries(c.closeBelow).some(([r, v]) => !who(S, r) || who(S, r).close >= v)) return false;
  if (c.closeAbove && Object.entries(c.closeAbove).some(([r, v]) => !who(S, r) || who(S, r).close <= v)) return false;
  if (c.kidAge && !(S.children || []).some(k => kidAge(S, k) >= c.kidAge[0] && kidAge(S, k) <= c.kidAge[1])) return false;
  if (c.region && !c.region.includes(S.region)) return false;
  if (c.cluster && (!j || !c.cluster.includes(clusterOf(j)))) return false;
  if (c.rep && S.reputation < c.rep) return false;
  if (c.netMin && netWorth(S) < c.netMin) return false;
  if (c.test && !c.test(S)) return false;
  return true;
}

export function storyById(id) { return STORY.find(e => e.id === id); }

const fresh = (S, e) => !(e.once && S.seen[e.id] != null) && (S.seen[e.id] == null || S.age - S.seen[e.id] >= (e.cool || 4));
const V_ = (S, v, ...a) => (typeof v === 'function' ? v(S, ...a) : v);
const W_ = (S, e) => (typeof e.w === 'function' ? e.w(S) : e.w ?? 1);
const CHAT_ROLES = ['mom', 'dad', 'sib', 'friend', 'partner', 'coworker', 'boss', 'ex', 'kid', 'oldcoworker', 'crush', 'homie', 'buddy2'];

// ---------- תכנון השבוע ורמת חיים ----------
export const PLAN_KEYS = ['work', 'love', 'friends', 'health', 'me'];
export const DEFAULT_PLAN = { work: 40, love: 20, friends: 15, health: 10, me: 15, life: 1 };
export const LIFESTYLE = [
  { n: 'חסכוני', mult: 0.8, creep: 0.2, happy: -4 },
  { n: 'רגיל', mult: 1, creep: 0.38, happy: 0 },
  { n: 'נוח', mult: 1.3, creep: 0.5, happy: 3 },
  { n: 'מפנק', mult: 1.7, creep: 0.62, happy: 5 },
];
export function setPlan(S, plan) {
  S.plan = { ...DEFAULT_PLAN, ...plan };
  S.planAge = S.age;
  S.inbox = (S.inbox || []).filter(i => i.kind !== 'plan');
}
const planDue = S => S.track && (S.planAge == null || S.age - S.planAge >= 4 || S.planDirty);

// ---------- כסף: מסגרת אשראי ----------
export function creditLimit(S) {
  const sal = S.job ? netOf(S.job.salary) : 0;
  return Math.min(300000, 15000 + sal * 3 + (S.property ? 100000 : 0));
}
export const canAfford = (S, cost) => S.money - cost >= -creditLimit(S);

// ---------- בנק: העברות, חיסכון והלוואה (פעולות מאפליקציית הבנק) ----------
// חיסכון: 4% בשנה (העו"ש נותן 2.5%). הלוואה: 7.5% בשנה, החזר שנתי קבוע, יורד בסוף כל שנה
export const SAVE_RATE = 0.04, LOAN_RATE = 0.075;
const annuity = (P, n) => (n <= 0 ? P : Math.ceil(P * LOAN_RATE / (1 - Math.pow(1 + LOAN_RATE, -n))));
export function bankTx(S, ic, n, s, v) { (S.bankTx ||= []).push({ a: S.age, ic, n: g(S, n), s: g(S, s || ''), v: Math.round(v) }); if (S.bankTx.length > 40) S.bankTx = S.bankTx.slice(-40); }
export const loanLeft = S => (S.loan && S.loan.left > 0 ? S.loan.left : 0);
// כמה עוד אפשר ללוות: לפי ההכנסה, פחות מה שכבר חייבים. במינוס עמוק או אחרי החזרים שלא שולמו, אין הלוואה
export function loanRoom(S) {
  const inc = S.job ? netOf(S.job.salary) : S.study ? 2500 : 2000;
  const cap = Math.min(150000, Math.round((8000 + inc * 5) / 1000) * 1000);
  if (S.money < -creditLimit(S) * 0.6 || (S.loan && S.loan.missed >= 2)) return 0;
  return Math.max(0, cap - loanLeft(S) - (S.loanYears > 0 ? S.loanPerYear * S.loanYears : 0));
}
export const loanQuote = (amount, years) => { const pay = annuity(amount, years); return { pay, total: pay * years, interest: pay * years - amount }; };
export function takeLoan(S, amount, years) {
  amount = Math.round(amount); years = Math.max(1, Math.min(5, years | 0));
  if (!(amount >= 1000) || amount > loanRoom(S)) return null;
  const L = S.loan && S.loan.left > 0 ? S.loan : { left: 0, years: 0, pay: 0, missed: 0, took: 0 };
  L.left += amount; L.years = Math.max(L.years, years); L.pay = annuity(L.left, L.years); L.took = (L.took || 0) + amount;
  S.loan = L; S.money += amount;
  bankTx(S, 'landmark', 'הלוואה מהבנק', `${years === 1 ? 'לשנה' : `ל-${years} שנים`} · ${Math.round(LOAN_RATE * 1000) / 10}% בשנה`, amount);
  S.stress = clamp(S.stress + (amount >= 50000 ? 3 : 1));
  return L;
}
export function repayLoan(S, amount) {
  const left = loanLeft(S); amount = Math.min(Math.round(amount), left);
  if (!(amount > 0) || S.money < amount) return null;
  S.money -= amount; S.loan.left -= amount;
  if (S.loan.left <= 0) { S.loan = null; S.stress = clamp(S.stress - 3); bankTx(S, 'landmark', 'סגירת ההלוואה', 'פירעון מוקדם', -amount); feed(S, '🏦', 'סגרת את ההלוואה', 'בלי חובות לבנק. הראש קל יותר.'); return { closed: true }; }
  S.loan.pay = annuity(S.loan.left, S.loan.years);
  bankTx(S, 'landmark', 'החזר מוקדם להלוואה', `נשאר ${kshekel(S.loan.left)}`, -amount);
  return { closed: false };
}
export function saveIn(S, amount) {
  amount = Math.round(amount);
  if (!(amount > 0) || S.money - amount < 0) return false;
  S.money -= amount; S.savings = (S.savings || 0) + amount;
  bankTx(S, 'piggy-bank', 'הפקדה לחיסכון', `${SAVE_RATE * 100}% בשנה`, -amount);
  return true;
}
export function saveOut(S, amount) {
  amount = Math.min(Math.round(amount), Math.round(S.savings || 0));
  if (!(amount > 0)) return false;
  S.savings -= amount; S.money += amount; if (S.savings < 1) S.savings = 0;
  bankTx(S, 'piggy-bank', 'משיכה מהחיסכון', 'לעו״ש', amount);
  return true;
}
// העברה לאדם קרוב: עוזר לקשר, אבל רק ההעברה הראשונה לכל אחד בשנה באמת מורגשת
export const TRANSFER_ROLES = ['mom', 'dad', 'sib', 'partner', 'friend', 'homie', 'buddy', 'kidfriend', 'oldfriend'];
export const transfersLeft = S => Math.max(0, 4 - ((S.acts && S.acts.tx) || []).length);
export function transfer(S, key, amount) {
  amount = Math.round(amount);
  const kid = key.startsWith('kid') && !key.startsWith('kidf') ? (S.children || [])[+key.slice(3)] : null;
  const p = kid || who(S, key);
  if (!p || !(amount > 0) || !transfersLeft(S) || !canAfford(S, amount)) return null;
  const txs = (S.acts.tx ||= []), first = !txs.includes(key);
  const gain = first ? (amount >= 2500 ? 6 : amount >= 1000 ? 4 : amount >= 500 ? 3 : 2) : 1;
  S.money -= amount; txs.push(key);
  p.close = clamp(p.close + gain); S.happiness = clamp(S.happiness + 1);
  bankTx(S, 'hand-heart', `העברה ל${p.name}`, 'העברה בין חשבונות', -amount);
  return { p, gain, amount };
}
// סוף שנה: ריבית על החיסכון והחזר ההלוואה. אין כסף להחזר? ההחזר לא יורד, הריבית מצטברת, וזה פוגע
function bankYear(S) {
  if (S.savings > 0) { const i = Math.round(S.savings * SAVE_RATE); S.savings += i; if (i) bankTx(S, 'piggy-bank', 'ריבית על החיסכון', `${SAVE_RATE * 100}% לשנה`, i); }
  const L = S.loan;
  if (!L || !(L.left > 0)) { if (L) S.loan = null; return; }
  const due = Math.min(L.pay, Math.ceil(L.left * (1 + LOAN_RATE)));
  if (canAfford(S, due)) {
    S.money -= due; L.left = Math.max(0, Math.round(L.left * (1 + LOAN_RATE) - due)); L.years = Math.max(0, L.years - 1);
    bankTx(S, 'landmark', 'החזר הלוואה שנתי', L.left > 0 ? `נשאר ${kshekel(L.left)}` : 'התשלום האחרון', -due);
    if (L.left <= 0 || L.years <= 0 && L.left < 50) { S.loan = null; feed(S, '🏦', 'ההלוואה נסגרה', 'התשלום האחרון ירד. נקי.'); }
    else if (L.years <= 0) { L.years = 1; L.pay = annuity(L.left, 1); }
  } else {
    L.left = Math.round(L.left * (1 + LOAN_RATE) + L.left * 0.03); L.missed = (L.missed || 0) + 1; L.years = Math.max(1, L.years); L.pay = annuity(L.left, L.years);
    S.stress = clamp(S.stress + 8); S.reputation = clamp(S.reputation - 4); S.happiness = clamp(S.happiness - 3);
    bankTx(S, 'landmark', 'החזר הלוואה לא שולם', 'ריבית פיגורים של 3%', 0);
    feed(S, '🏦', 'החזר ההלוואה לא ירד', `לא היה מספיק כסף בחשבון. הבנק הוסיף ריבית פיגורים, ורותם כבר התקשרה פעמיים. נשאר לשלם ${kshekel(L.left)}.`);
  }
}

// ---------- סוג האירוע: שיחה / החלטה / רגע שקורה מעצמו ----------
function initData(S, e) {
  const data = e.init ? e.init(S) : {};
  if (e.if && e.if.kidAge && data.kid == null) {
    const idx = S.children.map((k, i) => [k, i]).filter(([k]) => kidAge(S, k) >= e.if.kidAge[0] && kidAge(S, k) <= e.if.kidAge[1]).map(([, i]) => i);
    data.kid = pick(idx);
  }
  return data;
}
export function kindOf(S, e, data) {
  S._kid = data.kid;
  if (e.fork) return 'fork';
  if (e.via === 'call') return 'call';
  if (e.via === 'insta') return 'insta';
  const wr = e.who ? V_(S, e.who, data) : null;
  if (e.group && e.msg) return 'chat';
  const w = wr ? who(S, wr) : null;
  if (w && CHAT_ROLES.includes(wr) && e.msg) return 'chat';
  return e.m && !e.forced ? 'auto' : 'fork';
}
// מה קרה לאנשים בחיים שלך: נשמר על האדם, וחדשות ואירועים בודקים את זה
const LIFE_FX = {
  fr_wed_news: S => set(S, 'friend', { engaged: true }), fr_wedding: S => set(S, 'friend', { married: true, engaged: false }), friend_wedding: S => set(S, 'friend', { married: true }),
  fr_crisis: S => set(S, 'friend', { married: false, divorced: true }), fr_abroad: S => set(S, 'friend', { abroad: true, wasAbroad: true }), fr_back: S => set(S, 'friend', { abroad: false }),
  sib_wedding: S => set(S, 'sib', { married: true, engaged: false }), sib_baby: S => set(S, 'sib', { kids: 1 }), sm_ask: S => set(S, 'sib', { crashing: true, married: false, divorced: !!(S.people.sib || {}).married }),
  sm_stay: S => set(S, 'sib', { crashing: false }), dad_forget: S => set(S, 'dad', { dementia: true }),
};
function set(S, r, o) { const p = S.people[r]; if (p) Object.assign(p, o); }
// סצנה שנפתחת מתוך אפליקציה (למשל דייט מ-Match): נכנסת לתיבה ומחזירה את המקום שלה
export function pushStory(S, id) { const e = storyById(id); if (!e) return -1; pushItem(S, e); return S.inbox.map(it => it.id).lastIndexOf(id); }
function pushItem(S, e) {
  if (LIFE_FX[e.id]) LIFE_FX[e.id](S);
  const data = initData(S, e);
  const kind = kindOf(S, e, data);
  S.seen[e.id] = S.age;
  (S.seenN ||= {})[e.id] = (S.seenN[e.id] || 0) + 1;
  if (kind === 'auto') { autoResolve(S, e, data); return; }
  S.inbox.push({ id: e.id, data, kind });
}
function drainQueue(S) {
  while (S.queue.length) {
    const id = S.queue.shift();
    const e = storyById(id);
    if (e && condOk(S, e.if)) pushItem(S, e);
    else if (e && e.forced && (S.retry ||= {})[id] !== S.age && ((S.retry[id + '_n'] = (S.retry[id + '_n'] || 0) + 1) <= 6)) { S.retry[id] = S.age; (S.later ||= []).push(id); }
  }
}
const pool = (S, f) => STORY.filter(e => !e.forced && condOk(S, e.if) && fresh(S, e) && underCap(S, e) && f(e));

// ---------- חוטי עלילה: החיים הם כמה סיפורים שמתקדמים במקביל ----------
const TH_IDS = {
  love: 'dating blind_date meet_work meet_uni meet_wedding meet_dog meet_trip meet_run meet_singles meet_ex first_fight meet_parents move_in proposal wedding money_fight partner_care partner_abroad baby_talk solo_parent baby_born couple_crisis couples couples_split fight_work fight_inlaws office_flirt affair_caught partner_suspicion partner_cheated divorce_kids realization coming_out mom_accepts',
  home: 'leave_home roommate buy_home rent_hike move_region2 kibbutz neighbor return_home debt bankruptcy flip zimmer recession recovery friend_startup angel_result investor',
  family: 'parent_ill parent_loss mom_alone inheritance inherit_fight mom_loss sib_loan sib_wedding sib_baby anniversary parents_help fight_dad sleepless kid_sick first_day teacher teen bar_mitzvah kid_army kid_trip kid_home kid_wedding grandkid kid_dropout shabbat seder family_group mom_calls',
  self: 'quiet_year start_hobby hobby_peak health_check health_crisis depression depression_check friend_trip friend_night friend_crypto friend_wedding friend_down friend_drift fight_friend new_friend reunion memorial unit_trip unit_reunion vacation nature lottery burglary cancer cancer_result heart insta_10k insta_100k insta_1m bday30 bday40 bday60 dog car alarm tlv_night',
};
export const THREADS = {
  career: { e: '💼', n: 'קריירה' }, love: { e: '❤️', n: 'אהבה' }, home: { e: '🏠', n: 'בית וכסף' }, family: { e: '👨‍👩‍👧', n: 'משפחה' }, self: { e: '🌱', n: 'אני' },
};
const TH_OF = {};
for (const [t, ids] of Object.entries(TH_IDS)) for (const id of ids.split(' ')) TH_OF[id] = t;
for (const e of STORY) if (e.thread) TH_OF[e.id] = e.thread;
export const threadOf = id => TH_OF[id] || 'career';
// כמה פעמים אירוע יכול לקרות בחיים אחד
const maxTimes = e => e.max ?? (e.forced ? 99 : e.once ? 1 : e.m && !e.fork ? 3 : 2);
const underCap = (S, e) => ((S.seenN || {})[e.id] || 0) < maxTimes(e);
// מה הסיפור "מחכה" לו השנה: החוט שהכי מזמן לא התקדם, עם עדיפות למה שבוער
function threadOrder(S) {
  const T = S.threads || {}, last = t => (T[t] ? T[t].age : -99);
  const urgent = t => (t === 'career' && !S.job && !S.study ? 30 : 0) + (t === 'love' && !S.partner && S.age >= 23 && S.age <= 40 ? 6 : 0) + (t === 'love' && S.partner && !S.married ? 4 : 0) + (t === 'home' && S.home === 'parents' && S.age >= 22 ? 5 : 0) + (t === 'family' && S.kids ? 3 : 0);
  return Object.keys(THREADS).sort((a, b) => (S.age - last(b) + urgent(b) + rnd()) - (S.age - last(a) + urgent(a) + rnd()));
}
// מה מחכה בשנה הבאה: השלבים הבאים בסיפורים שכבר התחילו
export function upcoming(S) {
  S.age += 1;
  const out = [];
  try {
    for (const e of STORY) {
      if (!e.thread || S.seen[e.id] != null || /_(hello|news|biz|retire)$/.test(e.id)) continue;
      if (!condOk(S, e.if)) continue;
      let t = '';
      try { t = g(S, V_(S, e.title, {}) || ''); } catch (er) { t = ''; }
      if (t && !/@|\[/.test(t)) out.push({ e: e.e, t, th: e.thread, img: typeof e.img === 'string' ? e.img : null });
    }
  } finally { S.age -= 1; }
  // רמזים מהחיים עצמם: הצעד הבא בזוגיות, בעבודה, בבית ובמשפחה
  const P = S.people.partner, f = S.gender === 'f';
  if (P && !S.married) out.push({ e: '💍', t: P.livesWith ? `הצעד הבא עם ${P.name}` : `לעבור לגור עם ${P.name}?`, th: 'love', img: 'm_wedding' });
  else if (!P && S.age < 45) out.push({ e: '💘', t: 'אולי מישהו חדש', th: 'love', img: 'm_date' });
  if (S.married && !S.kids && S.age < 42) out.push({ e: '👶', t: 'השיחה על ילדים', th: 'love', img: 'm_baby' });
  if (S.job) out.push({ e: '💼', t: S.job.years >= 2 ? `קידום ב${S.job.company}?` : `שנה ${S.job.years + 2} ב${S.job.company}`, th: 'career', img: null });
  else if (S.study) out.push({ e: '🎓', t: S.study.left <= 1 ? 'שנת הסיום של התואר' : 'עוד שנה של לימודים', th: 'career', img: 'm_grad' });
  else out.push({ e: '🔎', t: f ? 'למצוא את העבודה הבאה שלך' : 'למצוא את העבודה הבאה שלך', th: 'career', img: null });
  if (S.home === 'parents' && S.age >= 22) out.push({ e: '🔑', t: 'לצאת מהבית של ההורים?', th: 'home', img: 'm_apartment' });
  return out.slice(0, 3);
}
export const threadCands = (S, t) => pool(S, e => threadOf(e.id) === t && !(e.m && !e.fork && !e.msg) && !e.via).map(e => e.id);
function threadPick(S, skip) {
  // שלב הבא בסיפור אישי שהגיע זמנו: קודם לכל דבר
  const arc = wpick(pool(S, e => e.thread && TH_OF[e.id] && (!skip || !skip.has(e.thread)) && !S.inbox.some(i => i.id === e.id) && kindOf(S, e, initData(S, e)) !== 'chat' && (S.seen[e.id] == null)), e => (e.id.match(/_(hello|news|biz|retire)$/) ? 1 : 4) * W_(S, e));
  if (arc && (S.age - ((S.threads || {})[arc.thread] || { age: -99 }).age >= 1 || rnd() < 0.5)) return { e: arc, t: arc.thread };
  for (const t of threadOrder(S)) {
    if (skip && skip.has(t)) continue;
    const c = pool(S, e => threadOf(e.id) === t && !(e.m && !e.fork && !e.msg) && !e.via && !S.inbox.some(i => i.id === e.id) && kindOf(S, e, initData(S, e)) !== 'chat');
    const e = wpick(c, e => W_(S, e));
    if (e) return { e, t };
  }
  return null;
}

// תחילת שנה: מה יחכה בטלפון
// הפתעה גדולה בערך פעם בשלוש שנים
function surprise(S, q) {
  const C = (S.clock ||= {});
  if (S.age < 22 || (C.sp != null && S.age - C.sp < 3) || rnd() > 0.3) return;
  const R = (S.arcRoll ||= {});
  const c = STORY.filter(e => e.sp && S.seen[e.id] == null && (R[e.id] ??= rnd() < 0.45) && condOk(S, e.if));
  if (c.length) { C.sp = S.age; q(pick(c).id); }
}
// שעון החיים: הזוגיות מתקדמת בקצב ישראלי (גרים ביחד, חתונה, ילדים), אבל כל שלב הוא בחירה
function lifeClock(S) {
  const P = S.people.partner, f = S.gender === 'f', C = (S.clock ||= {});
  const ready = (k, gap = 2) => C[k] == null || S.age - C[k] >= gap;
  const q = id => { if (storyById(id) && !S.queue.includes(id) && !(S.inbox || []).some(i => i.id === id)) S.queue.push(id); };
  if (!P) {
    surprise(S, q);
    if (S.age >= 22 && S.age <= 45 && ready('date', 1) && rnd() < (S.age <= 32 ? 0.8 : 0.5)) { C.date = S.age; q(pick(['dating', 'blind_date', 'meet_work', 'meet_singles', 'meet_run', 'meet_wedding'].filter(id => { const e = storyById(id); return e && condOk(S, e.if); })) || 'dating'); }
    return;
  }
  surprise(S, q);
  const since = S.age - (P.since ?? S.age);
  if (!P.livesWith && !S.married && since >= 1 && S.age >= (f ? 22 : 23) && ready('movein')) { C.movein = S.age; q('move_in'); }
  else if (P.livesWith && !S.married && !P.engaged && since >= 2 && S.age >= (f ? 24 : 27) && ready('prop')) { C.prop = S.age; q(f && P.g === 'm' ? 'proposed_to' : rnd() < 0.3 ? 'proposed_to' : 'proposal'); }
  else if (S.married && S.kids === 0 && S.age < 43 && S.age - (C.wed ?? S.age) >= 1 && ready('baby')) { C.baby = S.age; q('baby_talk'); }
  else if (S.married && S.kids > 0 && S.kids < 3 && S.age < 42 && ready('baby', 3) && rnd() < 0.6) { C.baby = S.age; q('baby_talk'); }
}
// התראות בטלפון: אינסטגרם, חדשות, Match, לוטו. מופיעות בבית וכפוש
export function notify(S, n) {
  (S.notifs ||= []).push({ id: (n.app || 'n') + '_' + S.age + '_' + S.notifs.length, age: S.age, read: false, ...n });
  if (S.notifs.length > 40) S.notifs = S.notifs.slice(-40);
}
const NEWS_FEED = [
  'בנק ישראל הותיר את הריבית ללא שינוי', 'מחירי הדירות עלו ב-6% בשנה האחרונה', 'גל חום: עד 40 מעלות בסוף השבוע',
  'הקו הסגול של הרכבת הקלה נפתח לנוסעים', 'מחקר: צעירים בישראל עוזבים את בית ההורים מאוחר יותר', 'השקל התחזק מול הדולר',
  'חברת סייבר ישראלית נמכרה ב-2 מיליארד דולר', 'שביתה בנתב״ג: עיכובים בטיסות', 'הגשם הראשון של העונה: פקקים בכל הארץ',
  'שכר המינימום יעלה בחודש הבא', 'מחסור בעובדים בהייטק ובבנייה', 'הנבחרת העפילה לטורניר הגדול', 'ירידות חדות בבורסה בתל אביב',
  'פסטיבל האוכל חוזר לנמל', 'מחיר הדלק יעלה הלילה ב-20 אגורות', 'דוח: יותר ישראלים עובדים מהבית',
];
export function startYear(S) {
  if (S.deposit && S.releaseAge != null && S.age - S.releaseAge >= 5) { const n = S.deposit; S.money += n; S.deposit = 0; addLog(S, `הפיקדון מהצבא שוחרר: ${kshekel(n)}`); }
  S.inbox = [];
  S.feed = [];
  S.beats = [];
  S.pings = [];
  S.yearStart = yearSnap(S);
  S.screen = null;
  if (S.later && S.later.length) { S.queue.push(...S.later); S.later = []; }
  if (S.affair && S.affair.age < S.age && S.people.partner) affairMsgs(S);
  drainQueue(S);
  if (!S.track) return;
  // הטלפון לא שותק: כותרת חדשות, ובקשת עקיבה באינסטגרם
  notify(S, { app: 'news', t: 'חדשות', x: pick(NEWS_FEED) });
  if (rnd() < 0.7) { const p = newPerson(S, 'igreq', null, {}); notify(S, { app: 'insta', t: 'Pixgram', x: `${p.name} ${p.g === 'f' ? 'שלחה' : 'שלח'} לך בקשת עקיבה`, req: { name: p.name, g: p.g } }); }
  sagaSync(S);
  lifeClock(S);
  drainQueue(S);
  const hasFork = S.inbox.some(i => i.kind === 'fork');
  if (!S.job && !S.study && !S.inbox.some(i => ['unemployed', 'crossroads', 'choose_study', 'graduated', 'end_temp'].includes(i.id))) pushItem(S, storyById('unemployed'));
  else if (!hasFork) {
    const r = threadPick(S);
    if (r) pushItem(S, r.e);
  }
  // שיחות עם אנשים
  for (const p of [0.75, 0.25]) {
    if (rnd() > p) continue;
    const e = wpick(pool(S, e => e.m && e.msg && !S.inbox.some(i => i.id === e.id) && kindOf(S, e, initData(S, e)) === 'chat'), e => W_(S, e));
    if (e) pushItem(S, e);
  }
  // רגעים קטנים שקורים מעצמם לפי סדרי העדיפויות
  for (const p of [[0.9, 0.7, 0.4, 0.4], [0.9, 0.7, 0.4], [0.8, 0.4]][paceOf(S)] || [0.9, 0.7, 0.4]) {
    if (rnd() > p) continue;
    const e = wpick(pool(S, e => e.m && !e.fork && !e.msg), e => W_(S, e));
    if (e) pushItem(S, e);
  }
  // מטרה: למצוא זוגיות
  if ((S.goals || []).includes('love') && !S.partner && rnd() < 0.8) { const e = wpick(pool(S, e => /^meet_|^dating$|^blind_date$/.test(e.id)), e => W_(S, e)); if (e) pushItem(S, e); }
  // לפעמים שנה עמוסה: פרק שני בקו הראשי
  if (S.inbox.filter(isMain).length <= 1 && rnd() < 0.85) { const used = new Set(S.inbox.map(i => threadOf(i.id))); const r = threadPick(S, used); if (r) pushItem(S, r.e); }
  if (paceOf(S) < 2 && S.inbox.filter(isMain).length <= 2 && rnd() < 0.45) { const used = new Set(S.inbox.map(i => threadOf(i.id))); const r = threadPick(S, used); if (r) pushItem(S, r.e); }
  // שנה מלאה: 3-4 דברים משמעותיים, מחוטים שונים של החיים
  const want = 3 + (rnd() < 0.5 ? 1 : 0) + ([1, 0, -1][paceOf(S)] || 0);
  for (let t = 0; t < 8 && S.inbox.filter(isMain).length < want; t++) {
    const used = new Set(S.inbox.map(i => threadOf(i.id)));
    let r = threadPick(S, used);
    if (!r) r = threadPick(S);
    if (!r) { const e = wpick(pool(S, e => !e.m && !e.msg && !e.via && !S.inbox.some(i => i.id === e.id) && kindOf(S, e, initData(S, e)) === 'fork'), e => W_(S, e)); if (e) r = { e }; }
    if (r && !S.inbox.some(i => i.id === r.e.id)) pushItem(S, r.e); else break;
  }
  // לכל שנה יש לפחות פרק אחד בקו הראשי
  if (!S.inbox.some(isMain)) { const r = threadPick(S); if (r) pushItem(S, r.e); }
  if (!S.inbox.some(isMain)) pushItem(S, storyById('quiet_year'));
  S.yearTotal = S.inbox.filter(isMain).length;
  // הודעות קטנות מחברים ומשפחה: כמה בשנה, ושתיים כבר בהתחלה כדי שהווטסאפ בבית יהיה חי
  S.pingQ = makePings(S, 3 + Math.floor(rnd() * 3));
  releasePing(S); releasePing(S);
  if (S.age >= END_AGE) endGame(S, 'retire');
}

// פותח אירוע מתוך אפליקציה (למשל "לעבור לחו"ל" מאפליקציית הטיסות)
export function openEvent(S, id) {
  const e = storyById(id);
  if (!e || !condOk(S, e.if) || S.seen[id] != null) return -1;
  const at = S.inbox.findIndex(i => i.id === id); if (at >= 0) return at;
  pushItem(S, e); return S.inbox.findIndex(i => i.id === id);
}
// Match: פותח את אפליקציית ההיכרויות פעם בשנה, מתי שרוצים
export function openDating(S) {
  const e = storyById('dating');
  if (!e || S.people.partner || !condOk(S, e.if)) return -1;
  S.acts.match = true;
  const at = S.inbox.findIndex(i => i.id === 'dating');
  if (at >= 0) return at;
  pushItem(S, e);
  return S.inbox.findIndex(i => i.id === 'dating');
}
export function openItem(S, idx) {
  const it = S.inbox[idx];
  if (!it) return;
  // סצנה שהשחקן יצא ממנה באמצע: חוזרים בדיוק לאותה נקודה
  if (S.paused && S.paused.itemId === it.id) { S.screen = { ...S.paused, item: idx }; delete S.screen.itemId; S.paused = null; return; }
  if (it.kind === 'plan') { S.screen = { kind: 'plan', item: idx }; return; }
  S.screen = { kind: 'story', id: it.id, data: it.data, item: idx };
}
// הקו הראשי של השנה: החלטות ושיחות טלפון. וואטסאפ ואינסטגרם הם הפוגות.
export const isMain = it => {
  if (it.kind === 'insta') return false;
  if (it.kind === 'chat') { const e = storyById(it.id); return !!(e && (e.forced || e.tone === 'crisis')); }
  return true;
};
// מודולים שצריכים לפעול כשפרק נסגר (למשל הפרק הראשון שממשיך אחרי בחירה מאוחרת)
export function onClose(f) { (onClose.h ||= []).push(f); }
function closeItem(S) {
  const idx = S.screen && S.screen.item;
  const it = idx != null ? S.inbox[idx] : null;
  if (it && S.screen && ['outcome', 'story'].includes(S.screen.kind)) addBeat(S, it, S.screen);
  if (idx != null) S.inbox.splice(idx, 1);
  S.screen = null;
  (onClose.h || []).forEach(f => f(S));
  drainQueue(S);
  pruneInbox(S);
  if (it && isMain(it)) releasePing(S);
  // השנה נגמרת כשפרקי הקו הראשי שלה נגמרים
  if (S.track && !S.inbox.some(isMain) && !S.ended) endTurn(S);
}
// יומן הפרקים של השנה: מה קרה, מה בחרת, מה יצא
function addBeat(S, it, sc) {
  const e = storyById(it.id);
  if (!e) return;
  S._kid = it.data.kid;
  let text = sc.text || '';
  if (sc.job && S.job) text = g(S, `{התחלת|התחלת} לעבוד: ${jobTitle(S, S.job)} ב${S.job.company}.`);
  const img = S._evImg || (typeof e.img === 'string' ? e.img : null);
  const b = { id: it.id, kind: it.kind, e: e.e || '✨', res: sc.e || '', title: g(S, V_(S, e.title, it.data) || ''), chose: S._chose || '', text, main: isMain(it), age: S.age, img, d: sc.before ? diffOf(sc.before, snapshot(S)) : null };
  (S.beats ||= []).push(b);
  if (b.main) S.lastBeat = b;
  const t = threadOf(it.id);
  if (!e.m || e.fork) {
    const T = ((S.threads ||= {})[t] ||= { n: 0 });
    b.thread = t; b.tn = T.n + 1; b.prevInThread = T.last || null;
    T.n += 1; T.age = S.age; T.last = { title: b.title, text: b.text, chose: b.chose, age: S.age, e: b.e };
  }
  S._chose = '';
}
export const yearProgress = S => {
  const left = (S.inbox || []).filter(isMain).length, done = (S.beats || []).filter(b => b.main).length;
  return { done, total: Math.max(S.yearTotal || 0, done + left) };
};

// ---------- הודעות קטנות בין הפרקים ----------
function pingKey(S, p) {
  if (p.who === 'grp_unit') return ['buddy2', 'buddy3', 'friend'].some(r => S.people[r] && S.people[r].alive !== false) ? 'grp_unit' : null;
  if (p.who === 'grp_family') return S.people.mom && S.people.mom.alive !== false ? 'grp_family' : null;
  if (p.who === 'kid') {
    const ok = (S.children || []).map((k, i) => [k, i]).filter(([k]) => kidAge(S, k) >= p.kidAge[0] && kidAge(S, k) <= p.kidAge[1]);
    return ok.length ? 'kid' + pick(ok)[1] : null;
  }
  const w = S.people[p.who];
  return w && w.alive !== false ? p.who : null;
}
const isCold = (S, r) => { const p = S.people && S.people[r]; return !!p && ((p.blocked != null && S.age - p.blocked < 4) || (p.rejects != null && !p.reconciled)); };
function makePings(S, n) {
  const seen = S.pingSeen ||= {};
  const busy = new Set((S.inbox || []).map(it => { const e = storyById(it.id); S._kid = it.data.kid; return e && e.group ? 'grp_' + e.group : e ? V_(S, e.who, it.data) : null; }));
  const cands = PINGS.filter(p => (seen[p.id] == null || S.age - seen[p.id] >= 6) && (!p.if || p.if(S))).map(p => ({ p, key: pingKey(S, p) })).filter(x => x.key && !busy.has(x.key) && !isCold(S, x.key));
  const out = [], used = new Set();
  while (out.length < n && cands.length) {
    const i = Math.floor(rnd() * cands.length), { p, key } = cands.splice(i, 1)[0];
    if (used.has(key)) continue;
    used.add(key); seen[p.id] = S.age;
    out.push({ id: p.id, key, t: typeof p.t === 'function' ? p.t(S) : p.t, r: p.r });
  }
  return out;
}
function releasePing(S) {
  const p = (S.pingQ || []).shift();
  if (!p) return;
  if (p.key.startsWith('kid')) S._kid = +p.key.slice(3);
  const x = g(S, typeof p.t === 'function' ? p.t(S) : p.t), r = p.r.map(t => g(S, t));
  (S.chats[p.key] ||= []).push({ f: 't', x, a: S.age });
  (S.pings ||= []).push({ key: p.key, x, r, kid: S._kid });
}
// משלים הודעות קטנות כשהבית שקט מדי (פעם אחת לכל גיל)
export function topUpPings(S, n) {
  const add = makePings(S, n);
  S.pingQ = [...add, ...(S.pingQ || [])];
  for (let k = 0; k < add.length; k++) releasePing(S);
}
export function answerPing(S, i, ri) {
  const p = (S.pings || [])[i];
  if (!p) return;
  (S.chats[p.key] ||= []).push({ f: 'm', x: p.r[ri] || '❤️', a: S.age });
  const person = p.key.startsWith('kid') ? S.children[+p.key.slice(3)] : S.people[p.key];
  if (person && person.close != null) person.close = clamp(person.close + 2);
  S.pings.splice(i, 1);
}

// ---------- מטרות לשנה הבאה ----------
export const GOALS = [
  { id: 'promo', e: '📈', t: 'קידום בעבודה', if: S => !!S.job, plan: { work: 10 }, ok: (S, ys) => S.job && (S.job.salary > ys.salary * 1.04 || (ys.job && ys.job !== jobTitle(S, S.job) + ' · ' + S.job.company)) },
  { id: 'save', e: '💰', t: 'לחסוך ₪50K', life: 0, ok: (S, ys) => S.money - ys.cash >= 50000 },
  { id: 'family', e: '❤️', t: 'להתקרב למשפחה', plan: { love: 10 }, ok: (S, ys) => avgDelta(S, ys, ['mom', 'dad', 'sib', 'partner', 'kid0', 'kid1', 'kid2']) >= 3 },
  { id: 'friends', e: '🍻', t: 'יותר זמן עם חברים', plan: { friends: 10 }, ok: (S, ys) => avgDelta(S, ys, ['friend', 'buddy2', 'buddy3']) >= 3 },
  { id: 'fit', e: '🏃', t: 'כושר ובריאות', plan: { health: 10 }, ok: (S, ys) => S.health - ys.health >= 2 || S.health >= 95 },
  { id: 'love', e: '💘', t: 'למצוא זוגיות', if: S => !S.partner, ok: S => !!S.partner },
  { id: 'travel', e: '✈️', t: 'לטוס לחו"ל', ok: S => !!(S.acts && S.acts.trip) },
  { id: 'insta', e: '📸', t: 'לגדול באינסטגרם', plan: { me: 5 }, ok: (S, ys) => S.followers >= (ys.followers || 0) * 1.2 },
  { id: 'study', e: '🎓', t: 'להתחיל ללמוד', if: S => !S.study, ok: S => !!S.study },
  { id: 'calm', e: '🧘', t: 'פחות לחץ', plan: { me: 10, work: -10 }, ok: (S, ys) => ys.stress - S.stress >= 5 || S.stress < 25 },
];
function avgDelta(S, ys, keys) {
  const now = snapshot(S); let n = 0, t = 0;
  for (const k of keys) if (now.ppl[k] && ys.ppl[k]) { t += now.ppl[k].close - ys.ppl[k].close; n++; }
  return n ? t / n : 0;
}
export function setGoals(S, ids) { S.goals = (ids || []).slice(0, 2); }
// פריטים שהאנשים שלהם כבר לא בחיים שלך (פרידה, פיטורים) נעלמים מהתיבה
export function pruneInbox(S) {
  S.inbox = (S.inbox || []).filter(it => {
    if (it.kind === 'plan') return true;
    const e = storyById(it.id);
    if (!e) return false;
    if (e.stale && e.stale(S, it.data)) return false;
    if (e.who) { S._kid = it.data.kid; const wr = V_(S, e.who, it.data); if (wr && !who(S, wr)) return false; }
    if (condOk(S, e.if)) return true;
    // אירוע חובה שכבר לא מתאים למצב: נדחה לשנה הבאה במקום להופיע בלי הקשר
    if (e.forced) (S.later ||= []).push(it.id);
    return false;
  });
}
export const forksLeft = S => (S.inbox || []).filter(i => i.kind !== 'chat').length;

// סוף השנה בלחיצה של השחקן
export function endTurn(S) {
  // רומן: הודעות שנשארו בטלפון כמעט תמיד מתגלות
  const A = S.affair;
  if (A && S.people.partner && !(S.later || []).includes('affair_caught')) {
    const risk = (A.trace > 0 ? 0.45 + Math.min(0.35, A.trace * 0.05) : 0.1) + (A.lies || 0) * 0.06 + (S.age - A.age) * 0.04;
    if (rnd() < risk) { A.how = A.trace > 0 ? 'msgs' : 'seen'; (S.later ||= []).push('affair_caught'); }
  }
  for (const it of S.inbox || []) { const e = storyById(it.id); if (e && (e.forced || e.tone === 'crisis')) (S.later ||= []).push(it.id); }
  S.inbox = [];
  S.pings = [];
  endYear(S);
  if (S.ended) return;
  S.screen = { kind: 'recap', age: S.age - 1, feed: S.feed };
}

// ---------- הגדרות השחקן (מעמוד ההגדרות): רמת קושי וקצב ----------
// קושי: קל מוסיף 8 נקודות לסיכוי ומוריד 8% מהוצאות המחיה, קשוח הפוך. בלי הגדרה = מציאותי
const cfgOf = (S, k, d) => (S.cfg && S.cfg[k] != null ? S.cfg[k] : d);
const diffP = (S, p) => { const d = [0.08, 0, -0.08][cfgOf(S, 'diff', 1)] || 0; return d && typeof p === 'number' && p > 0 && p < 1 ? Math.round(clamp(p + d, 0.05, 0.95) * 100) / 100 : p; };
// קצב: רגוע = שנה מלאה יותר (עוד פרק ועוד רגעים), מהיר = שנים קצרות יותר
const paceOf = S => cfgOf(S, 'pace', 1);

// ---------- תצוגת אירוע ----------
export function viewOf(S, e, data) {
  S._kid = data.kid;
  const choices = V_(S, e.choices, data)
    .filter(c => !c.if || c.if(S, data))
    .map(c => {
      let off = c.off ? c.off(S, data) : false, need = off && c.need ? c.need : '';
      const cost = c.cost || (c.eff && typeof c.eff === 'object' && c.eff.money < 0 ? -c.eff.money : 0);
      if (!off && cost && !canAfford(S, cost)) { off = true; need = 'אין מסגרת'; }
      return { ...c, t: g(S, c.t), say: e.say && e.say[c.t] ? g(S, V_(S, e.say[c.t], data)) : c.say ? g(S, V_(S, c.say, data)) : '', hint: c.hint ? g(S, V_(S, c.hint, data)) : '', off, need, p: c.chance != null ? diffP(S, V_(S, c.chance, data)) : null, cost };
    });
  // כשאין כסף לאף אפשרות: תמיד יש דרך לוותר
  if (choices.length && choices.every(c => c.off)) choices.push({ e: '🤷', t: 'אין כסף לזה כרגע', eff: { happiness: -3 }, text: 'לא הפעם. זה כאב.', off: false, need: '', p: null, cost: 0, hint: '' });
  const wr = e.who ? V_(S, e.who, data) : null;
  const w = wr ? who(S, wr) : null;
  const key = e.group ? 'grp_' + V_(S, e.group, data) : !w ? null : wr === 'kid' ? 'kid' + (data.kid ?? S.children.length - 1) : wr;
  let img = V_(S, e.img, data) || null;
  if (!img && (e.tone === 'career' || e.tone === 'crisis') && S.job) img = clusterImg(S.job);
  if (!img && e.tone === 'life' && !e.m) img = REGIONS[S.region].img;
  const cn = e.via === 'call' && !w ? g(S, V_(S, e.caller, data) || '') : '', cp = PR.callerPro(cn);
  const caller = e.via === 'call' ? (w ? { name: w.name, img: w.img } : cp ? { name: `${cp.name} · ${cp.title}`, img: cp.img } : { name: cn, icon: e.e }) : null;
  // מי מדבר במסך: דמות מהאירוע (speaker) או מהאנשים בחיים, ושורות שיחה (lines)
  const sp = e.speaker ? V_(S, e.speaker, data) : null;
  const lines = e.lines ? (V_(S, e.lines, data) || []).map(([s, t]) => [s, g(S, t)]) : null;
  const sub = e.sub ? g(S, V_(S, e.sub, data) || '') : '';
  if (sp) return { e: e.e || '✨', who: { name: g(S, sp.name), img: sp.img, g: sp.g, sub: sp.sub || '', key: 'sp' }, lines, sub: sub || sp.sub || '', moment: !!e.m, caller: null, group: null, id: e.id, img: null, msg: '', data,
    title: g(S, V_(S, e.title, data)), text: g(S, V_(S, e.text, data) || ''), recall: '', tone: e.tone || 'career', grid: !!e.grid, choices };
  if (lines) return { e: e.e || '✨', who: w ? { name: w.name, role: w.role, close: w.close, img: w.img || null, g: w.g, key } : key ? { name: GROUPS[V_(S, e.group, data)]?.n || '', key, group: true } : null, lines, sub, moment: !!e.m, caller: null, group: null, id: e.id, img: null, msg: '', data,
    title: g(S, V_(S, e.title, data)), text: g(S, V_(S, e.text, data) || ''), recall: '', tone: e.tone || 'career', grid: !!e.grid, choices };
  return { e: e.e || '✨', who: w ? { name: w.name, role: w.role, close: w.close, img: w.img || null, g: w.g, key } : (key ? { name: GROUPS[V_(S, e.group, data)]?.n || '', key, group: true } : null), moment: !!e.m, caller, group: e.group ? V_(S, e.group, data) : null,
           id: e.id, img, msg: e.msg ? g(S, V_(S, e.msg, data)) : '', data,
           title: g(S, V_(S, e.title, data)), text: g(S, V_(S, e.text, data) || ''), recall: g(S, V_(S, e.recall, data) || ''), tone: e.tone || 'career', grid: !!e.grid, choices };
}
// יציאה לבית באמצע סצנה: ההתקדמות נשמרת, והסצנה מחכה בבית
export function pauseScreen(S) {
  const sc = S.screen;
  if (!sc) return;
  if (sc.kind === 'outcome') { choose(S, 0); return; }
  if (sc.kind === 'recap' || sc.kind === 'end') return;
  const it = sc.item != null ? S.inbox[sc.item] : null;
  if (it) S.paused = { ...sc, itemId: it.id };
  S.screen = null;
}
export function storyView(S) {
  const v = viewOf(S, storyById(S.screen.id), S.screen.data), h = S.screen.hist;
  if (h && h.length && v.lines) { v.lines = [...h.map(([w, t]) => [w, g(S, t)]), ...v.lines]; v.histN = h.length; }
  return v;
}

function snapshot(S) {
  const ppl = {};
  for (const [r, p] of Object.entries(S.people || {})) if (p && p.alive !== false && r !== 'fallen') ppl[r] = { name: p.name, close: p.close, g: p.g, fromArmy: !!p.fromArmy };
  (S.children || []).forEach((k, i) => { ppl['kid' + i] = { name: k.name, close: k.close, g: k.g }; });
  return { money: netWorth(S), cash: S.money, health: S.health, happiness: S.happiness, network: S.network, reputation: S.reputation, stress: S.stress, ppl,
           job: S.job ? jobTitle(S, S.job) + ' · ' + S.job.company : '', salary: S.job ? S.job.salary : 0, partner: S.people.partner ? S.people.partner.name : '', home: S.home, region: S.region, followers: S.followers || 0 };
}
const yearSnap = snapshot;

// ---------- תחזית: מה כל בחירה צפויה לעשות ----------
function diffOf(a, b) {
  const d = {};
  for (const k of ['money', 'health', 'happiness', 'stress', 'reputation']) { const v = b[k] - a[k]; if (Math.abs(v) >= (k === 'money' ? 500 : 1)) d[k] = Math.round(v); }
  const ppl = [];
  for (const [r, p] of Object.entries(b.ppl)) {
    if (r === 'boss' || r === 'coworker' || r === 'rm') continue;
    const was = a.ppl[r];
    if (!was) ppl.push({ name: p.name, d: 'new', r, g: p.g, fromArmy: p.fromArmy });
    else if (Math.abs(p.close - was.close) >= 2) ppl.push({ name: p.name, d: Math.round(p.close - was.close) });
  }
  if (ppl.length) d.ppl = ppl;
  if (a.job !== b.job) d.job = b.job || 'בלי עבודה';
  if (a.partner && !b.partner) d.breakup = a.partner;
  if (a.home !== b.home) d.home = b.home;
  if (a.region !== b.region) d.region = REGIONS[b.region].n;
  return d;
}
function dry(S, data, branch) {
  const C = structuredClone(S);
  C._next = null; C._evImg = S._evImg;
  const before = snapshot(C);
  let text = '';
  try { text = runBranch(C, branch, data); } catch (err) { return { d: {}, text: '', opens: null }; }
  return { d: diffOf(before, snapshot(C)), text: g(C, text), opens: C._next ? C._next.kind : null };
}
export function previewChoice(S, c, data) {
  if (c.chance != null) return { p: c.p, win: dry(S, data, c.win), lose: dry(S, data, c.lose) };
  return { res: dry(S, data, c) };
}

// בחירה אוטומטית לפי סדרי העדיפויות של השחקן
function scoreDiff(S, d) {
  const P = S.plan || DEFAULT_PLAN;
  let s = 0;
  s += (d.money || 0) / 4000 * (P.life <= 0 ? 1.6 : P.life >= 3 ? 0.4 : 1);
  s += (d.health || 0) * (0.3 + P.health / 25);
  s += (d.happiness || 0) * (0.4 + P.me / 30);
  s -= (d.stress || 0) * (0.3 + P.me / 40);
  s += (d.reputation || 0) * (0.2 + P.work / 60);
  for (const p of d.ppl || []) if (p.d !== 'new') s += p.d * (0.25 + (P.love + P.friends) / 70);
  if (d.job) s -= 6;
  if (d.breakup) s -= 15;
  return s;
}
function autoResolve(S, e, data) {
  const view = viewOf(S, e, data);
  const opts = [];
  view.choices.forEach((c, i) => {
    if (c.off) return;
    const pv = previewChoice(S, c, data);
    const opens = c.chance != null ? (pv.win.opens || pv.lose.opens) : pv.res.opens;
    if (opens) return;
    const sc = c.chance != null ? c.p * scoreDiff(S, pv.win.d) + (1 - c.p) * scoreDiff(S, pv.lose.d) : scoreDiff(S, pv.res.d);
    opts.push({ i, c, sc: sc + (rnd() - 0.5) * 3 });
  });
  if (!opts.length) { S.inbox.push({ id: e.id, data, kind: 'fork' }); return; }
  opts.sort((a, b) => b.sc - a.sc);
  const { c } = opts[0];
  S._kid = data.kid; S._evImg = view.img;
  const before = snapshot(S);
  let text;
  let win = null;
  if (c.chance != null) { win = rnd() < c.p; text = runBranch(S, win ? c.win : c.lose, data); }
  else text = runBranch(S, c, data);
  setFact(S, e.id, c, opts[0].i, win);
  const d = diffOf(before, snapshot(S));
  feed(S, view.e, `${view.title}`, `${c.e || ''} ${c.t}${text ? ' · ' + g(S, text) : ''}`.trim(), d, view.img);
}

export function feed(S, e, title, text, d, img) { (S.feed ||= []).push({ e, t: g(S, title), x: g(S, text || ''), d: d || null, img: img || null }); }

// ---------- בחירה ----------
export function choose(S, idx, value) {
  const sc = S.screen;
  if (!sc) return;
  if (sc.kind === 'story') {
    const view = storyView(S);
    const c = view.choices[idx];
    if (!c || c.off) return;
    S._kid = sc.data.kid;
    S._evId = sc.id;
    S._evImg = view.img;
    S._chose = c.say || c.t;
    let before = snapshot(S);
    let text = '';
    S._next = null;
    let won = null;
    if (c.chance != null) { won = rnd() < c.p; text = runBranch(S, won ? c.win : c.lose, sc.data); }
    else text = runBranch(S, c, sc.data);
    setFact(S, sc.id, c, idx, won);
    checkAch(S);
    if (S.ended) { S.screen = { kind: 'end' }; return; }
    // שיחה שנמשכת: הבחירה מובילה לשורה הבאה באותה שיחה, בלי מסך תוצאה באמצע
    const br = won == null ? c : won ? c.win : c.lose;
    const go = br && br.go != null ? V_(S, br.go, sc.data) : c.go != null ? V_(S, c.go, sc.data) : null;
    const ne = go ? storyById(go) : null;
    if (ne && !S._next) {
      const own = (view.lines || []).slice(view.histN || 0);
      const hist = [...(sc.hist || []), ...own, ['me', c.say || c.t], ...(text ? [['nar', g(S, text)]] : [])].slice(-8);
      S.screen = { kind: 'story', id: go, data: { ...initData(S, ne), ...sc.data }, item: sc.item, hist, before: sc.before || before };
      return;
    }
    if (sc.before && !S._next) before = sc.before;
    if (S._next) { S.screen = { ...S._next, item: sc.item, prevText: g(S, text) }; S._next = null; return; }
    if (!text && c.stay) { closeItem(S); return; }
    S.screen = { kind: 'outcome', item: sc.item, e: (won == null ? c.e : won ? '✅' : '❌') || '✨', text: g(S, text), before, chose: c.t };
    return;
  }
  if (sc.kind === 'offers') {
    if (idx < sc.offers.length) { S.screen = { kind: 'negotiate', item: sc.item, offer: sc.offers[idx], onTake: sc.onTake }; return; }
    const before = snapshot(S);
    if (sc.declineEff) applyEff(S, sc.declineEff);
    S.screen = { kind: 'outcome', item: sc.item, text: g(S, sc.declineText || 'אולי בפעם הבאה.'), before };
    return;
  }
  if (sc.kind === 'negotiate') {
    const before = snapshot(S);
    const j = { ...sc.offer };
    const pct = Math.max(0, Math.min(35, +value || 0));
    let text, e = '🎉';
    if (idx === 0 || pct === 0) { text = '{חתמת|חתמת} על ההצעה כמו שהיא.'; }
    else {
      const p = clamp(0.9 - pct / 35 * 0.75 + (skill(S, j.d) - 35) / 250 + S.reputation / 500, 0.08, 0.95);
      const r = rnd();
      if (r < p) { j.bonus *= 1 + pct / 100; text = `הם הסכימו! +${pct}% על השכר.`; }
      else if (r < p + (1 - p) * 0.55) { j.bonus *= 1 + pct / 200; text = `נפגשתם באמצע: +${Math.round(pct / 2)}%.`; e = '🤝'; }
      else { S.screen = { kind: 'outcome', item: sc.item, e: '📵', text: 'הם משכו את ההצעה. "לא נוכל לעמוד בזה."', before }; return; }
    }
    setJob(S, j);
    if (sc.onTake === 'abroad') { tag(S, 'abroad'); }
    S.planDirty = true;
    checkAch(S);
    S.screen = { kind: 'outcome', item: sc.item, e, text: g(S, text), job: true, before };
    return;
  }
  if (sc.kind === 'mortgage') {
    const before = snapshot(S);
    if (idx !== 0) { S.screen = { kind: 'outcome', item: sc.item, e: '📄', text: 'נשארים בשכירות. בינתיים.', before }; return; }
    const m = mortgageCalc(S, sc.price, sc.help, value);
    if (!m.ok) return;
    const dep = useDeposit(S, 'להון העצמי');
    S.money -= m.cash; S.property = sc.price; S.mortgage = m.loan; S.mortgagePay = m.monthly; S.home = 'own';
    S.happiness = clamp(S.happiness + 8); S.stress = clamp(S.stress + 4);
    remember(S, '🔑', 'הדירה הראשונה שלך', REGIONS[S.region].img);
    checkAch(S);
    S.screen = { kind: 'outcome', item: sc.item, e: '🔑', text: `המפתחות אצלך. משכנתא של ${shekel(m.monthly)} בחודש ל-${m.years} שנה.${dep}`, before };
    return;
  }
  if (sc.kind === 'study') {
    const before = snapshot(S);
    if (idx < sc.options.length) {
      const q = sc.options[idx];
      if (rnd() < admitChance(S, q)) {
        if (S.job && !sc.evening) leaveJob(S, '{עזבת|עזבת} את העבודה כדי ללמוד.');
        startStudy(S, q, sc.evening);
        S.planDirty = true;
        S.screen = { kind: 'outcome', item: sc.item, e: '🎓', text: g(S, `{התקבלת|התקבלת} ל${QUALS[q].s || QUALS[q].n}!`), before };
      } else {
        S.apt += 3; S.happiness -= 6;
        S.screen = { kind: 'outcome', item: sc.item, e: '📭', text: g(S, 'לא {התקבלת|התקבלת} הפעם. הציון לא הספיק.'), before };
      }
    } else S.screen = { kind: 'outcome', item: sc.item, e: '👌', text: 'בפעם אחרת.', before };
    return;
  }
  if (sc.kind === 'outcome') { closeItem(S); return; }
  if (sc.kind === 'recap') { startYear(S); return; }
}

export function mortgageCalc(S, price, help, v = {}) {
  const downPct = Math.max(25, Math.min(70, v.down || 25)), years = v.years || 25;
  const down = price * downPct / 100, cash = Math.max(0, down - (help || 0));
  const loan = price - down, r = 0.045 / 12, n = years * 12;
  const monthly = Math.round(loan * r / (1 - Math.pow(1 + r, -n)));
  return { downPct, years, down, cash, loan, monthly, ok: S.money + (S.deposit || 0) - cash >= -creditLimit(S) * 0.3 };
}

function runBranch(S, b, data) {
  if (!b) return '';
  let text = typeof b.text === 'function' ? b.text(S, data) : (b.text || '');
  if (b.eff) applyEff(S, typeof b.eff === 'function' ? b.eff(S, data) : b.eff);
  if (b.do) { const r = b.do(S, API, data); if (typeof r === 'string') text = text ? text + ' ' + r : r; }
  if (b.log) addLog(S, g(S, b.log));
  if (b.mem) remember(S, b.me || b.e || '✨', typeof b.mem === 'function' ? b.mem(S, data) : b.mem, b.img || S._evImg);
  return text;
}

export function applyEff(S, e) {
  if (!e) return;
  for (const k of ['health', 'happiness', 'network', 'reputation', 'stress']) if (e[k]) S[k] = clamp(S[k] + e[k]);
  if (e.money) S.money += e.money;
  if (e.apt) S.apt += e.apt;
  // שלבי הקשר עם בן/בת הזוג הנוכחי: גרים יחד, הכירו הורים, אירוסין...
  if (e.pset && S.people.partner) Object.assign(S.people.partner, e.pset);
  if (e.skill) for (const [d, v] of Object.entries(e.skill)) addSkill(S, d, v);
  if (e.skillJob && S.job) addSkill(S, S.job.d, e.skillJob);
  if (e.tag) [].concat(e.tag).forEach(t => tag(S, t));
  if (e.untag) [].concat(e.untag).forEach(t => untag(S, t));
  if (e.like && S.job) S.job.like += e.like;
  if (e.salaryPct && S.job) { S.job.bonus = (S.job.bonus || 1) * (1 + e.salaryPct / 100); S.job.salary = salaryOf(S.job); }
  if (e.queue) S.queue.push(...[].concat(e.queue));
  if (e.later) (S.later ||= []).push(...[].concat(e.later));
  if (e.home) S.home = e.home;
  if (e.close) for (const [r, n] of Object.entries(e.close)) closeAdd(S, r, n);
}

// פעולות שאירועים יכולים להפעיל
export const API = {
  offers(S, n, o, extra = {}) {
    const offers = makeOffers(S, n, o);
    S._next = { kind: 'offers', offers, intro: g(S, extra.intro || ''), declineText: extra.declineText, declineEff: extra.declineEff, onTake: extra.onTake };
  },
  study(S, list, extra = {}) {
    const options = (list || Object.keys(QUALS)).filter(q => canStudy(S, q));
    S._next = { kind: 'study', options, intro: g(S, extra.intro || ''), evening: !!extra.evening };
  },
  mortgage(S, price, help) { S._next = { kind: 'mortgage', price, help: help || 0 }; },
  setJob, leaveJob, promote, startStudy, addLog, tag, untag, makeOffer, salaryOf, jobTitle, newPerson, remember, closeAdd,
};


// ---------- קבוצות וואטסאפ ----------
export const GROUPS = {
  unit: { n: 'הצוות מהצבא 🪖', members: ['friend', 'buddy2', 'buddy3'] },
  family: { n: 'המשפחה ❤️', members: ['mom', 'dad', 'sib'] },
  couples: { n: 'זוגות 🍷', members: ['partner'] },
};

// ---------- פעולות יזומות מהטלפון ----------
export const actionsLeft = S => Math.max(0, 2 + Math.round(((S.plan || DEFAULT_PLAN).love + (S.plan || DEFAULT_PLAN).friends) / 20) - (S.acts.calls || []).length);
const CALL_LINES = {
  mom: ['"סוף סוף! אכלת משהו היום?"', '"אבא שואל עלייך כל יום."', '"שמעתי ש... טוב, לא משנה. מתי באים?"'],
  dad: ['"מה עם הרכב? שמן החלפת?"', '"ראית את המשחק אתמול?"', '"אני גאה בך. אל תגיד לאמא שאמרתי."'],
  sib: ['"אתה לא תאמין מה אמא עשתה הפעם"', '"בוא נקבע כבר משהו, רק שנינו."', '"צריך לדבר על ההורים. הם מזדקנים."'],
  friend: ['"אחי/אחותי! מתי בירה?"', '"זוכר את השמירה ההיא בשלוש בלילה?"', '"חשבתי עליך בדיוק עכשיו."'],
  partner: ['"מתגעגע/ת. תחזור/י מוקדם?"', '"קניתי לנו כרטיסים להופעה."', '"סתם, רציתי לשמוע את הקול שלך."'],
  kid: ['"אבא/אמא! תשמע/י מה קרה בבית ספר..."', '"אפשר להביא חבר הביתה?"', '"אני בסדר. די כבר לדאוג."'],
};
export function callPerson(S, key) {
  if (actionsLeft(S) <= 0 || (S.acts.calls || []).includes(key)) return null;
  const p = key.startsWith('kid') ? S.children[+key.slice(3)] : S.people[key];
  if (!p) return null;
  const role = key.startsWith('kid') ? 'kid' : p.role === 'buddy' ? 'friend' : p.role;
  const gain = Math.round(4 + (100 - p.close) / 12 + rnd() * 3);
  p.close = clamp(p.close + gain);
  S.acts.calls.push(key);
  const lines = CALL_LINES[role] || ['"טוב לשמוע ממך."'];
  const line = g(S, pick(lines).replace('אחי/אחותי', S.gender === 'f' ? 'אחותי' : 'אחי').replace('עלייך', S.gender === 'f' ? 'עלייך' : 'עליך')
    .replace('אבא/אמא', S.gender === 'f' ? 'אמא' : 'אבא').replace('תשמע/י', S.gender === 'f' ? 'תשמעי' : 'תשמע').replace('תחזור/י', S.gender === 'f' ? 'תחזרי' : 'תחזור')
    .replace('מתגעגע/ת', p.g === 'f' ? 'מתגעגעת' : 'מתגעגע').replace('זוכר', S.gender === 'f' ? 'זוכרת' : 'זוכר').replace('תגיד', 'תגיד').replace('בוא', S.gender === 'f' ? 'בואי' : 'בוא').replace('עליך', S.gender === 'f' ? 'עלייך' : 'עליך'));
  S.callLog.unshift({ name: p.name, img: p.img, age: S.age, out: true, line });
  feed(S, '📞', `שיחה עם ${p.name}`, `${line} ❤️+${gain}`);
  return { line, gain, name: p.name };
}

export const TRIPS = [
  { id: 'eilat', n: 'אילת', e: '🏖️', cost: 3000, joy: 4, img: 'm_kinneret' },
  { id: 'greece', n: 'יוון', e: '🇬🇷', cost: 6500, joy: 7, img: 'm_greece' },
  { id: 'amsterdam', n: 'אמסטרדם', e: '🇳🇱', cost: 8000, joy: 7, img: 'm_airport' },
  { id: 'thailand', n: 'תאילנד', e: '🇹🇭', cost: 12000, joy: 10, img: 'm_trip' },
  { id: 'nyc', n: 'ניו יורק', e: '🇺🇸', cost: 15000, joy: 9, img: 'm_airport' },
  { id: 'japan', n: 'יפן', e: '🇯🇵', cost: 20000, joy: 12, img: 'm_trip' },
];
export function tripParty(S, withWho) {
  if (withWho === 'partner') return S.people.partner ? [S.people.partner.name] : null;
  if (withWho === 'friends') return [S.people.friend, S.people.buddy2, S.people.buddy3].filter(p => p && p.alive !== false).map(p => p.name);
  if (withWho === 'family') return S.people.partner || S.kids ? [S.people.partner && S.people.partner.name, ...S.children.map(k => k.name)].filter(Boolean) : null;
  if (withWho === 'parents') return who(S, 'mom') || who(S, 'dad') ? [who(S, 'mom') && 'אמא', who(S, 'dad') && 'אבא'].filter(Boolean) : null;
  return [];
}
export function tripCost(S, trip, withWho) {
  const party = tripParty(S, withWho) || [];
  const payers = withWho === 'friends' ? 1 : withWho === 'parents' ? 1 + party.length * 0.5 : 1 + party.length;
  return Math.round(trip.cost * payers * LIFESTYLE[(S.plan || DEFAULT_PLAN).life].mult / 100) * 100;
}
export function bookTrip(S, tripId, withWho) {
  if (S.acts.trip) return null;
  const trip = TRIPS.find(t => t.id === tripId);
  const party = tripParty(S, withWho);
  if (!trip || !party) return null;
  const cost = tripCost(S, trip, withWho);
  if (!canAfford(S, cost)) return null;
  S.money -= cost;
  S.happiness = clamp(S.happiness + trip.joy); S.stress = clamp(S.stress - trip.joy);
  const keys = withWho === 'partner' ? ['partner'] : withWho === 'friends' ? ['friend', 'buddy2', 'buddy3'] : withWho === 'parents' ? ['mom', 'dad'] : withWho === 'family' ? ['partner', 'kids'] : [];
  keys.forEach(k => closeAdd(S, k, 8));
  S.acts.trip = tripId;
  const withTxt = party.length ? ` עם ${party.join(', ')}` : ' לבד';
  remember(S, trip.e, `${trip.n}${withTxt}`, trip.img);
  feed(S, '✈️', `${trip.n}${withTxt}`, `${kshekel(cost)}. חזרת עם חיוך ותמונות.`, null, trip.img);
  return { cost, trip };
}


export function setHobby(S, k) { S.hobby = HOBBIES[k] ? k : null; }

export const POST_TYPES = [
  { id: 'life', n: 'רגע מהחיים', e: '📸', mult: 1 },
  { id: 'funny', n: 'סרטון מצחיק', e: '😂', mult: 1.6, risk: true },
  { id: 'deep', n: 'פוסט אישי וכן', e: '💬', mult: 1.3 },
  { id: 'pro', n: 'משהו מהעבודה', e: '💼', mult: 0.9, rep: true },
];
export const postsLeft = S => Math.max(0, 2 + Math.round((S.plan || DEFAULT_PLAN).me / 15) - (S.acts.posts || 0));
export function post(S, typeId, img) {
  if (postsLeft(S) <= 0) return null;
  const T = POST_TYPES.find(t => t.id === typeId) || POST_TYPES[0];
  const cr = S.traits.creative;
  let rate = (0.05 + cr / 700 + rnd() * 0.08) * T.mult;
  let viral = false;
  if (T.risk && rnd() < cr / 500) { rate *= 6; viral = true; }
  const gain = Math.round(S.followers * rate + 20 + cr * (0.5 + rnd()));
  const before = S.followers;
  S.followers += gain;
  if (T.rep && S.job) S.reputation = clamp(S.reputation + 1);
  S.happiness = clamp(S.happiness + (viral ? 6 : 1));
  S.acts.posts = (S.acts.posts || 0) + 1;
  S.posts.unshift({ img: img || (S.memories.filter(m => m.img).slice(-1)[0] || {}).img || S.img, likes: Math.round(S.followers * (0.05 + rnd() * 0.1)), age: S.age, t: T.n });
  for (const [th, id] of [[10000, 'insta_10k'], [100000, 'insta_100k'], [1000000, 'insta_1m']]) if (before < th && S.followers >= th) S.queue.push(id);
  feed(S, T.e, viral ? 'ויראלי!' : 'פוסט חדש', `+${gain.toLocaleString('he-IL')} עוקבים. עכשיו ${S.followers.toLocaleString('he-IL')}.`);
  return { gain, viral };
}

// סיפוק מהחיים: אושר, אנשים, חלום, בריאות וביטחון כלכלי
// ---------- דוח השנה: מספרים, ציונים, אנשים והרגע של השנה ----------
export function yearReport(S) {
  const ys = S.yearStart || snapshot(S), now = snapshot(S);
  const beats = (S.beats || []).filter(b => b.main);
  const clampG = v => Math.round(Math.max(20, Math.min(100, v)));
  const avgD = keys => { let n = 0, t = 0; for (const k of keys) if (now.ppl[k] && ys.ppl[k]) { t += now.ppl[k].close - ys.ppl[k].close; n++; } return n ? t / n : null; };
  const grades = [];
  // קריירה
  if (S.job) {
    const raise = ys.salary ? now.salary / ys.salary - 1 : 0, moved = ys.job && ys.job !== now.job;
    const sc = 60 + (moved ? 12 : 0) + Math.max(-18, Math.min(14, raise * 90)) + Math.max(-10, Math.min(10, (S.reputation - (ys.reputation ?? S.reputation)) * 0.6)) + (S.job.lvl >= 4 ? 6 : 0);
    grades.push({ k: 'career', e: '💼', n: 'קריירה', g: clampG(sc), note: !ys.job ? `התחלת: ${now.job.split(' · ')[0]}` : moved ? `תפקיד חדש: ${now.job.split(' · ')[0]}` : raise > 0.02 ? `העלאה של ${Math.round(raise * 100)}%` : 'שנה יציבה' });
  } else if (S.study) grades.push({ k: 'career', e: '🎓', n: 'לימודים', g: 74, note: `${QUALS[S.study.q].s || QUALS[S.study.q].n}, עוד ${S.study.left} ${S.study.left === 1 ? 'שנה' : 'שנים'}` });
  else if (S.track) {
    const yr = S.age - 1, f = fact(S, 'crossroads') || fact(S, 'release');
    if (f && f.age === yr && /פסיכומטרי/.test(f.c)) grades.push({ k: 'career', e: '📝', n: 'לימודים', g: 72, note: 'שנת הכנה לפסיכומטרי' });
    else if (f && f.age === yr && /טיול/.test(f.c)) grades.push({ k: 'career', e: '🎒', n: 'קריירה', g: 60, note: 'שנה של טיול, בכוונה' });
    else grades.push({ k: 'career', e: '💼', n: 'קריירה', g: 38, note: 'בלי עבודה קבועה' });
  }
  // זוגיות
  const wed = beats.some(b => b.id === 'wedding');
  if (now.partner || ys.partner) {
    if (!ys.partner && now.partner) grades.push({ k: 'love', e: '❤️', n: 'זוגיות', g: 92, note: `${g(S, '{הכרת|הכרת}')} את ${now.partner}` });
    else if (ys.partner && !now.partner) grades.push({ k: 'love', e: '💔', n: 'זוגיות', g: 30, note: `נפרדתם` });
    else { const dd = avgD(['partner']) ?? 0; grades.push({ k: 'love', e: '❤️', n: 'זוגיות', g: clampG(wed ? 98 : 70 + dd * 1.6), note: wed ? 'התחתנתם' : dd >= 4 ? 'התקרבתם' : dd <= -4 ? 'התרחקתם' : 'יציב' }); }
  }
  // כסף
  const saved = now.money - ys.money;
  grades.push({ k: 'money', e: '💰', n: 'כסף', g: clampG(62 + Math.max(-38, Math.min(36, saved / 5000))), note: saved >= 0 ? `+${kshekel(saved)} בשווי` : `${kshekel(saved)} בשווי` });
  // חברים ומשפחה
  const fr = avgD(['friend', 'buddy2', 'buddy3']);
  if (fr != null) grades.push({ k: 'friends', e: '🍻', n: 'חברים', g: clampG(66 + fr * 2.2), note: fr >= 3 ? 'הייתם שם אחד בשביל השני' : fr <= -3 ? 'פחות נפגשתם' : 'כמו תמיד' });
  const fam = avgD(['mom', 'dad', 'sib', ...S.children.map((_, i) => 'kid' + i)]);
  if (fam != null) grades.push({ k: 'family', e: '👨‍👩‍👧', n: 'משפחה', g: clampG(66 + fam * 2.2), note: fam >= 3 ? 'יותר קרובים' : fam <= -3 ? 'פחות זמן ביחד' : 'יציב' });
  // בריאות
  const hd = S.health - (ys.health ?? S.health);
  grades.push({ k: 'health', e: '🏃', n: 'בריאות', g: clampG(40 + S.health * 0.5 + hd * 1.5 - Math.max(0, S.stress - 60) * 0.4), note: hd >= 3 ? 'הגוף מודה לך' : hd <= -3 ? (S.stress > 60 ? 'הלחץ גובה מחיר' : 'פחות ספורט') : S.stress > 65 ? `לחץ ${Math.round(S.stress)}` : 'בסדר' });
  const sorted = [...grades].sort((a, b) => b.g - a.g), best = sorted[0], worst = sorted[sorted.length - 1];
  const remark = best && worst && best !== worst
    ? g(S, `"${S.name} {השקיע|השקיעה} השנה ב${best.n === 'זוגיות' ? 'זוגיות' : best.n === 'כסף' ? 'עתיד הכלכלי' : best.n === 'חברים' ? 'חברים' : best.n === 'משפחה' ? 'משפחה' : best.n === 'בריאות' ? 'גוף' : best.n === 'לימודים' ? 'לימודים' : 'קריירה'}. ${worst.g < 55 ? `כדאי לשים לב ל${worst.n === 'כסף' ? 'כסף' : worst.n}.` : 'שנה מאוזנת.'}"`)
    : '';
  // אנשים
  const ppl = [];
  for (const [r, p] of Object.entries(now.ppl)) {
    if (['boss', 'coworker', 'rm', 'ex', 'oldfriend', 'oldboss', 'oldcoworker', 'pet', 'fling', 'oldfling'].includes(r)) continue;
    const per = r.startsWith('kid') ? S.children[+r.slice(3)] : S.people[r], was = ys.ppl[r];
    ppl.push({ r, name: p.name, img: per && per.img, g: per && per.g, fromArmy: per && per.fromArmy, per: per ? { g: per.g, fromArmy: per.fromArmy } : null, d: was ? Math.round(p.close - was.close) : null });
  }
  ppl.sort((a, b) => (b.d == null ? 99 : Math.abs(b.d)) - (a.d == null ? 99 : Math.abs(a.d)));
  // הרגע של השנה: הפרק שהזיז הכי הרבה
  const weight = b => (b.d ? Math.abs(b.d.money || 0) / 5000 + Math.abs(b.d.happiness || 0) + Math.abs(b.d.health || 0) + (b.d.ppl || []).length * 3 + (b.d.job ? 8 : 0) + (b.d.breakup ? 10 : 0) : 0) + (b.img ? 2 : 0);
  const moment = beats.length ? [...beats].sort((a, b) => weight(b) - weight(a))[0] : null;
  const mem = (S.memories || []).filter(m => m.age === S.age - 1 && m.img).pop();
  return { ys, now, beats, grades, remark, ppl: ppl.slice(0, 5), moment, img: (moment && moment.img) || (mem && mem.img) || REGIONS[S.region].img };
}
export function satisfaction(S) {
  const near = [...Object.entries(S.people).filter(([r, p]) => p && p.alive !== false && NEAR.includes(r)).map(([, p]) => p.close), ...S.children.map(k => k.close)];
  const bond = near.length ? near.reduce((a, b) => a + b, 0) / near.length : 30;
  const D = S.dream && DREAMS[S.dream];
  const dream = D ? Math.max(0, Math.min(1, D.p(S))) * 100 : 40;
  const money = S.money < -creditLimit(S) * 0.5 ? 10 : S.money < 0 ? 35 : Math.min(100, 50 + Math.log10(Math.max(1, netWorth(S))) * 6);
  return Math.round(S.happiness * 0.4 + bond * 0.25 + dream * 0.15 + S.health * 0.1 + money * 0.1);
}

// ---------- סוף שנה ----------
export function netOf(gross) {
  const f = gross < 7000 ? 0.9 : gross < 12000 ? 0.83 : gross < 20000 ? 0.76 : gross < 35000 ? 0.68 : gross < 60000 ? 0.62 : 0.56;
  return gross * f;
}

export function yearBudget(S) {
  const R = REGIONS[S.region];
  const L = LIFESTYLE[(S.plan || DEFAULT_PLAN).life];
  const housing = S.home === 'parents' ? 300 : S.home === 'shared' ? 2600 * R.cost
    : S.home === 'rent' ? 4400 * R.cost : S.home === 'own' ? S.mortgagePay : 300;
  // אוכל, טלפון, תחבורה; מגיל 26 גם רכב; ילדים: גן, חוגים, קייטנות
  let living = (S.home === 'parents' ? 1300 : 3000) + (S.age >= 26 ? 1500 : 0) + (S.age > 35 ? 800 : 0) + (S.partner ? 3000 : 0) + S.kids * 3400;
  let income = 0, salary = 0, side = 0;
  const j = S.job;
  if (j) {
    let gross = j.salary;
    if (ROLES[j.role].volatile) gross *= (j.luck ?? 1);
    if (j.paused) gross *= 0.6;
    salary = netOf(gross); income += salary;
  } else if (!S.study) { side = 2600; income += side; }
  if (S.study) { side = S.studentJob === 'field' ? 6500 : S.studentJob === 'shift' ? 4200 : S.studentJob === 'parents' ? 2500 : 1500; income += side; }
  const partnerInc = S.partner ? (S.partnerIncome || 9000) : 0;
  income += partnerInc + S.pension + S.sideIncome;
  living = (living * L.mult + Math.max(0, income - 9000) * L.creep) * ([0.92, 1, 1.08][cfgOf(S, 'diff', 1)] || 1);
  const tuition = S.study ? QUALS[S.study.q].cost : 0;
  return { income: income * 12, salary: salary * 12, side: side * 12, partner: partnerInc * 12, other: (S.pension + S.sideIncome) * 12, housing: housing * 12, living: living * 12, tuition };
}

const NEAR = ['mom', 'dad', 'sib', 'friend', 'partner'];
export function endYear(S) {
  const j = S.job, P = S.plan || DEFAULT_PLAN, RG = REGIONS[S.region], L = LIFESTYLE[P.life];
  const ys = S.yearStart || snapshot(S);
  if (j && ROLES[j.role].volatile) {
    const edge = (skill(S, j.d) - 40) / 200 + (S.network - 40) / 400 + (P.work - 40) / 300;
    j.luck = clamp(1 + (rnd() - 0.5) * 2 * ROLES[j.role].volatile + edge, 0.25, 2.2);
  }
  const b = yearBudget(S);
  const net = b.income - b.housing - b.living - b.tuition;
  S.money += net;
  S.lastBudget = b;
  if (S.money > 0) S.money *= 1.025; else S.money *= 1.08;
  bankYear(S);
  if (S.property) {
    S.property *= 1.035;
    if (S.mortgage > 0) S.mortgage = Math.max(0, S.mortgage - S.mortgagePay * 12 * 0.55);
    if (S.mortgage === 0 && S.mortgagePay) { S.mortgagePay = 0; feed(S, '🏡', 'המשכנתא נסגרה', 'הדירה כולה שלך.'); }
  }

  // עבודה ולימודים, לפי כמה זמן הושקע
  const wf = Math.max(0.4, Math.min(1.6, P.work / 40));
  if (j) {
    addSkill(S, j.d, Math.max(1, 8 - skill(S, j.d) / 14) * (j.role === 'mgr' ? 0.6 : 1) * wf);
    if (j.role === 'mgr' || j.role === 'own') addSkill(S, 'business', 2);
    S.network = clamp(S.network + (1 + j.lvl * 0.5) * (0.5 + P.friends / 30));
    S.reputation = clamp(S.reputation + (0.3 + j.lvl * 0.35) * wf - (S.reputation > 60 ? 0.6 : 0));
    j.like += P.work > 55 ? -2 : 0;
    j.years++;
    if (j.paused) j.paused = false;
    // קידום שקט אחרי שנים טובות
    if (j.role !== 'own' && j.role !== 'ind' && j.lvl < 5 && j.years >= 3 && skill(S, j.d) >= 20 + (j.lvl + 1) * 15 && rnd() < 0.25 * wf) {
      promote(S); S._quietPromo = j.years;
    } else if (j.years % 2 === 0 && rnd() < 0.5) { j.bonus *= 1.03; j.salary = salaryOf(j); }
  } else if (!S.study) S.network = clamp(S.network - 1);
  if (S.study) {
    const Q = QUALS[S.study.q];
    for (const [d, v] of Object.entries(Q.grants)) addSkill(S, d, v / (Q.years + 1) * wf);
    if (S.studentJob === 'field') S.network = clamp(S.network + 3);
    S.study.left--;
    if (S.study.left <= 0) {
      S.quals.push(S.study.q); S.lastQual = S.study.q;
      for (const [d, v] of Object.entries(Q.grants)) addSkill(S, d, v * 0.5);
      if (S.study.q === 'adv:mba') S.network = clamp(S.network + 10);
      addLog(S, `🎓 ${Q.s || Q.n}`);
      remember(S, '🎓', `{סיימת|סיימת} ${Q.s || Q.n}`, 'm_grad');
      S.study = null; S.planDirty = true;
      if (S.studentJob !== 'keep') S.queue.unshift('graduated');
      // הלוואת הסטודנט חוזרת אחרי התואר, לא לפני
      if (S.loanOwed) S.later = [...(S.later || []), 'loan_repay'];
      S.studentJob = null;
    }
  }

  // לחץ, בריאות ואושר
  let st = 12 + S.kids * 3 + (S.money < 0 ? 10 : 0) + (S.study ? (S.study.evening ? 14 : 8) : 0) + (j && j.sector !== 'abroad' ? RG.commute : 0);
  if (j) st += (DOMAINS[j.d].stress + ROLES[j.role].stress + SECTORS[j.sector].stress + j.lvl * 2) * (0.6 + P.work / 100);
  if (!j && !S.study && S.age > 23) st += 10;
  st += -(P.me - 15) * 0.5 - (P.health - 10) * 0.3;
  S.stress = clamp(S.stress + (st - S.stress) * 0.45);
  const aging = S.age > 45 ? (S.age - 45) / 18 : 0;
  S.health = clamp(S.health - Math.max(0, S.stress - 55) / 4 - aging + (S.stress < 40 ? 1.5 : 0) + (P.health - 10) / 6);
  // אנשים: הזמן שהוקדש להם
  const fam = (P.love - 20) / 5, fr = (P.friends - 15) / 4;
  const decay = { mom: 2 - fam * 0.6, dad: 2 - fam * 0.6, sib: 2 - fam * 0.5, friend: 3 - fr, partner: 2.5 - fam, coworker: 1 };
  for (const [r, p] of Object.entries(S.people)) if (p && p.alive !== false && decay[r] != null) p.close = clamp(p.close - decay[r] + (r === 'partner' && S.stress < 45 ? 1.5 : 0));
  S.children.forEach(k => { const a = kidAge(S, k); k.close = clamp(k.close - (a >= 13 && a <= 19 ? 3 : 1) + fam * 0.7); });
  const near = [...Object.entries(S.people).filter(([r, p]) => p && p.alive !== false && NEAR.includes(r)).map(([, p]) => p.close), ...S.children.map(k => k.close)];
  const bond = near.length ? near.reduce((a, b) => a + b, 0) / near.length : 40;
  let ht = 46 + RG.nature * 0.8 + (bond - 50) * 0.3 + (S.partner ? 6 : 0) + Math.min(S.kids, 3) * 2 - (S.stress - 40) * 0.35 + (S.money < 0 ? -8 : 0) + (S.health < 50 ? -10 : 0) + L.happy + (P.me - 15) * 0.2;
  if (j) ht += j.like * 0.8 + (j.years > 6 && j.lvl < 2 ? -6 : 0);
  else if (!S.study && S.age > 23) ht -= 12;
  S.happiness = clamp(S.happiness + (ht - S.happiness) * 0.35);

  // אשראי: חריגה מהמסגרת מחייבת קיצוצים
  const lim = creditLimit(S);
  if (S.money < -lim) {
    if (['rent', 'shared'].includes(S.home) && who(S, 'mom') && !S.partner && !S.kids) { S.home = 'parents'; feed(S, '🏠', 'חזרה להורים', `המינוס עבר את המסגרת (${kshekel(-lim)}). {חזרת|חזרת} לגור אצל ההורים כדי לסגור אותו.`); }
    if (S.plan && S.plan.life > 0) { S.plan.life = 0; feed(S, '✂️', 'קיצוצים', 'הבנק דרש תוכנית. עברת לרמת חיים חסכונית.'); }
  }

  // תחביב
  const H = S.hobby && HOBBIES[S.hobby];
  if (H) { S.happiness = clamp(S.happiness + H.happy); if (H.health) S.health = clamp(S.health + H.health); if (H.social) S.network = clamp(S.network + H.social); if (H.creative) S.traits.creative = Math.min(100, S.traits.creative + 1); }
  // מרחק: מי שגר רחוק מתרחק
  for (const p of Object.values(S.people)) if (p && p.alive !== false && p.loc && p.loc !== S.region && ['mom', 'dad', 'sib', 'friend'].includes(p.role)) p.close = clamp(p.close - (String(p.loc).startsWith('abroad') ? 2 : 0.8));
  // עוקבים שלא מקבלים תוכן נוטשים קצת
  if (!S.acts.posts) S.followers = Math.max(100, Math.round(S.followers * 0.97));
  writeRecap(S, ys, b, net, P);
  // דיכאון: שנתיים רצופות של אושר נמוך
  // חזרה מחו"ל: המשפחה חוזרת איתך
  if (S.abroad && S.abroadWhy === 'job' && (!S.job || S.job.sector !== 'abroad')) { feed(S, '🏠', 'חזרתם הביתה', `אחרי ${S.abroad}, ${REGIONS[S.region].n} נראה אחרת.`); S.abroad = null; if (S.people.partner) S.people.partner.loc = S.region; }
  if (S.loanYears > 0) { S.money -= S.loanPerYear; S.loanYears--; if (!S.loanYears) { S.loanOwed = 0; feed(S, '🏦', 'סגרת את הלוואת הסטודנט', 'התשלום האחרון ירד. נקי.'); } }
  S.lowYears = S.happiness < 25 ? (S.lowYears || 0) + 1 : 0;
  if (S.lowYears >= 2 && !S.tags.includes('depressed')) { S.tags.push('depressed'); S.queue.unshift('depression'); }
  if (S.tags.includes('depressed') && S.happiness > 45) { S.tags = S.tags.filter(t => t !== 'depressed'); feed(S, '🌤️', 'יוצאים מזה', 'בפעם הראשונה מזמן, הבקרים קלים יותר.'); }
  S.acts = { calls: [], trip: null, posts: 0 };
  S.age++; S.year++;
  for (const p of Object.values(S.people)) if (p && p.age != null) p.age++;
  const PP = S.people;
  if (PP.partner && PP.partner.close < 25 && (S.seen.couple_crisis == null || S.age - S.seen.couple_crisis >= 3)) S.queue.push('couple_crisis');
  if (PP.friend && PP.friend.close < 22 && S.seen.friend_drift == null) S.queue.push('friend_drift');
  if (S.money < -lim * 0.8 && (S.seen.debt == null || S.age - S.seen.debt >= 4) && !S.queue.includes('debt')) S.queue.unshift('debt');
  if (S.health < 25) S.queue.unshift('health_crisis');
  if (S.money < -lim * 1.5 && !S.queue.includes('bankruptcy') && (S.seen.bankruptcy == null || S.age - S.seen.bankruptcy >= 6)) S.queue.unshift('bankruptcy');
  if (S.stress >= 86 && S.job && !S.queue.includes('collapse') && (S.seen.collapse == null || S.age - S.seen.collapse >= 4)) S.queue.unshift('collapse');
  checkAch(S);
  if (S.health <= 3) { S.health = 0; return endGame(S, 'health_end'); }
  if (S.age >= END_AGE) endGame(S, 'retire');
}

// סיכום השנה: למה קרה מה שקרה
function writeRecap(S, ys, b, net, P) {
  const now = snapshot(S), j = S.job;
  const F = (k, ...a) => { feed(S, ...a); S.feed[S.feed.length - 1].k = k; };
  if ((S.goals || []).length) {
    const res = S.goals.map(id => { const G = GOALS.find(x => x.id === id); const ok = G && G.ok(S, ys); S.happiness = clamp(S.happiness + (ok ? 3 : -2)); return `${ok ? '✅' : '❌'} ${G ? G.t : ''}`; });
    (S.feed ||= []).unshift({ e: '🎯', t: g(S, 'המטרות {שהצבת|שהצבת}'), x: res.join('\n'), d: null, img: null, k: 'goals', res });
    S.goalHist = (S.goalHist || 0) + res.filter(r => r.startsWith('✅')).length;
  }
  if (j) {
    let x = `${shekel(netOf(j.salary))} נטו בחודש.`;
    if (ys.job && ys.job !== now.job && ys.job.split(' · ').pop() === j.company) { x = `📈 {עלית|עלית} דרגה: ${levelTitle(S, j)}${S._quietPromo ? ` (אחרי ${S._quietPromo} שנים של עבודה טובה)` : ''}. ` + x; S._quietPromo = 0; }
    else if (ys.job !== now.job) x = `{התחלת|התחלת} עבודה חדשה. ` + x;
    else if (j.salary > ys.salary * 1.02) x += ` העלאה של ${Math.round((j.salary / ys.salary - 1) * 100)}%.`;
    F('work', DOMAINS[j.d].e, `${j.spec} · ${j.company}`, x + (P.work >= 55 ? ' {עבדת|עבדת} הרבה, וזה ניכר.' : P.work <= 25 ? ' השקעת מעט בעבודה השנה.' : ''));
  } else if (S.study) F('work', QUALS[S.study.q].e, QUALS[S.study.q].s, `עוד ${S.study.left} ${S.study.left === 1 ? 'שנה' : 'שנים'} לתואר.`);
  else if (S.track) F('work', '🔎', 'בלי עבודה קבועה', 'עבודות מזדמנות: בערך ₪2,600 בחודש.');
  const out = b.housing + b.living + b.tuition;
  const parts = [`דיור ${kshekel(b.housing)}`, `מחיה ${kshekel(b.living)}`].concat(b.tuition ? [`לימודים ${kshekel(b.tuition)}`] : []);
  F('money', net >= 0 ? '💰' : '💸', net >= 0 ? `{חסכת|חסכת} ${kshekel(net)}` : `{הפסדת|הפסדת} ${kshekel(-net)}`,
    `נכנסו ${kshekel(b.income)}, יצאו ${kshekel(out)} (${parts.join(', ')}). רמת חיים: ${LIFESTYLE[P.life].n}.` + (S.money < 0 ? ` מינוס של ${kshekel(-S.money)} מתוך מסגרת של ${kshekel(creditLimit(S))}.` : ''));
  const lines = [];
  for (const [r, p] of Object.entries(now.ppl)) {
    if (r === 'boss' || r === 'coworker' || r === 'rm' || r === 'ex' || r === 'oldfriend') continue;
    const was = ys.ppl[r]; if (!was) continue;
    const d = Math.round(p.close - was.close);
    if (Math.abs(d) < 4) continue;
    const famRole = r !== 'friend';
    const why = d < 0 ? (famRole ? (P.love < 15 ? 'כמעט לא היה זמן למשפחה' : 'השנה לקחה אתכם למקומות אחרים') : (P.friends < 12 ? 'לא היה זמן לחברים' : 'פחות נפגשתם'))
                      : (famRole ? 'הזמן שהקדשת עשה את שלו' : 'נפגשתם, דיברתם, הייתם שם');
    lines.push(`${p.name} ${d > 0 ? '❤️+' + d : '💔' + d} · ${why}`);
  }
  if (lines.length) F('people', '👥', 'האנשים שלך', lines.join('\n'));
  if (S.stress > 65) F('body', '🔥', `לחץ ${Math.round(S.stress)}`, P.work >= 50 ? 'יותר מחצי מהזמן הלך לעבודה.' : S.kids ? 'ילדים, עבודה, ובלי רגע לנשום.' : S.money < 0 ? 'המינוס לא נותן לישון.' : 'השנה הייתה עמוסה.');
  if (Math.abs(S.health - ys.health) >= 4) F('body', S.health > ys.health ? '💪' : '🩺', `בריאות ${Math.round(S.health)}`, S.health > ys.health ? (P.health >= 15 ? 'ספורט קבוע עושה את שלו.' : 'שנה טובה לגוף.') : (P.health < 8 ? 'כמעט לא היה זמן לגוף.' : 'הגוף מרגיש את הלחץ.'));
  const n0 = S.feed.length;
  news(S);
  for (let q = n0; q < S.feed.length; q++) S.feed[q].k = 'news';
}

// חדשות מהחיים של האנשים שלך
function news(S) {
  const items = NEWS.filter(n => { const p = n.who === 'kid' ? null : who(S, n.who); return (n.who === 'kid' || (p && !isCold(S, n.who))) && !(S.newsSeen || []).includes(n.id + (n.who === 'kid' ? '' : '')) && n.if(S, p); });
  const kidNews = [];
  S.children.forEach((k, i) => { const a = kidAge(S, k) + 1; const m = KID_MILESTONES[a]; if (m) kidNews.push({ k, i, m }); });
  kidNews.forEach(({ k, m }) => feed(S, k.g === 'f' ? '👧' : '👦', k.name, m[k.g === 'f' ? 1 : 0]));
  const pickN = items.sort(() => rnd() - 0.5).slice(0, rnd() < 0.5 ? 1 : 2);
  for (const n of pickN) {
    (S.newsSeen ||= []).push(n.id);
    const p = who(S, n.who);
    const t = (typeof n.t === 'function' ? n.t(S, p) : n.t).replace(/@/g, p.name).replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a, b2) => (p.g === 'f' ? b2 : a));
    feed(S, n.e, p.name, t);
    if (n.do) n.do(S, p);
  }
}
const KID_MILESTONES = {
  1: ['עשה את הצעדים הראשונים. נפל, קם, צחק.', 'עשתה את הצעדים הראשונים. נפלה, קמה, צחקה.'],
  3: ['אמר את המשפט הראשון: "לא רוצה."', 'אמרה את המשפט הראשון: "לא רוצה."'],
  4: ['התחיל גן. בכה רק ביום הראשון.', 'התחילה גן. בכתה רק ביום הראשון.'],
  9: ['קיבל טלפון ראשון. נעלם לתוכו.', 'קיבלה טלפון ראשון. נעלמה לתוכו.'],
  12: ['כמעט בגובה שלך.', 'כמעט בגובה שלך.'],
  15: ['הביא הביתה חברה ראשונה. אף אחד לא אמר כלום.', 'הביאה הביתה חבר ראשון. אף אחד לא אמר כלום.'],
  17: ['עבר טסט. המפתחות של האוטו כבר לא שלך.', 'עברה טסט. המפתחות של האוטו כבר לא שלך.'],
  21: ['השתחרר מהצבא. אותו גיל שהיית {אתה|את} בהתחלה.', 'השתחררה מהצבא. אותו גיל שהיית {אתה|את} בהתחלה.'],
};
const NEWS = [
  { id: 'f_move', who: 'friend', e: '📦', if: (S, p) => S.age > 23 && !p.abroad, t: '@ [עבר|עברה] לגור ברמת גן. "דירה עם מרפסת!"' },
  { id: 'f_study', who: 'friend', e: '📚', if: (S, p) => S.age > 24 && !p.abroad, t: '@ [התחיל|התחילה] ללמוד משפטים. בגיל הזה.' },
  { id: 'f_love', who: 'friend', e: '💞', if: (S, p) => S.age > 24 && !p.married && !p.engaged && !p.partnered, t: '@ [התאהב|התאהבה]. מעלה סטוריז כל שעה.', do: (S, p) => { p.partnered = true; } },
  { id: 'f_abroad', who: 'friend', e: '✈️', if: (S, p) => S.age > 28 && !p.abroad && !p.wasAbroad, t: '@ [קיבל|קיבלה] רילוקיישן לאמסטרדם. מבטיח[|ה] לבקר.', do: (S, p) => { p.close = clamp(p.close - 8); p.loc = 'abroad:אמסטרדם'; p.abroad = true; p.wasAbroad = true; } },
  { id: 'f_back', who: 'friend', e: '🏠', if: (S, p) => p.abroad && (S.newsSeen || []).includes('f_abroad'), t: '@ [חזר|חזרה] לארץ. "התגעגעתי לחומוס."', do: (S, p) => { p.close = clamp(p.close + 6); p.loc = S.region; p.abroad = false; } },
  { id: 'f_baby', who: 'friend', e: '🍼', if: (S, p) => S.age > 28 && (p.married || p.partnered) && !p.divorced, t: 'ל@ נולד תינוק. התמונות בקבוצה לא נגמרות.', do: (S, p) => { p.kids = 1; } },
  { id: 'f_band', who: 'friend', e: '🎸', if: (S, p) => S.age > 30 && !p.abroad, t: '@ [פתח|פתחה] להקה. ההופעה הראשונה בבר בפלורנטין.' },
  { id: 'f_divorce', who: 'friend', e: '💔', if: (S, p) => S.age > 33 && p.married && !p.divorced, t: '@ [התגרש|התגרשה]. ביקש[|ה] לבוא לדבר.', do: (S, p) => { p.married = false; p.divorced = true; } },
  { id: 's_engaged', who: 'sib', e: '💍', if: (S, p) => S.age > 23 && !p.married && !p.engaged && !S.seen.sib_wedding, t: '@ [התארס|התארסה]. אמא כבר מתכננת את האולם.', do: (S, p) => { p.engaged = true; } },
  { id: 's_job', who: 'sib', e: '💼', if: S => S.age > 24 && S.seen.sib_biz == null, t: '@ [התחיל|התחילה] עבודה חדשה. סוף סוף משהו [שהוא|שהיא] [אוהב|אוהבת].' },
  { id: 's_apt', who: 'sib', e: '🏠', if: (S, p) => S.age > 28 && !p.crashing, t: '@ [קנה|קנתה] דירה. ההורים עזרו. אף אחד לא מדבר על זה.', do: (S, p) => { p.ownsHome = true; } },
  { id: 's_fight', who: 'sib', e: '😤', t: '@ [רב|רבה] עם אבא. שוב. ו{אתה|את} באמצע.', if: S => S.age > 26 && !!who(S, 'dad') && !who(S, 'dad').dementia },
  { id: 'm_pension', who: 'mom', e: '🌷', if: S => S.age > 30, t: 'אמא יצאה לפנסיה. נרשמה לחוג קרמיקה ולחוג ספרדית.' },
  { id: 'm_fb', who: 'mom', e: '📱', if: S => S.age > 22, t: 'אמא גילתה את הסטוריז. מגיבה על כל אחד.' },
  { id: 'm_trip', who: 'mom', e: '🧳', if: S => S.age > 33 && !!who(S, 'dad') && !who(S, 'dad').dementia, t: 'ההורים טסו לפורטוגל. אבא שלח 300 תמונות של אריחים.' },
  { id: 'd_bike', who: 'dad', e: '🚲', if: (S, p) => S.age > 25 && !!who(S, 'mom') && !p.dementia, t: 'אבא קנה אופניים חשמליים. אמא לא מדברת איתו.' },
  { id: 'd_knee', who: 'dad', e: '🦵', if: (S, p) => S.age > 34 && !p.dementia, t: 'אבא עבר ניתוח בברך. מתלונן, אבל מחייך.' },
  { id: 'd_grand', who: 'dad', e: '👴', if: (S, p) => S.kids > 0 && kidAge(S, S.children[0]) >= 5 && !p.dementia, t: S => `אבא לימד את ${S.children[0].name} לדוג. חזרו בלי דגים ומאושרים.` },
  { id: 'p_promo', who: 'partner', e: '📈', if: S => true, t: '@ [קיבל|קיבלה] קידום. חגגתם בסושי.', do: S => { S.partnerIncome = Math.round((S.partnerIncome || 9000) * 1.12); } },
  { id: 'p_hobby', who: 'partner', e: '🎨', if: S => true, t: '@ [התחיל|התחילה] לצייר. הסלון מלא בקנבסים.' },
  { id: 'p_fired', who: 'partner', e: '📉', if: S => S.age > 28, t: '@ [פוטר|פוטרה]. חודשיים עד שנמצאה עבודה חדשה.', do: S => { S.money -= 15000; } },
  { id: 'p_run', who: 'partner', e: '🏃', if: S => S.age > 30, t: '@ [רץ|רצה] מרתון. בכית בקו הסיום.' },
];

export function endGame(S, why) {
  if (S.job) leaveJob(S, null);
  S.ended = true;
  S.endWhy = why;
  S.screen = { kind: 'end' };
}

const spread = (a, n) => (a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]));
// סיכום חיים לפי הנתונים
export function lifeSummary(S) {
  const nw = netWorth(S);
  const jobs = S.jobsHeld;
  const domainsSeen = [...new Set(jobs.map(j => j.d))];
  let headline;
  if (S.peak && S.peak.salary > 60000) headline = '{הגעת|הגעת} לפסגה';
  else if (domainsSeen.length >= 4) headline = 'חיים של כמה קריירות';
  else if (S.happiness >= 70) headline = 'חיים טובים, בקצב {שלך|שלך}';
  else if (nw > 4000000) headline = 'ביטחון כלכלי מלא';
  else if (jobs.length && jobs.every(j => j.d === jobs[0].d)) headline = 'נאמנות למקצוע אחד';
  else headline = 'דרך משלך';
  const people = [];
  const P = S.people || {};
  if (P.partner) people.push({ e: '❤️', name: P.partner.name, close: P.partner.close, note: S.married ? 'נשואים' : 'ביחד' });
  (S.children || []).forEach(k => people.push({ e: k.g === 'f' ? '👧' : '👦', name: k.name, close: k.close, note: `${k.g === 'f' ? 'בת' : 'בן'} ${kidAge(S, k)}` }));
  if (P.friend) people.push({ e: '🤜', name: P.friend.name, close: P.friend.close, note: 'מהצבא' });
  if (P.sib) people.push({ e: '🧑‍🤝‍🧑', name: P.sib.name, close: P.sib.close, note: P.sib.g === 'f' ? 'אחות' : 'אח' });
  const close = people.filter(p => p.close >= 60).length;
  if (close >= 4) headline = '{מוקף|מוקפת} באנשים שאוהבים אותך';
  else if (S.memories && S.memories.length >= 14 && S.happiness >= 60) headline = 'חיים מלאים';
  return { headline: g(S, headline), nw, jobs, domainsSeen, people, memories: spread(S.memories || [], 12) };
}

export function careersVisitedKey(j) { return `${j.d}|${j.spec}|${j.role}|${j.lvl}|${j.sector}`; }

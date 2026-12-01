// מנוע המשחק — בלי DOM, כדי שאפשר יהיה להריץ אותו גם בבדיקות ובאפליקציה בעתיד.
import { DOMAINS, ROLES, SECTORS, ARMY_RANKS, QUALS, ANY_DEGREE, specName, specReq, clusterOf, clusterImg } from './careers.js';
import { checkAch } from './goals.js';
import { STORY, ARMY_TRACKS, REGIONS, FAMILIES, BAGRUT } from './events.js';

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
    .replace(/%(\w+)%/g, (_, k) => fill(S, k));
}

// ---------- אנשים ----------
export const NAMES = {
  m: ['עומר', 'איתי', 'יונתן', 'דניאל', 'נועם', 'אורי', 'עידו', 'רועי', 'אלון', 'תומר', 'יואב', 'אביב', 'אמיר', 'מתן', 'גיא', 'אסף', 'שחר', 'ניר', 'עמית', 'אלמוג', 'יאיר', 'בן', 'אדם', 'אריאל', 'אליה', 'נדב', 'רז', 'אופיר'],
  f: ['נועה', 'מאיה', 'שירה', 'תמר', 'יעל', 'רוני', 'מיכל', 'הדר', 'אור', 'עדי', 'שני', 'גל', 'דנה', 'אביגיל', 'טל', 'ענבל', 'קרן', 'שקד', 'אגם', 'ליה', 'הילה', 'רותם', 'אלה', 'נגה', 'שחר', 'עלמה', 'אורין'],
};
const AV = { sib: ['sib_m', 'sib_f'], friend: ['friend_m', 'friend_f'], boss: ['boss_m', 'boss_f'], coworker: ['co_m', 'co_f'], rm: ['co_m', 'co_f'], oldfriend: ['friend_m', 'friend_f'] };
export const avatarFor = (role, gg) => (AV[role] ? AV[role][gg === 'f' ? 1 : 0] : null);
export function newPerson(S, role, gender, extra = {}) {
  const gg = gender || pick(['m', 'f']);
  extra = { img: avatarFor(role, gg), ...extra };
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
    case 'one': return { m: 'מישהו', f: 'מישהי', b: 'מישהו או מישהי' }[S.attract] || 'מישהו';
    case 'spouse': return { m: 'בן זוג', f: 'בת זוג', b: 'בן או בת זוג' }[S.attract] || 'בן זוג';
    case 'salary': return j ? shekel(j.salary) : '';
    default: return '';
  }
}
const gl = (S, pair) => pair.split('|')[S.gender === 'f' ? 1 : 0];

export function levelTitle(S, j) {
  if (j.sector === 'army') return gl(S, ARMY_RANKS[j.ladder || 'nco'][j.lvl]);
  return gl(S, ROLES[j.role].lv[j.lvl]);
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
    city: REGIONS[region].n, region, family, bagrut, track: null, attract: o.attract || (o.gender === 'f' ? 'm' : 'f'),
    charm: ri(40, 72), dream: null, ach: [], fails: [],
    age: o.gender === 'f' ? 20 : 21, year: 2026,
    money: FAMILIES[family].money, apt: BAGRUT[bagrut].apt + ri(-8, 8),
    health: 82, happiness: 62, network: 15, reputation: 8, stress: 22,
    skills: {}, quals: [], tags: [],
    job: null, study: null, studentJob: null, home: 'parents', partner: false, married: false, kids: 0,
    property: 0, mortgage: 0, mortgagePay: 0, pension: 0, sideIncome: 0,
    jobsHeld: [], log: [], seen: {}, queue: ['service'], screen: null, ended: false, peak: null,
    people: {}, children: [], memories: [], momentDone: false,
  };
  S.people.mom = { role: 'mom', g: 'f', name: 'אמא', close: 72, alive: true, img: 'mom' };
  S.people.dad = { role: 'dad', g: 'm', name: 'אבא', close: 64, alive: true, img: 'dad' };
  S.img = o.gender === 'f' ? 'me_f' : 'me_m';
  S.chats = {};
  S.people.sib = newPerson(S, 'sib', null, { close: 58, older: rnd() < 0.5 });
  nextScreen(S);
  return S;
}

export function applyTrack(S, key) {
  const t = ARMY_TRACKS[key];
  S.track = key;
  S.age += t.extraYears || 0;
  S.money += t.deposit || 12000;
  S.health = clamp(S.health + (t.health || 0));
  S.network = clamp(S.network + (t.network || 0));
  S.tags.push('army:' + key, ...(t.tags || []));
  if (t.officer || (key !== 'national' && rnd() < 0.2)) { S.tags.push('officer'); S.age += t.officer ? 0 : 1; S.network = clamp(S.network + 8); S.reputation += 5; }
  for (const [d, v] of Object.entries(t.skills || {})) S.skills[d] = v;
  S.people.friend = newPerson(S, 'friend', rnd() < 0.6 ? S.gender : null, { close: 75 });
  if (key === 'combat' || key === 'pilot') S.people.fallen = newPerson(S, 'fallen', S.gender, { close: 0 });
  addLog(S, g(S, `שירות: ${t.n}${has(S, 'officer') && !t.officer ? ' · {קצין|קצינה}' : ''}`));
}

export const has = (S, tag) => S.tags.includes(tag);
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

export function netWorth(S) { return S.money + S.property - S.mortgage; }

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

export function setJob(S, j) {
  if (S.job) leaveJob(S, null);
  S.job = { ...j, years: 0, startAge: S.age };
  S.people.boss = (j.role === 'ind' || j.role === 'own') ? null : newPerson(S, 'boss', null, { close: 50 });
  S.people.coworker = (j.role === 'ind' || j.sector === 'army') ? null : newPerson(S, 'coworker', null, { close: 45 });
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
}
export function promote(S, n = 1) {
  const j = S.job; if (!j) return;
  j.lvl = clamp(j.lvl + n, 0, 5);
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

// ---------- אירועים ----------
function condOk(S, c) {
  if (!c) return true;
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
function chooseStory(S) {
  while (S.queue.length) {
    const id = S.queue.shift();
    const e = storyById(id);
    if (e && condOk(S, e.if)) return e;
  }
  // רגע מהחיים לפני ההחלטה הגדולה של השנה
  if (!S.momentDone && S.track && rnd() < 0.62) {
    S.momentDone = true;
    const ms = STORY.filter(e => e.m && !e.forced && condOk(S, e.if) && fresh(S, e));
    const m = wpick(ms, e => (typeof e.w === 'function' ? e.w(S) : e.w ?? 1));
    if (m) return m;
  }
  if (!S.job && !S.study) return storyById('unemployed');
  const cands = STORY.filter(e => !e.forced && !e.m && condOk(S, e.if)
    && !(e.once && S.seen[e.id] != null)
    && (S.seen[e.id] == null || S.age - S.seen[e.id] >= (e.cool || 4)));
  const e = wpick(cands, e => (typeof e.w === 'function' ? e.w(S) : e.w ?? 1));
  return e || storyById('quiet_year');
}

export function nextScreen(S) {
  if (S.age >= END_AGE) return endGame(S, 'retire');
  const e = chooseStory(S);
  S.seen[e.id] = S.age;
  const data = e.init ? e.init(S) : {};
  if (e.if && e.if.kidAge && data.kid == null) {
    const idx = (S.children || []).map((k, i) => [k, i]).filter(([k]) => kidAge(S, k) >= e.if.kidAge[0] && kidAge(S, k) <= e.if.kidAge[1]).map(([, i]) => i);
    data.kid = pick(idx);
  }
  S.screen = { kind: 'story', id: e.id, data };
}

// בחירות של אירוע: נשמרות כמזהה, נבנות מחדש בהצגה (כדי שאפשר יהיה לשמור משחק)
export function storyView(S) {
  const e = storyById(S.screen.id);
  const data = S.screen.data;
  S._kid = data.kid;
  const val = (v, ...a) => (typeof v === 'function' ? v(S, ...a) : v);
  const choices = val(e.choices, data)
    .filter(c => !c.if || c.if(S, data))
    .map(c => {
      const off = c.off ? c.off(S, data) : false;
      return { ...c, t: g(S, c.t), off, need: off && c.need ? c.need : '',
               p: c.chance != null ? val(c.chance, data) : null, cost: c.cost || 0 };
    });
  const wr = e.who ? val(e.who, data) : null;
  const w = wr ? who(S, wr) : null;
  const key = !w ? null : wr === 'kid' ? 'kid' + (data.kid ?? S.children.length - 1) : wr;
  let img = val(e.img, data) || null;
  if (!img && (e.tone === 'career' || e.tone === 'crisis') && S.job) img = clusterImg(S.job);
  if (!img && e.tone === 'life' && !e.m) img = REGIONS[S.region].img;
  return { e: e.e || '✨', who: w ? { name: w.name, role: w.role, close: w.close, img: w.img || null, key } : null, moment: !!e.m,
           id: e.id, img, msg: e.msg ? g(S, val(e.msg, data)) : '', data,
           title: g(S, val(e.title, data)), text: g(S, val(e.text, data) || ''), tone: e.tone || 'career', grid: !!e.grid, choices };
}

function snapshot(S) {
  const ppl = {};
  for (const [r, p] of Object.entries(S.people || {})) if (p && p.alive !== false && r !== 'fallen') ppl[r] = { name: p.name, close: p.close };
  (S.children || []).forEach((k, i) => { ppl['kid' + i] = { name: k.name, close: k.close }; });
  return { money: netWorth(S), health: S.health, happiness: S.happiness, network: S.network, reputation: S.reputation, stress: S.stress, ppl };
}

export function choose(S, idx) {
  const sc = S.screen;
  if (sc.kind === 'story') {
    const view = storyView(S);
    const ev = storyById(sc.id);
    const c = view.choices[idx];
    if (!c || c.off) return;
    S._kid = sc.data.kid;
    S._evImg = view.img;
    const before = snapshot(S);
    let text = '';
    S._next = null;
    if (c.chance != null) {
      const p = typeof c.chance === 'function' ? c.chance(S, sc.data) : c.chance;
      const win = rnd() < p;
      S._won = win;
      const branch = win ? c.win : c.lose;
      text = runBranch(S, branch, sc.data);
    } else {
      text = runBranch(S, c, sc.data);
    }
    checkAch(S);
    if (S.ended) { S.screen = { kind: 'end' }; return; }
    if (!text && c.stay && !S._next) { nextScreen(S); return; }
    if (S._next) { S.screen = { ...S._next, prevText: g(S, text) }; S._next = null; return; }
    S.screen = { kind: 'outcome', e: (c.chance != null ? (S._won ? '✅' : '❌') : c.e) || '✨', text: g(S, text), before, year: !c.stay && !ev.m };
    return;
  }
  if (sc.kind === 'offers') {
    const before = snapshot(S);
    if (idx < sc.offers.length) {
      const j = sc.offers[idx];
      setJob(S, j);
      if (sc.onTake === 'abroad') { tag(S, 'abroad'); S.happiness -= 4; }
      S.screen = { kind: 'outcome', e: '🎉', text: g(S, '{התקבלת|התקבלת}!'), job: true, before, year: true };
    } else {
      const t = sc.declineText || 'אולי בפעם הבאה.';
      if (sc.declineEff) applyEff(S, sc.declineEff);
      S.screen = { kind: 'outcome', text: g(S, t), before, year: true };
    }
    return;
  }
  if (sc.kind === 'study') {
    const before = snapshot(S);
    if (idx < sc.options.length) {
      const q = sc.options[idx];
      const p = admitChance(S, q);
      if (rnd() < p) {
        if (S.job && !sc.evening) leaveJob(S, '{עזבת|עזבת} את העבודה כדי ללמוד.');
        startStudy(S, q, sc.evening);
        S.screen = { kind: 'outcome', e: '🎓', text: g(S, `{התקבלת|התקבלת} ל${QUALS[q].s || QUALS[q].n}!`), before, year: true };
      } else {
        S.apt += 3;
        S.happiness -= 6;
        S.screen = { kind: 'outcome', e: '📭', text: g(S, 'לא {התקבלת|התקבלת} הפעם.'), before, year: true };
      }
    } else {
      S.screen = { kind: 'outcome', e: '👌', text: 'בפעם אחרת.', before, year: true };
    }
    return;
  }
  if (sc.kind === 'outcome') {
    if (sc.year) endYear(S);
    if (!S.ended) nextScreen(S);
    return;
  }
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
  if (e.skill) for (const [d, v] of Object.entries(e.skill)) addSkill(S, d, v);
  if (e.skillJob && S.job) addSkill(S, S.job.d, e.skillJob);
  if (e.tag) [].concat(e.tag).forEach(t => tag(S, t));
  if (e.untag) [].concat(e.untag).forEach(t => untag(S, t));
  if (e.like && S.job) S.job.like += e.like;
  if (e.salaryPct && S.job) { S.job.bonus = (S.job.bonus || 1) * (1 + e.salaryPct / 100); S.job.salary = salaryOf(S.job); }
  if (e.queue) S.queue.push(...[].concat(e.queue));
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
  setJob, leaveJob, promote, startStudy, addLog, tag, untag, makeOffer, salaryOf, jobTitle, newPerson, remember, closeAdd,
};

// ---------- סוף שנה ----------
export function netOf(gross) {
  // קירוב גס למס הכנסה + ביטוח לאומי + פנסיה
  const f = gross < 7000 ? 0.9 : gross < 12000 ? 0.83 : gross < 20000 ? 0.76 : gross < 35000 ? 0.68 : gross < 60000 ? 0.62 : 0.56;
  return gross * f;
}

export function yearBudget(S) {
  const R = REGIONS[S.region];
  const housing = S.home === 'parents' ? 1200 : S.home === 'shared' ? 3600 * R.cost
    : S.home === 'rent' ? 5200 * R.cost : S.home === 'own' ? S.mortgagePay : 1200;
  let living = 3600 + (S.partner ? 2500 : 0) + S.kids * 2900 + (S.age > 30 ? 1200 : 0);
  let income = 0;
  const j = S.job;
  if (j) {
    let gross = j.salary;
    const vol = ROLES[j.role].volatile;
    if (vol) gross *= (j.luck ?? 1);
    if (j.paused) gross *= 0.6;
    income += netOf(gross);
  }
  if (S.study) income += S.studentJob === 'field' ? 6500 : S.studentJob === 'shift' ? 4200 : S.studentJob === 'parents' ? 2500 : 0;
  if (S.partner) income += S.partnerIncome || 9000;
  income += S.pension + S.sideIncome;
  // רמת החיים עולה עם ההכנסה: רכב, חופשות, מסעדות
  living += Math.max(0, income - 9000) * 0.38;
  const tuition = S.study ? QUALS[S.study.q].cost : 0;
  return { income: income * 12, housing: housing * 12, living: living * 12, tuition };
}

export function endYear(S) {
  const j = S.job;
  // תנודות הכנסה לעצמאים ובעלי עסקים
  if (j && ROLES[j.role].volatile) {
    const vol = ROLES[j.role].volatile;
    const edge = (skill(S, j.d) - 40) / 200 + (S.network - 40) / 400;
    j.luck = clamp(1 + (rnd() - 0.5) * 2 * vol + edge, 0.25, 2.2);
  }
  const b = yearBudget(S);
  S.money += b.income - b.housing - b.living - b.tuition;
  S.lastBudget = b;

  // חסכונות/חובות
  if (S.money > 0) S.money *= 1.03; else S.money *= 1.06;
  if (S.property) {
    S.property *= 1.035;
    if (S.mortgage > 0) S.mortgage = Math.max(0, S.mortgage - S.mortgagePay * 12 * 0.55);
    if (S.mortgage === 0 && S.mortgagePay) { S.mortgagePay = 0; addLog(S, 'סיימת לשלם את המשכנתא.'); }
  }

  // מיומנויות ומוניטין
  if (j) {
    const gain = Math.max(1, 8 - skill(S, j.d) / 14) * (j.role === 'mgr' ? 0.6 : 1);
    addSkill(S, j.d, gain);
    if (j.role === 'mgr' || j.role === 'own') addSkill(S, 'business', 2);
    S.network = clamp(S.network + 1.5 + j.lvl * 0.5);
    S.reputation = clamp(S.reputation + 0.3 + j.lvl * 0.35 - (S.reputation > 60 ? 0.6 : 0));
    j.years++;
    if (j.paused) j.paused = false;
  } else if (!S.study) {
    S.network = clamp(S.network - 1);
  }
  if (S.study) {
    const Q = QUALS[S.study.q];
    for (const [d, v] of Object.entries(Q.grants)) addSkill(S, d, v / (Q.years + 1));
    if (S.studentJob === 'field') S.network = clamp(S.network + 3);
    S.study.left--;
    if (S.study.left <= 0) {
      S.quals.push(S.study.q);
      S.lastQual = S.study.q;
      for (const [d, v] of Object.entries(Q.grants)) addSkill(S, d, v * 0.5);
      if (S.study.q === 'adv:mba') S.network = clamp(S.network + 10);
      addLog(S, `🎓 ${Q.s || Q.n}`);
      remember(S, '🎓', `{סיימת|סיימת} ${Q.s || Q.n}`, 'm_grad');
      S.study = null;
      if (S.studentJob !== 'keep') S.queue.unshift('graduated');
      S.studentJob = null;
    }
  }

  // לחץ, בריאות ואושר
  const RG = REGIONS[S.region];
  let st = 15 + S.kids * 3 + (S.money < 0 ? 12 : 0) + (S.study ? (S.study.evening ? 14 : 8) : 0) + (j && j.sector !== 'abroad' ? RG.commute : 0);
  if (j) st += DOMAINS[j.d].stress + ROLES[j.role].stress + SECTORS[j.sector].stress + j.lvl * 2;
  if (!j && !S.study && S.age > 23) st += 10;
  S.stress = clamp(S.stress + (st - S.stress) * 0.45);
  const aging = S.age > 45 ? (S.age - 45) / 18 : 0;
  S.health = clamp(S.health - Math.max(0, S.stress - 55) / 4 - aging + (S.stress < 40 ? 1.5 : 0));
  // אנשים: קשר שלא משקיעים בו נחלש
  const decay = { mom: 2, dad: 2, sib: 2, friend: 3, partner: 2.5, boss: 0, coworker: 1 };
  for (const [r, p] of Object.entries(S.people)) if (p && p.alive !== false && decay[r]) p.close = clamp(p.close - decay[r] + (r === 'partner' && S.stress < 45 ? 1.5 : 0));
  S.children.forEach(k => { const a = kidAge(S, k); k.close = clamp(k.close - (a >= 13 && a <= 19 ? 3 : 1)); });
  const near = [...Object.entries(S.people).filter(([r, p]) => p && p.alive !== false && ['mom', 'dad', 'sib', 'friend', 'partner'].includes(r)).map(([, p]) => p.close), ...S.children.map(k => k.close)];
  const bond = near.length ? near.reduce((a, b) => a + b, 0) / near.length : 40;
  let ht = 46 + RG.nature * 0.8 + (bond - 50) * 0.3 + (S.partner ? 6 : 0) + Math.min(S.kids, 3) * 2 - (S.stress - 40) * 0.35 + (S.money < 0 ? -10 : 0) + (S.health < 50 ? -10 : 0);
  if (j) ht += j.like * 0.8 + (j.years > 6 && j.lvl < 2 ? -6 : 0);
  else if (!S.study && S.age > 23) ht -= 12;
  S.happiness = clamp(S.happiness + (ht - S.happiness) * 0.35);

  S.age++; S.year++;
  S.momentDone = false;
  const P = S.people;
  if (P.partner && P.partner.close < 25 && (S.seen.couple_crisis == null || S.age - S.seen.couple_crisis >= 3)) S.queue.push('couple_crisis');
  if (P.friend && P.friend.close < 22 && S.seen.friend_drift == null) S.queue.push('friend_drift');
  if (S.money < -100000 && (S.seen.debt == null || S.age - S.seen.debt >= 4) && !S.queue.includes('debt')) S.queue.unshift('debt');
  if (S.health < 25) S.queue.unshift('health_crisis');
  if (S.money < -250000 && !S.queue.includes('bankruptcy') && (S.seen.bankruptcy == null || S.age - S.seen.bankruptcy >= 6)) S.queue.unshift('bankruptcy');
  if (S.stress >= 86 && S.job && !S.queue.includes('collapse') && (S.seen.collapse == null || S.age - S.seen.collapse >= 4)) S.queue.unshift('collapse');
  checkAch(S);
  if (S.health <= 3) { S.health = 0; return endGame(S, 'health_end'); }
  if (S.age >= END_AGE) endGame(S, 'retire');
}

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

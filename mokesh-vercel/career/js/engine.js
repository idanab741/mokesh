// מנוע המשחק — בלי DOM, כדי שאפשר יהיה להריץ אותו גם בבדיקות ובאפליקציה בעתיד.
import { DOMAINS, ROLES, SECTORS, ARMY_RANKS, QUALS, ANY_DEGREE, specName, specReq } from './careers.js';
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
export const shekel = n => (n < 0 ? '-' : '') + '₪' + Math.round(Math.abs(n)).toLocaleString('he-IL');

// מגדר: "{אתה|את}" → לפי הדמות. גם "חזק|חזקה" בכותרות דרגה.
export function g(S, text) {
  if (!text) return '';
  const i = S.gender === 'f' ? 1 : 0;
  return text
    .replace(/\{([^{}|]*)\|([^{}]*)\}/g, (_, a, b) => (i ? b : a))
    .replace(/%(\w+)%/g, (_, k) => fill(S, k));
}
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
export function createCharacter(o) {
  const t = ARMY_TRACKS[o.army];
  const fam = FAMILIES[o.family];
  const S = {
    v: 1, name: o.name || (o.gender === 'f' ? 'נועה' : 'איתי'), gender: o.gender,
    region: o.region, family: o.family, bagrut: o.bagrut, track: o.army,
    age: (o.gender === 'f' ? 20 : 21) + (o.officer ? 1 : 0) + (t.extraYears || 0),
    year: 2026,
    money: fam.money + (t.deposit || 12000),
    apt: BAGRUT[o.bagrut].apt + ri(-8, 8),
    health: 82 + (t.health || 0), happiness: 62, network: 15 + (t.network || 0) + (o.officer ? 8 : 0),
    reputation: 8 + (o.officer ? 5 : 0), stress: 22,
    skills: {}, quals: [], tags: ['army:' + o.army, ...(t.tags || [])],
    job: null, study: null, studentJob: null, home: 'parents', partner: false, married: false, kids: 0,
    property: 0, mortgage: 0, mortgagePay: 0, pension: 0, sideIncome: 0,
    jobsHeld: [], log: [], seen: {}, queue: ['release'], screen: null, ended: false, peak: null,
  };
  if (o.officer || t.officer) S.tags.push('officer');
  for (const [d, v] of Object.entries(t.skills || {})) S.skills[d] = v;
  addLog(S, g(S, `{השתחררת|השתחררת} מ${t.n}. ` + REGIONS[S.region].n + ', ' + fam.n + '.'));
  nextScreen(S);
  return S;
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
const CITIES = ['תל אביב', 'ירושלים', 'חיפה', 'באר שבע', 'ראשון לציון', 'נתניה', 'אשדוד', 'פתח תקווה', 'כרמיאל', 'אילת'];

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
    case 'pub': return pick(PUB[d] || ['עיריית ' + pick(CITIES), 'רשות מקומית', 'חברה ממשלתית']);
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
  const j = { d, spec, role, lvl, sector, bonus: 0.92 + rnd() * 0.2, years: 0, like: ri(-8, 14) };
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
  S.job.salary = salaryOf(S.job);
  if (j.d === 'law' && !has(S, 'bar')) tag(S, 'bar_pending');
  if (j.d === 'accounting' && hasQual(S, 'deg:acc') && !has(S, 'cpa')) tag(S, 'cpa_pending');
  addLog(S, g(S, `{התחלת|התחלת} לעבוד: ${jobTitle(S, S.job)} — ${S.job.company}`));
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
  addLog(S, g(S, `{התחלת|התחלת} ללמוד: ${Q.n}${evening ? ' (בערבים)' : ''}`));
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
  if (c.test && !c.test(S)) return false;
  return true;
}

export function storyById(id) { return STORY.find(e => e.id === id); }

function chooseStory(S) {
  while (S.queue.length) {
    const id = S.queue.shift();
    const e = storyById(id);
    if (e && condOk(S, e.if)) return e;
  }
  if (!S.job && !S.study) return storyById('unemployed');
  const cands = STORY.filter(e => !e.forced && condOk(S, e.if)
    && !(e.once && S.seen[e.id] != null)
    && (S.seen[e.id] == null || S.age - S.seen[e.id] >= (e.cool || 4)));
  const e = wpick(cands, e => (typeof e.w === 'function' ? e.w(S) : e.w ?? 1));
  return e || storyById('quiet_year');
}

export function nextScreen(S) {
  if (S.age >= END_AGE) return endGame(S, 'retire');
  const e = chooseStory(S);
  S.seen[e.id] = S.age;
  S.screen = { kind: 'story', id: e.id, data: e.init ? e.init(S) : {} };
}

// בחירות של אירוע: נשמרות כמזהה, נבנות מחדש בהצגה (כדי שאפשר יהיה לשמור משחק)
export function storyView(S) {
  const e = storyById(S.screen.id);
  const data = S.screen.data;
  const choices = (typeof e.choices === 'function' ? e.choices(S, data) : e.choices)
    .filter(c => !c.if || c.if(S, data))
    .map(c => ({ ...c, t: g(S, c.t), hint: c.hint ? g(S, typeof c.hint === 'function' ? c.hint(S, data) : c.hint) : '',
                 off: c.off ? c.off(S, data) : false }));
  return {
    title: g(S, typeof e.title === 'function' ? e.title(S, data) : e.title),
    text: g(S, typeof e.text === 'function' ? e.text(S, data) : e.text),
    tone: e.tone || 'career', choices,
  };
}

function snapshot(S) {
  return { money: netWorth(S), health: S.health, happiness: S.happiness, network: S.network, reputation: S.reputation, stress: S.stress };
}

export function choose(S, idx) {
  const sc = S.screen;
  if (sc.kind === 'story') {
    const view = storyView(S);
    const c = view.choices[idx];
    if (!c || c.off) return;
    const before = snapshot(S);
    let text = '';
    S._next = null;
    if (c.chance != null) {
      const p = typeof c.chance === 'function' ? c.chance(S, sc.data) : c.chance;
      const win = rnd() < p;
      const branch = win ? c.win : c.lose;
      text = runBranch(S, branch, sc.data);
    } else {
      text = runBranch(S, c, sc.data);
    }
    if (S.ended) { S.screen = { kind: 'end' }; return; }
    if (S._next) { S.screen = { ...S._next, prevText: g(S, text) }; S._next = null; return; }
    S.screen = { kind: 'outcome', text: g(S, text), before, year: !c.stay };
    return;
  }
  if (sc.kind === 'offers') {
    const before = snapshot(S);
    if (idx < sc.offers.length) {
      const j = sc.offers[idx];
      setJob(S, j);
      if (sc.onTake === 'abroad') { tag(S, 'abroad'); S.happiness -= 4; }
      S.screen = { kind: 'outcome', text: g(S, `{קיבלת|קיבלת} את התפקיד: ${jobTitle(S, S.job)} ב${S.job.company}. שכר התחלתי ${shekel(S.job.salary)} ברוטו בחודש.`), before, year: true };
    } else {
      const t = sc.declineText || '{החלטת|החלטת} לא לקבל אף אחת מההצעות כרגע.';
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
        S.screen = { kind: 'outcome', text: g(S, `{התקבלת|התקבלת}! ${QUALS[q].n} — ${S.study.left} שנים, שכר לימוד ${shekel(QUALS[q].cost)} לשנה.`), before, year: true };
      } else {
        S.apt += 3;
        S.happiness -= 6;
        S.screen = { kind: 'outcome', text: g(S, `לא {התקבלת|התקבלת} ל${QUALS[q].n}. הציון לא הספיק. אפשר לנסות שוב בשנה הבאה או לבחור מסלול אחר.`), before, year: true };
      }
    } else {
      S.screen = { kind: 'outcome', text: g(S, '{החלטת|החלטת} לא להירשם ללימודים כרגע.'), before, year: true };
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
  setJob, leaveJob, promote, startStudy, addLog, tag, untag, makeOffer, salaryOf, jobTitle,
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
    S.reputation = clamp(S.reputation + 0.8 + j.lvl * 0.6);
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
      addLog(S, g(S, `{סיימת|סיימת} ${Q.n}.`));
      S.study = null;
      if (S.studentJob !== 'keep') S.queue.unshift('graduated');
      S.studentJob = null;
    }
  }

  // לחץ, בריאות ואושר
  let st = 15 + S.kids * 3 + (S.money < 0 ? 12 : 0) + (S.study ? (S.study.evening ? 14 : 8) : 0);
  if (j) st += DOMAINS[j.d].stress + ROLES[j.role].stress + SECTORS[j.sector].stress + j.lvl * 2;
  if (!j && !S.study && S.age > 23) st += 10;
  S.stress = clamp(S.stress + (st - S.stress) * 0.45);
  const aging = S.age > 45 ? (S.age - 45) / 18 : 0;
  S.health = clamp(S.health - Math.max(0, S.stress - 55) / 4 - aging + (S.stress < 40 ? 1.5 : 0));
  let ht = 52 + (S.partner ? 8 : 0) + Math.min(S.kids, 3) * 3 - (S.stress - 40) * 0.35 + (S.money < 0 ? -10 : 0) + (S.health < 50 ? -10 : 0);
  if (j) ht += j.like * 0.8 + (j.years > 6 && j.lvl < 2 ? -6 : 0);
  else if (!S.study && S.age > 23) ht -= 12;
  S.happiness = clamp(S.happiness + (ht - S.happiness) * 0.35);

  S.age++; S.year++;
  if (S.money < -80000 && (S.seen.debt == null || S.age - S.seen.debt >= 3) && !S.queue.includes('debt')) S.queue.unshift('debt');
  if (S.health < 25) S.queue.unshift('health_crisis');
  if (S.age >= END_AGE) endGame(S, 'retire');
}

export function endGame(S, why) {
  if (S.job) leaveJob(S, null);
  S.ended = true;
  S.endWhy = why;
  S.screen = { kind: 'end' };
}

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
  return { headline: g(S, headline), nw, jobs, domainsSeen };
}

export function careersVisitedKey(j) { return `${j.d}|${j.spec}|${j.role}|${j.lvl}|${j.sector}`; }

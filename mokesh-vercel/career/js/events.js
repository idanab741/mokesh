// תוכן המשחק. כל אירוע = כרטיס: אייקון, כותרת קצרה, שורה אחת, 2-4 כפתורים קצרים.
// טקסט: {זכר|נקבה} לפי הדמות, %title% %company% %spec% %city% (שם האזור), %one% (מישהו/מישהי), %spouse%.
// בחירה: { e, t, eff | do | chance+win/lose, cost (מוצג כתג), off+need (כפתור נעול) }
import { DOMAINS, QUALS } from './careers.js';
import { has, skill, hasQual, hasDegree, clamp, ri, pick, kshekel, netWorth, applyTrack, useDeposit, newPerson, who, fact, chose, agoText, yearsAgo, canAfford, netOf, salaryOf, shekel } from './engine.js';
import { LIFE } from './life.js';
import { MOMENTS } from './moments.js';
import { DRAMA } from './drama.js';
import { ARCS } from './arcs.js';
import { CORPS, unitName } from './army.js';
import { ABROAD, moveAbroad } from './abroad.js';
import { SURPRISES } from './surprises.js';
import { TRIP, DESTS as TRIP_DESTS } from './trip.js';
import { DATE } from './romance.js';
import { CH1, ch1Start, ch1Resume } from './chapter1.js';
import { PLOTS } from './plots.js';
import { SAGAS, sagaActive, sagaKey } from './sagas.js';
import { STAGES } from './stages.js';
import { LOVE2 } from './love2.js';
import { REWRITES } from './rewrites.js';
// מחליף טקסטים של אירוע קיים בלי לגעת באפקטים שלו
function rewrite(e, r) {
  const o = { ...e, ...r };
  delete o.tx; delete o.add;
  if ((r.tx || r.add) && Array.isArray(e.choices) && !r.choices) {
    o.choices = [...e.choices.map((c, i) => {
      const p = (r.tx || [])[i]; if (!p) return c;
      const n = { ...c };
      if (p.t) n.t = p.t; if (p.text) n.text = p.text; if (p.hint) n.hint = p.hint;
      if (p.win && c.win) n.win = { ...c.win, text: p.win };
      if (p.lose && c.lose) n.lose = { ...c.lose, text: p.lose };
      return n;
    }), ...(r.add || [])];
  }
  return o;
}

// מה כל מסלול שירות נותן אחרי הצבא (מוצג מתחת לבחירה)
export const TRACK_HINT = {
  combat: 'כושר, חברים לחיים ומענק שחרור גבוה. דלת לקבע, לאבטחה ולמילואים.',
  intel: 'ניתוח מידע תחת לחץ. דלת להייטק, לדאטה ולסייבר.',
  tech: 'שנה נוספת בשירות. הכי קרוב להייטק ביום שאחרי.',
  medic: 'רפואה בשטח. יתרון לסיעוד, לפרמדיק ולרפואה.',
  maint: 'מכונאות וחשמל. מקצוע ביד מהיום הראשון.',
  admin: 'ניהול ותפעול. יתרון בעסקים ובניהול.',
  edu: 'הדרכה וחינוך. יתרון בהוראה ובעבודה סוציאלית.',
  media: 'רדיו ודוברות. קשרים בתקשורת ובשיווק.',
  pilot: 'קורס טיס ו-6 שנות קבע. מוניטין גבוה, ואחר כך תעופה אזרחית.',
  national: 'שנה-שנתיים בקהילה. יתרון בחינוך, ברווחה ובעמותות.',
};
export const ARMY_TRACKS = {
  combat:  { e: '🪖', t: 'קרבי', n: 'שירות קרבי', skills: { security: 22 }, health: 8, network: 10, deposit: 20000, tags: ['army_combat'], keva: 'חי"ר' },
  intel:   { e: '🛰️', t: 'מודיעין', n: 'מודיעין', skills: { data: 14, security: 14 }, network: 8, tags: ['army_intel'], keva: 'מודיעין' },
  tech:    { e: '💻', t: 'יחידה טכנולוגית', n: 'יחידה טכנולוגית', skills: { hitech_dev: 26, cyber: 16, data: 8 }, network: 12, tags: ['army_tech'], keva: 'תקשוב', extraYears: 1 },
  medic:   { e: '🩹', t: '{חובש|חובשת}', n: 'רפואה', skills: { health: 16 }, network: 5, tags: ['army_medic'], keva: 'טכנולוגיה ולוגיסטיקה' },
  maint:   { e: '🔧', t: '{טכנאי|טכנאית}', n: 'טכנאות', skills: { trades: 22, engineering: 5 }, network: 4, tags: ['army_tech_maint'], keva: 'טכנולוגיה ולוגיסטיקה' },
  admin:   { e: '📋', t: 'מנהלה ולוגיסטיקה', n: 'מנהלה', skills: { business: 15 }, network: 5, tags: ['army_admin'], keva: 'טכנולוגיה ולוגיסטיקה' },
  edu:     { e: '🍎', t: 'חינוך ות"ש', n: 'חינוך', skills: { education: 15, psych_social: 8 }, network: 5, tags: ['army_edu'], keva: 'חינוך והדרכה בצבא' },
  media:   { e: '🎙️', t: 'גל"צ / דובר', n: 'גלי צה"ל', skills: { media: 25, marketing: 5 }, network: 14, tags: ['army_media'], keva: 'חינוך והדרכה בצבא' },
  pilot:   { e: '✈️', t: '{טייס|טייסת}', n: 'טיס', skills: { transport: 30, security: 25 }, network: 14, deposit: 30000, tags: ['army_pilot'], keva: 'חיל האוויר', officer: true, extraYears: 6, pilot: true },
  national:{ e: '🤲', t: 'שירות לאומי', n: 'שירות לאומי', skills: { education: 10, health: 6, nonprofit: 12 }, network: 4, deposit: 6000, tags: ['sherut_leumi'], noKeva: true },
};

// אזורי מגורים. dom = כמה משרות יש בכל תחום, sal = רמת שכר, nature = אושר מהסביבה, commute = לחץ מהדרך לעבודה,
// alarm = אזעקות, dating = כמה אנשים יש להכיר.
export const REGIONS = {
  center: { n: 'גוש דן', e: '🏙️', img: 'r_center', desc: 'הכי הרבה עבודות והכי יקר',
    cost: 1.3, price: 2800000, sal: 1.1, tech: 1.6, pub: 0.9, nature: -2, commute: 7, alarm: 0.7, dating: 1.5,
    dom: { hitech_dev: 1.7, cyber: 1.4, data: 1.6, product: 1.7, finance: 1.6, marketing: 1.5, media: 1.6, arts: 1.5, law: 1.3, design: 1.4, agriculture: 0.2 } },
  sharon: { n: 'השרון', e: '🌳', img: 'r_sharon', desc: 'שקט ומשפחתי, קרוב לעבודות',
    cost: 1.2, price: 2400000, sal: 1.05, tech: 1.3, pub: 0.9, nature: 2, commute: 5, alarm: 0.5, dating: 1.0,
    dom: { hitech_dev: 1.3, education: 1.2, health: 1.1, agriculture: 0.6 } },
  jlm: { n: 'ירושלים', e: '🏛️', img: 'r_jlm', desc: 'ממשלה, אקדמיה והיסטוריה',
    cost: 1.05, price: 2300000, sal: 0.95, tech: 0.9, pub: 1.7, nature: 1, commute: 3, alarm: 0.5, dating: 0.9,
    dom: { government: 2.4, academia: 1.7, religion: 2.2, politics: 2.2, nonprofit: 1.5, hospitality: 1.3, law: 1.2, agriculture: 0.3 } },
  haifa: { n: 'חיפה והקריות', e: '⚓', img: 'r_haifa', desc: 'טכניון, נמל ותעשייה, נוף לים',
    cost: 0.95, price: 1600000, sal: 1.0, tech: 1.1, pub: 1.1, nature: 2, commute: 2, alarm: 0.9, dating: 0.9,
    dom: { engineering: 2.2, science_industry: 1.9, transport: 1.6, academia: 1.4, trades: 1.3, health: 1.2 } },
  north: { n: 'הגליל והגולן', e: '⛰️', img: 'r_north', desc: 'טבע ושקט, פחות עבודות',
    cost: 0.8, price: 1100000, sal: 0.85, tech: 0.5, pub: 1.2, nature: 5, commute: 0, alarm: 1.3, dating: 0.6,
    dom: { agriculture: 3.2, hospitality: 2, sport: 1.3, education: 1.3, health: 1.2, trades: 1.2, finance: 0.4 } },
  south: { n: 'הנגב והדרום', e: '🏜️', img: 'r_south', desc: 'זול, מרחבים וקהילה. אזעקות',
    cost: 0.8, price: 1000000, sal: 0.88, tech: 0.7, pub: 1.2, nature: 3, commute: 0, alarm: 1.6, dating: 0.7,
    dom: { agriculture: 2.4, cyber: 1.4, security: 1.6, engineering: 1.1, nonprofit: 1.4, education: 1.2, finance: 0.5 } },
};

export const FAMILIES = {
  rich: { n: 'משפחה מבוססת', money: 45000 },
  mid:  { n: 'מעמד הביניים', money: 15000 },
  poor: { n: 'משפחה שמתקשה', money: 2000 },
};

export const BAGRUT = [{ n: 'בגרות חלקית', apt: 38 }, { n: 'בגרות מלאה', apt: 55 }, { n: 'בגרות מצטיינת', apt: 70 }];

// ---------- עזרים ----------
const OPEN = Object.keys(DOMAINS).filter(d => !DOMAINS[d].req);
const reqOk = (S, r) => r.startsWith('tag:') ? has(S, r.slice(4)) : r.startsWith('skill:') ? skill(S, r.split(':')[1]) >= +r.split(':')[2] : hasQual(S, r);
function bestDomain(S, role) {
  let best = null, bv = -1;
  for (const [d, D] of Object.entries(DOMAINS)) {
    if (role && !D.roles.includes(role)) continue;
    if (D.req && !D.req.some(r => reqOk(S, r))) continue;
    if (skill(S, d) > bv) { bv = skill(S, d); best = d; }
  }
  return best;
}
function ownJob(S, d, role, lvl) {
  const D = DOMAINS[d];
  const sector = D.sectors.includes('small') ? 'small' : D.sectors.find(s => s !== 'army');
  return { d, spec: pick(D.specs.map(s => Array.isArray(s) ? s[0] : s)), role, lvl, sector, bonus: 1, like: 10,
           company: role === 'ind' ? (S.gender === 'f' ? 'עצמאית' : 'עצמאי') : pick(['סטודיו ', 'קבוצת ', '']) + pick(['אלון', 'נבט', 'רקיע', 'גפן', 'שחר', 'ארז', 'מעיין', 'תמר']) };
}
const qualGrants = S => S.lastQual ? Object.keys(QUALS[S.lastQual].grants) : [];
const DEGREES = Object.keys(QUALS).filter(q => q.startsWith('deg:'));
const CERTS = Object.keys(QUALS).filter(q => q.startsWith('cert:'));
const promoChance = S => clamp(0.22 + skill(S, S.job.d) / 230 + S.reputation / 320 + S.network / 450 - S.job.lvl * 0.06, 0.05, 0.85);
const pension = (S, api) => { S.pension = Math.round(S.job.salary * 0.45); S.tags.push('army_pensioner'); api.leaveJob(S, 'פרישה מצה"ל'); };

// מי שפוטר בגל הפיטורים כבר לא בצוות. שנה אחרי הוא כותב.
function coworkerGone(S) {
  const c = S.people.coworker;
  if (!c) return;
  S.people.oldcoworker = { ...c, role: 'oldcoworker' };
  if (S.chats) { S.chats.oldcoworker = S.chats.coworker || []; S.chats.coworker = []; }
  S.people.coworker = null;
  (S.later ||= []).push('oldcoworker_news');
}
// הדרך שנבחרה ביום השחרור קובעת את הפרק הראשון (chapter1.js)
const CH1_PATH = { '🎖️': 'keva', '🎒': 'trip', '💰': 'temp', '📝': 'psycho', '🎓': 'study', '🚀': 'work', '💼': 'work' };
function crossroads(S, release) {
  const t = ARMY_TRACKS[S.track] || {};
  const kevaJob = { d: 'security', spec: t.keva, role: 'pro', lvl: t.pilot ? 1 : 0, sector: 'army', ladder: has(S, 'officer') ? 'officer' : 'nco', bonus: 1, like: 6, company: 'צה"ל' };
  const kevaNet = netOf(salaryOf(kevaJob));
  const trip = Math.min(Math.max(S.money - 2000, 0), 28000);
  return [
    { e: '🎖️', t: 'לחתום קבע', if: () => release && !t.noKeva, hint: `${t.keva}. בערך ${shekel(kevaNet)} נטו בחודש מהיום, ביטחון תעסוקתי, ופנסיה כבר בגיל 45.`,
      do: (S, api) => { api.setJob(S, kevaJob); return `{חתמת|חתמת} קבע ב${t.keva}. משכורת ראשונה: ${shekel(netOf(S.job.salary))} נטו. חוזה ראשון לשלוש שנים, ואחריו מחליטים אם ממשיכים.`; } },
    { e: '🎒', t: release && S.people.friend ? 'לטוס עם @friend' : 'טיול גדול', if: S => !S.tags.includes('traveled'), off: S => S.money < 12000, need: 'צריך ₪12K', hint: 'דרום אמריקה, המזרח, הודו, אוסטרליה או ארה"ב. בוחרים יעד, חווים, ומחליטים בדרך מתי חוזרים.',
      do: S => { S.happiness = clamp(S.happiness + 6); S.stress = clamp(S.stress - 10); S.queue.unshift('bt_where'); return 'קנית כרטיס לכיוון אחד. הכרטיס חזרה? נראה בדרך.'; }, img: 'm_trip' },
    { e: '💰', t: 'עבודה וחיסכון', if: () => release, hint: 'שנה כ{מאבטח|מאבטחת} עם מענק עבודה מועדפת. בערך ₪7K נטו בחודש, ואחר כך מחליטים עם כסף ביד.',
      do: (S, api) => { api.setJob(S, { d: 'security', spec: 'הגנת מתקנים', role: 'pro', lvl: 0, sector: 'small', bonus: 0.85, like: -6, company: 'חברת אבטחה' }); S.money += 11000; (S.later ||= []).push('end_temp'); return `{התחלת|התחלת} לעבוד באבטחה: ${shekel(netOf(S.job.salary))} נטו בחודש, ועוד ₪11K מענק עבודה מועדפת. בעוד שנה מחליטים מה הלאה.`; } },
    { e: '📝', t: 'פסיכומטרי', hint: S => `שנה של קורס והכנה. עולה ₪9K. הציון עולה, ובסוף השנה בוחרים תואר.${S.deposit ? ` הפיקדון (${kshekel(S.deposit)}) משתחרר ללימודים.` : ''}`,
      do: S => { const dep = useDeposit(S, 'ללימודים'); S.money -= 9000; const before = S.apt; S.apt += has(S, 'prepped') ? 4 : 13; S.tags.push('prepped'); (S.later ||= []).push('choose_study'); return `שנה של סימולציות. הציון שלך עלה מ-${Math.round(before)} ל-${Math.round(S.apt)}. בשנה הבאה בוחרים לאן נרשמים.${dep}`; } },
    { e: '🎓', t: 'ללמוד', hint: S => `ישר לתואר או לקורס מקצועי, לפי הציונים שיש לך עכשיו.${S.deposit ? ` הפיקדון (${kshekel(S.deposit)}) משתחרר לשכר הלימוד.` : ''}`, do: (S, api) => { useDeposit(S, 'לשכר הלימוד'); return api.study(S, null); } },
    { e: '🚀', t: 'הייטק דרך חבר מהיחידה', if: S => has(S, 'army_tech') || has(S, 'army_intel'), hint: 'החבר\'ה מהיחידה כבר בהייטק. 3 הצעות עבודה, בלי תואר.',
      do: (S, api) => api.offers(S, 3, { domains: ['hitech_dev', 'cyber', 'data', 'product'], maxLvl: 1 }) },
    { e: '💼', t: 'לעבוד', hint: 'שלוש הצעות עבודה ראשונות, לפי מה שלמדת בצבא.', do: (S, api) => api.offers(S, 3, { maxLvl: 1 }) },
  ];
}

// ---------- האירועים ----------
const CORE = [
  { id: 'service', forced: true, e: '🪖', tone: 'life', speaker: { name: 'שירן', img: 'pros/edu_counselor_f', g: 'f', sub: 'הכוונה לחיילים משוחררים · פגישה ראשונה' },
    lines: [['them', 'שלום %name%, ומזל טוב על השחרור! אני שירן, ואני כאן כדי לעזור לך לתכנן את הצעד הבא'], ['them', 'בוא{|י} נתחיל מההתחלה. איפה {שירתת|שירתת}?']], title: 'איפה {שירתת|שירתת}?', text: 'המקום שבו {שירתת|שירתת} קובע עם מה {יוצא|יוצאת} לחיים: מיומנויות, חברים, קשרים, ומענק השחרור.',
    choices: CORPS.map(c => ({ e: c.e, t: c.n, hint: c.units.map(u => u[0].split('/')[0]).join(' · '), stay: true, do: S => { S._corps = c.id; S.queue.unshift('service_unit'); return ''; } })) },
  { id: 'service_unit', forced: true, e: '🎖️', tone: 'life', speaker: { name: 'שירן', img: 'pros/edu_counselor_f', g: 'f', sub: 'הכוונה לחיילים משוחררים · פגישה ראשונה' },
    lines: S => [['them', `${(CORPS.find(c => c.id === S._corps) || CORPS[0]).n}, יפה`], ['them', 'ובאיזו יחידה? זה משנה: מה למדת שם, ומי האנשים שתמשיכ{|י} להכיר']], title: S => `${(CORPS.find(c => c.id === S._corps) || CORPS[0]).n}: באיזו יחידה?`, text: '',
    init: S => ({ corps: S._corps || 'inf' }),
    choices: (S, d) => (CORPS.find(c => c.id === d.corps) || CORPS[0]).units.map(u => ({ e: (CORPS.find(c => c.id === d.corps) || CORPS[0]).e, t: unitName(u[0], S.gender), hint: unitName(u[2], S.gender), stay: true,
      do: S2 => { applyTrack(S2, u[1]); S2.unit = unitName(u[0], S2.gender); if (u[3]) { S2.tags.push('elite'); S2.network = clamp(S2.network + 8); S2.reputation += 5; } S2.queue.unshift('release'); S2.queue.push('dream'); return ''; } })) },
  { id: 'release', forced: true, e: '📄', tone: 'life', title: 'יום השחרור', text: S => `החזרת את הנשק והחוגר. בחשבון ${kshekel(S.money)}, כולל מענק השחרור. מה עכשיו?`, choices: S => [...crossroads(S, true).map(c => ({ ...c, do: (S2, api, d) => { const r = c.do(S2, api, d); ch1Start(S2, CH1_PATH[c.e] || 'work'); return r; } })),
    { e: '🌿', t: 'עוד לא להחליט', hint: 'כמה שבועות בבית, ים, משפחה וחברים. ההחלטה תחכה', eff: { happiness: 4, stress: -8 }, do: S2 => { ch1Start(S2, 'rest'); return 'החלטת לא להחליט. בינתיים.'; } }] },
  // הבחירה המאוחרת, אחרי כמה שבועות בבית
  { id: 'c1_pick', forced: true, e: '🧭', tone: 'life', thread: 'career', speaker: { name: 'שירן', img: 'pros/edu_counselor_f', g: 'f', sub: 'הכוונה לחיילים משוחררים · פגישה שנייה' },
    lines: S => [['them', 'היי %name%, חזרת. איך היו השבועות האלה?'], ['them', 'אין לחץ. אבל בוא{|י} נראה מה פתוח עכשיו']],
    title: 'אז מה כן?', text: S => `בחשבון ${kshekel(S.money)}.`,
    choices: S => crossroads(S, true).map(c => ({ ...c, do: (S2, api, d) => { const r = c.do(S2, api, d); ch1Resume(S2, CH1_PATH[c.e] || 'work'); return r; } })) },
  { id: 'crossroads', forced: true, e: '🧭', tone: 'life', title: '{חזרת|חזרת} מהטיול', text: S => { const t = S.bigTrip; const d = t && TRIP_DESTS[t.dest]; return d ? `${t.months} חודשים ב${d.n}, ועכשיו שוב בחדר אצל ההורים, עם ${(t.stories || []).slice(0, 2).join(' ו')} בראש ותרמיל מלא כביסה. בחשבון ${kshekel(S.money)}. מה הלאה?` : `חצי שנה אחרי, שוב בבית. בחשבון ${kshekel(S.money)}. מה הלאה?`; }, choices: S => crossroads(S, false) },
  { id: 'end_temp', forced: true, e: '💰', tone: 'life', title: 'יש חסכונות', if: { employed: true }, text: 'מה עכשיו?',
    choices: S => [
      { e: '⏳', t: 'עוד שנה כאן', do: () => 'החיסכון גדל.' },
      ...crossroads(S, false).map(c => (['ללמוד', 'לעבוד', 'הייטק דרך חבר מהיחידה'].includes(c.t) ? c : { ...c, do: (S, api, d) => { api.leaveJob(S, null); return c.do(S, api, d); } })),
    ] },
  { id: 'choose_study', forced: true, e: '📬', tone: 'study', title: 'הציון הגיע', text: 'לאן נרשמים?',
    choices: [
      { e: '🎓', t: 'תואר', do: (S, api) => api.study(S, DEGREES) },
      { e: '🛠️', t: 'קורס מקצועי', do: (S, api) => api.study(S, CERTS) },
      { e: '💼', t: 'לעבוד', do: (S, api) => api.offers(S, 3, { maxLvl: 1 }) },
    ] },

  // ===== לימודים =====
  { id: 'student_money', e: '🪙', tone: 'study', title: 'מימון התואר', w: 6, cool: 1,
    if: { studying: true, test: S => !S.studentJob && !S.study.evening },
    text: S => `שכר לימוד: ${kshekel(QUALS[S.study.q].cost)} בשנה.`,
    choices: [
      { e: '☕', t: 'משמרות', do: S => { S.studentJob = 'shift'; S.stress = clamp(S.stress + 6); return 'עייף, אבל משלם.'; } },
      { e: '🧑‍💻', t: 'משרת סטודנט', chance: S => clamp(0.2 + S.network / 150 + Object.keys(QUALS[S.study.q].grants).reduce((a, d) => a + skill(S, d), 0) / 250, 0, 0.9),
        win: { text: 'יש משרה בתחום!', do: S => { S.studentJob = 'field'; } },
        lose: { text: 'אין. בסוף משמרות.', do: S => { S.studentJob = 'shift'; } } },
      { e: '🏡', t: 'עזרה מההורים', if: S => S.family !== 'poor', do: S => { S.studentJob = 'parents'; S.apt += 3; return 'זמן ללמוד.'; } },
      { e: '🏦', t: 'הלוואה', do: S => { S.studentJob = 'loan'; S.money += 30000; S.loanOwed = (S.loanOwed || 0) + 34000; return '+₪30K. מחזירים ₪34K אחרי התואר.'; } },
    ] },
  { id: 'loan_repay', forced: true, e: '🏦', tone: 'life', title: 'החזר הלוואה', if: { test: S => S.loanOwed > 0 && !S.study }, stale: S => !S.loanOwed,
    text: S => `ההלוואה מהתואר: ${kshekel(S.loanOwed)} להחזיר.`,
    recall: S => (fact(S, 'student_money') ? `לקחת אותה ${agoText(yearsAgo(S, 'student_money'))}, בשנה הראשונה של התואר.` : ''),
    choices: [
      { e: '💸', t: 'לשלם בבת אחת', off: S => !canAfford(S, S.loanOwed), need: 'אין מספיק', do: S => { S.money -= S.loanOwed; S.loanOwed = 0; return 'סגור. בלי חובות.'; } },
      { e: '📆', t: 'פריסה ל-3 שנים', do: S => { S.loanPerYear = Math.round(S.loanOwed * 1.1 / 3); S.loanYears = 3; return `${kshekel(S.loanPerYear)} בשנה, שלוש שנים.`; } },
    ] },
  { id: 'exams', e: '📚', tone: 'study', title: 'מבחנים', w: 3, cool: 2, if: { studying: true }, text: 'שלושה מבחנים בעשרה ימים.',
    choices: [
      { e: '🌙', t: 'ללמוד בלילות', chance: S => clamp(S.apt / 90, 0.2, 0.92),
        win: { text: 'ציונים מצוינים.', eff: { reputation: 4, stress: 6, tag: 'good_student' } },
        lose: { text: 'נכשלת. עוד שנה.', eff: { stress: 8, happiness: -6 }, do: S => { S.study.left++; } } },
      { e: '😌', t: 'לעבור בשקט', eff: { stress: -4 }, text: 'עברת.' },
    ] },
  { id: 'study_doubt', e: '🤔', tone: 'study', title: 'זה בשבילי?', w: 1.2, cool: 6, if: { studying: true, test: S => S.study.left >= 2 },
    text: 'התואר לא מדליק.',
    choices: [
      { e: '💪', t: 'לסיים', eff: { happiness: -3 }, text: 'ממשיכים.' },
      { e: '🔀', t: 'להחליף', do: (S, api) => { S.study = null; api.study(S, null); } },
      { e: '🚪', t: 'לעזוב', do: (S, api) => { S.study = null; S.tags.push('dropout'); api.offers(S, 3, { maxLvl: 1 }); } },
    ] },
  { id: 'research_assistant', e: '🔬', tone: 'study', title: 'הצעה מהמרצה', w: 1.5, once: true,
    if: { studying: true, tags: ['good_student'], test: S => S.study.q.startsWith('deg:') },
    text: '{עוזר|עוזרת} מחקר במעבדה?',
    choices: [
      { e: '👍', t: 'כן', eff: { tag: 'research', skill: { academia: 15 }, network: 5, reputation: 5 }, do: S => { S.studentJob = 'field'; }, text: 'צעד לאקדמיה.' },
      { e: '👋', t: 'לא', text: 'תודה.' },
    ] },
  { id: 'graduated', forced: true, e: '🎓', tone: 'study', title: '{סיימת|סיימת}!', text: S => QUALS[S.lastQual].s,
    choices: S => [
      { e: '🔎', t: 'לחפש עבודה', if: S => !S.job, do: (S, api) => api.offers(S, 3, { prefer: qualGrants(S) }) },
      { e: '📈', t: 'העלאה בזכות התואר', if: S => !!S.job, do: S => { S.job.bonus *= 1.08; S.job.salary = Math.round(S.job.salary * 1.08); return '+8% בתלוש.'; } },
      { e: '🔎', t: 'עבודה חדשה', if: S => !!S.job, do: (S, api) => api.offers(S, 3, { prefer: qualGrants(S) }) },
      { e: '🎓', t: 'תואר שני', if: S => hasDegree(S) && !hasQual(S, 'adv:ma'), do: (S, api) => api.study(S, ['adv:ma', 'adv:mba']) },
      { e: '🔬', t: 'דוקטורט', if: S => hasQual(S, 'adv:ma') && !S.job, do: (S, api) => api.offers(S, 2, { domains: ['academia'], role: 'acad', maxLvl: 0 }) },
    ] },

  // ===== חיפוש עבודה =====
  { id: 'unemployed', forced: true, e: '🔎', tone: 'career', title: 'אין עבודה כרגע', fork: true, stale: S => !!S.job || !!S.study,
    text: S => `{אתה|את} בלי עבודה. בחשבון ${kshekel(S.money)}. איך {מתקדם|מתקדמת} מכאן?`,
    choices: S => {
      const own = bestDomain(S, 'own'), ind = bestDomain(S, 'ind');
      return [
        { e: '📨', t: 'לשלוח קו"ח למשרות בתחום', do: (S, api) => api.offers(S, 3, {}) },
        { e: '⚡', t: 'לקחת כל עבודה, העיקר מהר', do: (S, api) => api.offers(S, 3, { domains: OPEN, maxLvl: 0 }) },
        { e: '🎓', t: 'ללכת ללמוד', do: (S, api) => api.study(S, null) },
        { e: '🧾', t: 'לפתוח עוסק ולעבוד כעצמאי', if: () => ind && skill(S, ind) >= 30, do: (S, api) => { api.setJob(S, ownJob(S, ind, 'ind', skill(S, ind) >= 55 ? 1 : 0)); return 'פתחת עוסק.'; } },
        { e: '🏪', t: 'להקים עסק', cost: 35000, if: () => own && S.money >= 40000, do: (S, api) => { S.money -= 35000; api.setJob(S, ownJob(S, own, 'own', 1)); return 'העסק שלך.'; } },
        { e: '🌅', t: 'לפרוש', if: () => S.age >= 60, hint: 'לסגור את פרק העבודה ולחיות מהחסכונות ומהפנסיה.', do: S2 => { S2.ended = true; S2.endWhy = 'early'; return ''; } },
        { e: '🏖️', t: 'לקחת שנה הפסקה', eff: { happiness: 4, stress: -10, network: -3 }, text: 'שנה לנשום.' },
      ];
    } },

  // ===== קבע =====
  { id: 'army_course', e: '🎖️', tone: 'career', title: 'קורס פיקוד', w: 3, cool: 3, if: { sector: ['army'], lvl: [0, 4], jobYears: 2 },
    text: 'הדרגה הבאה מחכה.',
    choices: [
      { e: '🫡', t: 'לצאת לקורס', chance: S => promoChance(S) + 0.1,
        win: { text: 'דרגה חדשה!', do: (S, api) => { api.promote(S); S.reputation = clamp(S.reputation + 5); } },
        lose: { text: 'לא נבחרת.', eff: { happiness: -5 } } },
      { e: '🏠', t: 'לוותר', eff: { happiness: 3 }, text: 'הבית קודם.' },
    ] },
  { id: 'army_extend', e: '📜', tone: 'career', title: 'סוף התחייבות', w: 5, once: true, if: { sector: ['army'], age: [24, 32], jobYears: 3 },
    text: 'להאריך או לצאת?',
    choices: [
      { e: '🎖️', t: 'להאריך', eff: { like: 2 }, text: 'עוד כמה שנים.' },
      { e: '🎓', t: 'לצאת וללמוד', do: (S, api) => { api.leaveJob(S, 'שחרור מקבע'); api.study(S, null); } },
      { e: '💼', t: 'לצאת לעבוד', do: (S, api) => { api.leaveJob(S, 'שחרור מקבע'); api.offers(S, 3, { prefer: ['security', 'business'] }); } },
    ] },
  { id: 'army_pension', e: '🎗️', tone: 'career', title: 'פרישה מצה"ל', w: 20, once: true,
    if: { sector: ['army'], test: S => (S.age >= 42 && S.job.lvl >= 2) || S.age >= 46 },
    text: 'פנסיה תקציבית. ומה עכשיו?',
    choices: [
      { e: '🏢', t: 'קריירה שנייה', do: (S, api) => { pension(S, api); api.offers(S, 3, { prefer: ['security', 'business', 'government', 'cyber'], minLvl: 1 }); } },
      { e: '🎓', t: 'ללמוד', do: (S, api) => { pension(S, api); api.study(S, null); } },
      { e: '🏪', t: 'עסק', cost: 40000, do: (S, api) => { pension(S, api); S.money -= 40000; api.setJob(S, ownJob(S, bestDomain(S, 'own') || 'business', 'own', 1)); return 'עסק משלך.'; } },
    ] },

  // ===== קריירה =====
  { id: 'promotion', e: '📈', tone: 'career', who: 'boss', title: 'קידום?', w: 4, cool: 3,
    if: { role: ['pro', 'mgr', 'acad'], notSector: ['army'], lvl: [0, 4], jobYears: 2 },
    text: S => who(S, 'boss') ? '@boss [boss:קורא|קוראת] לך לחדר: "נפתח תפקיד בכיר. רוצה?"' : 'נפתח תפקיד בכיר.',
    choices: [
      { e: '🙋', t: '"כן! אני מגיש מועמדות"'.replace('מגיש', '{מגיש|מגישה}'), chance: promoChance,
        win: { text: 'קודמת! %title%', mem: 'קידום: %title%', me: '📈', do: (S, api) => { api.promote(S); S.happiness = clamp(S.happiness + 6); } },
        lose: { text: 'הלך למישהו אחר.', eff: { happiness: -6, like: -3, skillJob: 2 } } },
      { e: '😌', t: '"תודה, כרגע טוב לי איפה שאני"', eff: { stress: -3 }, text: 'טוב לי כאן.' },
    ] },
  { id: 'manage_offer', e: '👥', tone: 'career', who: S => (who(S, 'boss') ? 'boss' : null), title: 'לנהל צוות?', w: 3, once: true,
    if: { role: ['pro'], notSector: ['army'], lvl: [2, 5], test: S => DOMAINS[S.job.d].roles.includes('mgr') },
    text: 'יותר כסף, פחות עבודה מקצועית.',
    choices: [
      { e: '👔', t: '"כן, אני רוצה לנהל"', do: (S, api) => { S.job.role = 'mgr'; S.job.lvl = S.job.lvl >= 4 ? 1 : 0; S.job.bonus = 1.05; api.promote(S, 0); return '%title%. השכר מתעדכן מהחודש הבא.'; } },
      { e: '🛠️', t: '"אני מעדיף להישאר בצד המקצועי"'.replace('מעדיף', '{מעדיף|מעדיפה}'), eff: { skillJob: 3 }, text: 'המומחיות קודם.' },
    ] },
  { id: 'poach', e: '📩', tone: 'career', title: S => (who(S, 'friend') ? 'הצעה דרך @friend' : 'מגייסת בלינקדאין'), w: 3, cool: 3,
    if: { employed: true, notSector: ['army'], role: ['pro', 'mgr'], skillJob: 25, jobYears: 2 },
    who: S => (who(S, 'friend') ? 'friend' : null),
    text: S => who(S, 'friend') ? '@friend: "אצלנו מגייסים. כבר סיפרתי עלייך."'.replace('עלייך', '{עליך|עלייך}') : 'חברה אחרת רוצה אותך.',
    choices: [
      { e: '👀', t: '"ספר לי עוד, אני פתוח לשמוע"'.replace('פתוח', '{פתוח|פתוחה}'), do: (S, api) => api.offers(S, 2, { domains: [S.job.d], role: S.job.role, minLvl: S.job.lvl, notSector: S.job.sector }, { declineText: 'נשארים.' }) },
      { e: '💬', t: '"תודה! אני אשתמש בזה כדי לבקש העלאה"', chance: S => clamp(0.35 + S.reputation / 200, 0, 0.8),
        win: { text: '+12% בתלוש.', eff: { salaryPct: 12 } },
        lose: { text: 'הבוס נעלב.', eff: { like: -6, reputation: -3 } } },
      { e: '🙅', t: '"תודה, אבל טוב לי איפה שאני"', text: 'נאמנות.' },
    ] },
  { id: 'layoffs', e: '✂️', tone: 'crisis', title: 'פיטורים', cool: 4,
    w: S => (S.job ? { start: 3, corp: 1.4, small: 1.2, abroad: 1.2, npo: 1 }[S.job.sector] || 0 : 0),
    if: { employed: true, sector: ['start', 'corp', 'small', 'abroad', 'npo'], role: ['pro', 'mgr'] },
    who: 'coworker',
    text: S => who(S, 'coworker') && who(S, 'boss') ? '@coworker [coworker:פוטר|פוטרה] הבוקר. @boss לא [boss:מסתכל|מסתכלת] לך בעיניים.' : who(S, 'coworker') ? '@coworker [coworker:פוטר|פוטרה] הבוקר. כולם מסתכלים על כולם.' : `${S.job.company} מקצצת 20%.`,
    choices: [
      { e: '💪', t: 'להוכיח את עצמי', chance: S => clamp(0.45 + skill(S, S.job.d) / 200 + S.reputation / 300 + (chose(S, 'poach', /טוב לי/) ? 0.12 : 0), 0, 0.92),
        win: { text: '{שרדת|שרדת}.', eff: { stress: 10, reputation: 3 }, do: S => { coworkerGone(S); } },
        lose: { text: '{פוטרת|פוטרת}.', do: (S, api) => { coworkerGone(S); S.tags.push('fired'); S.money += S.job.salary * 2; api.leaveJob(S, 'פיטורים'); S.happiness = clamp(S.happiness - 10); } } },
      { e: '🕵️', t: 'לחפש בשקט', do: (S, api) => coworkerGone(S) || api.offers(S, 2, { prefer: [S.job.d] }, { declineText: 'הגל עבר.' }) },
      { e: '🎁', t: 'לעזוב עם פיצויים', do: (S, api) => { coworkerGone(S); S.money += S.job.salary * 4; api.leaveJob(S, 'עזיבה עם פיצויים'); return '4 משכורות פיצויים.'; } },
    ] },
  { id: 'bad_boss', e: '😤', tone: 'career', who: 'boss', title: '@boss', w: 1.6, cool: 6, if: { employed: true, role: ['pro', 'mgr', 'acad'], notSector: ['army'] },
    init: S => { S.people.boss = newPerson(S, 'boss', null, { close: 30 }); return {}; },
    text: '[boss:המנהל|המנהלת] [boss:החדש|החדשה]. [boss:לוקח|לוקחת] קרדיט על כל מה שעשית.',
    choices: [
      { e: '🤐', t: 'לשתוק ולבלוע', eff: { stress: 10, like: -6, happiness: -5 }, text: 'קשה לקום בבוקר.' },
      { e: '🔄', t: 'לבקש מעבר לצוות אחר', chance: S => clamp(0.3 + S.network / 150, 0, 0.8),
        win: { text: 'צוות חדש. נשימה.', eff: { like: 4, stress: -5 } }, lose: { text: 'אין תקן.', eff: { stress: 8, like: -5 } } },
      { e: '🚪', t: 'להגיש מכתב התפטרות', do: (S, api) => { api.leaveJob(S, 'התפטרות'); return 'הלכת.'; } },
    ] },
  { id: 'big_project', e: '🏗️', tone: 'career', title: 'פרויקט גדול', w: 2.5, cool: 3, if: { employed: true, notSector: ['army'] },
    text: 'רוצים {שתוביל|שתובילי}.',
    choices: [
      { e: '🚀', t: 'להוביל', chance: S => clamp(0.35 + skill(S, S.job.d) / 150, 0, 0.9),
        win: { text: 'הצלחה גדולה.', eff: { reputation: 9, skillJob: 5, stress: 8, network: 4 } },
        lose: { text: 'הפרויקט קרס.', eff: { reputation: -6, stress: 12, happiness: -5 } } },
      { e: '🙅', t: 'לוותר', eff: { stress: -2 }, text: 'פחות סיכון.' },
    ] },
  { id: 'go_independent', e: '🧾', tone: 'career', title: 'לצאת לעצמאות?', w: 1.8, cool: 6,
    if: { employed: true, role: ['pro'], notSector: ['army'], skillJob: 40, test: S => DOMAINS[S.job.d].roles.includes('ind') },
    text: 'לקוחות פונים ישירות.',
    choices: [
      { e: '🧾', t: 'עצמאות', do: (S, api) => { const d = S.job.d, spec = S.job.spec; api.leaveJob(S, null); const j = ownJob(S, d, 'ind', S.network >= 45 ? 2 : S.network >= 25 ? 1 : 0); j.spec = spec; api.setJob(S, j); return 'פתחת עוסק.'; } },
      { e: '🏢', t: 'להקים חברה', cost: 70000, if: S => S.money >= 80000 && DOMAINS[S.job.d].roles.includes('own'),
        do: (S, api) => { const d = S.job.d; api.leaveJob(S, null); S.money -= 70000; api.setJob(S, ownJob(S, d, 'own', 1)); return 'חברה חדשה.'; } },
      { e: '🔒', t: 'להישאר', text: 'ביטחון.' },
    ] },
  { id: 'business_year', e: '📊', tone: 'career', title: 'שנה בעסק', w: 4, cool: 2, if: { role: ['ind', 'own'] },
    text: S => S.job.luck && S.job.luck < 0.8 ? 'שנה חלשה.' : S.job.luck && S.job.luck > 1.2 ? 'שנה מצוינת!' : 'שנה רגילה.',
    choices: [
      { e: '📣', t: 'להשקיע בשיווק', cost: 25000, chance: S => clamp(0.3 + skill(S, S.job.d) / 200 + S.network / 200, 0, 0.85),
        win: { text: 'העסק גדל!', eff: { money: -25000, network: 6 }, do: (S, api) => api.promote(S) },
        lose: { text: 'כסף שהלך.', eff: { money: -25000, stress: 8 } } },
      { e: '🧘', t: 'להישאר רזה', eff: { stress: -3 }, text: 'יציב.' },
      { e: '🔙', t: 'לסגור', do: (S, api) => { const d = S.job.d; api.leaveJob(S, 'סגירת העסק'); api.offers(S, 3, { domains: [d], role: 'pro' }); } },
    ] },
  { id: 'business_crash', e: '🔥', tone: 'crisis', title: 'העסק בצרות', w: S => (S.job && S.job.luck < 0.7 ? 5 : 0.6), cool: 5, if: { role: ['own'], lvl: [0, 2] },
    text: 'לקוח גדול לא שילם.',
    choices: [
      { e: '🏦', t: 'הלוואה', chance: S => clamp(0.35 + skill(S, S.job.d) / 180, 0, 0.85),
        win: { text: '{שרדת|שרדת}.', eff: { money: -30000, reputation: 5, stress: 10 } },
        lose: { text: 'העסק נסגר.', eff: { money: -80000, happiness: -12 }, do: (S, api) => api.leaveJob(S, 'העסק נסגר') } },
      { e: '🛑', t: 'לסגור עכשיו', eff: { money: -20000, happiness: -8 }, do: (S, api) => api.leaveJob(S, 'סגירת העסק'), text: 'סגירה נקייה.' },
    ] },
  { id: 'investor', e: '🦄', tone: 'career', title: 'משקיעים!', w: 2, once: true,
    if: { role: ['own'], lvl: [1, 3], test: S => S.job.sector === 'start' || skill(S, S.job.d) >= 50 },
    text: '$2M תמורת 25%.',
    choices: [
      { e: '🤝', t: 'לקחת', eff: { stress: 14, network: 10 }, do: (S, api) => { S.job.sector = 'start'; api.promote(S); S.tags.push('vc_backed'); return 'צמיחה מהירה.'; } },
      { e: '🐢', t: 'לבד', eff: { happiness: 4 }, text: 'החברה כולה שלך.' },
    ] },
  { id: 'acquisition', e: '🏦', tone: 'career', title: 'הצעת רכישה', w: 2.5, once: true, if: { role: ['own'], lvl: [3, 5] },
    text: S => `רוצים לקנות את ${S.job.company}.`,
    choices: [
      { e: '💰', t: 'למכור', mem: 'מכרת את החברה', me: '💰', img: 's_exit', do: (S, api) => { S.tags.push('exit'); const v = Math.round(S.job.salary * 12 * (2 + S.job.lvl * 2) * (has(S, 'vc_backed') ? 0.75 : 1)); S.money += v; api.leaveJob(S, `מכירת החברה · ${kshekel(v)}`); S.happiness = clamp(S.happiness + 12); return `+${kshekel(v)}`; } },
      { e: '🏗️', t: 'להמשיך לבנות', eff: { reputation: 5 }, text: 'לא למכירה.' },
    ] },
  { id: 'startup_exit', e: '🎉', tone: 'career', title: 'אקזיט!', w: 0.5, once: true, if: { sector: ['start'], role: ['pro', 'mgr'], jobYears: 2 },
    text: S => `${S.job.company} נמכרה.`,
    choices: [{ e: '💸', t: 'לממש אופציות', mem: 'האקזיט של %company%', me: '🎉', img: 's_exit', do: S => { S.tags.push('exit'); const v = Math.round(S.job.salary * (6 + S.job.years * 4 + S.job.lvl * 6) * (S.job.role === 'mgr' ? 1.6 : 1)); S.money += v; S.happiness = clamp(S.happiness + 10); return `+${kshekel(v)}`; } }] },
  { id: 'ai_shift', e: '🤖', tone: 'career', title: 'AI במקצוע', w: S => (S.job ? DOMAINS[S.job.d].ai : 0), once: true,
    if: { employed: true, test: S => DOMAINS[S.job.d].ai >= 2 }, text: 'הכלים עושים חצי מהעבודה.',
    choices: [
      { e: '🧠', t: 'ללמוד את הכלים', cost: 6000, eff: { money: -6000, skillJob: 10, stress: 5, tag: 'ai_ready' }, text: 'בחזית.' },
      { e: '🙈', t: 'להתעלם', eff: { tag: 'ai_behind' }, text: 'נראה.' },
    ] },
  { id: 'ai_fallout', e: '📉', tone: 'crisis', title: 'התפקיד הצטמצם', w: 4, once: true, if: { employed: true, tags: ['ai_behind'] },
    text: 'חצי מהצוות הוחלף באוטומציה.',
    choices: [
      { e: '🔁', t: 'להסתגל', eff: { skillJob: -8, salaryPct: -10, untag: 'ai_behind', tag: 'ai_ready' }, text: '-10% שכר, עדיין בפנים.' },
      { e: '🎓', t: 'הסבה', do: (S, api) => { api.leaveJob(S, 'התפקיד בוטל'); api.study(S, null); } },
    ] },
  { id: 'mba', e: '💼', tone: 'study', title: 'MBA בערבים?', w: 1.5, once: true,
    if: { employed: true, studying: false, age: [27, 45], test: S => hasDegree(S) && !hasQual(S, 'adv:mba') }, text: 'יומיים בשבוע, בלי לעזוב.',
    choices: [
      { e: '📝', t: 'להירשם', do: (S, api) => api.study(S, ['adv:mba', 'adv:ma'], { evening: true }) },
      { e: '🛋️', t: 'לא עכשיו', text: 'מספיק על הראש.' },
    ] },
  { id: 'evening_cert', e: '🌆', tone: 'study', title: 'קורס ערב', w: 1, cool: 8, if: { employed: true, studying: false, age: [24, 50] },
    text: 'שנה אחת, כיוון חדש?',
    choices: [
      { e: '📝', t: 'לבחור קורס', do: (S, api) => api.study(S, CERTS, { evening: true }) },
      { e: '🛋️', t: 'לא', text: 'הערבים שלי.' },
    ] },
  { id: 'career_change', e: '😶', tone: 'career', title: 'זה לא זה', w: 3, cool: 5, if: { employed: true, happyBelow: 48, age: [25, 55] },
    text: 'אין חשק לקום בבוקר.',
    choices: [
      { e: '🎓', t: 'הסבה', do: (S, api) => api.study(S, null) },
      { e: '🔀', t: 'תחום אחר', do: (S, api) => api.offers(S, 3, { exclude: [S.job.d] }) },
      { e: '🫠', t: 'להחזיק', eff: { happiness: -2 }, text: 'עוד שנה.' },
    ] },
  { id: 'relocation', e: '🌍', tone: 'career', title: 'רילוקיישן', w: 1.4, once: true,
    if: { employed: true, notSector: ['abroad', 'army', 'pub'], skillJob: 45, age: [26, 48] }, text: 'כמה שנים בחו"ל, שכר גבוה.',
    choices: [
      { e: '🧳', t: 'לארוז', mem: 'רילוקיישן', me: '🌍', do: S => { const c = pick(['לונדון', 'ניו יורק', 'ברלין', 'טורונטו', 'אמסטרדם']); S.job.sector = 'abroad'; S.job.company = S.job.company.split(' · ')[0] + ' · ' + c; S.job.salary = Math.round(S.job.salary * 1.45); moveAbroad(S, c, 'job'); (S.later ||= []).push('ab_land'); return `${S.people.partner ? 'ארזתם את כל הבית, ' + (S.kids ? 'הילדים, ' : '') + 'והכלב אצל ההורים. ' : 'מזוודה אחת, לפטופ, ופרידה בנתב"ג. '}שלום ${c}! המשכורת קפצה ב-45%, והחיים התחילו מאפס.`; } },
      { e: '🇮🇱', t: 'להישאר', text: 'הבית חשוב.' },
    ] },
  { id: 'return_home', recall: S => (S.abroad ? `${agoText(yearsAgo(S, 'relocation'))} ארזתם ל${S.abroad}.` : ''), e: '🏠', tone: 'life', title: 'לחזור?', w: 3, cool: 3, if: { sector: ['abroad'], jobYears: 3 },
    text: 'ההורים מזדקנים.',
    choices: [
      { e: '✈️', t: 'לחזור', do: (S, api) => api.offers(S, 3, { domains: [S.job.d], minLvl: Math.max(0, S.job.lvl), notSector: 'abroad' }, { declineText: 'עוד לא.' }) },
      { e: '⏳', t: 'עוד קצת', text: 'עוד לא.' },
    ] },
  // מי שפוטר בגל ההוא, שנה אחרי
  { id: 'oldcoworker_news', e: '📨', tone: 'career', who: 'oldcoworker', if: { who: ['oldcoworker'] }, title: '@oldcoworker',
    msg: 'היי! מצאתי עבודה חדשה. רציתי שתדע[|י] ראשון[|ה]. תודה שהיית שם בתקופה ההיא 🙏'.replace('תדע[|י] ראשון[|ה]', '{תדע ראשון|תדעי ראשונה}'), text: '',
    choices: [
      { e: '🎉', t: '"איזה כיף! מגיע לך"', eff: { network: 3 }, do: S => { S.people.oldcoworker.close = clamp(S.people.oldcoworker.close + 10); }, text: 'קבעתם בירה. הפעם באמת.' },
      { e: '😉', t: '"תזכור אותי אם יש משהו אצלכם"', eff: { network: 6 }, text: '"ברור. אתה הראשון שאני ממליץ עליו."'.replace('אתה הראשון', '{אתה הראשון|את הראשונה}') },
    ] },
  { id: 'public_wage', e: '🤝', tone: 'career', title: 'הסכם שכר', w: 1.5, cool: 5, if: { sector: ['pub'] }, text: 'הוועד חתם.',
    choices: [{ e: '🙌', t: 'סוף סוף', eff: { salaryPct: 6, happiness: 2 }, text: '+6% בתלוש.' }] },
  { id: 'residency', e: '🏥', tone: 'career', title: 'תורנויות', w: 4, cool: 2, if: { domain: ['medicine'], lvl: [0, 1], role: ['pro'] },
    text: 'שבע תורנויות של 26 שעות.',
    choices: [
      { e: '💪', t: 'לשרוד', eff: { stress: 12, health: -4, skillJob: 6 }, text: 'עוד שנה {מאחוריך|מאחורייך}.' },
      { e: '🔀', t: 'התמחות קלה', do: S => { S.job.spec = pick(['רפואת משפחה', 'רפואת עור', 'רפואה תעסוקתית', 'רדיולוגיה']); S.stress = clamp(S.stress - 8); return '%spec%'; } },
    ] },
  { id: 'bar_exam', e: '⚖️', tone: 'study', title: 'בחינת הלשכה', w: 20, if: { tags: ['bar_pending'], domain: ['law'] }, text: 'הערב שלפני.',
    choices: [{ e: '✍️', t: 'להיבחן', chance: S => clamp(S.apt / 85, 0.3, 0.9),
      win: { text: '{עורך דין|עורכת דין}!', eff: { untag: 'bar_pending', tag: 'bar', salaryPct: 25, happiness: 8 } },
      lose: { text: 'מועד ב\'.', eff: { happiness: -8, stress: 6 } } }] },
  { id: 'cpa_exam', e: '🧮', tone: 'study', title: 'בחינת רו"ח', w: 20, if: { tags: ['cpa_pending'], domain: ['accounting'] }, text: 'הבחינה האחרונה.',
    choices: [{ e: '✍️', t: 'להיבחן', chance: S => clamp(S.apt / 90, 0.25, 0.88),
      win: { text: 'רואה חשבון!', eff: { untag: 'cpa_pending', tag: 'cpa', salaryPct: 22, happiness: 6 } },
      lose: { text: 'בשנה הבאה.', eff: { happiness: -6 } } }] },
  { id: 'teach_side', e: '🧑‍🏫', tone: 'career', title: 'להרצות?', w: 1, once: true, if: { employed: true, skillJob: 60, notSector: ['army'] },
    text: 'ערב בשבוע במכללה.',
    choices: [
      { e: '👍', t: 'כן', eff: { reputation: 6, stress: 4, network: 5 }, do: S => { S.sideIncome += 2500; S.sideJob = (S.sideJob || 0) + 2500; return '+₪2,500 בחודש, כל עוד {אתה|את} בתחום.'; } },
      { e: '👋', t: 'אין זמן', text: 'בעתיד.' },
    ] },
  { id: 'board_seat', e: '🪑', tone: 'career', title: 'דירקטוריון', w: 1.2, once: true, if: { employed: true, lvl: [4, 5], age: [42, 66] },
    text: 'מקום בדירקטוריון של חברה ציבורית.',
    choices: [
      { e: '👍', t: 'לקבל', do: S => { S.sideIncome += 9000; S.reputation = clamp(S.reputation + 6); return '+₪9K בחודש.'; } },
      { e: '👋', t: 'לסרב', text: 'מספיק.' },
    ] },
  { id: 'mentor', e: '🌱', tone: 'career', title: 'חונכות', w: 1, once: true, if: { employed: true, lvl: [3, 5], age: [40, 66] },
    text: 'צעירים מבקשים ליווי.',
    choices: [
      { e: '🤝', t: 'ללוות', eff: { happiness: 6, reputation: 4, network: 5 }, text: 'סיפוק.' },
      { e: '⏱️', t: 'אין זמן', text: 'לו"ז מלא.' },
    ] },
  { id: 'side_project', e: '💡', tone: 'career', title: 'רעיון', w: 1.3, cool: 8, if: { employed: true, age: [23, 55] },
    text: 'משהו שלא עוזב אותך.',
    choices: [
      { e: '🌙', t: 'לבנות בערבים', chance: S => clamp(0.12 + S.network / 300 + skill(S, S.job.d) / 400, 0, 0.4),
        win: { text: 'זה תופס!', eff: { stress: 6, queue: 'side_takeoff' } },
        lose: { text: 'נשאר רעיון.', eff: { stress: 4, skillJob: 2 } } },
      { e: '🏡', t: 'לשחרר', eff: { happiness: 2 }, text: 'יש דברים חשובים יותר.' },
    ] },
  { id: 'side_takeoff', forced: true, e: '🚀', tone: 'career', title: 'הפרויקט ממריא', if: { employed: true }, text: 'מכניס כמו משכורת.',
    choices: [
      { e: '🦅', t: 'לקפוץ', do: (S, api) => { const d = S.job.d; api.leaveJob(S, null); api.setJob(S, ownJob(S, DOMAINS[d].roles.includes('own') ? d : 'business', 'own', 2)); return 'העסק שלך.'; } },
      { e: '⚖️', t: 'גם וגם', do: S => { S.sideIncome += 5000; S.sideJob = (S.sideJob || 0) + 5000; S.stress = clamp(S.stress + 10); return 'שתי עבודות.'; } },
      { e: '💰', t: 'למכור', eff: { money: 120000 }, text: '+₪120K' },
    ] },
  { id: 'networking', e: '🎤', tone: 'career', title: 'כנס מקצועי', w: 1.2, cool: 3, if: { employed: true, notSector: ['army'] }, text: S => `הכנס השנתי של ${DOMAINS[S.job.d].n}. 800 אנשים מהתחום באולם אחד, כולל מי שמגייסים.`,
    choices: [
      { e: '🤝', t: 'להכיר אנשים', hint: 'יותר קשרים, יותר הצעות עבודה בהמשך.', eff: { network: 7, stress: 2 }, text: 'אספת שלושים כרטיסי ביקור. שניים מהם עוד יחזרו אליך.' },
      { e: '🎤', t: 'להרצות', hint: 'הצלחה בונה שם בתחום. הסיכוי עולה עם המיומנות שלך.', chance: S => clamp(0.3 + skill(S, S.job.d) / 120, 0, 0.9),
        win: { text: 'עשרים דקות על הבמה, ואחר כך תור של אנשים שרצו לדבר איתך. השם שלך מתחיל להסתובב.', eff: { reputation: 8, network: 8 } }, lose: { text: 'המצגת נתקעה בשקופית השלישית. יצא מביך, ולמדת מזה.', eff: { reputation: -2 } } },
      { e: '🏃', t: 'לדלג', hint: 'יום עבודה רגיל במקום.', text: 'נשארת במשרד. אף אחד לא שם לב, וגם שום דבר לא זז.' },
    ] },
  { id: 'burnout', e: '🪫', tone: 'crisis', title: 'שחיקה', w: 6, cool: 4, if: { employed: true, stress: 72 }, text: 'הגוף מאותת.',
    choices: [
      { e: '🏝️', t: 'חל"ת', eff: { stress: -30, happiness: 6 }, do: S => { S.job.paused = true; return 'שלושה חודשים בבית.'; } },
      { e: '⬇️', t: 'לרדת בתפקיד', if: S => S.job.lvl > 0, do: S => { S.job.lvl--; S.job.salary = Math.round(S.job.salary * 0.85); S.stress = clamp(S.stress - 20); return 'יותר אוויר.'; } },
      { e: '😵', t: 'לדחוף', eff: { health: -14, stress: 5 }, text: 'משהו יישבר.' },
      { e: '🚪', t: 'להתפטר', do: (S, api) => { api.leaveJob(S, 'התפטרות (שחיקה)'); S.stress = clamp(S.stress - 25); return 'הלכת.'; } },
    ] },
  { id: 'miluim', e: '🪖', tone: 'crisis', title: 'צו 8', w: 2.5, cool: 3,
    if: { age: [22, 45], anyTag: ['army_combat', 'officer', 'army_pilot', 'army_medic'], notTags: ['army_pensioner'], test: S => !S.job || S.job.sector !== 'army' },
    who: S => (who(S, 'friend') ? 'friend' : null),
    text: S => (who(S, 'friend') ? '@friend בקבוצה: "נפגשים בבסיס. תביא קפה."'.replace('תביא', '{תביא|תביאי}') : 'סבב מילואים ארוך.'),
    choices: [
      { e: '🫡', t: 'להתייצב', do: S => {
          S.network = clamp(S.network + 4); S.reputation = clamp(S.reputation + 3); S.stress = clamp(S.stress + 10);
          if (who(S, 'friend')) S.people.friend.close = clamp(S.people.friend.close + 6);
          if (S.job && ['ind', 'own'].includes(S.job.role)) { S.money -= 20000; return 'העסק ספג מכה. אבל @friend היה שם.'.replace('היה', '[friend:היה|הייתה]'); }
          return who(S, 'friend') ? 'שלושה שבועות עם @friend בשטח. כמו פעם.' : 'שלושה שבועות בשטח. החבר\'ה מהצוות הם משפחה.'; }, mem: 'סבב מילואים ארוך', me: '🪖' },
      { e: '📄', t: 'לבקש דחייה', eff: { reputation: -2 }, text: 'אושר. תחושה לא נוחה.' },
    ] },

  // ===== חיים =====
  { id: 'buy_home', e: '🏡', tone: 'life', title: 'לקנות דירה?', w: 3, cool: 4,
    if: { home: ['rent', 'shared', 'parents'], age: [25, 60], test: S => S.money >= REGIONS[S.region].price * 0.25 * (S.family === 'rich' ? 0.6 : 1) },
    text: S => `דירה ב${REGIONS[S.region].n}: ${kshekel(REGIONS[S.region].price)}`,
    choices: S => {
      const price = REGIONS[S.region].price, help = S.family === 'rich' ? price * 0.1 : 0, down = price * 0.25 - help;
      const pay = Math.round(price * 0.75 * 0.0052);
      return [
        { e: '🔑', t: 'לבנות תמהיל משכנתא', hint: `הון עצמי מ-${kshekel(down)}${help ? ' (עם עזרה מההורים)' : ''}`, do: (S, api) => api.mortgage(S, price, help) },
        { e: '📈', t: 'דירה להשקעה', cost: 300000, off: S => S.money < 300000, need: 'צריך ₪300K',
          do: S => { S.money -= 300000; S.property += 1100000; S.mortgage += 800000; return 'השכירות מכסה את המשכנתא.'; } },
        { e: '📄', t: S.home === 'parents' ? 'להישאר אצל ההורים' : 'להמשיך לשכור', text: 'עוד לא.' },
      ];
    } },
  { id: 'health_crisis', forced: true, e: '🚑', tone: 'crisis', title: 'אשפוז', text: 'ככה אי אפשר להמשיך.',
    choices: [
      { e: '🐢', t: 'להאט', do: S => { S.tags.push('health_hit'); S.health = Math.min(S.health, 55); S.stress = Math.max(20, S.stress - 30); if (S.job && S.job.lvl > 0) { S.job.lvl--; S.job.salary = Math.round(S.job.salary * 0.8); } return 'בריאות קודם.'; } },
      { e: '🌅', t: 'לפרוש', if: S => S.age >= 50, do: (S, api) => { S.tags.push('health_hit'); S.health = 60; api.leaveJob(S, 'פרישה (בריאות)'); S.ended = true; S.endWhy = 'health'; return ''; } },
    ] },
  { id: 'debt', forced: true, e: '🏦', tone: 'crisis', title: 'מינוס', text: S => `בחשבון: ${kshekel(S.money)}`,
    choices: [
      { e: '✂️', t: 'תוכנית חיסכון', eff: { stress: 10, happiness: -6 }, do: S => { S.money = Math.round(S.money * 0.85); return 'שלוש שנים קשוחות.'; } },
      { e: '🏠', t: 'לחזור להורים', if: S => S.home !== 'own' && !!(who(S, 'mom') || who(S, 'dad')) && !S.kids && !S.partner, eff: { home: 'parents', happiness: -8 }, text: 'צעד אחורה.' },
      { e: '⚖️', t: 'הסדר חובות', if: S => S.money < -250000, do: S => { S.tags.push('bankrupt'); S.money = -60000; S.reputation = clamp(S.reputation - 12); S.happiness = clamp(S.happiness - 12); return 'מתחילים מחדש.'; } },
      { e: '🏷️', t: 'למכור את הדירה', if: S => S.home === 'own', do: S => { S.money += S.property - S.mortgage; S.property = 0; S.mortgage = 0; S.mortgagePay = 0; S.home = 'rent'; return 'החובות נסגרו.'; } },
    ] },
  { id: 'recession', e: '📉', tone: 'crisis', title: 'מיתון', w: 0.7, cool: 12, if: { age: [23, 66] }, text: 'הבורסה צונחת.',
    choices: [
      { e: '🧊', t: 'להחזיק', do: S => { if (S.money > 0) S.money *= 0.88; (S.later ||= []).push('recovery'); return '-12%. מחכים.'; } },
      { e: '🏃', t: 'למכור הכול', do: S => { if (S.money > 0) S.money *= 0.93; return '-7%. בטוח.'; } },
    ] },
  { id: 'recovery', forced: true, e: '📈', tone: 'life', title: 'השוק חזר', text: 'שיא חדש.',
    choices: [{ e: '😎', t: 'יופי', do: S => { if (S.money > 0) S.money *= 1.15; return '+15%'; } }] },
  { id: 'midlife', e: '🪞', tone: 'life', title: 'אמצע הדרך', w: 3, once: true, if: { age: [42, 52] }, text: 'זה מה {שרצית|שרצית}?',
    choices: [
      { e: '🔄', t: 'מקצוע חדש', do: (S, api) => api.study(S, null) },
      { e: '🎯', t: 'להעמיק', if: S => !!S.job, eff: { skillJob: 6, reputation: 4 }, text: 'המומחיות שלך.' },
      { e: '👨‍👩‍👧', t: 'משפחה קודם', eff: { stress: -12, happiness: 6, like: -2 }, text: 'יותר ארוחות ערב.' },
    ] },
  { id: 'early_retire', e: '🌅', tone: 'life', title: 'לפרוש?', w: 3, cool: 3, if: { age: [44, 66], test: S => netWorth(S) > (S.age < 55 ? 4000000 : 3500000) },
    text: S => `שווי נקי: ${kshekel(netWorth(S))}`,
    choices: [
      { e: '🏖️', t: 'לפרוש', do: (S, api) => { api.leaveJob(S, 'פרישה מוקדמת'); S.ended = true; S.endWhy = 'early'; return ''; } },
      { e: '💼', t: 'עוד לא', text: '{עדיין נהנה|עדיין נהנית}.' },
    ] },
  { id: 'local_politics', e: '🗳️', tone: 'career', title: 'רשימה מקומית', w: 0.8, once: true, if: { age: [32, 62], test: S => S.reputation >= 55 },
    text: S => `מקום ריאלי ברשימה המקומית ב${S.city}.`,
    choices: [
      { e: '📢', t: 'להתמודד', chance: S => clamp(S.network / 120, 0.15, 0.7),
        win: { text: '{נבחרת|נבחרת}!', mem: 'נבחרת לרשות המקומית', me: '🗳️', eff: { reputation: 8, stress: 8, network: 10 }, do: S => { S.sideIncome += 3000; } },
        lose: { text: 'לא עברנו.', eff: { happiness: -4, network: 4 } } },
      { e: '🙅', t: 'לא בשבילי', text: 'בלי פוליטיקה.' },
    ] },
  { id: 'quiet_year', max: 0, e: '☀️', tone: 'life', title: 'שנה שקטה', text: 'במה להשקיע?',
    choices: [
      { e: '💼', t: 'עבודה', if: S => !!S.job, eff: { skillJob: 4, reputation: 2, stress: 3 }, text: 'התקדמות שקטה.' },
      { e: '🏃', t: 'בריאות', eff: { health: 6, stress: -5 }, text: 'כושר ושינה.' },
      { e: '👨‍👩‍👧', t: 'אנשים', eff: { happiness: 5, network: 3, close: { parents: 5, friend: 5, sib: 4, partner: 5, kids: 5 } }, text: 'ארוחות שישי, טלפונים, ביקורים.' },
      { e: '📚', t: 'לימודים', if: S => !!S.study, eff: { apt: 3, stress: 2 }, text: 'הממוצע עולה.' },
    ] },
];

// רלוונטיות: אירוע כללי לא יופיע אם הוא סותר את מה שכבר קרה לאנשים בחיים שלך
const P_ = (S, r) => (S.people[r] && S.people[r].alive !== false ? S.people[r] : null);
const settled = S => !!S.job && S.job.years >= 2;
const GUARDS = {
  negev_cyber: S => !S.job || S.job.years >= 2, haifa_bay: S => !S.job || S.job.years >= 2, jlm_gov: S => !S.job || S.job.years >= 2, tech_found: settled, side_takeoff: settled,
  headhunter: settled, poach: settled, tech_early: settled, go_independent: settled, coworker_startup: settled, career_change: settled, relocation: settled,
  friend_wedding: S => { const f = P_(S, 'friend'); return !!f && !f.married && !f.engaged && S.seen.fr_wed_news == null; },
  neighbor: S => S.seen.nb_hello == null,
  sib_wedding: S => { const b = P_(S, 'sib'); return !!b && !b.married && !b.engaged; },
  sib_baby: S => { const b = P_(S, 'sib'); return !!b && !b.crashing && !b.divorced; },
  anniversary: S => !(P_(S, 'dad') || {}).dementia,
  first_fight: S => !!S.people.partner && S.age - (S.people.partner.since ?? S.age) <= 2,
  mom_accepts: S => S.seen.coming_out != null,
  meet_parents: S => !!S.people.partner && !S.people.partner.livesWith,
  fr_crisis: S => !!(P_(S, 'friend') || {}).married,
  fr_abroad: S => !(P_(S, 'friend') || {}).wasAbroad,
  friend_down: S => !(P_(S, 'friend') || {}).abroad,
  friend_night: S => !(P_(S, 'friend') || {}).abroad,
  friend_trip: S => !(P_(S, 'friend') || {}).abroad,
};
// כמה פעמים בחיים כל רגע יכול לחזור (בלי זה אותו טקסט מופיע שלוש פעמים)
const CAPS = { car: 2, alarm: 2, vacation: 2, kid_sick: 2, teacher: 2, health_check: 2, nature: 2, friend_night: 2, coworker_beer: 2, boss_praise: 2, mom_calls: 2, shabbat: 2, seder: 2, tlv_night: 2, hobby_peak: 2, big_project: 2, rent_hike: 2, traffic: 2, partner_care: 2, sleepless: 2, teen: 2, family_group: 2, couples: 2, move_region2: 1, memorial: 3, neighbor: 1, proposal: 2, friend_trip: 2, move_in: 2, friend_down: 1, sib_loan: 2, parents_help: 2, money_fight: 2 };
const cold = (S, r) => { const p = S.people[r]; return !!p && ((p.blocked != null && S.age - p.blocked < 4) || (p.rejects != null && !p.reconciled)); };
const WARM = new Set(['shabbat', 'mom_calls', 'seder', 'family_group', 'anniversary', 'friend_trip', 'friend_night', 'friend_crypto', 'friend_wedding', 'coworker_beer', 'hm_trip', 'unit_reunion', 'unit_trip', 'gp_help']);
const IL_ONLY = new Set(['shabbat', 'seder', 'alarm', 'traffic', 'rent_hike', 'buy_home', 'move_region2', 'kibbutz', 'tlv_night', 'jlm_gov', 'haifa_bay', 'negev_cyber', 'zimmer', 'nature', 'nb_hello', 'nb_favor', 'nb_vaad', 'sm_ask', 'sm_stay', 'gp_help', 'gp_move', 'miluim', 'leave_home', 'neighbor', 'local_politics', 'pub_knesset', 'hm_trip', 'friend_trip', 'unit_reunion', 'car', 'mom_calls', 'family_group', 'flip', 'roommate', 'return_home', 'relocation', 'jlm_gov']);
// כשיש עלילת קריירה פעילה, הצעות כלליות (העלאה, עצמאות, הצעות עבודה) לא מפריעות לה
const GENERIC_CAREER = new Set(['go_independent', 'promotion', 'poach', 'headhunter', 'manage_offer', 'big_project', 'boss_praise', 'bad_boss', 'bs_new', 'bs_clash', 'tech_early', 'tech_found', 'networking', 'career_change', 'ai_shift', 'ai_fallout', 'evening_cert', 'mba', 'teach_side', 'mentor', 'board_seat', 'side_project', 'side_takeoff', 'relocation', 'coworker_startup', 'work_trip', 'biz_ceo', 'law_judge', 'law_tycoon', 'edu_principal', 'army_general', 'army_course', 'pub_minister', 'med_private', 'craft_branch', 'craft_client', 'biz_buy', 'acquisition', 'investor', 'layoffs', 'big_break', 'negev_cyber', 'haifa_bay', 'jlm_gov', 'business_year', 'office_flirt', 'traffic', 'coworker_beer', 'pub_probe']);
const POL_OK = new Set(['local_politics']);
const careerBlocked = (S, id) => !!S.job && GENERIC_CAREER.has(id) && (sagaKey(S) === 'pol' || sagaActive(S)) && !(POL_OK.has(id));
function guard(e) {
  const g0 = GUARDS[e.id], o = { ...e };
  const g = S => !(S.abroad && IL_ONLY.has(e.id)) && !careerBlocked(S, e.id) && (!g0 || g0(S)) && !(typeof e.who === 'string' && cold(S, e.who) && (WARM.has(e.id) || !/^(fd_|reconcile)/.test(e.id)) && !['affair_caught', 'parent_ill', 'parent_loss', 'mom_loss', 'dad_lost', 'dad_forget', 'reconcile'].includes(e.id));
  if (CAPS[e.id] != null) o.max = CAPS[e.id];
  if (g) { const t = e.if && e.if.test; o.if = { ...(e.if || {}), test: S => (!t || t(S)) && g(S) }; }
  return o;
}
export const STORY = [...CORE, ...LIFE, ...MOMENTS, ...DRAMA, ...ARCS, ...STAGES, ...LOVE2, ...ABROAD, ...SURPRISES, ...TRIP, ...DATE, ...CH1, ...PLOTS, ...SAGAS].map(e => guard(REWRITES[e.id] ? rewrite(e, REWRITES[e.id]) : e));

// תמונה לכל רגע גדול (מוצגת בכרטיס ונשמרת בגלריה)
const IMG = {
  release: 'm_release', crossroads: 'm_trip', graduated: 'm_grad', dating: 'm_date', blind_date: 'm_date', wedding: 'm_wedding',
  leave_home: 'm_apartment', move_in: 'm_apartment', baby_born: 'm_baby', first_day: 'm_firstday', kid_army: 'm_bakum',
  memorial: 'm_memorial', parent_ill: 'm_hospital', vacation: 'm_greece', shabbat: 'm_shabbat', seder: 'm_shabbat',
  alarm: 'm_mamad', coworker_startup: 'm_startup', grandkid: 'm_grandkid', miluim: 'm_miluim', partner_abroad: 'm_berlin',
  dog: 'm_dog', bday30: 'm_bday', bday40: 'm_bday', bar_mitzvah: 'm_barmitzvah', friend_trip: 'm_north', relocation: 'm_berlin',
  sib_wedding: 'm_wedding', friend_wedding: 'm_wedding', kid_wedding: 'm_wedding', unemployed: null, parent_loss: 'm_hospital',
  investor: 'm_startup', go_independent: 'm_startup', debt: 'f_bankrupt', burnout: 'f_burnout', health_crisis: 'm_hospital', layoffs: 'f_burnout',
  promotion: 's_top', startup_exit: 's_exit', acquisition: 's_exit', big_project: null, anniversary: 'm_shabbat', mom_alone: 'm_shabbat', reunion: 'm_bday',
};
// הודעות וואטסאפ בקול של האדם ששולח
const MSG = {
  gp_help: 'אני יכולה לקחת את הקטנים פעמיים בשבוע. ואל {תגיד|תגידי} לא, זה עושה לי טוב',
  gp_tired: 'נפלתי קצת במטבח. אני בסדר, באמת. רק הרגל כואבת',
  nb_vaad: 'ערב טוב! אסיפת דיירים ביום שלישי, על תמ"א 38. זה חשוב, {תבוא|תבואי}?',
  fd_ask: '{אתה פנוי|את פנויה} רגע? אני צריך[friend:|ה] לבקש ממך משהו, וזה קצת מביך',
  fd_silence: 'סליחה שנעלמתי. היה לי חודש קשה',
  shabbat: S => `שישי אצלנו? הכנתי שניצלים 🍗 ${!who(S, 'dad') ? 'כולם יהיו' : S.job ? 'אבא רוצה לשמוע איך בעבודה' : S.study ? 'אבא רוצה לשמוע איך הלימודים' : 'אבא שואל מה עם התוכניות שלך'}`,
  mom_calls: 'מה נשמע? למה {אתה לא עונה|את לא עונה}? 🙈',
  seder: 'ליל הסדר אצלנו, 26 איש 😅 דוד שמעון כבר אישר הגעה',
  sib_loan: '{אחי|אחותי}, [sib:אני צריך|אני צריכה] טובה גדולה 🙏 15 אלף. [sib:מחזיר|מחזירה] עד הקיץ, [sib:נשבע|נשבעת]',
  sib_wedding: 'אנחנו מתחתנים!!! 💍 ו{אתה נואם|את נואמת}. אין ויכוח',
  sib_baby: '{תכיר|תכירי} את התינוק החדש שלנו 🍼😭',
  mom_alone: 'הבית שקט מדי בלי אבא.',
  parents_help: 'הכול בסדר אצלנו, אל {תדאג|תדאגי} 🙂',
  friend_trip: 'סופ"ש בצפון עם כל החבר\'ה מהצוות 🔥 בקתה, מנגל, בלי טלפונים. {אתה בא|את באה}?',
  friend_night: '{ער|ערה}? אפשר לבוא {אליך|אלייך}? 😔',
  friend_crypto: '{תקשיב|תקשיבי}. המטבע הזה הולך פי 10 🚀 {שים|שימי} 10K, {תודה|תודי} לי אחר כך',
  friend_wedding: '[friend:אני מתחתן|אני מתחתנת]!!! 🥂 ו{אתה השושבין|את השושבינה} שלי',
  friend_down: '[friend:פוטרתי|פוטרתי] היום. לא בא לי לדבר עם אף אחד.',
  blind_date: 'יש לי %one% בשבילך. אל {תגיד|תגידי} לא 😏',
  first_fight: 'שוב הכלים בכיור?! 🙄',
  meet_parents: 'אמא שלי מזמינה אותנו לשישי 😬 {תביא|תביאי} משהו?',
  move_in: 'אולי... נעבור לגור ביחד? 🏠',
  money_fight: 'קניתי ספה 🛋️ לפני {שאתה מתעצבן|שאת מתעצבנת}...',
  partner_care: 'הכנתי לך תה ☕ עכשיו {תגיד|תגידי} לי מה באמת קורה',
  partner_abroad: 'קיבלתי את המשרה!!! 😱 רק... היא בברלין',
  couple_crisis: 'צריך לדבר. אנחנו כמו שותפים לדירה.',
  baby_talk: S => (S.kids ? 'עוד אחד? 🥹' : 'אולי הגיע הזמן? 👶'),
  teen: '{אתה לא מבין|את לא מבינה} כלום!!! 😡',
  kid_trip: 'נחתתי בלימה! 🎒 אל תדאגו',
  kid_home: 'מצאתי דירה!!! 🏠 רק חסר לי קצת להון העצמי...',
  coworker_beer: 'בירה אחרי העבודה? 🍺',
  coworker_startup: 'יש לי רעיון. {בוא|בואי} נקים חברה 🚀',
  boss_praise: 'מה שעשית אתמול? מעולה 👏',
  promotion: '{קפוץ|קפצי} אליי לחדר. נפתח תפקיד בכיר',
  bad_boss: '[boss:אני צריך|אני צריכה] את זה עד מחר בבוקר. בלי תירוצים.',
  layoffs: '[coworker:פוטרתי|פוטרתי] 😶 {תיזהר|תיזהרי}, יש עוד רשימה',
  poach: 'אצלנו מגייסים. כבר סיפרתי {עליך|עלייך} 😉',
  miluim: 'קיבלת צו? נפגשים בבסיס. {תביא|תביאי} קפה ☕',
  traffic: 'איפה {אתה|את}? הישיבה התחילה',
  manage_offer: 'רוצה לנהל את הצוות? תחשוב על זה'.replace('תחשוב', '{תחשוב|תחשבי}'),
};
for (const e of STORY) {
  if (IMG[e.id] !== undefined && !e.img) e.img = IMG[e.id];
  if (MSG[e.id] && !e.msg) e.msg = MSG[e.id];
}


// ===== מה שבאמת נשלח בוואטסאפ: לכל תשובה, ההודעה שהדמות כותבת =====
const SAY = {
  layoffs: { 'להוכיח את עצמי': 'אני {נשאר|נשארת} {ומוכיח|ומוכיחה} את עצמי. לא {נותן|נותנת} להם סיבה', 'לחפש בשקט': 'בינינו? אני כבר {מתחיל|מתחילה} לשלוח קו"ח בשקט', 'לעזוב עם פיצויים': 'אני {הולך|הולכת} לבקש לצאת עם פיצויים. נמאס' },
  bad_boss: { 'לשתוק ולבלוע': 'בסדר, יהיה מוכן עד הבוקר', 'לבקש מעבר לצוות אחר': 'אני {חושב|חושבת} שעדיף שאעבור לצוות אחר', 'להגיש מכתב התפטרות': 'אני {מגיש|מגישה} מכתב התפטרות. בהצלחה עם הדדליין' },
  miluim: { 'להתייצב': 'קיבלתי, אני {מגיע|מגיעה} 🫡', 'לבקש דחייה': 'יש מצב לדחייה? אני בתקופה מטורפת בעבודה' },
  shabbat: { 'להישאר עד מאוחר': 'בטח! אני {בא ונשאר|באה ונשארת} עד מאוחר ❤️', 'לברוח לחברים': 'אני אקפוץ לאכול ואז {יוצא|יוצאת} לחברים, סבבה?', 'לריב על פוליטיקה': 'רק שאבא לא יתחיל עם הפוליטיקה שוב 🙄' },
  mom_calls: { 'לדבר חצי שעה': 'סליחה אמא, היה עמוס. {מתקשר|מתקשרת} עכשיו 📞', 'לשלוח לב': '❤️' },
  seder: { 'לשיר עד הסוף': 'ברור שאני {מגיע|מגיעה}! הפעם שרים עד חד גדיא 🍷', 'לחגוג אצל חברים': 'השנה אני אצל חברים, אמא. סליחה 🙏' },
  sib_loan: { 'לתת': '{מעביר|מעבירה} לך עכשיו. [sib:תחזיר|תחזירי] כשתוכל[sib:|י]', 'לסרב בעדינות': 'אני באמת לא {יכול|יכולה} כרגע, {מצטער|מצטערת}. אולי סכום קטן יותר?' },
  sib_wedding: { 'לכתוב נאום מהלב': 'כבר {מתחיל|מתחילה} לכתוב לך נאום. תכין טישו 🥹', 'לרקוד עד הבוקר': 'אני {מתכנן|מתכננת} לרקוד עד שיכבו את האורות 💃' },
  sib_baby: { 'דובי ענק': 'מזל טוב!!! {מגיע|מגיעה} עם הדובי הכי גדול בארץ 🧸', 'להציע בייביסיטר': 'מזל טוב! אני {הבייביסיטר|הבייביסיטרית} שלכם, רק תגידו מתי' },
  mom_alone: { 'שיחה כל ערב': 'אמא, מעכשיו אני {מתקשר|מתקשרת} כל ערב. בלי ויכוחים', 'שתגור איתנו': 'תבואי לגור איתנו. יש מקום, באמת', 'ארוחת שישי אצלה': 'כל שישי אני אצלך. אני {מביא|מביאה} את הקינוח' },
  parents_help: { 'לשלם בשקט': 'סידרתי את החשבון. לא צריך להגיד תודה ❤️', 'למלא להם מקרר': 'אני בדרך אליכם עם קניות. אל תתווכחי' },
  coming_out: { 'לספר לה על @partner': 'אמא, יש מישהו שאני רוצה שתכירי. קוראים לו @partner ❤️'.replace('קוראים לו', '[partner:קוראים לו|קוראים לה]'), '"עוד לא מצאתי"': 'עוד לא מצאתי, אמא. אני אגיד לך כשיהיה' },
  mom_accepts: { 'לבוא, ביחד': 'נבוא ביחד. תודה אמא ❤️', 'צריך עוד זמן': 'אני {צריך|צריכה} עוד קצת זמן, אמא' },
  friend_trip: { '{בא|באה}!': 'אני בפנים!! סוגרים כרטיסים ✈️', 'יש עבודה': '{מת|מתה} לבוא, אבל אין מצב עם העבודה עכשיו 😩' },
  friend_night: { 'לנסוע [friend:אליו|אליה]': 'אני בדרך אליך. 20 דקות', 'לדבר בטלפון': '{מתקשר|מתקשרת} אליך עכשיו', 'לענות מחר': '{מצטער|מצטערת}, אני {גמור|גמורה}. נדבר מחר?' },
  friend_crypto: { 'לשים ₪10K': 'יאללה, שם 10K. שזה יעלה 🚀', 'לוותר': 'אני אוותר, זה נראה לי מסוכן מדי' },
  friend_wedding: { 'נאום עם סיפורים מהצבא': 'הנאום שלי יכלול את הסיפור מהשמירה בטירונות. אתה מוזהר 😈'.replace('אתה מוזהר', '[friend:אתה מוזהר|את מוזהרת]'), "צ'ק וחיבוק": 'אני שם עם צ׳ק שמן וחיבוק ענק 🎉' },
  friend_down: { 'להגיע עם בירות': 'אני {בא|באה} אליך עם בירות. שים מוזיקה'.replace('שים', '[friend:שים|שימי]'), 'להעביר קו"ח בעבודה': 'שלח לי קו"ח, אני {מעביר|מעבירה} אצלנו היום'.replace('שלח', '[friend:שלח|שלחי]') },
  first_fight: { 'להתנצל ראשון': 'סליחה. הגזמתי ❤️', 'לשטוף בשקט': '({שוטף|שוטפת} את הכלים ולא עונה)', 'להתעקש': 'אני לא {מתכוון|מתכוונת} לוותר על זה' },
  meet_parents: { 'להביא עוגה': 'אני {מביא|מביאה} עוגה. מה ההורים אוהבים? 🍰', 'לדבר על פוליטיקה': '{מבטיח|מבטיחה} לא לדבר על פוליטיקה. כנראה 😅' },
  move_in: { 'כן!': 'כן!!! מתי מתחילים לארוז? 📦', 'עוד מוקדם': 'אני {אוהב|אוהבת} אותך, אבל עוד מוקדם לי' },
  money_fight: { 'לשבת על תקציב': 'בוא נשב הערב ונעשה תקציב ביחד'.replace('בוא', '[partner:בוא|בואי]'), 'לריב': 'אני לא {זה שמבזבז|זאת שמבזבזת} כאן' },
  partner_care: { 'לספר הכול': 'האמת? קשה לי בתקופה הזאת. בוא נדבר'.replace('בוא', '[partner:בוא|בואי]'), '"הכול בסדר"': 'הכול בסדר, באמת' },
  partner_abroad: { 'עוברים ביחד': 'אני {בא|באה} איתך. מתחילים לארוז ✈️', '"תוותר[partner:|י] בשבילנו"': 'אני {מבקש|מבקשת} שתוותר[partner:|י]. בשבילנו', 'קשר מרחוק': 'נעשה את זה מרחוק. אנחנו חזקים מזה' },
  baby_talk: { 'כן': 'כן. אני רוצה ילד איתך ❤️', 'עוד לא': 'אני רוצה, אבל עוד לא עכשיו', 'אנחנו שלמים': 'לי טוב רק שנינו. אנחנו שלמים' },
  teen: { 'לדפוק ולהיכנס': 'אני {נכנס|נכנסת} עכשיו. צריך לדבר', 'פיצה מתחת לדלת': 'השארתי לך פיצה ליד הדלת. אני פה כשתרצה[kid:|י] 🍕', 'לקחת את הטלפון': 'הטלפון אצלי עד סוף השבוע. נקודה' },
  kid_trip: { 'להעביר ₪8K': 'העברתי לך 8K. תהנה[kid:|י] ותשמר[kid:|י] על עצמך ❤️', 'וידאו כל שבוע': 'אין כסף כרגע, אבל וידאו כל שבוע. {מבטיח|מבטיחה}' },
  kid_home: { 'לתת ₪150K': 'אנחנו נותנים 150K לדירה. מגיע לך ❤️', 'לתת ₪40K': 'אנחנו יכולים לעזור עם 40K', 'שיסתדר[kid:|י]': 'הגיע הזמן שתסתדר[kid:|י] לבד. אני {מאמין|מאמינה} בך' },
  traffic: { 'לבקש יומיים מהבית': '{תקוע|תקועה} בפקק 😩 אפשר שאעבוד יומיים בשבוע מהבית?', 'רכבת וקורקינט': 'מחר אני {מגיע|מגיעה} ברכבת וקורקינט, {מבטיח|מבטיחה}', 'פודקאסטים': '{תקוע|תקועה} בפקק, {מגיע|מגיעה} עוד רבע שעה. סליחה' },
  boss_praise: { '"תודה"': 'תודה! {שמח|שמחה} שזה עזר 😊' },
  meet_ex: { 'להיפגש': 'קפה? יש מקום חדש ליד הים', 'להשאיר בעבר': '{שמח|שמחה} לשמוע ממך. שיהיה לך בהצלחה ❤️' },
  inherit_fight: { 'להסכים, בשביל השקט': 'בסדר. תיקחו. אני לא רוצה לריב על זה', 'מחיר שוק או עורך דין': 'מחיר שוק, או שאני פונה לעורך דין' },
  affair_caught: { 'להודות בהכול': 'את צודקת. אני {צריך|צריכה} לספר לך הכול'.replace('את צודקת', '[partner:אתה צודק|את צודקת]'), '"זה סתם מהעבודה"': 'זה סתם מהעבודה, אין שם כלום' },
  couples: { 'באים!': 'אנחנו באים! מביאים יין 🍷', 'הפעם נישאר בבית': 'הפעם נעבור, ערב שקט בבית' },
  fight_work: { '"[partner:אתה צודק|את צודקת]. אשנה את היומן"': '[partner:אתה צודק|את צודקת]. אני משנה את היומן', '"מישהו צריך לשלם את החשבונות"': S => (S.home === 'own' ? 'מישהו צריך לשלם את המשכנתא' : 'מישהו צריך לשלם את השכירות') },
  fight_inlaws: { 'להגן על @partner מול אמא': 'אמא, זה לא בסדר איך שדיברת אל @partner', '"זו אמא. [partner:תתעלם|תתעלמי]"': 'זו אמא. [partner:תתעלם|תתעלמי] ממנה' },
  fight_friend: { 'להתנצל, גם אם לא אמרתי': '{מצטער|מצטערת}. לא התכוונתי שזה ייצא ככה' },
  fight_dad: { 'לענות בכנות': 'אבא, אני {מבין|מבינה} שאתה מאוכזב. אבל זאת הבחירה שלי', 'לשים על שקט': '({משתיק|משתיקה} את השיחה)' },
  kid_dropout: { 'עסקה: בגרות קודם, ערוץ אחר כך': 'עסקה: בגרויות קודם, ואז אני {עוזר|עוזרת} לך עם הערוץ', 'לתמוך בחלום': 'אני איתך. בוא נעשה את זה רציני'.replace('בוא', '[kid:בוא|בואי]'), 'לאסור': 'אין מצב. בית ספר עד הסוף' },
  unit_reunion: { '{מגיע|מגיעה}!': 'אני {מגיע|מגיעה}!! מישהו מביא את הגיטרה? 🎸', 'לא הפעם': 'לא אוכל הפעם, תצלמו הכול 📸' },
  family_group: { '[להשתיק את הקבוצה]': '(הקבוצה הושתקה ל-8 שעות 🔕)' },
  promotion: {}, manage_offer: {}, poach: {},
};
for (const e of STORY) if (SAY[e.id]) e.say = SAY[e.id];

// ===== זיכרון: החלטות מהעבר שחוזרות בפרקים מאוחרים =====
// כל פונקציה מחזירה שורת 💭 שמופיעה בפרק (או כהודעה בוואטסאפ), או '' אם אין מה להזכיר.
const ago = (S, id) => agoText(yearsAgo(S, id));
const sameKid = (S, id) => { const f = fact(S, id); return f && f.kid === S._kid; };
const RECALL = {
  promotion: S => (chose(S, 'promotion', /טוב לי/) ? `${ago(S, 'promotion')} אמרת "לא עכשיו". @boss לא [boss:שכח|שכחה].` : fact(S, 'promotion') && fact(S, 'promotion').won === false ? `${ago(S, 'promotion')} הגשת ולא קיבלת. הפעם?` : ''),
  proposal: S => { const f = fact(S, 'proposal'); return f && f.won === false && S.people.partner && f.age >= (S.people.partner.since ?? 0) ? `${ago(S, 'proposal')} @partner [partner:אמר|אמרה] "עוד לא". הטבעת חיכתה במגירה.` : ''; },
  couple_crisis: S => {
    const p = S.people.partner || {};
    if (chose(S, 'partner_abroad', /תוותר/)) return `"ויתרתי על ברלין בשבילך" עלה שוב.`;
    if (p.swallowed) return 'הבגידה ההיא אף פעם לא באמת נסגרה.';
    if (chose(S, 'baby_talk', /עוד לא/) && fact(S, 'baby_talk').n >= 2) return '"אמרת שלא לנצח." זה עלה שוב.';
    if (chose(S, 'fight_work', /חשבונות/)) return 'כל הערבים שנגמרו ב"מישהו צריך לשלם".';
    return '';
  },
  sib_wedding: S => (chose(S, 'sib_loan', /לסרב/) ? `@sib עדיין [sib:זוכר|זוכרת] את ה-15 אלף שלא נתת.` : fact(S, 'sib_loan') && fact(S, 'sib_loan').won === false ? '@sib עדיין [sib:חייב|חייבת] לך 15 אלף. אף אחד לא מזכיר.' : ''),
  anniversary: S => (chose(S, 'sib_loan', /לסרב/) ? 'מאז ה-15 אלף, הקשר עם @sib קצת זהיר.' : ''),
  kid_army: S => (sameKid(S, 'teen') && chose(S, 'teen', /הטלפון/) ? '@kid עדיין [kid:זוכר|זוכרת] את השבוע בלי הטלפון.' : sameKid(S, 'teen') && chose(S, 'teen', /פיצה/) ? 'הפיצה מתחת לדלת. @kid [kid:סיפר|סיפרה] על זה לחברים.' : ''),
  kid_home: S => (sameKid(S, 'teen') && chose(S, 'teen', /הטלפון/) ? 'השבוע ההוא בלי הטלפון. היום זו בדיחה משפחתית.' : ''),
  friend_drift: S => (chose(S, 'friend_night', /מחר/) ? 'מאז הלילה שלא ענית, משהו נסדק.' : chose(S, 'blind_date', /לא, תודה/) ? 'מאז שסירבת להיכרות ש@friend [friend:ניסה|ניסתה] לסדר.' : ''),
  unit_reunion: S => { const f = fact(S, 'release'); return f ? `ביום השחרור ${G(S, 'בחרת')}: ${f.c}. ${S.age - f.age} שנים אחרי.` : ''; },
  midlife: S => { const D = S.dream ? DREAM_T[S.dream] : ''; const fj = (S.jobsHeld || []).find(x => x.company !== 'חברת אבטחה' && x.sector !== 'army'); return [D ? `בגיל ${S.releaseAge || 21} רצית ${D}.` : '', fj ? `העבודה הראשונה: ${fj.title.split(' · ')[0]}.` : ''].filter(Boolean).join(' '); },
  health_check: S => (S.tags.includes('collapse') ? 'מאז הלילה שקרסת במשרד, הגוף שולח תזכורות.' : S.tags.includes('health_hit') ? 'מאז האשפוז, כל בדיקה מרגישה אחרת.' : ''),
  bankruptcy: S => (S.parentsBailout ? `${agoText(S.age - S.parentsBailout)} ההורים כבר הצילו אותך פעם.` : ''),
  fight_inlaws: S => (S.parentsBailout ? 'וכולם זוכרים מי שילם כשהכול קרס.' : ''),
  return_home: S => (S.abroad ? `${ago(S, 'relocation')} ארזתם ל${S.abroad}. ההורים ספרו ימים.` : ''),
  graduated: S => (chose(S, 'study_doubt', /לעזוב|להפסיק/) ? 'והיה רגע שכמעט {עזבת|עזבת}.' : ''),
  layoffs: S => (chose(S, 'poach', /טוב לי/) ? `${ago(S, 'poach')} סירבת להצעה מבחוץ ונשארת. זה נזכר עכשיו.` : chose(S, 'bad_boss', /לשתוק/) ? 'כל השתיקות מול @boss לא קנו לך כלום.' : ''),
  early_retire: S => { const f = fact(S, 'release'); return f ? `${S.age - f.age} שנים מאז יום השחרור.` : ''; },
  meet_ex: S => (S.people.ex && S.people.ex.met ? `{זוכר|זוכרת}? ${S.people.ex.met}.` : ''),
};
const G = (S, t) => t; // הטקסט עובר דרך g() בתצוגה
const DREAM_T = { rich: 'להיות {עשיר|עשירה}', top: 'להגיע לפסגה', family: 'משפחה גדולה', fame: 'להיות {מפורסם|מפורסמת}', peace: 'חיים שקטים', free: 'חופש כלכלי' };
for (const e of STORY) if (RECALL[e.id] && !e.recall) e.recall = RECALL[e.id];

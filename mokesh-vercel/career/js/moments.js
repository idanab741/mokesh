// קריירה עם טעם של מקצוע, נפילות גדולות, חלום, אזורים, ודרכים להכיר בני ובנות זוג.
import { DOMAINS } from './careers.js';
import { has, skill, clamp, pick, kshekel, netWorth, who, ri, fact, creditLimit, chose, yearsAgo, agoText, jobTitle, salaryOf, trackPeak, newPerson } from './engine.js';
import { REGIONS } from './events.js';
import { DREAMS } from './goals.js';
import { candidates, makePartner } from './life.js';

const gp = (p, a, b) => (p.g === 'f' ? b : a);
const sk = S => (S.job ? skill(S, S.job.d) : 0);
const pr = (S, base, k = 160) => clamp(base + sk(S) / k + S.reputation / 400, 0.08, 0.92);
const meetChance = S => clamp(0.3 + (S.charm + S.happiness) / 400 + (REGIONS[S.region].dating - 1) * 0.12, 0.2, 0.85);
// מעבר תפקיד באותו מקום: התפקיד הקודם נשמר בהיסטוריה, השכר לא יורד, והדרגה לא יורדת
const keepPast = S => { const j = S.job; S.jobsHeld.push({ title: jobTitle(S, j), company: j.company, d: j.d, from: j.startAge, to: S.age, sector: j.sector }); j.startAge = S.age; j.years = 0; };
const setTitle = (S, spec, role, lvl, sector, extra = {}) => { const j = S.job; keepPast(S); const old = j.salary; Object.assign(j, { spec, role, lvl: role === j.role ? Math.max(lvl, j.lvl) : lvl, sector, ...extra }); j.salary = Math.max(old, salaryOf(j)); trackPeak(S); };

// ---------- מעבר אזור: הכול עובר איתך ----------
function moveTo(S, api, k) {
  const from = S.region, R = REGIONS[k];
  S.movedFrom = from; S.movedAge = S.age; S.movedFromName = REGIONS[from].n;
  S.region = k; S.city = R.n; S.network = clamp(S.network - 5);
  const j = S.job;
  if (j && j.role === 'own') { const sale = Math.round(j.salary * 10); S.money += sale; api.leaveJob(S, 'מכירת העסק במעבר'); S._moveNote = ` העסק נמכר ב-${kshekel(sale)}.`; }
  else if (j && !['ind'].includes(j.role) && !['abroad', 'army'].includes(j.sector)) api.leaveJob(S, 'מעבר אזור');
  if (S.home === 'parents') S.home = 'rent';
  if (S.people.partner) S.people.partner.loc = k;
  const f = S.people.friend;
  if (f) f.close = clamp(f.close + (f.loc === k ? 6 : -6));
}
// ---------- הכרויות ----------
function meet(id, o) {
  return {
    id, m: true, fork: true, e: o.e, tone: 'life', w: S => (o.w || 1.4) * REGIONS[S.region].dating, cool: o.cool || 5, once: o.once,
    if: { no: ['partner'], ...(o.if || {}) }, img: o.img,
    init: S => ({ c: candidates(S, o.n || 1) }),
    title: o.title, text: o.text,
    choices: (S, d) => [
      ...d.c.map(p => ({ e: '💬', t: typeof o.ask === 'function' ? o.ask(p) : o.ask, chance: S2 => clamp(meetChance(S2) + (o.bonus || 0), 0.1, 0.9),
        win: { do: S2 => makePartner(S2, p), eff: { happiness: 9 }, text: o.win(p), mem: o.mem(p), me: '💘', img: o.img || 'm_date' },
        lose: { eff: { happiness: -2 }, text: o.lose(p) } })),
      { e: '🙂', t: 'לא הפעם', text: 'לפעמים זה לא הזמן.' },
    ],
  };
}

export const MOMENTS = [
  // ===== החלום =====
  { id: 'dream', forced: true, e: '✨', tone: 'life', title: 'מה החלום שלך?', text: 'בסוף החיים נבדוק אם הגעת לזה. אפשר להגיע ליעד בכמה דרכים.',
    choices: Object.entries(DREAMS).map(([k, D]) => ({ e: D.e, t: D.t, hint: `היעד: ${D.goal}.`, stay: true, do: S => { S.dream = k; return ''; } })) },

  // ===== נפילות =====
  { id: 'bankruptcy', forced: true, e: '💸', tone: 'crisis', img: 'f_bankrupt', title: 'פשיטת רגל', stale: S => S.money > -creditLimit(S),
    text: S => `החוב הגיע ל-${kshekel(-S.money)}. הבנק סוגר את החשבון.`,
    choices: [
      { e: '⚖️', t: 'חדלות פירעון', do: S => {
          S.tags.push('bankrupt');
          if (S.property) { S.money += (S.property - S.mortgage) * 0.8; S.property = 0; S.mortgage = 0; S.mortgagePay = 0; if (S.home === 'own') S.home = 'rent'; }
          S.money = Math.max(S.money, -40000); S.reputation = clamp(S.reputation - 15); S.happiness = clamp(S.happiness - 15);
          if (S.people.partner) S.people.partner.close = clamp(S.people.partner.close - 15);
          return 'הכול נמכר. מתחילים מאפס, עם כתם בדירוג האשראי.'; }, mem: 'פשיטת הרגל', me: '💸', img: 'f_bankrupt' },
      { e: '🙏', t: 'לבקש מההורים', if: S => who(S, 'mom') && S.family !== 'poor', chance: 0.5,
        win: { do: S => { S.money = Math.max(S.money + 180000, Math.min(S.money + 400000, -20000)); S.people.mom.close = clamp(S.people.mom.close - 6); S.parentsBailout = S.age; }, text: 'אמא לא שאלה שאלות. רק חיבקה.' },
        lose: { do: S => { S.tags.push('bankrupt'); S.money = -40000; S.reputation = clamp(S.reputation - 15); S.happiness = clamp(S.happiness - 18); }, text: 'גם להם אין. פשיטת רגל.', mem: 'פשיטת הרגל', me: '💸', img: 'f_bankrupt' } },
    ] },
  { id: 'collapse', forced: true, e: '🪫', tone: 'crisis', img: 'f_burnout', title: '{קרסת|קרסת}', if: { employed: true }, stale: S => !S.job || S.stress < 70,
    text: 'מצאו {אותך מעולף|אותך מעולפת} ליד השולחן בשתיים בלילה.',
    choices: [
      { e: '🛏️', t: 'לעזוב הכול ולהחלים', do: (S, api) => { S.tags.push('collapse'); api.leaveJob(S, 'קריסה משחיקה'); S.stress = 25; S.health = clamp(S.health - 10); return 'חצי שנה בלי מייל אחד.'; }, mem: 'השנה שבה הגוף אמר די', me: '🪫', img: 'f_burnout' },
      { e: '💊', t: 'חופשת מחלה וחזרה', do: S => { S.tags.push('collapse'); S.job.paused = true; S.health = clamp(S.health - 15); S.stress = clamp(S.stress - 25); return 'חזרת. חלש יותר, זהיר יותר.'; } },
    ] },

  // ===== קריירה: כללי =====
  { id: 'headhunter', via: 'call', caller: 'צייד ראשים', e: '🎯', tone: 'career', title: 'צייד ראשים', w: 2.5, cool: 4,
    if: { employed: true, rep: 50, role: ['pro', 'mgr'], lvl: [2, 4], notSector: ['army'] },
    text: 'חברה גדולה מחפשת {מנהל בכיר|מנהלת בכירה}. השם שלך עלה שלוש פעמים.',
    choices: [
      { e: '🤝', t: 'לשמוע הצעה', do: (S, api) => api.offers(S, 2, { domains: [S.job.d], role: 'mgr', minLvl: Math.min(5, S.job.lvl + 1), notSector: S.job.sector }, { declineText: 'נשארת. בינתיים.' }) },
      { e: '🙅', t: 'טוב לי כאן', eff: { like: 2 }, text: 'נאמנות. גם לה יש ערך.' },
    ] },
  { id: 'big_break', e: '🌟', tone: 'career', img: 's_top', title: 'ההזדמנות של החיים', w: 0.8, cool: 8,
    if: { employed: true, lvl: [1, 3], notSector: ['army'], skillJob: 45 },
    text: 'דלת נפתחת פעם בעשור. עכשיו היא פתוחה.',
    choices: [
      { e: '🚀', t: 'הכול על הכול', chance: S => pr(S, 0.25, 200),
        win: { do: (S, api) => api.promote(S, 2), eff: { reputation: 15, happiness: 10, stress: 8 }, text: 'קפיצה של שתי דרגות. %title%', mem: 'ההזדמנות שתפסת', me: '🌟', img: 's_top' },
        lose: { eff: { reputation: -8, happiness: -10, stress: 10 }, text: 'נפלת חזק, מול כולם.' } },
      { e: '🐢', t: 'לא מוכנים לזה', text: 'הדלת נסגרה בשקט.' },
    ] },

  // ===== הייטק =====
  { id: 'tech_outage', e: '🔥', tone: 'career', title: 'הכול נפל', w: 3, cool: 3, if: { cluster: ['tech'], role: ['pro', 'mgr'] },
    text: 'שבת, 03:12. השרתים למטה. לקוחות בחו"ל צורחים.',
    choices: [
      { e: '🧑‍💻', t: 'לתקן לבד', chance: S => pr(S, 0.35), win: { eff: { reputation: 9, skillJob: 4, stress: 6 }, text: 'עד הבוקר הכול עבד. ביום ראשון כולם ידעו מי הציל.' },
        lose: { eff: { reputation: -7, stress: 12 }, text: 'תיקנת דבר אחד, שברת שניים.' } },
      { e: '📞', t: 'להעיר את הצוות', eff: { reputation: 2, close: { coworker: -3 } }, text: 'תיקנתם ביחד. אף אחד לא שמח.' },
      { e: '😴', t: 'לא בתורנות שלי', chance: 0.7, win: { eff: { reputation: -6 }, text: 'מישהו אחר תיקן. ושם לב שלא ענית.' },
        lose: { do: (S, api) => { S.tags.push('fired'); api.leaveJob(S, 'פיטורים אחרי תקלה'); }, text: 'ביום ראשון קראו לך לשיחה. פוטרת.' } },
    ] },
  { id: 'tech_early', e: '🚀', tone: 'career', img: 'w_tech', title: 'משרה מספר 5', w: 2, once: true, if: { cluster: ['tech'], notSector: ['start'], role: ['pro'] },
    text: 'סטארטאפ בגיוס A רוצה אותך. פחות כסף, הרבה אופציות.',
    choices: [
      { e: '🎢', t: 'לקפוץ', do: S => { keepPast(S); S.job.sector = 'start'; S.job.company = pick(['נובה', 'רקיע', 'קוונטה', 'סיגנל']) + ' AI'; S.job.bonus *= 0.85; S.job.salary = salaryOf(S.job); S.tags.push('early'); return 'שמונה אנשים, חלום אחד. %company%.'; }, mem: 'עובד מספר 5'.replace('עובד', '{עובד|עובדת}'), me: '🚀' },
      { e: '🏢', t: 'ביטחון', text: 'אולי בפעם הבאה.' },
    ] },
  { id: 'tech_found', e: '💡', tone: 'career', img: 'm_startup', title: 'הרעיון', w: 1.5, cool: 8, if: { cluster: ['tech'], lvl: [2, 5], role: ['pro', 'mgr'] },
    text: 'יש לך רעיון למוצר שאף אחד עוד לא בנה.',
    choices: [
      { e: '🦄', t: 'להקים חברה', cost: 60000, off: S => S.money < 60000, need: 'צריך ₪60K', do: (S, api) => { const d = S.job.d; api.leaveJob(S, null); S.money -= 60000; api.setJob(S, { d, spec: 'מוצר חדש', role: 'own', lvl: 1, sector: 'start', bonus: 1, like: 14, company: pick(['זנית', 'מוזאיק', 'פולס', 'קודקס']) + ' AI' }); return 'מסיבת פתיחה במרפסת. החשבון כבר יורד.'; }, mem: 'הקמת חברה', me: '🦄', img: 'm_startup' },
      { e: '📊', t: 'להציג לבוס', chance: S => pr(S, 0.3), win: { do: (S, api) => api.promote(S), eff: { reputation: 6 }, text: 'הבוס אהב. עכשיו זה הפרויקט שלך.' }, lose: { eff: { like: -4 }, text: '"לא בפוקוס של הרבעון."' } },
      { e: '🗑️', t: 'לשכוח', text: 'שנתיים אחר כך, מישהו אחר בנה את זה.' },
    ] },

  // ===== רפואה =====
  { id: 'med_er', e: '🚨', tone: 'career', title: 'שלושה מטופלים, {רופא אחד|רופאה אחת}', w: 3, cool: 3, if: { domain: ['medicine'] },
    text: 'יש לך דקה. את מי בודקים קודם?',
    choices: [
      { e: '🫀', t: 'כאבים בחזה, 71', chance: S => pr(S, 0.6), win: { eff: { reputation: 10, happiness: 6 }, text: 'אוטם. תפסת בזמן. הוא חי.', mem: 'הצלת חיים במיון', me: '🫀' }, lose: { eff: { stress: 10 }, text: 'עשית הכול. לא תמיד זה מספיק.' } },
      { e: '👶', t: 'תינוק עם 40 חום', chance: 0.6, win: { eff: { reputation: 4 }, text: 'דלקת אוזניים. ובינתיים, בחדר 3...' }, lose: { eff: { reputation: -6, stress: 8 }, text: 'בזמן שטיפלת בתינוק, המצב בחדר 3 הסתבך.' } },
      { e: '🩹', t: 'חתך ביד, 25', eff: { reputation: -10, stress: 12 }, text: 'תפרת יפה. ובחדר 3, אוטם שלא אובחן. תחקיר.' },
    ] },
  { id: 'med_private', e: '💼', tone: 'career', title: 'פי 2.5 בפרטי', w: 1.6, once: true, if: { domain: ['medicine'], sector: ['pub'], lvl: [2, 5] },
    text: 'קליניקה פרטית רוצה אותך. בלי תורנויות.',
    choices: [
      { e: '💸', t: 'לעבור לפרטי', do: S => { keepPast(S); S.job.sector = 'small'; S.job.company = 'קליניקה פרטית'; S.job.bonus *= 2.5; S.job.salary = salaryOf(S.job); S.stress = clamp(S.stress - 10); return 'כסף, שקט, ופחות משמעות?'; } },
      { e: '🏥', t: 'להישאר בציבורי', eff: { reputation: 6, happiness: 3 }, text: 'כאן מצילים. כאן נשארים.' },
    ] },
  { id: 'med_suit', e: '📑', tone: 'crisis', title: 'תביעת רשלנות', w: 1, cool: 10, if: { cluster: ['med'] },
    text: 'משפחה של מטופל תובעת. העיתונים כבר מתקשרים.',
    choices: [
      { e: '⚖️', t: 'להילחם עד הסוף', chance: S => pr(S, 0.4), win: { eff: { reputation: 5 }, text: 'התביעה נדחתה. השם שלך נוקה.' }, lose: { eff: { money: -90000, reputation: -14, stress: 14 }, do: S => S.tags.push('scandal'), text: 'הפסדת. כותרת בעיתון.' } },
      { e: '🤝', t: 'פשרה בשקט', eff: { money: -40000, stress: 4 }, text: 'נסגר מחוץ לבית המשפט.' },
    ] },

  // ===== משפט =====
  { id: 'law_tycoon', e: '💼', tone: 'career', title: 'הטייקון', w: 2, cool: 5, if: { domain: ['law'], lvl: [1, 4], notTags: ['judge'] },
    text: 'טייקון חשוד בהונאה רוצה {אותך|אותך} בתיק. שכר טרחה של מיליון.',
    choices: [
      { e: '🦈', t: 'לקחת את התיק', chance: S => pr(S, 0.35), win: { do: (S, api) => api.promote(S), eff: { money: 150000, reputation: 10 }, text: 'זיכוי. כל המשרדים מתקשרים.', mem: 'הזיכוי הגדול', me: '⚖️', img: 'w_law' },
        lose: { eff: { money: 60000, reputation: -9 }, text: 'הוא הורשע. ואת השם שלך שמעו כולם.' } },
      { e: '🙅', t: 'לסרב', eff: { reputation: 3 }, text: 'יש תיקים שלא לוקחים.' },
    ] },
  { id: 'law_bribe', e: '💵', tone: 'crisis', title: '"בונוס" מתחת לשולחן', w: 1.2, once: true, if: { cluster: ['law'], notTags: ['judge'] },
    text: 'לקוח מציע ₪80K במזומן, "על הטרחה".',
    choices: [
      { e: '🤫', t: 'לקחת', chance: 0.5, win: { eff: { money: 80000 }, text: 'אף אחד לא ידע. בינתיים.' },
        lose: { do: (S, api) => { S.tags.push('scandal'); api.leaveJob(S, 'השעיה מהלשכה'); S.reputation = clamp(S.reputation - 30); S.money -= 50000; }, text: 'זו הייתה חקירה סמויה. השעיה, כותרות, בושה.', mem: 'השערורייה', me: '📰' } },
      { e: '🛡️', t: 'לסרב ולדווח', eff: { reputation: 8 }, text: 'הלשכה שמעה. הכבוד שלך עלה.' },
    ] },
  { id: 'law_judge', e: '⚖️', tone: 'career', img: 'w_law', title: 'כס השיפוט', w: 3, once: true, if: { cluster: ['law'], lvl: [3, 5], age: [38, 60], rep: 45 },
    text: 'הוועדה לבחירת שופטים מתעניינת בך.',
    choices: [
      { e: '🧑‍⚖️', t: 'להגיש מועמדות', chance: S => clamp(S.reputation / 110, 0.2, 0.8),
        win: { do: S => { S.tags.push('judge'); setTitle(S, S.gender === 'f' ? 'שופטת' : 'שופט', 'pro', 5, 'pub'); S.job.company = 'בית המשפט המחוזי'; }, eff: { reputation: 15 }, text: 'מונית. הגלימה השחורה {שלך|שלך}.', mem: 'המינוי לשיפוט', me: '⚖️', img: 'w_law' },
        lose: { eff: { happiness: -5 }, text: 'פוליטיקה. השם שלך ירד מהרשימה.' } },
      { e: '💼', t: 'להישאר בפרקטיקה', text: 'הכסף פה. וגם החופש.' },
    ] },

  // ===== צבא =====
  { id: 'army_field', e: '📡', tone: 'career', title: 'החלטה בשטח', w: 3, cool: 3, if: { cluster: ['army'] },
    text: 'שלוש דקות. מידע חלקי. כולם מסתכלים עליך.',
    choices: [
      { e: '🎯', t: 'להחליט עכשיו', chance: S => clamp(0.45 + S.reputation / 300 + sk(S) / 300, 0.2, 0.85), win: { do: (S, api) => api.promote(S), eff: { reputation: 8 }, text: 'ההחלטה הנכונה. בתחקיר אמרו את השם שלך.', mem: 'ההחלטה בשטח', me: '📡', img: 'w_army' },
        lose: { eff: { reputation: -10, stress: 10 }, text: 'טעות. אף אחד לא נפגע, אבל זה בתיק.' } },
      { e: '📻', t: 'לחכות לאישור', eff: { reputation: -2 }, text: 'האישור הגיע. מאוחר מדי לשבחים, בזמן לביטחון.' },
    ] },
  { id: 'army_general', e: '🎖️', tone: 'career', img: 'w_army', title: 'המטכ"ל', w: 4, once: true, if: { cluster: ['army'], lvl: [4, 4], age: [38, 50] },
    text: 'הרמטכ"ל שוקל {אותך|אותך} לדרגת {אלוף|אלופה}.',
    choices: [{ e: '🫡', t: 'להתייצב לראיון', chance: S => clamp(S.reputation / 100, 0.2, 0.75),
      win: { do: (S, api) => api.promote(S), eff: { reputation: 15 }, text: 'עוד כוכב על הכתף. אלוף.'.replace('אלוף.', '{אלוף|אלופה}.'), mem: 'דרגת אלוף'.replace('אלוף', '{אלוף|אלופה}'), me: '🎖️', img: 's_top' },
      lose: { eff: { happiness: -6 }, do: (S, api) => { S.pension = Math.round(S.job.salary * 0.45); S.tags.push('army_pensioner'); api.leaveJob(S, 'שחרור מצה"ל'); }, text: 'נבחר מישהו אחר. אחרי כל השנים, {השתחררת|השתחררת} עם פנסיה.' } }] },

  // ===== עסקים =====
  { id: 'biz_ceo', e: '👔', tone: 'career', img: 'w_biz', title: 'הכיסא הגדול', w: 3, once: true, if: { cluster: ['biz', 'tech', 'law'], lvl: [3, 4], role: ['mgr', 'pro'], notSector: ['army'] },
    text: 'המנכ"ל פורש. הדירקטוריון מראיין.',
    choices: [
      { e: '🏆', t: 'להתמודד', chance: S => pr(S, 0.2, 220),
        win: { do: S => { setTitle(S, S.job.spec, 'mgr', 5, S.job.sector); S.job.salary = Math.round(S.job.salary * 1.8); S.job.bonus *= 1.8; }, eff: { reputation: 15, stress: 10 }, text: '{מנכ"ל|מנכ"לית}. הטלפון לא מפסיק לצלצל.', mem: 'המינוי למנכ"ל'.replace('מנכ"ל', '{מנכ"ל|מנכ"לית}'), me: '👔', img: 's_top' },
        lose: { eff: { happiness: -6, like: -6 }, do: S => { S.people.boss = newPerson(S, 'boss', 'm', { close: 35 }); }, text: 'הביאו מישהו מבחוץ. ועכשיו את/ה כפוף/ה לו.'.replace('את/ה כפוף/ה', '{אתה כפוף|את כפופה}') } },
      { e: '🙂', t: 'לא בשבילי', text: 'יש חיים גם מחוץ לחדר הישיבות.' },
    ] },
  { id: 'biz_books', e: '📉', tone: 'crisis', title: 'המספרים', w: 1.2, once: true, if: { cluster: ['biz', 'law'], role: ['pro', 'mgr'] },
    text: 'סמנכ"ל הכספים מבקש "ליישר" את הדוח הרבעוני.',
    choices: [
      { e: '✏️', t: 'ליישר', chance: 0.55, win: { eff: { salaryPct: 10 }, text: 'הבונוס הגיע. גם הלילות בלי שינה.' },
        lose: { do: (S, api) => { S.tags.push('scandal'); S.tags.push('fired'); api.leaveJob(S, 'פיטורים אחרי חקירה'); S.reputation = clamp(S.reputation - 25); }, text: 'רשות ניירות ערך. חקירה. פיטורים.', mem: 'הדוח הרבעוני', me: '📰' } },
      { e: '🛑', t: 'לסרב', chance: 0.6, win: { eff: { reputation: 8 }, text: 'אחרי חצי שנה, הוא נחקר. את/ה לא.'.replace('את/ה', '{אתה|את}') }, lose: { eff: { like: -10 }, text: 'הוציאו {אותך|אותך} מכל הישיבות.' } },
    ] },
  { id: 'biz_buy', e: '🛒', tone: 'career', title: 'מתחרה למכירה', w: 2, cool: 6, if: { role: ['own'], lvl: [2, 4] },
    text: 'המתחרה הקטן שלך מוכר את העסק.',
    choices: [
      { e: '🤝', t: 'לקנות', cost: 400000, off: S => S.money < 400000, need: 'צריך ₪400K', chance: S => pr(S, 0.45), win: { do: (S, api) => api.promote(S), eff: { money: -400000, reputation: 8 }, text: 'עכשיו אתם הגדולים בשוק.' }, lose: { eff: { money: -400000, stress: 12 }, text: 'האינטגרציה הייתה סיוט.' } },
      { e: '🙅', t: 'לא', text: 'צמיחה אורגנית.' },
    ] },

  // ===== חינוך =====
  { id: 'edu_student', e: '🎒', tone: 'career', img: 'w_edu', title: 'התלמיד מהשורה האחרונה', w: 2.5, cool: 4, if: { cluster: ['edu'], domain: ['education'] },
    text: 'הוא לא מדבר, לא מגיש, ובא עם אותה חולצה כל יום.',
    choices: [
      { e: '🫶', t: 'להישאר אחרי שעות', eff: { happiness: 8, reputation: 5, stress: 4 }, text: 'שנה אחר כך הוא עבר בגרות במתמטיקה. ובכה.', mem: 'התלמיד שעבר את הבגרות', me: '🎒' },
      { e: '📋', t: 'להפנות ליועצת', eff: { reputation: 1 }, text: 'הנוהל נשמר. הוא עזב באמצע השנה.' },
    ] },
  { id: 'edu_principal', e: '🏫', tone: 'career', img: 'w_edu', title: 'המנהלת פורשת', w: 3, once: true, if: { domain: ['education'], lvl: [2, 4] },
    text: 'מחפשים מנהל/ת לבית הספר. הצוות רוצה אותך.'.replace('מנהל/ת', '{מנהל|מנהלת}'),
    choices: [
      { e: '🏫', t: 'להגיש מועמדות', chance: S => pr(S, 0.45), win: { do: S => { setTitle(S, 'ניהול בית ספר', 'mgr', 3, S.job.sector); }, eff: { reputation: 10, stress: 8 }, text: 'המפתחות של בית הספר אצלך.', mem: 'ניהול בית הספר', me: '🏫' }, lose: { eff: { happiness: -4 }, text: 'נבחר מישהו מהמשרד.' } },
      { e: '🍎', t: 'להישאר בכיתה', eff: { happiness: 3 }, text: 'הכיתה היא הלב.' },
    ] },
  { id: 'acad_paper', e: '🔬', tone: 'career', title: 'המאמר', w: 2.5, cool: 4, if: { role: ['acad'] },
    text: 'שלוש שנים של מחקר. הגשה לכתב העת הכי יוקרתי.',
    choices: [
      { e: '📨', t: 'לשלוח', chance: S => pr(S, 0.25), win: { do: (S, api) => api.promote(S), eff: { reputation: 14 }, text: 'התקבל! כנסים מכל העולם מזמינים.', mem: 'המאמר שהתקבל', me: '🔬' }, lose: { eff: { happiness: -5 }, text: 'נדחה. סוקר 2 שוב.' } },
      { e: '🧪', t: 'עוד שנה של ניסויים', eff: { skillJob: 6 }, text: 'הנתונים מתחזקים.' },
    ] },

  // ===== יצירה ובמה =====
  { id: 'arts_viral', e: '📱', tone: 'career', title: 'ויראלי', w: 2.5, cool: 5, if: { cluster: ['arts'] },
    text: 'סרטון שלך עבר מיליון צפיות בלילה.',
    choices: [
      { e: '🚀', t: 'למנף עכשיו', chance: S => pr(S, 0.35), win: { do: (S, api) => { api.promote(S); S.sideIncome += 4000; }, eff: { reputation: 15 }, text: 'הופעה בטלוויזיה, חסויות, ודלתות שנפתחו.', mem: 'הסרטון שהתפוצץ', me: '📱' }, lose: { eff: { reputation: 3 }, text: 'שבוע של תהילה. ואז שקט.' } },
      { e: '🎨', t: 'להמשיך ליצור בשקט', eff: { skillJob: 5 }, text: 'האמנות קודמת לאלגוריתם.' },
    ] },
  { id: 'arts_audition', e: '🎭', tone: 'career', img: 'w_arts', title: 'הגדול', w: 2, cool: 5, if: { domain: ['arts', 'media'] },
    text: 'אודישן לפרויקט הכי גדול של השנה.',
    choices: [
      { e: '🎬', t: 'לתת הכול', chance: S => pr(S, 0.2, 180), win: { do: (S, api) => api.promote(S, 2), eff: { reputation: 18, happiness: 10 }, text: 'קיבלת! השם שלך על הפוסטר.', mem: 'התפקיד הגדול', me: '🎭', img: 's_top' }, lose: { eff: { happiness: -8 }, text: '"לא בדיוק מה שחיפשנו."' } },
      { e: '🏠', t: 'לוותר הפעם', text: 'יהיו עוד.' },
    ] },
  { id: 'arts_critic', e: '🗞️', tone: 'crisis', title: 'ביקורת קטלנית', w: 1.5, cool: 6, if: { cluster: ['arts'] },
    text: '"בינוני, משעמם, מיותר." בעמוד הראשון של המוסף.',
    choices: [
      { e: '⌨️', t: 'לענות בפייסבוק', chance: 0.35, win: { eff: { reputation: 6 }, text: 'התגובה שלך הפכה ויראלית. מנצחים.' }, lose: { eff: { reputation: -8 }, text: 'נראית קטנוני. הכותרת השנייה גרועה מהראשונה.' } },
      { e: '🎨', t: 'ליצור את הדבר הבא', eff: { skillJob: 6, happiness: -3 }, text: 'הכאב הפך לחומר.' },
    ] },

  // ===== ציבור ופוליטיקה =====
  { id: 'pub_knesset', e: '🏛️', tone: 'career', img: 'w_public', title: 'מקום ריאלי לכנסת', w: 2, once: true, if: { age: [34, 62], rep: 58 },
    text: 'מפלגה מציעה לך מקום ריאלי בבחירות.',
    choices: [
      { e: '🗳️', t: 'להתמודד', chance: S => clamp(S.network / 130 + S.reputation / 300, 0.15, 0.7),
        win: { do: (S, api) => { S.tags.push('mk'); api.leaveJob(S, 'מעבר לכנסת'); api.setJob(S, { d: 'politics', spec: S.gender === 'f' ? 'חברת כנסת' : 'חבר כנסת', role: 'pro', lvl: 3, sector: 'pub', bonus: 1.6, like: 6, company: 'הכנסת' }); }, eff: { reputation: 12 }, text: 'נבחרת! השבעה במליאה.', mem: 'ההשבעה לכנסת', me: '🏛️', img: 'w_public' },
        lose: { eff: { happiness: -6, network: 6 }, text: 'המפלגה לא עברה את אחוז החסימה.' } },
      { e: '🙅', t: 'לא בשבילי', text: 'פוליטיקה זה לא בשבילך.' },
    ] },
  { id: 'pub_minister', e: '🇮🇱', tone: 'career', img: 's_top', title: 'תיק בממשלה', w: 4, once: true, if: { tags: ['mk'], domain: ['politics'], jobYears: 2 },
    text: 'ראש הממשלה מציע לך משרד.',
    choices: [
      { e: '🤝', t: 'לקבל', chance: 0.6, win: { do: S => { S.tags.push('minister'); setTitle(S, S.gender === 'f' ? 'שרה בממשלה' : 'שר בממשלה', 'pro', 5, 'pub'); S.job.bonus *= 1.3; }, eff: { reputation: 15, stress: 12 }, text: 'הנהג, המאבטח, והמשרד. {שר|שרה}.', mem: 'המינוי לשר'.replace('לשר', '{לשר|לשרה}'), me: '🇮🇱', img: 's_top' },
        lose: { eff: { happiness: -5 }, text: 'הקואליציה התפרקה לפני ההשבעה.' } },
      { e: '🙅', t: 'לסרב', eff: { reputation: 4 }, text: 'יש עקרונות.' },
    ] },
  { id: 'pub_probe', e: '📰', tone: 'crisis', title: 'תחקיר', w: 1.5, once: true, if: { cluster: ['public'], lvl: [2, 5] },
    text: 'עיתונאי חוקר שולח 14 שאלות. יש לך 24 שעות.',
    choices: [
      { e: '🗣️', t: 'לענות על הכול', chance: S => clamp(0.5 + S.reputation / 300, 0.3, 0.85), win: { eff: { reputation: 5 }, text: 'הכתבה יצאה חלשה. שרדת.' }, lose: { do: (S, api) => { S.tags.push('scandal'); api.leaveJob(S, 'התפטרות אחרי תחקיר'); S.reputation = clamp(S.reputation - 25); }, text: 'הכתבה הפילה {אותך|אותך}. התפטרות.', mem: 'התחקיר', me: '📰' } },
      { e: '🤐', t: '"אין תגובה"', eff: { reputation: -10 }, text: 'הכותרת: "סירב להגיב".' },
    ] },

  // ===== מקצוע ועסק =====
  { id: 'craft_client', e: '🤝', tone: 'career', title: 'לקוח ענק', w: 3, cool: 4, if: { cluster: ['craft', 'biz', 'arts'], role: ['ind', 'own'] },
    text: 'רשת גדולה רוצה חוזה לשנה. כפול מכל מה שעשית.',
    choices: [
      { e: '✍️', t: 'לחתום', chance: S => pr(S, 0.45), win: { do: (S, api) => api.promote(S), eff: { money: 60000 }, text: 'גייסת שני עובדים. העסק גדל.', mem: 'החוזה הגדול', me: '🤝' }, lose: { eff: { money: -50000, stress: 12 }, text: 'הם לא שילמו שלושה חודשים.' } },
      { e: '🐢', t: 'גדול עלינו', text: 'נשארים קטנים ובטוחים.' },
    ] },
  { id: 'craft_branch', e: '🏪', tone: 'career', img: 'w_craft', title: 'סניף שני', w: 2, cool: 6, if: { role: ['own'], lvl: [2, 4], domain: ['hospitality', 'retail', 'beauty', 'sport', 'trades'], notSector: ['start'] },
    text: 'יש מקום פנוי בקניון החדש.',
    choices: [
      { e: '🏬', t: 'לפתוח', cost: 150000, off: S => S.money < 150000, need: 'צריך ₪150K', chance: S => pr(S, 0.4), win: { do: (S, api) => api.promote(S), eff: { money: -150000, reputation: 6 }, text: 'שני סניפים. רשת קטנה.', mem: 'הסניף השני', me: '🏪' }, lose: { eff: { money: -150000, stress: 14 }, text: 'הקניון ריק. הסניף נסגר אחרי שנה.' } },
      { e: '🧘', t: 'להתמקד באחד', text: 'איכות על פני כמות.' },
    ] },
  { id: 'craft_injury', e: '🩼', tone: 'crisis', title: 'תאונת עבודה', w: 1, cool: 10, if: { domain: ['trades', 'construction', 'agriculture', 'hospitality', 'transport'] },
    text: 'סולם, רגע של חוסר תשומת לב.',
    choices: [
      { e: '🏥', t: 'להחלים כמו שצריך', eff: { health: -12, money: -15000 }, do: S => { if (S.job) S.job.paused = true; }, text: 'שלושה חודשים בגבס.' },
      { e: '💪', t: 'לחזור מהר', eff: { health: -22 }, text: 'הגב לא שכח.' },
    ] },
  { id: 'kitchen_review', e: '🍽️', tone: 'career', img: 'w_kitchen', title: 'מבקר מסעדות', w: 2, cool: 5, if: { domain: ['hospitality'], test: S => /בישול|קונדיטור|מסעד|קייטרינג|בית קפה|שף|מטבח/.test(S.job.spec) },
    text: 'שולחן 7. מבקר האוכל הכי מפחיד בארץ.',
    choices: [
      { e: '🔥', t: 'מנה חדשה ונועזת', chance: S => pr(S, 0.3), win: { eff: { reputation: 14 }, do: (S, api) => api.promote(S), text: '"החוויה הקולינרית של השנה". תור לחודשיים.', mem: 'הביקורת שהפכה הכול', me: '🍽️' }, lose: { eff: { reputation: -8 }, text: '"יומרני ותפל."' } },
      { e: '🍲', t: 'הקלאסיקה', eff: { reputation: 3 }, text: 'ביקורת חמימה. בטוח.' },
    ] },

  // ===== אזורים =====
  { id: 'move_region2', e: '🚚', tone: 'life', w: 1, cool: 8, if: { age: [23, 62], home: ['rent', 'shared', 'parents'] },
    title: 'לעבור אזור?', text: S => `${REGIONS[S.region].n}: ${REGIONS[S.region].desc}.`,
    choices: S => Object.entries(REGIONS).filter(([k]) => k !== S.region).map(([k, R]) => ({
      e: R.e, t: R.n, hint: R.desc,
      do: (S2, api) => { S2._moveNote = ''; moveTo(S2, api, k); return `שלום ${R.n}! ${R.desc}.${S2._moveNote}`; }, mem: `עברנו ל${R.n}`, me: R.e, img: R.img }))
      .concat([{ e: '🏠', t: 'להישאר', text: 'פה הבית.' }]) },
  { id: 'rent_hike', m: true, fork: true, e: '📈', tone: 'life', w: 2, cool: 4, if: { region: ['center', 'sharon', 'jlm'], home: ['rent', 'shared'] },
    title: 'שכר הדירה עולה', text: '"עוד ₪900 בחודש, או שתפנו עד סוף החודש."',
    choices: [
      { e: '💸', t: 'לשלם', eff: { money: -10800, stress: 3 }, text: 'עוד חודש. עוד העלאה.' },
      { e: '🏜️', t: 'לעבור לדרום', do: (S, api) => { S._moveNote = ''; moveTo(S, api, 'south'); return 'דירה גדולה פי שתיים, בחצי מחיר.' + S._moveNote; }, mem: 'עברנו לנגב', me: '🏜️', img: 'r_south' },
      { e: '🏡', t: 'לחזור להורים', if: S => !!who(S, 'mom') && S.people.mom.loc === S.region && !S.kids && !S.partner, eff: { home: 'parents', happiness: -6, close: { mom: 4 } }, text: 'החדר מהתיכון מחכה.' },
    ] },
  { id: 'tlv_night', m: true, e: '🍸', tone: 'life', w: 2, cool: 2, if: { region: ['center'], age: [21, 38] },
    title: 'חמישי בלילה', text: 'בר על גג, מוזיקה, כל העיר בחוץ עד שלוש.',
    choices: [
      { e: '💃', t: 'עד הבוקר', eff: { money: -700, happiness: 5, network: 4, health: -2 }, text: 'הכרת חצי עיר. לא זוכר איך הגעת הביתה.'.replace('זוכר', '{זוכר|זוכרת}') },
      { e: '😴', t: 'מחר עבודה', eff: { health: 2 }, text: 'נטפליקס וחימום של שניצל.' },
    ] },
  { id: 'jlm_gov', e: '🏛️', tone: 'career', img: 'r_jlm', title: 'מכרז ממשלתי', w: 2, cool: 6, if: { region: ['jlm'], age: [23, 55], test: S => !S.job || S.job.sector !== 'pub' },
    text: 'משרד ממשלתי מגייס. קביעות, פנסיה, ובירוקרטיה.',
    choices: [
      { e: '📝', t: 'לגשת למכרז', do: (S, api) => api.offers(S, 2, { domains: ['government', 'academia', 'nonprofit'], sector: 'pub' }) },
      { e: '🙅', t: 'לא בשבילי', text: 'הפרטי מתאים לך יותר.' },
    ] },
  { id: 'haifa_bay', e: '⚓', tone: 'career', img: 'r_haifa', title: 'המפרץ מגייס', w: 2, cool: 6, if: { region: ['haifa'], age: [22, 55] },
    text: 'מפעל הייטק במפרץ ומעבדות הטכניון מחפשים אנשים.',
    choices: [
      { e: '🔧', t: 'לשלוח קו"ח', do: (S, api) => api.offers(S, 3, { prefer: ['engineering', 'science_industry', 'trades', 'academia'] }) },
      { e: '🙅', t: 'לא עכשיו', text: 'בפעם אחרת.' },
    ] },
  { id: 'negev_cyber', e: '🛡️', tone: 'career', img: 'r_south', title: 'פארק הסייבר', w: 2, cool: 6, if: { region: ['south'], age: [21, 50] },
    text: 'פארק הסייבר בבאר שבע מגייס. עשר דקות מהבית.',
    choices: [
      { e: '💻', t: 'להגיש', do: (S, api) => { api.offers(S, 3, { prefer: ['cyber', 'hitech_dev', 'data'] }); } },
      { e: '🙅', t: 'לא בשבילי', text: 'הדרום יחכה.' },
    ] },
  { id: 'zimmer', e: '🏡', tone: 'career', img: 'r_north', title: 'צימר למכירה', w: 1.5, once: true, if: { region: ['north'], age: [27, 62], money: [250000, 1e12], notTags: ['zimmer'] },
    text: 'צימר עם נוף לכנרת. בעלים פורשים.',
    choices: [
      { e: '🔑', t: 'לקנות ולנהל', cost: 250000, do: (S, api) => { S.money -= 250000; S.property += 250000; S.tags.push('zimmer'); api.leaveJob(S, null); api.setJob(S, { d: 'hospitality', spec: 'צימר בגליל', role: 'own', lvl: 2, sector: 'small', bonus: 1, like: 18, company: 'צימר הנוף' }); return 'בוקר, נוף, ואורחים מתל אביב.'; }, mem: 'הצימר בגליל', me: '🏡', img: 'r_north' },
      { e: '🙅', t: 'לא', text: 'חלום ששמור לפנסיה.' },
    ] },
  { id: 'kibbutz', m: true, fork: true, e: '🌾', tone: 'life', w: 1.5, once: true, if: { region: ['north', 'south'], age: [25, 50], test: S => S.home !== 'own' },
    title: 'קהילה', text: 'הקיבוץ קולט משפחות צעירות. גן, חדר אוכל, וכולם מכירים את כולם.',
    choices: [
      { e: '🏘️', t: 'להצטרף', eff: { happiness: 8, network: 6, stress: -6, close: { partner: 5, kids: 8 }, tag: 'kibbutz' }, text: S => (S.kids ? 'הילדים רצים יחפים. אתם נושמים.' : S.partner ? 'חדר אוכל, שבילים, ושקט. אתם נושמים.' : 'חדר אוכל, שבילים, ושכנים שיודעים איך קוראים לך.'), mem: 'הצטרפנו לקהילה', me: '🌾', img: 'r_north' },
      { e: '🙅', t: 'פרטיות קודם', text: 'יש דברים שלא מחליפים.' },
    ] },
  { id: 'nature', m: true, e: '🥾', tone: 'life', w: 1.5, cool: 3, if: { region: ['north', 'south', 'sharon', 'haifa'] },
    title: 'שישי בבוקר', text: 'שביל, מעיין, ומנגל קטן.',
    choices: [
      { e: '🥾', t: 'לצאת לטבע', eff: { health: 4, happiness: 3, stress: -4, close: { partner: 3, kids: 4 } }, text: 'החיים נראים אחרת מלמעלה.' },
      { e: '🛋️', t: 'לנוח בבית', eff: { stress: -2 }, text: 'גם זה בסדר.' },
    ] },

  // ===== להכיר =====
  meet('meet_work', { e: '☕', if: { employed: true, age: [22, 55], role: ['pro', 'mgr', 'acad'] }, title: 'ליד מכונת הקפה',
    text: 'פנים חדשות בצוות, ושיחת קפה שנמשכת רבע שעה.',
    ask: p => `להזמין את ${p.name} לבירה`, win: p => `${p.name} ${gp(p, 'אמר', 'אמרה')} כן. ועוד איך.`,
    lose: p => `${p.name} ${gp(p, 'תפוס', 'תפוסה')}. אופס.`, mem: p => `הבירה הראשונה עם ${p.name}` }),
  meet('meet_uni', { e: '📚', if: { studying: true }, title: 'שותפות לפרויקט', w: 2,
    text: 'עבודה משותפת בקורס, ולמידה שנמשכת עד הלילה.',
    ask: p => `ללמוד עם ${p.name}`, win: p => `לא למדתם כלום. ${p.name} ${gp(p, 'נשאר', 'נשארה')} עד הבוקר.`,
    lose: p => `${p.name} באמת רק ${gp(p, 'רצה', 'רצתה')} ללמוד.`, mem: p => `${p.name} מהקורס` }),
  meet('meet_wedding', { e: '💃', if: { age: [23, 48] }, title: 'שולחן 12', img: 'm_wedding',
    text: 'בחתונה של חברים. שולחן 12, וצחוק שעונה לכל בדיחה שלך.',
    ask: p => `להזמין את ${p.name} לרקוד`, win: p => `רקדתם עד ש${gp(p, 'הוא', 'היא')} איבד${gp(p, '', 'ה')} נעל.`,
    lose: p => `${p.name} רוקד${gp(p, '', 'ת')} עם מישהו אחר.`, mem: p => `הריקוד עם ${p.name}` }),
  meet('meet_dog', { e: '🐕', if: { who: ['pet'] }, title: 'גינת הכלבים', w: 2,
    text: '@pet כבר החליטה. עכשיו תורך.',
    ask: p => `טיול כלבים עם ${p.name}`, win: p => `שני כלבים, שני אנשים, ספסל אחד.`,
    lose: p => `${p.name} ${gp(p, 'נחמד', 'נחמדה')}, אבל לא יותר.`, mem: p => `${p.name} מגינת הכלבים` }),
  meet('meet_trip', { e: '🏔️', if: { age: [21, 33], test: S => S.tags.includes('traveled') && fact(S, 'release') && S.age - fact(S, 'release').age <= 1 }, once: true, title: 'הוסטל בפטגוניה', img: 'm_trip', w: 6,
    text: 'בקתה למרגלות ההרים, באמצע הטיול הגדול. שני תרמילים, מדורה אחת.',
    ask: p => `להמשיך לטייל עם ${p.name}`, win: p => `שלושה חודשים, שני תרמילים, אהבה אחת.`, bonus: 0.1,
    lose: p => `${p.name} ${gp(p, 'טס', 'טסה')} הביתה מחר.`, mem: p => `${p.name} מהטיול בדרום אמריקה` }),
  meet('meet_run', { e: '🏃', if: { age: [24, 60], test: S => S.hobby === 'running' || ((S.plan && S.plan.health) || 0) >= 15 }, title: 'קבוצת הריצה',
    text: 'שבת בבוקר. אותו קצב בדיוק, כבר שלושה שבועות.',
    ask: p => `קפה עם ${p.name} אחרי הריצה`, win: p => `עכשיו אתם רצים ביחד. גם בחיים.`,
    lose: p => `${p.name} רק ${gp(p, 'רוצה', 'רוצה')} לשפר זמנים.`, mem: p => `${p.name} מקבוצת הריצה` }),
  meet('meet_singles', { e: '🎟️', if: { age: [29, 58] }, n: 2, title: 'ערב רווקים ורווקות',
    text: 'מדבקות עם שמות, מוזיקה חזקה, ושני אנשים שבולטים.',
    ask: p => `לדבר עם ${p.name}`, win: p => `${p.name} נתן לך מספר.`.replace('נתן', p.g === 'f' ? 'נתנה' : 'נתן'),
    lose: p => `${p.name} ${gp(p, 'הלך', 'הלכה')} מוקדם.`, mem: p => `${p.name} מערב הרווקים` }),
  { id: 'meet_ex', m: true, e: '📱', tone: 'life', w: 1.5, once: true, who: 'ex', if: { no: ['partner'], who: ['ex'], age: [30, 60] },
    title: '@ex', msg: 'היי. הרבה זמן. חשבתי {עליך|עלייך} היום.', text: '',
    recall: S => (S.people.ex && S.people.ex.met ? `{זוכר|זוכרת}? ${S.people.ex.met}.` : ''),
    choices: [
      { e: '☕', t: 'להיפגש', chance: 0.5, win: { do: S => { const ex = S.people.ex; makePartner(S, { ...ex, loyal: ex.loyal }); S.people.partner.reunited = S.age; if (S.chats) { S.chats.partner = S.chats.ex || []; S.chats.ex = []; } S.people.ex = null; }, eff: { happiness: 10 }, text: 'כאילו לא עברו שנים.', mem: 'חזרתם', me: '💞' },
        lose: { eff: { happiness: -6 }, text: 'נזכרתם למה נפרדתם.' } },
      { e: '🚪', t: 'להשאיר בעבר', text: 'סגור.' },
    ] },
];

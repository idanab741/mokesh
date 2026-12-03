// רגעים מהחיים: אנשים, משפחה, חברים, יום-יום.
// m: true = "רגע" — כרטיס קטן שלא מקדם שנה (מופיע לפני ההחלטה הגדולה של השנה).
// אנשים בטקסט: @mom @dad @sib @friend @partner @kid @boss @coworker @fallen @pet
// מגדר של אדם: [friend:מארגן|מארגנת]. מגדר השחקן: {אתה|את}.
// close: { friend: +10 } משנה קרבה. mem: 'טקסט' נשמר כזיכרון לסוף המשחק.
import { has, clamp, ri, pick, kshekel, newPerson, kidAge, NAMES, who, g, chose, yearsAgo, agoText, moveChat } from './engine.js';
import { pickFace, faceImg } from './faces.js';

// איפה הכרתם: נשמר עם בן/בת הזוג ועולה שוב בחתונה, בימי נישואין ובריבים
const MET = { dating: 'הדייט מהאפליקציה', blind_date: 'הקפה ש@friend [friend:סידר|סידרה]', meet_work: 'מכונת הקפה בעבודה', meet_uni: 'הפרויקט בלימודים', meet_wedding: 'שולחן 12 בחתונה', meet_dog: 'גינת הכלבים', meet_trip: 'ההוסטל בפטגוניה', meet_run: 'קבוצת הריצה', meet_singles: 'ערב הרווקים', office_flirt: 'הכנס בעבודה' };
export function makePartner(S, p) {
  // המשיכה מתגלה מתוך הבחירות, לא משאלה בהתחלה
  S.attract = !S.attract ? p.g : S.attract !== p.g ? 'b' : S.attract;
  S.planDirty = true;
  S.partner = true;
  S.people.partner = { role: 'partner', g: p.g, name: p.name, close: 72, alive: true, img: p.img || PIMG[p.g][0], face: p.face || null, loyal: p.loyal ?? ri(25, 95), loc: S.region, age: S.age + ri(-3, 3), since: S.age, met: p.met || (MET[S._evId] ? g(S, MET[S._evId]) : ''), livesWith: false, metParents: false, fought: false, engaged: false };
  S.partnerIncome = ri(7000, 14000);
}
export function breakUp(S) {
  const p = S.people.partner;
  if (!p) return;
  S.people.ex = { ...p, role: 'ex', close: 20, alive: true };
  moveChat(S, 'partner', 'ex');
  S.people.partner = null;
  S.partner = false;
  // רומן מהצד לא ממשיך לזוגיות הבאה
  S.affair = null; S.tags = S.tags.filter(t => t !== 'affair');
  if (S.kids > 0) S.queue.unshift('divorce_kids');
  if (S.married) { S.tags.push('divorced'); S.married = false; S.money -= 40000; if (S.property) { S.money += (S.property - S.mortgage) / 2 - (S.property - S.mortgage); } }
  S.happiness = clamp(S.happiness - 15);
}
function addChild(S, gg, name) {
  S.children.push({ name, g: gg, born: S.age, close: 85, img: gg === 'f' ? 'kid_f' : 'kid_m' });
  S.kids = S.children.length;
  S._kid = S.children.length - 1;
}
const PIMG = { m: ['p_m1', 'p_m2', 'p_m3', 'p_m4'], f: ['p_f1', 'p_f2', 'p_f3', 'p_f4'] };
// מועמדים להיכרות לפי מי שמושך את הדמות (גברים / נשים / שניהם)
export function candidates(S, n = 2) {
  const used = new Set([S.name, ...Object.values(S.people).filter(Boolean).map(p => p.name), ...S.children.map(k => k.name)]);
  const gs = S.attract === 'm' ? ['m', 'm'] : S.attract === 'f' ? ['f', 'f'] : (Math.random() < 0.5 ? ['m', 'f'] : ['f', 'm']);
  const out = [], imgs = new Set();
  for (let i = 0; i < n; i++) {
    const gg = gs[i % 2];
    const name = pick(NAMES[gg].filter(x => !used.has(x)));
    used.add(name);
    let face = pickFace(S, gg, S.age); while (imgs.has(gg + face)) face = pickFace(S, gg, S.age); imgs.add(gg + face);
    out.push({ g: gg, name, face, img: faceImg(gg, face, S.age) });
  }
  return out;
}
const twoNames = S => candidates(S, 2);
const PETS = ['לוקה', 'צ\'ופר', 'שוקו', 'בונו', 'לולה', 'קפה', 'פיתה', 'במבה'];
const P = (S, r) => who(S, r);
const REGIONS_COST = S => ({ center: 1.3, sharon: 1.2, jlm: 1.05, haifa: 0.95, north: 0.8, south: 0.8 }[S.region] || 1);
const PT = S => S.people.partner || {};
export function wed(S) {
  S.married = true;
  const p = S.people.partner; if (p) { p.livesWith = true; p.engaged = true; p.wedAge = S.age; }
  (S.clock ||= {}).wed = S.age;
  if (['parents', 'shared'].includes(S.home)) S.home = 'rent';
}
// מי מההורים שם, ואיך, בחתונה
function weddingParents(S) {
  const mom = who(S, 'mom'), dad = who(S, 'dad');
  const same = S.people.partner && S.people.partner.g === S.gender;
  if (same && mom && S.seen.coming_out != null && !S.seen.mom_accepts && !(S.facts && S.facts.coming_out && /לספר/.test(S.facts.coming_out.c) && S.facts.coming_out.won !== false)) return 'הכיסא של אמא נשאר ריק. כולם ראו.';
  if (mom && dad) return same && S.seen.mom_accepts != null ? 'אמא ישבה בשורה הראשונה ובכתה. אבא רקד.' : 'אמא רקדה. אבא בכה.';
  if (mom) return 'אמא רקדה, והסתכלה פעם אחת על הכיסא של אבא.';
  if (dad) return 'אבא בכה. הכיסא של אמא היה מלא פרחים.';
  return '@sib נשא[sib:|ה] נאום על ההורים. כולם בכו.';
}
const together = S => !!(S.people.partner && (S.people.partner.livesWith || S.married));

export const LIFE = [
  // ================= משפחה =================
  { id: 'shabbat', m: true, max: 3, e: '🍗', tone: 'life', who: 'mom', w: 2, cool: 5, if: { who: ['mom'], age: [21, 60] },
    title: 'ארוחת שישי',
    text: S => (who(S, 'dad') ? 'אבא שואל, שוב, מה התוכניות. אמא מעמיסה לך עוד שניצל.' : 'אמא מעמיסה לך עוד שניצל. הכיסא של אבא ריק.'),
    recall: S => (chose(S, 'shabbat', /פוליטיקה/) && yearsAgo(S, 'shabbat') <= 3 ? 'בפעם הקודמת זה נגמר בריב על פוליטיקה.' : ''),
    choices: [
      { e: '🍽️', t: 'להישאר עד מאוחר', eff: { close: { parents: 6 }, happiness: 2 }, text: 'דיברתם עד חצות. אמא ארזה לך קופסאות.' },
      { e: '🏃', t: 'לברוח לחברים', eff: { close: { parents: -3, friend: 4 } }, text: '"שוב רק לשעה?" אמא נעלבה קצת.' },
      { e: '🗣️', t: 'לריב על פוליטיקה', if: S => !!who(S, 'dad'), eff: { close: { dad: -5 }, happiness: -2 }, text: 'אבא קם מהשולחן. בשבוע הבא ידברו כאילו כלום.' },
    ] },
  { id: 'mom_calls', m: true, max: 3, e: '📞', tone: 'life', who: 'mom', w: 1.5, cool: 5, if: { who: ['mom'] },
    title: 'אמא על הקו',
    text: 'בפעם השלישית היום. "רק לשמוע את הקול שלך."',
    choices: [
      { e: '☕', t: 'לדבר חצי שעה', eff: { close: { mom: 7 }, stress: -2 }, text: 'היא סיפרה על השכנה. היה נעים, באמת.' },
      { e: '❤️', t: 'לשלוח לב', eff: { close: { mom: -2 } }, text: '"נו, תתקשר כשיש לך זמן."'.replace('תתקשר', '{תתקשר|תתקשרי}') },
    ] },
  { id: 'seder', m: true, max: 2, e: '🍷', tone: 'life', who: 'mom', group: 'family', w: 1.2, cool: 8, if: { who: ['mom'] },
    title: 'ליל הסדר',
    text: '26 איש בסלון של ההורים. דוד שמעון כבר מתווכח עם כולם.',
    choices: [
      { e: '🎶', t: 'לשיר עד הסוף', eff: { close: { parents: 6, sib: 4 }, happiness: 3 }, text: '"חד גדיא" בשתיים בלילה. מסורת.' },
      { e: '🏃', t: 'לחגוג אצל חברים', eff: { close: { parents: -5, friend: 5 } }, text: 'אמא שלחה תמונה של הכיסא הריק שלך.' },
    ] },
  { id: 'sib_loan', m: true, e: '💸', tone: 'life', who: 'sib', w: 1.4, cool: 6, if: { who: ['sib'], age: [24, 60] },
    title: '[sib:אחיך|אחותך] צריך עזרה'.replace('צריך', '[sib:צריך|צריכה]'),
    text: '@sib [sib:צריך|צריכה] ₪15K. [sib:נשבע|נשבעת] להחזיר עד הקיץ.',
    choices: [
      { e: '🤝', t: 'לתת', off: S => S.money < 15000, need: 'אין ₪15K', chance: 0.55,
        win: { eff: { close: { sib: 12 } }, text: 'הכסף חזר עד השקל, עם בקבוק יין.' },
        lose: { eff: { money: -15000, close: { sib: 6 } }, text: 'הכסף לא חזר. הקשר דווקא כן.' } },
      { e: '🙅', t: 'לסרב בעדינות', eff: { close: { sib: -9 } }, text: '@sib לא [sib:דיבר|דיברה] איתך חודש.' },
    ] },
  { id: 'sib_wedding', m: true, once: true, e: '💒', tone: 'life', who: 'sib', w: 3, if: { who: ['sib'], age: [23, 40] },
    title: '@sib [sib:מתחתן|מתחתנת]!',
    text: 'ומבקשים ממך לנאום.',
    choices: [
      { e: '🎤', t: 'לכתוב נאום מהלב', chance: 0.65,
        win: { eff: { close: { sib: 14, parents: 5 }, happiness: 5 }, text: 'כל האולם בכה. גם אבא.', mem: 'נאמת בחתונה של @sib', me: '💒' },
        lose: { eff: { close: { sib: 5 } }, text: 'שכחת חצי נאום. צחקו איתך, לא עלייך.', mem: 'החתונה של @sib (והנאום ששכחת)', me: '💒' } },
      { e: '💃', t: 'לרקוד עד הבוקר', eff: { close: { sib: 6 }, happiness: 6 }, text: 'הגב כואב יומיים. שווה.' },
    ] },
  { id: 'sib_baby', m: true, once: true, e: '🍼', tone: 'life', who: 'sib', w: 3, if: { who: ['sib'], age: [26, 48], test: S => S.seen.sib_wedding != null },
    title: '{אתה דוד|את דודה}!',
    init: S => ({ bg: pick(['m', 'f']) }),
    text: (S, d) => `@sib [sib:הפך לאבא|הפכה לאמא]. ${d.bg === 'f' ? 'תינוקת קטנטנה בשמיכה ורודה' : 'תינוק קטנטן בשמיכה כחולה'}.`,
    choices: [
      { e: '🧸', t: 'דובי ענק', eff: { money: -800, close: { sib: 6 } }, text: 'הדובי גדול מהתינוק.' },
      { e: '🍼', t: 'להציע בייביסיטר', eff: { close: { sib: 12 }, stress: 2 }, text: '@sib כמעט [sib:בכה|בכתה] מהקלה.', mem: '{הפכת לדוד|הפכת לדודה}', me: '🍼' },
    ] },
  { id: 'anniversary', m: true, once: true, e: '🎂', tone: 'life', w: 2, if: { who: ['mom', 'dad', 'sib'], age: [36, 46] },
    title: '40 שנה ביחד',
    text: 'ההורים חוגגים 40 שנות נישואים. @sib [sib:מציע|מציעה] מסיבת הפתעה.',
    choices: [
      { e: '🎉', t: 'לארגן ביחד', eff: { money: -4000, close: { parents: 12, sib: 8 } }, text: 'אבא נאם. אף אחד לא ידע שהוא יודע לדבר ככה.', mem: 'מסיבת ה-40 של ההורים', me: '🎂' },
      { e: '💐', t: 'זר פרחים', eff: { close: { parents: 2, sib: -4 } }, text: '@sib [sib:ארגן|ארגנה] לבד.' },
    ] },
  { id: 'parent_ill', once: true, via: 'call', e: '🏥', tone: 'crisis', who: S => (who(S, 'sib') ? 'sib' : 'mom'), w: 1.8, if: { who: ['dad'], age: [36, 62] },
    title: 'אבא אושפז',
    text: S => (who(S, 'sib') ? '"אבא אושפז. אני בדרך לבית החולים. {תבוא|תבואי}?"' : '"אבא בבית חולים. אני לא יכולה לבד. {תבוא|תבואי}?"'),
    choices: [
      { e: '🫂', t: 'להיות שם כל ערב', eff: { close: { dad: 15, sib: 8 }, stress: 10, like: -3 }, do: S => { if (S.job) S.job.paused = true; }, text: 'ישבת לידו ערב ערב. הוא סיפר דברים שלא ידעת.', mem: 'הערבים עם אבא בבית החולים', me: '🏥' },
      { e: '💳', t: 'לממן מטפל', eff: { money: -40000, close: { dad: 3, sib: -8 }, stress: 4 }, text: 'הוא בידיים טובות. @sib [sib:מרגיש|מרגישה] קצת לבד בזה.' },
    ] },
  { id: 'parent_loss', once: true, e: '🕯️', tone: 'crisis', who: 'dad', w: 2.5, if: { who: ['dad'], age: [48, 66], test: S => S.seen.parent_ill != null && S.age - S.seen.parent_ill >= 3 },
    recall: S => (chose(S, 'parent_ill', /להיות שם/) ? `${agoText(yearsAgo(S, 'parent_ill'))} ישבת לידו בבית החולים ערב ערב. הוא זכר.` : chose(S, 'parent_ill', /מטפל/) ? `${agoText(yearsAgo(S, 'parent_ill'))} שילמת על מטפל. @sib ישב[sib:|ה] שם כל ערב.` : ''),
    title: 'אבא',
    text: 'הוא נפטר בשקט, בבית. השבעה אצל אמא.',
    choices: [
      { e: '🕯️', t: 'לשבת שבעה עם @sib', do: S => { S.people.dad.alive = false; S.happiness = clamp(S.happiness - 12); S.people.sib && (S.people.sib.close = clamp(S.people.sib.close + 12)); }, text: 'שבעה ימים של סיפורים עליו. צחקתם יותר ממה שחשבתם.', mem: 'נפרדת מאבא', me: '🕯️' },
    ] },
  { id: 'mom_alone', m: true, once: true, e: '🏠', tone: 'life', who: 'mom', w: 4, if: { who: ['mom'], test: S => S.people.dad && S.people.dad.alive === false },
    title: 'אמא לבד',
    text: 'הבית שקט מדי. היא אומרת שהכול בסדר.',
    choices: [
      { e: '📞', t: 'שיחה כל ערב', eff: { close: { mom: 10 } }, text: 'שבע וחצי, כל ערב. היא מחכה לזה.' },
      { e: '🏡', t: 'שתגור איתנו', if: S => S.home === 'own', eff: { close: { mom: 18, partner: -4 }, stress: 6 }, text: S => (S.kids ? 'הילדים מקבלים סבתא בבית. הסלון קצת צפוף.' : 'הסלון קצת צפוף. הלב פחות.') },
      { e: '🍲', t: 'ארוחת שישי אצלה', eff: { close: { mom: 8, sib: 4 } }, text: 'עכשיו {אתה מבשל|את מבשלת}, היא מבקרת.' },
    ] },
  { id: 'inheritance', once: true, e: '🤍', tone: 'life', w: 1, if: { age: [50, 66], test: S => S.family !== 'poor' && S.people.dad && S.people.dad.alive === false },
    title: 'הדירה של ההורים',
    text: 'אחרי שנים, אתם מוכרים את הבית שגדלתם בו.',
    choices: [{ e: '🤍', t: 'להיפרד מהבית', do: S => { const v = S.family === 'rich' ? 900000 : 350000; S.money += v; return `+${kshekel(v)}. ואלבום תמונות אחד שלקחת.`; }, mem: 'פינית את הבית שגדלת בו', me: '🏠' }] },
  { id: 'parents_help', m: true, e: '🫶', tone: 'life', who: 'mom', w: 2, cool: 6, if: { who: ['mom'], age: [25, 60], test: S => S.family === 'poor' && S.money > 20000 },
    title: 'החודש קשה להם',
    text: 'אמא לא תבקש. ראית את החשבונות על השולחן.',
    choices: [
      { e: '💝', t: 'לשלם בשקט', eff: { money: -12000, close: { parents: 10 }, happiness: 3 }, text: 'היא גילתה. בכתה. כעסה. חיבקה.' },
      { e: '🛒', t: 'למלא להם מקרר', eff: { money: -2500, close: { parents: 5 } }, text: 'אבא: "מה אנחנו, נזקקים?" אבל אכל.' },
    ] },

  { id: 'coming_out', m: true, once: true, e: '🏳️‍🌈', tone: 'life', who: 'mom', w: 6,
    if: { who: ['mom', 'partner'], test: S => S.people.partner.g === S.gender },
    msg: S => (S.gender === 'f' ? 'מתי תביאי כבר בחור הביתה? 😏 אני לא נעשית צעירה' : 'מתי תביא כבר בחורה הביתה? 😏 אני לא נעשית צעירה'),
    title: 'אמא שואלת', text: '',
    choices: [
      { e: '❤️', t: 'לספר לה על @partner', chance: 0.7,
        win: { eff: { close: { mom: 12 }, happiness: 8, stress: -6 }, text: 'שתיקה ארוכה בטלפון. ואז: "{תביא|תביאי} את @partner לשישי."', mem: 'סיפרת לאמא על @partner', me: '🏳️‍🌈' },
        lose: { eff: { close: { mom: -18 }, happiness: -8, stress: 8, queue: 'mom_accepts' }, text: 'היא ניתקה. בערב אבא התקשר, בשקט: "תן לה זמן."'.replace('תן', '{תן|תני}') } },
      { e: '🤐', t: '"עוד לא מצאתי"', eff: { close: { mom: -3, partner: -6 }, stress: 4 }, text: '@partner שמע[partner:|ה] את השיחה. לא אמר[partner:|ה] כלום.' },
    ] },
  { id: 'mom_accepts', m: true, once: true, e: '🍽️', tone: 'life', who: 'mom', w: 3, forced: false,
    if: { who: ['mom', 'partner'], test: S => S.seen.coming_out != null && S.age - S.seen.coming_out >= 1 },
    msg: 'הכנתי שולחן לשניים בשישי. תבואו? גם @partner.', title: 'אמא', text: '',
    choices: [
      { e: '🫂', t: 'לבוא, ביחד', eff: { close: { mom: 20, partner: 8 }, happiness: 10 }, text: 'אמא חיבקה את @partner [partner:ראשון|ראשונה].', mem: 'השישי הראשון אצל אמא, עם @partner', me: '🍽️', img: 'm_shabbat' },
      { e: '⏳', t: 'צריך עוד זמן', eff: { close: { mom: -4 } }, text: 'היא הבינה. הדלת פתוחה.' },
    ] },

  // ================= חברים =================
  { id: 'friend_trip', m: true, e: '🏕️', tone: 'life', who: 'friend', group: 'unit', w: 2.5, cool: 3, if: { who: ['friend'], age: [21, 40] },
    title: 'סופ"ש בצפון',
    text: '@friend [friend:מארגן|מארגנת] את כל החבר\'ה מהצבא. בקתה, מנגל, בלי טלפונים.',
    choices: [
      { e: '🔥', t: '{בא|באה}!', eff: { money: -1500, close: { friend: 10 }, happiness: 6, stress: -6 }, text: 'שרתם שירים מהטירונות עד הזריחה.', mem: 'סופ"ש בצפון עם @friend והחבר\'ה', me: '🏕️' },
      { e: '💼', t: 'יש עבודה', eff: { close: { friend: -6 } }, text: 'ראית את התמונות באינסטגרם.' },
    ] },
  { id: 'friend_night', m: true, e: '🌙', tone: 'life', who: 'friend', w: 1.5, cool: 5, if: { who: ['friend'] },
    title: 'שתיים בלילה',
    text: '@friend על הקו. [friend:הוא|היא] בוכה. "אפשר לבוא?"',
    choices: [
      { e: '🚗', t: 'לנסוע [friend:אליו|אליה]', eff: { close: { friend: 16 }, stress: 3 }, text: 'ישבתם על המדרכה עד הבוקר.', mem: 'הלילה שנסעת ל@friend', me: '🌙' },
      { e: '📱', t: 'לדבר בטלפון', eff: { close: { friend: 6 } }, text: 'שעה וחצי. [friend:הוא|היא] נרגע[friend:|ה].' },
      { e: '😴', t: 'לענות מחר', eff: { close: { friend: -12 } }, text: 'בבוקר [friend:הוא|היא] כבר לא [friend:רצה|רצתה] לדבר.' },
    ] },
  { id: 'friend_crypto', m: true, once: true, e: '🪙', tone: 'life', who: 'friend', w: 1.2, if: { who: ['friend'], age: [22, 45], money: [12000, 1e12] },
    title: '"פי 10, תאמין לי"'.replace('תאמין', '{תאמין|תאמיני}'),
    text: '@friend [friend:בטוח|בטוחה] שהמטבע הזה הולך לטוס.',
    choices: [
      { e: '🎲', t: 'לשים ₪10K', chance: 0.25,
        win: { eff: { money: 55000, close: { friend: 8 } }, text: 'פי 6! @friend [friend:מזמין|מזמינה] אותך לסטייק.', mem: 'הכסף שעשית עם @friend על מטבע', me: '🪙' },
        lose: { eff: { money: -10000, close: { friend: -4 } }, text: 'המטבע קרס. @friend לא [friend:עונה|עונה] להודעות.' } },
      { e: '🙅', t: 'לוותר', text: 'תמיד יש ל@friend רעיון חדש.' },
    ] },
  { id: 'friend_wedding', m: true, once: true, e: '🥂', tone: 'life', who: 'friend', w: 3, if: { who: ['friend'], age: [24, 38] },
    title: '@friend [friend:מתחתן|מתחתנת]',
    text: '"{אתה השושבין|את השושבינה} שלי. אין ויכוח."',
    choices: [
      { e: '🎤', t: 'נאום עם סיפורים מהצבא', chance: 0.6,
        win: { eff: { close: { friend: 15 }, happiness: 5, network: 4 }, text: 'הסיפור על השמירה בשלוש בלילה הרג את כולם.', mem: 'השושבין של @friend'.replace('השושבין', '{השושבין|השושבינה}'), me: '🥂' },
        lose: { eff: { close: { friend: 4 } }, text: 'אמא של @friend לא צחקה. בכלל.', mem: 'הנאום בחתונה של @friend', me: '🥂' } },
      { e: '💌', t: 'צ\'ק וחיבוק', eff: { money: -1000, close: { friend: 2 } }, text: 'היה שמח.' },
    ] },
  { id: 'friend_down', m: true, e: '🍺', tone: 'life', who: 'friend', w: 1.2, cool: 6, if: { who: ['friend'], age: [24, 60] },
    title: '@friend [friend:פוטר|פוטרה]',
    text: '[friend:הוא|היא] לא [friend:יוצא|יוצאת] מהבית כבר שבוע.',
    choices: [
      { e: '🍺', t: 'להגיע עם בירות', eff: { close: { friend: 12 } }, text: 'ישבתם על המרפסת. בסוף [friend:הוא|היא] צחק[friend:|ה].' },
      { e: '💼', t: 'להעביר קו"ח בעבודה', if: S => !!S.job, chance: 0.45,
        win: { eff: { close: { friend: 20 }, reputation: 2 }, text: '@friend [friend:התקבל|התקבלה]! עכשיו אתם גם עובדים ביחד.', mem: '@friend [friend:התקבל|התקבלה] לעבודה בזכותך', me: '🤝' },
        lose: { eff: { close: { friend: 6 } }, text: 'לא הלך. אבל [friend:הוא|היא] לא [friend:ישכח|תשכח] שניסית.' } },
    ] },
  { id: 'friend_drift', forced: true, m: true, e: '🫥', tone: 'life', who: 'friend', if: { who: ['friend'] },
    title: 'מזמן לא דיברתם',
    text: 'ראית את @friend בסטורי. [friend:הוא|היא] נראה[friend:|ית] אחר[friend:|ת].',
    choices: [
      { e: '📞', t: 'להתקשר עכשיו', eff: { close: { friend: 25 } }, text: '"וואו, חשבתי עלייך בדיוק אתמול."'.replace('עלייך', '{עליך|עלייך}') },
      { e: '🍃', t: 'לשחרר', do: S => { S.people.oldfriend = { ...S.people.friend, role: 'oldfriend' }; S.people.friend = null; S.happiness = clamp(S.happiness - 5); }, text: 'יש חברויות שנגמרות בשקט.' },
    ] },
  { id: 'new_friend', m: true, once: true, e: '🤝', tone: 'life', w: 3, if: { no: ['friend'], age: [25, 60] },
    title: (S, d) => (d.p.g === 'f' ? 'חברה חדשה' : 'חבר חדש'),
    init: S => ({ p: newPerson(S, 'friend', S.gender, { fromArmy: false, loc: S.region }) }),
    text: (S, d) => `${d.p.name} מהשכונה. מתחיל כמו שיחה ${S.kids ? 'ליד הגן' : 'בחדר הכושר'}, נגמר בבירה כל חמישי.`,
    choices: [{ e: '🍻', t: 'לבירה של חמישי', do: (S, api, d) => { if (S.chats) S.chats.friend = []; S.people.friend = { ...d.p, close: 60 }; S.happiness = clamp(S.happiness + 5); }, text: 'יש לך שוב חבר[friend:|ה] לחמישי.' }] },
  { id: 'reunion', m: true, once: true, e: '🎓', tone: 'life', w: 2, if: { age: [30, 40] },
    title: 'מפגש מחזור',
    text: '15 שנה לתיכון. מישהו כבר מיליונר, מישהו כבר גרוש.',
    choices: [
      { e: '🍻', t: 'ללכת', chance: 0.6, win: { eff: { happiness: 5, network: 6 }, text: 'הלכת לרגע, נשארת עד סוף הערב.', mem: 'מפגש המחזור', me: '🎓' },
        lose: { eff: { happiness: -4 }, text: 'כל הערב השוו משכורות. חזרת מבואס.'.replace('מבואס', '{מבואס|מבואסת}') } },
      { e: '🛋️', t: 'לראות תמונות מהבית', text: 'בתמונות כולם נראים מבוגרים.' },
    ] },
  { id: 'memorial', m: true, e: '🕯️', tone: 'life', who: 'fallen', w: 2, cool: 6, if: { who: ['fallen'] },
    title: 'יום הזיכרון',
    text: 'הצפירה. ואז, כמו בכל שנה, השם של @fallen.',
    choices: [
      { e: '🪖', t: 'לנסוע לקבר עם הצוות', eff: { close: { friend: 8 }, happiness: -2 }, text: S => (who(S, 'friend') ? 'עמדתם בשורה, כמו פעם. @friend [friend:הניח|הניחה] אבן.' : 'עמדתם בשורה, כמו פעם. מישהו הניח אבן.'), mem: 'ליד הקבר של @fallen', me: '🕯️' },
      { e: '🕯️', t: 'להדליק נר בבית', eff: { happiness: -1 }, text: 'נר נשמה על השיש. דקה של שקט.' },
    ] },

  // ================= זוגיות =================
  { id: 'dating', e: '💘', tone: 'life', w: S => (S.age < 33 ? 4 : 1.6), cool: 2, if: { no: ['partner'], age: [21, 58] },
    title: 'שתי התאמות',
    init: S => ({ c: twoNames(S) }),
    text: 'האפליקציה שלחה שתי התאמות. למי {עונה|עונה}?',
    choices: (S, d) => [
      ...d.c.map(p => ({ e: p.g === 'f' ? '👩' : '👨', t: `דייט עם ${p.name}`, chance: 0.6,
        win: { do: S2 => makePartner(S2, p), eff: { happiness: 10 }, text: `הדייט עם ${p.name} נמשך שש שעות.`, mem: `הדייט הראשון עם ${p.name}`, me: '💘' },
        lose: { eff: { happiness: -3 }, text: `${p.name} {היה נחמד|היה נחמד}. לא יותר.`.replace('{היה נחמד|היה נחמד}', p.g === 'f' ? 'הייתה נחמדה' : 'היה נחמד') } })),
      { e: '🎯', t: 'לא עכשיו', text: 'מחקת את האפליקציה. שוב.' },
    ] },
  { id: 'blind_date', m: true, e: '☕', tone: 'life', who: 'friend', w: 1.5, cool: 4, if: { no: ['partner'], who: ['friend'], age: [23, 50] },
    title: '"יש לי %one% בשבילך"',
    init: S => ({ c: twoNames(S) }),
    text: '@friend [friend:מתעקש|מתעקשת] להכיר לך. בחר[friend:|ה] שתי אפשרויות.',
    choices: (S, d) => [
      ...d.c.map(p => ({ e: '☕', t: `קפה עם ${p.name}`, chance: 0.55,
        win: { do: S2 => makePartner(S2, p), eff: { close: { friend: 10 }, happiness: 9 }, text: `@friend צדק[friend:|ה]. עם ${p.name} זה פשוט עובד.`, mem: `${p.name}, בזכות @friend`, me: '☕' },
        lose: { eff: { close: { friend: -2 } }, text: 'קפה, שיחה מנומסת, "נדבר".' } })),
      { e: '🙅', t: 'לא, תודה', eff: { close: { friend: -3 } }, text: '@friend [friend:נעלב|נעלבה] קצת.' },
    ] },
  { id: 'first_fight', m: true, e: '🍽️', tone: 'life', who: 'partner', w: 3, cool: 1, if: { who: ['partner'], test: S => together(S) && !PT(S).fought },
    title: 'הריב הראשון',
    text: 'על כלים בכיור. כמובן.',
    choices: [
      { e: '🙏', t: 'להתנצל ראשון', eff: { close: { partner: 8 }, pset: { fought: true } }, text: '@partner [partner:חייך|חייכה]. "גם אני מצטער[partner:|ת]."' },
      { e: '🧽', t: 'לשטוף בשקט', eff: { close: { partner: 2 }, pset: { fought: true } }, text: 'השקט היה רועש.' },
      { e: '🙄', t: 'להתעקש', eff: { close: { partner: -8 }, pset: { fought: true } }, text: 'ישנתם עם הגב אחד לשני.' },
    ] },
  { id: 'meet_parents', m: true, e: '🍰', tone: 'life', who: 'partner', w: 3, cool: 1, if: { who: ['partner'], married: false, test: S => !PT(S).metParents && S.age - (PT(S).since ?? S.age) <= 3 },
    title: 'ההורים של @partner',
    text: 'ארוחת שישי ראשונה אצלם. הלב דופק.',
    choices: [
      { e: '🍰', t: 'להביא עוגה', chance: 0.7,
        win: { eff: { close: { partner: 8 }, pset: { metParents: true } }, text: 'אמא של @partner כבר שולחת לך מתכונים בוואטסאפ.' },
        lose: { eff: { close: { partner: -2 }, pset: { metParents: true } }, text: 'הם טבעונים. העוגה עם חמאה. אופס.' } },
      { e: '🗳️', t: 'לדבר על פוליטיקה', eff: { close: { partner: -6 }, pset: { metParents: true } }, text: 'אבא של @partner עדיין לא סלח.' },
    ] },
  { id: 'move_in', fork: true, max: 6, e: '📦', tone: 'life', who: 'partner', w: 14, cool: 2, if: { who: ['partner'], married: false, home: ['parents', 'shared', 'rent'], test: S => !PT(S).livesWith && S.age - (PT(S).since ?? S.age) >= 1 },
    title: '"נעבור לגור ביחד?"',
    text: '@partner כבר מחזיק[partner:|ה] מברשת שיניים אצלך.',
    recall: S => (PT(S).saidEarly ? 'בפעם הקודמת אמרת "עוד מוקדם". @partner לא [partner:שכח|שכחה].' : ''),
    choices: [
      { e: '🏠', t: 'כן!', eff: { home: 'rent', close: { partner: 12 }, happiness: 6, pset: { livesWith: true } }, text: 'שלושה חדרים, שני ארגזים של ספרים, ויכוח אחד על הספה.', mem: 'עברתם לגור יחד', me: '📦' },
      { e: '⏳', t: 'עוד מוקדם', eff: { close: { partner: -8 }, pset: { saidEarly: true } }, text: '"אוקיי." זה לא היה אוקיי.' },
    ] },
  { id: 'proposal', fork: true, max: 6, e: '💍', tone: 'life', who: 'partner', w: 14, cool: 2, if: { who: ['partner'], married: false, age: [23, 55], closeAbove: { partner: 50 }, test: S => !PT(S).engaged && PT(S).livesWith && S.age - (PT(S).since ?? S.age) >= 2 },
    title: 'זה הזמן?',
    text: 'טבעת בכיס. שקיעה בחוף. הידיים רועדות.',
    choices: [
      { e: '💍', t: 'לכרוע ברך', chance: S => clamp(S.people.partner.close / 100 + 0.25, 0.3, 0.95),
        win: { eff: { close: { partner: 12 }, happiness: 10, queue: 'wedding', pset: { engaged: true } }, text: '@partner [partner:בכה|בכתה] ו[partner:צחק|צחקה] ביחד. "כן!"', mem: '@partner [partner:אמר|אמרה] כן', me: '💍' },
        lose: { eff: { close: { partner: -10 }, happiness: -8 }, text: '"אני עוד לא שם." השקיעה הייתה מאוד שקטה.' } },
      { e: '⏳', t: 'עוד לא', text: 'הטבעת חזרה למגירה.' },
    ] },
  { id: 'wedding', forced: true, e: '💒', tone: 'life', who: 'partner', title: 'החתונה', if: { who: ['partner'] },
    text: 'רבנות, אולם, או קפריסין?',
    recall: S => (PT(S).met ? `מאז ${PT(S).met}. ${S.age - (PT(S).since ?? S.age)} שנים.` : ''),
    choices: [
      { e: '🎊', t: '400 איש באולם', do: S => { wed(S); S.money -= 25000; }, eff: { close: { partner: 8, parents: 8 }, happiness: 8 }, text: S => `${weddingParents(S)} המתנות כיסו כמעט הכול.`, mem: 'החתונה עם @partner', me: '💒' },
      { e: '🌊', t: 'חתונה בקפריסין', do: S => { wed(S); S.money -= 15000; }, eff: { close: { partner: 12, parents: -3 } }, text: 'שנינו, הים, ופקיד עירייה בחליפה.', mem: 'החתונה בקפריסין עם @partner', me: '🌊' },
      { e: '🌳', t: 'בחצר, רק הקרובים', do: S => { wed(S); S.money -= 9000; }, eff: { close: { partner: 10, friend: 6 }, happiness: 6 }, text: S => (who(S, 'friend') ? 'אורות על העץ, @friend [friend:מנחה|מנחה] את הטקס.' : 'אורות על העץ, ו@sib מנחה את הטקס.'.replace('מנחה', '[sib:מנחה|מנחה]')), mem: 'החתונה בחצר עם @partner', me: '🌳' },
    ] },
  { id: 'money_fight', m: true, e: '💳', tone: 'life', who: 'partner', w: 2, cool: 4, if: { who: ['partner'], money: [-1e12, 30000], test: S => together(S) },
    title: 'ויכוח על כסף',
    text: 'מישהו קנה ספה ב-₪9,000 בלי להתייעץ.',
    choices: [
      { e: '📊', t: 'לשבת על תקציב', eff: { close: { partner: 5 }, stress: -3 }, text: 'אקסל משותף. רומנטי, בדרך שלו.' },
      { e: '😠', t: 'לריב', eff: { close: { partner: -7 }, stress: 4 }, text: 'הספה נשארה. גם המתח.' },
    ] },
  { id: 'partner_care', m: true, e: '🫖', tone: 'life', who: 'partner', w: S => (S.stress > 55 ? 4 : 0.6), cool: 3, if: { who: ['partner'] },
    title: '"מה באמת קורה?"',
    text: '@partner [partner:מכין|מכינה] תה ו[partner:מתיישב|מתיישבת] מולך.',
    choices: [
      { e: '💬', t: 'לספר הכול', eff: { stress: -10, close: { partner: 9 } }, text: 'אחרי שעה, משהו ירד מהכתפיים.' },
      { e: '🙂', t: '"הכול בסדר"', eff: { close: { partner: -4 } }, text: '@partner לא [partner:האמין|האמינה].' },
    ] },
  { id: 'partner_abroad', once: true, e: '✈️', tone: 'life', who: 'partner', w: 1.3, if: { who: ['partner'], age: [26, 45], notTags: ['abroad'] },
    title: 'הצעה בברלין',
    text: '@partner [partner:קיבל|קיבלה] את משרת החלומות. בברלין.',
    choices: [
      { e: '🧳', t: 'עוברים ביחד', eff: { close: { partner: 15 }, tag: ['abroad', 'abroad_ok'] }, do: (S, api) => { const d = S.job && S.job.d; api.leaveJob(S, 'מעבר לברלין'); S.network = clamp(S.network - 10); api.offers(S, 3, { sector: 'abroad', prefer: d ? [d] : undefined }); }, mem: 'ארזתם את החיים לברלין', me: '✈️' },
      { e: '🇮🇱', t: '"תוותר[partner:|י] בשבילנו"', eff: { close: { partner: -16 } }, text: '@partner [partner:נשאר|נשארה]. ולא [partner:שוכח|שוכחת].' },
      { e: '💻', t: 'קשר מרחוק', eff: { close: { partner: -6 }, stress: 8 }, text: 'שיחות וידאו בשבע בערב. שעון אחר, אותו לב.' },
    ] },
  { id: 'couple_crisis', forced: true, e: '💔', tone: 'crisis', who: 'partner', if: { who: ['partner'] },
    title: 'משהו נשבר',
    text: '@partner: "אנחנו כמו שותפים לדירה. ככה אני לא [partner:יכול|יכולה]."',
    choices: [
      { e: '🛋️', t: '"בוא נלך לטיפול זוגי"'.replace('בוא', '[partner:בוא|בואי]'), chance: 0.6, win: { eff: { money: -6000, close: { partner: 30 } }, text: 'בפגישה השמינית, צחקתם שוב.' },
        lose: { eff: { money: -6000 }, do: S => breakUp(S), text: 'ניסיתם באמת. זה נגמר.', mem: 'הפרידה מ@ex', me: '💔' } },
      { e: '🌹', t: '"בוא ניסע לסופ״ש רק שנינו"'.replace('בוא', '[partner:בוא|בואי]'), chance: 0.4, win: { eff: { money: -3000, close: { partner: 22 } }, text: 'צימר, גשם, ושיחה שהייתה צריכה לקרות מזמן.' },
        lose: { do: S => breakUp(S), text: 'הסופ"ש רק הבהיר.', mem: 'הפרידה מ@ex', me: '💔' } },
      { e: '🚪', t: '"אולי באמת עדיף שניפרד"', do: S => breakUp(S), text: 'חלוקת ספרים. חלוקת חברים. חלוקת לב.', mem: 'הפרידה מ@ex', me: '💔' },
    ] },

  // ================= ילדים =================
  { id: 'baby_talk', fork: true, max: 8, e: '👶', tone: 'life', who: 'partner', w: S => (S.kids === 0 ? 12 : 4), cool: 2, if: { who: ['partner'], age: [24, 45], kids: [0, 4], notTags: ['done_kids'], test: S => together(S) && (S.gender === 'f' ? S.age <= 44 : PT(S).g !== 'f' || (PT(S).age ?? S.age) <= 44) },
    title: S => (S.kids ? 'עוד אחד?' : '"אולי הגיע הזמן?"'),
    text: S => (S.kids ? `@partner [partner:מסתכל|מסתכלת] על ${S.children.map(k => k.name).join(' ו')} שישנים.` : '@partner [partner:מניח|מניחה] יד על היד שלך.'),
    choices: [
      { e: '👶', t: 'כן', if: S => !(S.gender === 'm' && PT(S).g === 'm'), eff: { close: { partner: 8 }, queue: 'baby_born' }, text: S => (S.gender === 'f' && PT(S).g === 'f' ? 'תרומת זרע, שלושה טיפולים, ואז שני פסים.' : 'שני פסים. ידיים רועדות.') },
      { e: '👶', t: 'כן, דרך פונדקאות', if: S => S.gender === 'm' && PT(S).g === 'm', cost: 150000, eff: { money: -150000, close: { partner: 10 }, later: 'baby_born' }, text: 'שנה וחצי של טפסים, ואז טלפון מקנדה.' },
      { e: '⏳', t: 'עוד לא', eff: { close: { partner: -3 } }, text: '"בסדר. אבל לא לנצח."' },
      { e: '✋', t: 'אנחנו שלמים', if: S => S.kids > 0, eff: { tag: 'done_kids' }, text: 'המשפחה שלמה.' },
    ] },
  { id: 'solo_parent', once: true, e: '🍼', tone: 'life', w: 2, if: { no: ['partner'], age: [34, 44], kids: [0, 0] },
    title: '{הורות יחידנית|הורות יחידנית}?'.replace('{הורות יחידנית|', '{אבהות יחידנית|'),
    text: 'אין %spouse%. הרצון לילד לא מחכה.',
    choices: [
      { e: '🍼', t: 'ללכת על זה', cost: 60000, off: S => S.money < 60000, need: 'צריך ₪60K', eff: { money: -60000, queue: 'baby_born' }, text: 'אחרי שנה של בדיקות וטפסים, הנה זה.' },
      { e: '⏳', t: 'לחכות', text: 'עוד שנה.' },
    ] },
  { id: 'baby_born', forced: true, e: '🍼', tone: 'life',
    init: S => { const gg = pick(['m', 'f']); const used = new Set([S.name, ...S.children.map(k => k.name), ...Object.values(S.people).filter(Boolean).map(p => p.name)]); const pool = NAMES[gg].filter(n => !used.has(n)); const names = []; while (names.length < 3) { const n = pick(pool); if (!names.includes(n)) names.push(n); } return { gg, names }; },
    title: (S, d) => (d.gg === 'f' ? 'נולדה בת!' : 'נולד בן!'),
    text: (S, d) => (d.gg === 'f' ? '3.2 ק"ג. איך קוראים לה?' : '3.4 ק"ג. איך קוראים לו?'),
    choices: (S, d) => d.names.map(n => ({ e: d.gg === 'f' ? '👧' : '👦', t: n,
      do: S2 => { addChild(S2, d.gg, n); S2.happiness = clamp(S2.happiness + 10); S2.stress = clamp(S2.stress + 8); if (S2.job && S2.gender === 'f') S2.job.paused = true; },
      text: `${n}. השם הכי יפה בעולם.`, mem: `${d.gg === 'f' ? 'נולדה' : 'נולד'} ${n}`, me: '🍼' })) },
  { id: 'sleepless', m: true, e: '🌙', tone: 'life', who: 'kid', w: 4, cool: 1, if: { kidAge: [0, 1] },
    title: 'שלוש לפנות בוקר',
    text: '@kid לא [kid:מפסיק|מפסיקה] לבכות. כבר שעה.',
    choices: [
      { e: '🍼', t: 'לקום שוב', eff: { close: { kid: 6 }, stress: 4, health: -2 }, text: '@kid [kid:נרדם|נרדמה] לך על החזה. שווה הכול.' },
      { e: '😴', t: 'להעיר את @partner', if: S => !!S.people.partner, eff: { close: { partner: -4 }, stress: -2 }, text: '"תורך." "גם אתמול היה תורי."' },
      { e: '🎶', t: 'לשיר שיר ערש של אמא', eff: { close: { kid: 8, mom: 3 } }, text: 'אותו שיר שאמא שרה לך. עבד.' },
    ] },
  { id: 'kid_sick', m: true, e: '🤒', tone: 'life', who: 'kid', w: 2.5, cool: 2, if: { kidAge: [1, 10], employed: true },
    title: '39 חום',
    text: '@kid חול[kid:ה|ה] בבוקר. ובעשר יש לך מצגת מול ההנהלה.'.replace('חול[kid:ה|ה]', '[kid:חולה|חולה]'),
    choices: [
      { e: '🏠', t: 'להישאר בבית', eff: { close: { kid: 8 }, like: -4, reputation: -2 }, text: 'סרט מצויר, מרק, ותנומה ביחד על הספה.' },
      { e: '👵', t: 'להתקשר לאמא', if: S => !!who(S, 'mom'), eff: { close: { mom: 5 } }, text: 'סבתא כבר בדרך, עם מרק וסוכריות.' },
      { e: '💻', t: 'מצגת מהסלון', chance: 0.5, win: { eff: { reputation: 3 }, text: 'הצלחת. אף אחד לא שם לב לפיג\'מה.' },
        lose: { eff: { reputation: -3 }, text: '@kid [kid:נכנס|נכנסה] לפריים באמצע. בתחתונים.' } },
    ] },
  { id: 'first_day', m: true, e: '🎒', tone: 'life', who: 'kid', w: 6, cool: 1, if: { kidAge: [6, 6] },
    title: 'כיתה א\'',
    text: '@kid [kid:מחזיק|מחזיקה] לך חזק את היד בשער.',
    choices: [
      { e: '📸', t: 'מיליון תמונות', eff: { close: { kid: 6 }, happiness: 4 }, text: 'הילקוט גדול ממנו.'.replace('ממנו', '[kid:ממנו|ממנה]'), mem: 'היום הראשון של @kid בכיתה א\'', me: '🎒' },
      { e: '💼', t: 'נשיקה ולעבודה', eff: { close: { kid: -4 } }, text: '@kid [kid:הסתכל|הסתכלה] אחורה פעמיים.' },
    ] },
  { id: 'teacher', m: true, e: '🧑‍🏫', tone: 'life', who: 'kid', w: 1.5, cool: 3, if: { kidAge: [8, 15] },
    title: '"יש בעיה קטנה"',
    text: 'המורה של @kid מבקשת להיפגש.',
    choices: [
      { e: '🧑‍🏫', t: 'ללכת ולהקשיב', eff: { close: { kid: 6 } }, text: '@kid [kid:מתבייש|מתביישת] לשאול בכיתה. עכשיו {אתה יודע|את יודעת}.' },
      { e: '🛡️', t: 'להגן על @kid', eff: { close: { kid: 4 } }, text: 'המורה לא התרשמה. @kid כן.' },
    ] },
  { id: 'teen', m: true, e: '🚪', tone: 'life', who: 'kid', w: 3, cool: 2, if: { kidAge: [13, 18] },
    title: 'טריקת דלת',
    text: '@kid: "{אתה לא מבין|את לא מבינה} כלום!"',
    choices: [
      { e: '🚪', t: 'לדפוק ולהיכנס', chance: 0.5, win: { eff: { close: { kid: 14 } }, text: 'דיברתם שעתיים. על הכול.', mem: 'השיחה הגדולה עם @kid', me: '🚪' },
        lose: { eff: { close: { kid: -4 } }, text: 'אוזניות. סוף שיחה.' } },
      { e: '🍕', t: 'פיצה מתחת לדלת', eff: { close: { kid: 6 } }, text: 'אחרי עשר דקות: "תודה." זה משהו.' },
      { e: '📵', t: 'לקחת את הטלפון', eff: { close: { kid: -12 } }, text: 'שבוע של שתיקה רועמת.' },
    ] },
  { id: 'bar_mitzvah', e: '🎉', tone: 'life', who: 'kid', w: 6, cool: 1, if: { kidAge: [12, 13] }, init: S => { const ok = S.children.map((k, i) => [k, i]).filter(([k]) => !k.mitzvah && kidAge(S, k) >= 12 && kidAge(S, k) <= 13); return ok.length ? { kid: pick(ok)[1] } : { kid: 0 }; }, stale: (S, d) => !!(S.children[d.kid] || {}).mitzvah,
    title: '[kid:בר|בת] מצווה ל@kid',
    text: 'כל המשפחה מחכה לשמוע מה מתכננים.',
    choices: [
      { e: '🎊', t: 'אירוע באולם', eff: { money: -18000, close: { kid: 6, parents: 6 }, happiness: 4 }, text: '200 איש, די.ג\'יי, וסבא רוקד.', mem: 'ה[kid:בר|בת] מצווה של @kid', me: '🎉' },
      { e: '🏜️', t: 'טיול משפחתי', eff: { money: -12000, close: { kid: 12, partner: 5 } }, text: 'שבוע בדרום אפריקה. @kid ראה פיל.'.replace('ראה', '[kid:ראה|ראתה]'), mem: 'הטיול ל[kid:בר|בת] מצווה של @kid', me: '🏜️' },
      { e: '🍰', t: 'מסיבה בבית', eff: { money: -2500, close: { kid: 3 } }, text: 'צנוע וחם.' },
    ] },
  { id: 'kid_army', m: true, e: '🪖', tone: 'life', who: 'kid', w: 8, cool: 1, if: { kidAge: [18, 18] },
    title: 'הבוקר בבקו"ם',
    text: '@kid [kid:מתגייס|מתגייסת]. התיק שלך מאז עדיין במחסן.',
    choices: [
      { e: '🫂', t: 'לחבק ולא לבכות', eff: { close: { kid: 8 } }, text: 'בכית באוטו. לבד.', mem: 'ליווית את @kid לבקו"ם', me: '🪖' },
      { e: '😭', t: 'לבכות בלי בושה', eff: { close: { kid: 10 } }, text: '@kid [kid:גלגל|גלגלה] עיניים. ואז [kid:חיבק|חיבקה] חזק.', mem: 'ליווית את @kid לבקו"ם', me: '🪖' },
    ] },
  { id: 'kid_trip', m: true, e: '🎒', tone: 'life', who: 'kid', w: 4, cool: 2, if: { kidAge: [21, 24] },
    title: 'חדר ריק',
    text: S => (S.tags.includes('traveled') ? '@kid [kid:טס|טסה] לדרום אמריקה. כמו שפעם {טסת|טסת}.' : '@kid [kid:טס|טסה] לדרום אמריקה. משהו שאף פעם לא {העזת|העזת}.'),
    choices: [
      { e: '💸', t: 'להעביר ₪8K', eff: { money: -8000, close: { kid: 6 } }, text: '"תודה! לא לספר לאף אחד."' },
      { e: '📱', t: 'וידאו כל שבוע', eff: { close: { kid: 5 } }, text: 'כל שבוע מעיר אחרת.' },
    ] },
  { id: 'kid_home', e: '🏠', tone: 'life', who: 'kid', w: 3, cool: 3, if: { kidAge: [25, 38] },
    title: 'הון עצמי',
    text: '@kid מצא[kid:|ה] דירה. חסר הון עצמי.',
    choices: [
      { e: '🏠', t: 'לתת ₪150K', off: S => S.money < 150000, need: 'אין ₪150K', eff: { money: -150000, close: { kid: 18 } }, text: 'המפתחות אצל @kid. החיבוק אצלך.', mem: 'עזרת ל@kid לקנות דירה', me: '🔑' },
      { e: '🤝', t: 'לתת ₪40K', off: S => S.money < 40000, need: 'אין ₪40K', eff: { money: -40000, close: { kid: 8 } }, text: 'עזרה. לא הכול.' },
      { e: '🙅', t: 'שיסתדר[kid:|י]', eff: { close: { kid: -10 } }, text: '"צריך ללמוד לבד." @kid לא [kid:מסכים|מסכימה].' },
    ] },
  { id: 'kid_wedding', m: true, e: '💒', tone: 'life', who: 'kid', w: 3, cool: 2, if: { kidAge: [25, 40], age: [48, 66] }, init: S => { const ok = S.children.map((k, i) => [k, i]).filter(([k]) => !k.married && kidAge(S, k) >= 25 && kidAge(S, k) <= 40); return ok.length ? { kid: pick(ok)[1] } : { kid: 0 }; }, stale: (S, d) => !!(S.children[d.kid] || {}).married,
    title: '@kid [kid:מתחתן|מתחתנת]',
    text: 'רגע לפני החופה, @kid [kid:מחפש|מחפשת] את העיניים שלך.',
    choices: [{ e: '💒', t: 'להוביל לחופה', eff: { close: { kid: 10 }, happiness: 8 }, do: S => { if (S.children[S._kid]) S.children[S._kid].married = true; }, text: 'ראית את כל החיים שלכם בשלוש דקות.', mem: 'החתונה של @kid', me: '💒' }] },
  { id: 'grandkid', m: true, once: true, e: '👶', tone: 'life', w: 5, if: { kidAge: [27, 45], age: [50, 66] },
    title: '{סבא|סבתא}!',
    text: '@kid שולח[kid:|ת] תמונה: תינוק אדום ומקומט.',
    choices: [
      { e: '🧸', t: 'לנסוע מיד', eff: { close: { kid: 10 }, happiness: 12, tag: 'grandkid' }, text: 'החזקת. הוא נרדם. בכית.', mem: 'הנכד הראשון', me: '👶' },
      { e: '🍼', t: 'יום סבא-סבתא קבוע', eff: { close: { kid: 14 }, happiness: 10, stress: 3, tag: 'grandkid' }, text: 'כל יום רביעי. קודש.', mem: 'ימי רביעי עם הנכד', me: '👶' },
    ] },

  // ================= יום-יום =================
  { id: 'roommate', m: true, e: '💡', tone: 'life', w: 3, cool: 2, if: { home: ['shared'] },
    init: S => ({ p: newPerson(S, 'rm') }),
    title: 'חשבון החשמל',
    text: (S, d) => `${d.p.name} שוב לא ${d.p.g === 'f' ? 'שילמה' : 'שילם'}. ₪900, והמזגן דולק 24/7 בחדר ${d.p.g === 'f' ? 'שלה' : 'שלו'}.`,
    choices: (S, d) => [
      { e: '💸', t: 'לשלם בשקט', eff: { money: -900 }, text: '{אתה הכי נחמד|את הכי נחמדה} בדירה. וגם הכי עני.'.replace('עני', '{עני|ענייה}') },
      { e: '🗣️', t: 'שיחה רצינית', chance: 0.6, win: { text: `${d.p.name} ${d.p.g === 'f' ? 'שילמה' : 'שילם'}, עם פיצה כהתנצלות.` },
        lose: { eff: { happiness: -3 }, text: 'אווירה קרה במטבח. לשבועיים.' } },
      { e: '🔑', t: 'לעבור לבד', off: S2 => S2.money < 15000, need: 'צריך ₪15K', eff: { home: 'rent', money: -10000, happiness: 6 }, text: 'דירה קטנה, שקטה, שלך.' },
    ] },
  { id: 'leave_home', m: true, fork: true, once: true, e: '🧳', tone: 'life', w: 3, if: { home: ['parents'], age: [21, 30] },
    title: 'החדר מהתיכון',
    text: 'עדיין פוסטרים על הקיר. אמא עדיין מעירה אותך בשבע.',
    choices: [
      { e: '👯', t: 'דירת שותפים', hint: S => `בערך ${kshekel(2600 * REGIONS_COST(S))} בחודש לחדר. עצמאות, שותפים וחיי לילה.`, eff: { home: 'shared', happiness: 6, close: { mom: -2 } }, text: 'ארבעה שותפים, מקרר אחד, ומדבקות עם שמות על הגבינות.', mem: 'הדירה הראשונה', me: '🔑' },
      { e: '🔑', t: 'דירה לבד', hint: S => `בערך ${kshekel(4400 * REGIONS_COST(S))} בחודש, ועוד ₪10K לריהוט ולפיקדון.`, off: S => S.money < 15000, need: 'צריך ₪15K', eff: { home: 'rent', money: -10000, happiness: 8 }, text: 'חדר וחצי. שלך.', mem: 'הדירה הראשונה', me: '🔑' },
      { e: '🛋️', t: 'עוד שנה, חוסכים', hint: 'בלי שכר דירה. החיסכון גדל, הפרטיות פחות.', eff: { close: { mom: 4 } }, text: 'אמא מרוצה. החשבון גם.' },
    ] },
  { id: 'traffic', m: true, e: '🚗', tone: 'life', who: 'boss', w: 1.8, cool: 4, if: { region: ['center'], employed: true, who: ['boss'] },
    title: 'איילון',
    text: 'שעה וחצי לכל כיוון. כל יום.',
    choices: [
      { e: '🏠', t: 'לבקש יומיים מהבית', chance: 0.6, win: { eff: { stress: -7 }, text: '@boss [boss:אישר|אישרה]. ימי שלישי עם פיג\'מה.' }, lose: { eff: { stress: 3 }, text: '@boss: "אנחנו אוהבים לראות אנשים במשרד."' } },
      { e: '🚆', t: 'רכבת וקורקינט', eff: { stress: -3, health: 2 }, text: 'הגעת מזיע. אבל בזמן.'.replace('מזיע', '{מזיע|מזיעה}') },
      { e: '🎧', t: 'פודקאסטים', eff: { happiness: 1 }, text: 'הפכת למומחה לרומא העתיקה.'.replace('למומחה', '{למומחה|למומחית}') },
    ] },
  { id: 'car', m: true, e: '🚙', tone: 'life', w: 1.2, cool: 6, if: { age: [24, 64] },
    title: 'האוטו מת',
    text: 'נתקע באמצע כביש 6. המוסכניק מגרד בראש.',
    choices: [
      { e: '🚗', t: 'חדש בליסינג', eff: { money: -9000, happiness: 3 }, text: 'ריח של אוטו חדש. ותשלום חודשי.' },
      { e: '🔧', t: 'לתקן עוד פעם', eff: { money: -3500 }, text: '"זה יחזיק עוד שנה." אולי.' },
      { e: '🚌', t: 'בלי אוטו', eff: { stress: 3, money: 4000 }, text: 'מוביט הפך לחבר הכי טוב שלך.' },
    ] },
  { id: 'dog', m: true, once: true, e: '🐶', tone: 'life', w: 1.5, if: { age: [24, 60], no: ['pet'] },
    init: S => ({ n: pick(PETS) }),
    title: 'בכלבייה',
    text: (S, d) => `כלבה חומה בשם ${d.n} מסתכלת עליך מבעד לסורגים.`,
    choices: (S, d) => [
      { e: '🐶', t: `לאמץ את ${d.n}`, do: S2 => { S2.people.pet = { role: 'pet', g: 'f', name: d.n, close: 90, alive: true, img: 'dog' }; }, eff: { money: -3000, happiness: 8, stress: -4 }, text: `${d.n} ישנה על הכרית שלך מהלילה הראשון.`, mem: `${d.n} הגיעה הביתה`, me: '🐶' },
      { e: '🚶', t: 'לא עכשיו', text: 'חשבת עליה כל הדרך הביתה.' },
    ] },
  { id: 'neighbor', m: true, e: '🔨', tone: 'life', w: 1, cool: 6, if: { home: ['rent', 'own', 'shared'] },
    title: 'השכן מלמעלה',
    text: 'משפץ. כל יום. בשבע בבוקר.',
    choices: [
      { e: '🍪', t: 'לעלות עם עוגיות', chance: 0.7, win: { eff: { happiness: 3 }, text: 'עכשיו הוא מתחיל בתשע. ואתם חברים.' }, lose: { text: 'הוא לקח עוגייה והמשיך לקדוח.' } },
      { e: '📢', t: 'וואטסאפ של הבניין', eff: { happiness: -2, stress: 2 }, text: '43 הודעות. אפס פתרונות.' },
    ] },
  { id: 'alarm', m: true, e: '🚨', tone: 'crisis', w: 0.8, cool: 7, if: { age: [21, 66] },
    title: 'אזעקה בלילה',
    text: 'כולם בממ"ד. הטלפון רוטט בלי הפסקה.',
    choices: S => [
      { e: '📖', t: 'לספר ל@kid סיפור', if: S2 => S2.children.length && kidAge(S2, S2.children[S2.children.length - 1]) < 12, eff: { close: { kid: 10 } }, text: '@kid [kid:נרדם|נרדמה] על הכתף שלך לפני הבום.', mem: 'הלילה בממ"ד עם @kid', me: '🚨' },
      { e: '📱', t: 'לכתוב לאמא "הכול בסדר"', if: S2 => !!who(S2, 'mom'), eff: { close: { mom: 5 } }, text: 'היא ענתה בתוך שנייה. היא לא ישנה.' },
      { e: '🫂', t: 'לבדוק על השכנה המבוגרת', eff: { happiness: 3, network: 2 }, text: 'היא חיכתה לבד במדרגות. עכשיו יש לה {אותך|אותך}.' },
    ] },
  { id: 'vacation', m: true, e: '🏝️', tone: 'life', w: 1.5, cool: 3, if: { age: [24, 66], test: S => S.partner || S.kids },
    title: 'חופשה',
    text: 'איפה השנה?',
    choices: [
      { e: '🇬🇷', t: 'יוון', eff: { money: -12000, happiness: 8, stress: -10, close: { partner: 6, kids: 5 } }, text: 'שבוע של ים, סלט יווני, ואף מייל אחד.', mem: 'החופשה ביוון', me: '🏝️' },
      { e: '⛺', t: 'קמפינג בכנרת', eff: { money: -2000, happiness: 5, close: { kids: 8, partner: 3 } }, text: 'האוהל נפל פעמיים. הכי כיף שהיה.', mem: 'הקמפינג בכנרת', me: '⛺' },
      { e: '🏠', t: 'חופש בבית', eff: { stress: -3 }, text: 'נטפליקס ושקשוקה.' },
    ] },
  { id: 'bday30', m: true, once: true, e: '🎂', tone: 'life', w: 9, if: { age: [30, 30] },
    title: '30',
    text: 'שלושים. איך זה קרה?',
    choices: [
      { e: '🎉', t: 'מסיבה גדולה', eff: { money: -3000, happiness: 6, network: 4, close: { friend: 6 } }, text: S => (who(S, 'friend') ? `@friend [friend:הכין|הכינה] מצגת עם תמונות מביכות ${S.people.friend.fromArmy ? 'מהצבא' : 'מהשנים האחרונות'}.` : 'החבר׳ה מהעבודה הפתיעו עם עוגה.'), mem: 'מסיבת ה-30', me: '🎂' },
      { e: '🍷', t: 'ערב שקט עם @partner', if: S => !!S.people.partner, eff: { close: { partner: 8 }, happiness: 4 }, text: 'מסעדה קטנה, נר אחד, הרבה צחוק.' },
      { e: '🛋️', t: 'לעבור את זה בשקט', text: 'עוד יום. בערך.' },
    ] },
  { id: 'bday40', m: true, once: true, e: '🎂', tone: 'life', w: 9, if: { age: [40, 40] },
    title: '40',
    text: 'הגב כואב, הפלייליסט מהתיכון.',
    choices: [
      { e: '🏍️', t: 'משבר קטן ונחמד', eff: { money: -8000, happiness: 6 }, text: 'קורס צניחה חופשית. אף אחד לא הבין למה.', mem: 'הצניחה ביום הולדת 40', me: '🪂' },
      { e: '👨‍👩‍👧', t: 'ארוחה עם כולם', eff: { close: { parents: 5, sib: 5, kids: 5, partner: 5 } }, text: 'שולחן ארוך. כולם שם.', mem: 'יום הולדת 40 עם כל המשפחה', me: '🎂' },
    ] },
  { id: 'bday60', m: true, once: true, e: '🎂', tone: 'life', w: 9, if: { age: [60, 60] },
    title: '60',
    text: S => (S.kids ? 'הילדים הכינו סרטון. או לפחות ניסו.' : who(S, 'sib') ? '@sib [sib:הכין|הכינה] סרטון. או לפחות [sib:ניסה|ניסתה].' : 'החברים הכינו סרטון. או לפחות ניסו.'),
    choices: [{ e: '🥲', t: 'לצפות עד הסוף', eff: { happiness: 8, close: { kids: 6 } }, text: S => `ראית את עצמך בגיל ${S.releaseAge || 21}. איזה {ילד|ילדה}.`, mem: 'יום הולדת 60', me: '🎂' }] },
  { id: 'health_check', m: true, e: '🩺', tone: 'life', w: S => (S.age > 45 ? 2.5 : 0.5), cool: 5, if: { age: [35, 66] },
    title: 'בדיקה שנתית',
    text: 'הרופאה מרימה גבה. לחץ דם, כולסטרול.',
    choices: [
      { e: '🏃', t: 'להתחיל לרוץ', eff: { health: 10, stress: -6, money: -1500 }, text: 'בפעם הראשונה: 2 ק"מ. אחרי שנה: 10.' },
      { e: '🍔', t: 'אחרי החגים', eff: { health: -5 }, text: 'תמיד יש חגים.' },
    ] },

  // ================= עבודה, עם אנשים =================
  { id: 'coworker_beer', m: true, e: '🍺', tone: 'career', who: 'coworker', w: 2, cool: 3, if: { who: ['coworker'] },
    title: 'בירה אחרי העבודה',
    text: '@coworker מהצוות [coworker:שואל|שואלת] אם {אתה בא|את באה}.',
    choices: [
      { e: '🍺', t: '"ברור, אני בא!"'.replace('בא', '{בא|באה}'), eff: { close: { coworker: 14 }, network: 3, happiness: 2 }, text: 'גיליתם שאתם שונאים את אותה מצגת.' },
      { e: '🏃', t: '"היום אני חייב הביתה"'.replace('חייב', '{חייב|חייבת}'), eff: { close: { coworker: -3 } }, text: 'אולי פעם הבאה.' },
    ] },
  { id: 'coworker_startup', once: true, e: '🚀', tone: 'career', who: 'coworker', w: 3, if: { who: ['coworker'], closeAbove: { coworker: 62 }, employed: true },
    title: '"בוא נקים משהו"'.replace('בוא', '{בוא|בואי}'),
    text: '@coworker [coworker:עוזב|עוזבת] להקים חברה. רוצה אותך {כשותף|כשותפה}.',
    choices: [
      { e: '🚀', t: '"יאללה, אני בפנים 🚀"', do: (S, api) => { const d = S.job.d, spec = S.job.spec, name = S.people.coworker.name; api.leaveJob(S, null); api.setJob(S, { d, spec, role: 'own', lvl: 1, sector: 'start', bonus: 1, like: 12, company: `${name} & ${S.name}` }); }, text: 'שני לפטופים בבית קפה. ככה זה מתחיל.', mem: 'הקמת חברה עם @coworker', me: '🚀' },
      { e: '💼', t: '"מחזיק לך אצבעות, אבל אני נשאר"'.replace('מחזיק', '{מחזיק|מחזיקה}').replace('נשאר', '{נשאר|נשארת}'), eff: { close: { coworker: -5 } }, text: '"אם תתחרט, הדלת פתוחה."'.replace('תתחרט', '{תתחרט|תתחרטי}') },
    ] },
  { id: 'boss_praise', m: true, e: '👏', tone: 'career', who: 'boss', w: 1.5, cool: 3, if: { who: ['boss'] },
    title: 'במסדרון',
    text: '@boss [boss:עוצר|עוצרת] אותך: "מה שעשית אתמול? מעולה."',
    choices: [
      { e: '😊', t: '"תודה"', eff: { reputation: 3, like: 3, close: { boss: 6 } }, text: 'חייכת עד הצהריים.' },
      { e: '💬', t: '"תודה! אפשר לדבר על העלאה?"', chance: 0.45, win: { eff: { salaryPct: 8, close: { boss: 2 } }, text: '"מגיע לך." +8%.' }, lose: { eff: { close: { boss: -6 } }, text: '"נדבר ברבעון הבא."' } },
    ] },
];

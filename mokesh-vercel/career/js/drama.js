// פתאום: לוטו, מחלה, מוות במשפחה, פריצה, בגידות, גירושים, ריבים, תחביבים, חיי חברה, נסיעות, השפעה ברשת.
// via: 'call' = שיחה נכנסת, via: 'insta' = התראה באינסטגרם, group = קבוצת וואטסאפ.
import { who, clamp, pick, ri, kshekel, has, newPerson, kidAge, rnd } from './engine.js';
import { HOBBIES } from './careers.js';
import { breakUp } from './life.js';
import { setAffair, flingAffair } from './social.js';
import { loveG } from './engine.js';

const gp = (p, a, b) => (p && p.g === 'f' ? b : a);
const P = (S, r) => who(S, r);
const partnerLoyal = S => (S.people.partner && S.people.partner.loyal != null ? S.people.partner.loyal : 70);

export const DRAMA = [
  // ================= פתאום =================
  { id: 'lottery', via: 'call', e: '🎰', caller: 'מפעל הפיס', tone: 'life', img: 'm_lottery', w: 0.12, once: true, if: { age: [22, 66] },
    title: 'מפעל הפיס על הקו', text: '"מדברים ממפעל הפיס. {אתה יושב|את יושבת}? זכית ב-₪2.4 מיליון."',
    choices: [
      { e: '📈', t: 'להשקיע הכול בחוכמה', eff: { money: 2400000, happiness: 12, stress: -10 }, text: 'יועץ השקעות, תיק מפוזר, שינה טובה.', mem: 'הזכייה בלוטו', me: '🎰', img: 'm_lottery' },
      { e: '🏡', t: 'דירה לכולם במשפחה', eff: { money: 900000, happiness: 16, close: { parents: 25, sib: 25 } }, text: 'הון עצמי להורים ול@sib. אמא בכתה בטלפון שעה.', mem: 'הלוטו שנתת למשפחה', me: '🎰', img: 'm_lottery' },
      { e: '🌍', t: 'לעזוב הכול ולטייל', do: (S, api) => { S.money += 2000000; api.leaveJob(S, 'התפטרות אחרי זכייה'); S.happiness = clamp(S.happiness + 20); S.stress = 10; return 'שנה בדרכים. אחר כך נחליט.'; }, mem: 'השנה שאחרי הלוטו', me: '🌍', img: 'm_trip' },
    ] },
  { id: 'burglary', via: 'call', e: '👮', caller: 'משטרת ישראל', tone: 'crisis', img: 'm_burglary', w: 0.5, cool: 12, if: { age: [22, 66], home: ['rent', 'own', 'shared'] },
    title: 'פרצו לך לדירה', text: '"שלום, משטרת ישראל. השכנים דיווחו על פריצה בדירה שלך."',
    choices: [
      { e: '🚗', t: 'לנסוע מיד', eff: { money: -18000, stress: 12, happiness: -6 }, do: S => (has(S, 'insured') ? (S.money += 14000, 'הביטוח כיסה את רוב הנזק.') : 'מחשב, תכשיטים של סבתא, וכל תחושת הביטחון.'), mem: 'הלילה של הפריצה', me: '🚨', img: 'm_burglary' },
      { e: '🔒', t: 'ולהתקין מצלמות ואזעקה', eff: { money: -24000, stress: 4, tag: 'insured' }, text: 'מהיום יש אזעקה וביטוח דירה.' },
    ] },
  { id: 'cancer', via: 'call', e: '🩺', caller: 'רופאת המשפחה', tone: 'crisis', img: 'm_chemo', w: S => (S.age > 40 ? (S.age - 35) / 60 : 0.05) * (S.health < 50 ? 2 : 1), once: true, if: { age: [30, 66] },
    title: 'התוצאות הגיעו', text: '"{תבוא|תבואי} למרפאה. עדיף לא בטלפון." זה סרטן. מוקדם, אבל סרטן.',
    choices: [
      { e: '🏥', t: 'טיפול בבית החולים הציבורי', eff: { stress: 20, happiness: -15, health: -15, close: { partner: 10, parents: 10 }, later: 'cancer_result', tag: 'health_hit' }, do: S => { if (S.job) S.job.paused = true; S.cancerP = 0.75; }, text: 'כימותרפיה כל שבועיים. @partner לא זז מהכיסא לידך.'.replace('@partner לא זז', 'מישהו תמיד לידך'), mem: 'השנה של הטיפולים', me: '🎗️', img: 'm_chemo' },
      { e: '💳', t: 'מומחה פרטי וניסוי קליני', cost: 120000, eff: { money: -120000, stress: 18, happiness: -12, health: -12, later: 'cancer_result', tag: 'health_hit' }, do: S => { if (S.job) S.job.paused = true; S.cancerP = 0.88; }, text: 'הכי טוב שאפשר לקנות בכסף.', mem: 'השנה של הטיפולים', me: '🎗️', img: 'm_chemo' },
    ] },
  { id: 'cancer_result', forced: true, e: '🎗️', tone: 'life', img: 'm_chemo', title: 'סריקה אחרי שנה',
    text: 'הרופאה מחייכת לפני שהיא מדברת. או שלא?',
    choices: [{ e: '🙏', t: 'לשמוע את התוצאות', chance: S => S.cancerP || 0.75,
      win: { eff: { health: 20, happiness: 18, stress: -20 }, text: 'נקי. {אתה|את} בהפוגה מלאה.', mem: 'יום ההחלמה', me: '🌅' },
      lose: { eff: { health: -25, happiness: -15 }, text: 'זה חזר. עוד סבב. עוד כוח.', do: S => { (S.later ||= []).push('cancer_result'); S.cancerP = Math.max(0.3, (S.cancerP || 0.7) - 0.1); } } }] },
  { id: 'heart', e: '💔', tone: 'crisis', img: 'm_hospital', w: S => (S.stress > 65 ? 2 : 0.3), once: true, if: { age: [45, 66], test: S => S.stress > 55 },
    title: 'כאב בחזה', text: 'בישיבה של שמונה בבוקר. אמבולנס. צנתור.',
    choices: [
      { e: '🐢', t: 'לשנות הכול', eff: { stress: -30, health: 5, like: -8, tag: 'health_hit' }, do: S => { S.plan.work = Math.min(S.plan.work, 30); return 'פחות שעות, יותר הליכות. היומן השתנה.'; } },
      { e: '💼', t: 'לחזור לעבודה מהר', eff: { health: -15, tag: 'health_hit' }, text: 'שבועיים, ואת/ה בחזרה בישיבות.'.replace('את/ה', '{אתה|את}') },
    ] },
  { id: 'mom_loss', via: 'call', e: '🕯️', who: 'sib', tone: 'crisis', img: 'm_memorial', w: S => (S.age > 50 ? 2 : 0.3), once: true,
    if: { who: ['mom', 'sib'], age: [42, 66], test: S => S.people.dad && S.people.dad.alive === false },
    title: '@sib', text: '"אמא... היא הלכה הלילה. בשקט, בשינה."',
    choices: [
      { e: '🕯️', t: 'לנסוע עכשיו', do: S => { S.people.mom.alive = false; S.happiness = clamp(S.happiness - 15); if (S.people.sib) S.people.sib.close = clamp(S.people.sib.close + 10); }, text: 'השבעה בבית שגדלת בו. הסירים שלה עוד על השיש.', mem: 'נפרדת מאמא', me: '🕯️', img: 'm_memorial' },
    ] },
  { id: 'inherit_fight', e: '⚖️', tone: 'crisis', who: 'sib', w: 3, once: true, if: { who: ['sib'], test: S => S.people.mom && S.people.mom.alive === false && S.people.dad && S.people.dad.alive === false },
    msg: 'צריך לדבר על הדירה של ההורים. אני רוצה לקנות את החלק שלך, במחיר של פעם.',
    title: 'הדירה של ההורים', text: '',
    choices: [
      { e: '🤝', t: 'להסכים, בשביל השקט', eff: { money: 250000, close: { sib: 10 } }, text: 'פחות כסף, יותר אח.'.replace('אח', '[sib:אח|אחות]') },
      { e: '⚖️', t: 'מחיר שוק או עורך דין', eff: { money: 600000, close: { sib: -35 }, stress: 10 }, text: '{קיבלת|קיבלת} את מה שמגיע. @sib לא {מדבר|מדברת} איתך.'.replace('{מדבר|מדברת}', '[sib:מדבר|מדברת]') },
    ] },

  // ================= בגידות וזוגיות =================
  { id: 'work_trip', e: '✈️', tone: 'career', img: 's_top', w: S => 1 + S.traits.ambition / 60, cool: 4,
    if: { employed: true, notSector: ['army'], lvl: [1, 5], age: [25, 60] },
    title: 'כנס בניו יורק', text: 'החברה שולחת אותך לשבוע. נאום קצר, הרבה פגישות, ומלון ליד טיימס סקוור.',
    choices: S => [
      { e: '🎤', t: 'להציג על הבמה', chance: 0.55, win: { eff: { reputation: 10, skillJob: 4 }, text: 'אחרי ההרצאה עמד תור של אנשים לכרטיס ביקור.', mem: 'ההרצאה בניו יורק', me: '🗽', img: 's_top' }, lose: { eff: { reputation: -3 }, text: 'המקרן נתקע. הנאום לא.' } },
      { e: '🤝', t: 'פגישות וקשרים', eff: { network: 10, stress: 4 }, text: 'ארבעים כרטיסי ביקור ושלוש הצעות לשיחה.' },
      { e: '🍸', t: 'דרינק בבר של המלון', if: S2 => !!S2.people.partner && S2.traits.loyal < 62 && S2.people.partner.close < 70, chance: S2 => clamp((70 - S2.traits.loyal) / 80, 0.1, 0.7),
        win: { do: S2 => flingAffair(S2), eff: { stress: 8 }, text: 'לילה אחד. בבוקר כבר חיכו לך בוואטסאפ הודעות מ@fling, ושלחת ל@partner "{מתגעגע|מתגעגעת}". כדאי למחוק את הצ׳אט לפני שחוזרים הביתה.' },
        lose: { eff: { close: { partner: 4 } }, text: 'שיחה טובה, ואז לחדר. לבד. התקשרת ל@partner.' } },
    ] },
  { id: 'office_flirt', e: '💬', tone: 'life', w: S => (100 - S.traits.loyal) / 30, once: true,
    if: { who: ['partner', 'coworker'], test: S => S.people.partner.close < 72 && S.traits.loyal < 58 && !S.affair && S.people.coworker.g === loveG(S) },
    title: 'הודעות בלילה', text: '@coworker כותב/ת לך באחת עשרה בלילה. לא על עבודה.'.replace('כותב/ת', '[coworker:כותב|כותבת]'),
    choices: [
      { e: '🔥', t: 'לחצות את הקו', eff: { stress: 10, happiness: 4, close: { partner: -10 } }, do: S => setAffair(S, 'coworker'), text: 'זה התחיל בקפה. זה לא נגמר בקפה. ההודעות מ@coworker נשארות בוואטסאפ שלך, ו@partner [partner:יודע|יודעת] את הקוד של הטלפון.' },
      { e: '🛑', t: 'לעצור עכשיו', eff: { close: { partner: 4, coworker: -12 } }, text: '"בוא/י נשמור על זה מקצועי."'.replace('בוא/י', '[coworker:בוא|בואי]') },
    ] },
  { id: 'affair_caught', e: '📱', tone: 'crisis', who: 'partner', w: 0.3, cool: 2,
    if: { who: ['partner'], tags: ['affair'] },
    recall: S => (S.affair ? `זה התחיל ${S.age - S.affair.age <= 0 ? 'השנה' : S.age - S.affair.age === 1 ? 'לפני שנה' : `לפני ${S.age - S.affair.age} שנים`}, עם ${S.affair.name}.` : ''),
    msg: S => { const n = S.affair ? S.affair.name : ''; return S.affair && S.affair.how === 'msgs' ? `ראיתי את ההודעות מ${n}. את כולן. אל {תשקר|תשקרי} לי עכשיו.` : S.affair && S.affair.how === 'seen' ? `רונית מהבניין ראתה אותך עם ${n} בבית קפה. מי זה ${n}?` : `מי זה ${n}? ולמה כותבים לך "{מתגעגע|מתגעגעת}" באמצע הלילה?`; },
    title: '@partner', text: '',
    choices: [
      { e: '😔', t: 'להודות בהכול', chance: S => clamp(S.people.partner.close / 120, 0.15, 0.6), win: { do: S => { S.tags = S.tags.filter(t => t !== 'affair'); S.affair = null; S.people.partner.close = 25; S.tags.push('forgiven'); }, eff: { stress: 15, happiness: -10 }, text: 'שבוע של שקט. ואז: "אני רוצה לנסות. בטיפול זוגי."', mem: 'הלילה שהודית', me: '💔', img: 'm_fight' },
        lose: { do: S => { S.tags = S.tags.filter(t => t !== 'affair'); S.affair = null; breakUp(S); }, text: 'מזוודה ליד הדלת. "אל תתקשר/י."'.replace('תתקשר/י', '{תתקשר|תתקשרי}'), mem: 'הבגידה שפירקה הכול', me: '💔', img: 'm_fight' } },
      { e: '🤥', t: '"זה סתם מהעבודה"', chance: S => clamp(S.traits.risk / 140, 0.2, 0.6), win: { eff: { stress: 12, close: { partner: -6 } }, text: 'הפעם זה עבר. הפעם.' },
        lose: { do: S => { S.tags = S.tags.filter(t => t !== 'affair'); S.affair = null; breakUp(S); }, text: 'צילומי מסך. אין מה להגיד.', mem: 'הבגידה שפירקה הכול', me: '💔', img: 'm_fight' } },
    ] },
  { id: 'partner_suspicion', e: '🌙', tone: 'crisis', img: 'm_cheat', w: S => (100 - partnerLoyal(S)) / 20, once: true,
    if: { who: ['partner'], test: S => partnerLoyal(S) < 50 && S.people.partner.close < 78 },
    title: 'הטלפון של @partner', text: '[partner:הוא|היא] [partner:מסתיר|מסתירה] את הטלפון כבר חודש. הלילה [partner:הוא נרדם|היא נרדמה], והמסך נדלק.',
    choices: [
      { e: '👀', t: 'להציץ', do: S => { if (partnerLoyal(S) < 40) { S.queue.push('partner_cheated'); return 'הודעה ממישהו בשם "עבודה 2": "אתמול היה מטורף ❤️".'; } S.people.partner.close = clamp(S.people.partner.close - 5); return 'הפתעה ליום ההולדת שלך. עכשיו {אתה מרגיש|את מרגישה} נורא.'; }, eff: { stress: 8 } },
      { e: '🗣️', t: 'לשאול ישירות בבוקר', chance: S => partnerLoyal(S) / 100, win: { eff: { close: { partner: 6 } }, text: '"השתגעת? זה פרויקט סודי בעבודה." זה היה נכון.' }, lose: { eff: { stress: 10 }, do: S => S.queue.push('partner_cheated'), text: 'השתיקה ענתה לפני ש[partner:הוא|היא] [partner:פתח|פתחה] את הפה.' } },
      { e: '🤍', t: 'לסמוך', eff: { stress: 4 }, do: S => { if (partnerLoyal(S) < 35 && rnd() < 0.5) S.queue.push('partner_cheated'); }, text: 'החלטת לא לחפש. לפעמים זה עובד.' },
    ] },
  { id: 'partner_cheated', forced: true, e: '💔', tone: 'crisis', img: 'm_fight', title: '@partner [partner:בגד|בגדה]', if: { who: ['partner'] },
    text: 'שנה וחצי. עם מישהו מהעבודה. [partner:הוא|היא] בוכה ומבקש[partner:|ת] סליחה.',
    choices: [
      { e: '🛋️', t: 'טיפול זוגי', chance: 0.5, win: { eff: { money: -10000, close: { partner: 20 }, stress: 10 }, do: S => { S.people.partner.loyal = Math.min(95, partnerLoyal(S) + 30); }, text: 'זה לקח שנה. משהו חדש נבנה על ההריסות.', mem: 'השנה שבנינו מחדש', me: '🛋️' },
        lose: { eff: { money: -10000 }, do: S => breakUp(S), text: 'ניסיתם. לא היה ממה לבנות.', mem: 'הסוף עם @ex', me: '💔', img: 'm_fight' } },
      { e: '🚪', t: 'להיפרד מיד', do: S => breakUp(S), eff: { stress: 15 }, text: 'חלוקת רהיטים. חלוקת חברים. חלוקת לב.', mem: 'הסוף עם @ex', me: '💔', img: 'm_fight' },
      { e: '🤐', t: 'לסלוח ולשתוק', eff: { close: { partner: -10 }, stress: 12, happiness: -10 }, do: S => { S.people.partner.swallowed = S.age; }, text: 'נשארתם. הדבר הזה ישב ביניכם בכל ארוחה.' },
    ] },
  { id: 'divorce_kids', forced: true, e: '⚖️', tone: 'crisis', title: 'הילדים', if: { test: S => S.kids > 0 && S.people.ex },
    text: 'עורכי הדין רוצים תשובה: איפה הילדים יגורו?',
    choices: [
      { e: '🤝', t: 'משמורת משותפת', eff: { money: -20000, close: { kids: -5 }, stress: 8 }, text: 'שבוע פה, שבוע שם. התיקים של הילדים תמיד חצי ארוזים.' },
      { e: '🏠', t: 'הילדים אצלי', eff: { money: -35000, close: { kids: 6 }, stress: 15 }, text: 'הבית מלא. הערבים ארוכים. ושווה.' },
      { e: '🚗', t: 'אצל @ex, ואני בסופ"שים', eff: { money: -15000, close: { kids: -15 }, stress: -4 }, text: 'כל שישי בשמונה. הם גדלים מהר בין ביקור לביקור.' },
    ] },
  { id: 'couples', e: '🍷', group: 'couples', tone: 'life', w: 2, cool: 2, if: { who: ['partner'], age: [26, 60] },
    init: S => ({ a: (S.couple ||= pick(['רוני ואלעד', 'מאיה ויואב', 'שירה ואיתמר', 'דנה ונדב', 'עלמה ועידו'])) }),
    msg: (S, d) => `${d.a.split(' ')[0]}: שישי אצלנו? מנגל, יין, ונצליח להשכיב את הילדים לפני עשר 😅`,
    title: 'זוגות', text: '',
    choices: [
      { e: '🍷', t: 'באים!', eff: { close: { partner: 6 }, happiness: 5, network: 3, money: -400 }, text: 'נשארתם עד שתיים. מחר ייקח זמן.', mem: 'הערבים עם הזוגות', me: '🍷', img: 'm_bday' },
      { e: '🛋️', t: 'הפעם נישאר בבית', eff: { close: { partner: 3 } }, text: 'ערב שקט, רק שניכם.' },
    ] },
  { id: 'couples_split', e: '💥', group: 'couples', tone: 'life', w: 1, once: true, if: { who: ['partner'], age: [30, 60], test: S => S.seen.couples != null && !!S.couple },
    msg: S => `שמעתם? ${S.couple} נפרדים. ${S.couple.split(' ')[0]} גילתה משהו בטלפון 😳`,
    recall: S => (S.facts && S.facts.couples ? `כל כך הרבה ערבי שישי אצל ${S.couple}.` : ''),
    title: 'זוגות', text: '',
    choices: S => [
      { e: '🫂', t: `"${S.couple.split(' ')[0]}, אני כאן בשבילך ❤️"`, eff: { close: { partner: 2 }, network: 2 }, text: 'קפה, טישו, ועצות שלא ביקשה.' },
      { e: '😬', t: 'לשאול את @partner אם יש משהו לדעת', eff: { close: { partner: -4 }, stress: 4 }, text: '"אתה רציני?"'.replace('אתה רציני', '{אתה רציני|את רצינית}') },
    ] },

  // ================= ריבים =================
  { id: 'fight_work', e: '😤', who: 'partner', tone: 'life', w: S => (S.plan.work >= 45 ? 3 : 0.4), cool: 3, if: { who: ['partner'], employed: true },
    msg: S => (S.kids ? 'שוב {חוזר|חוזרת} אחרי עשר? הילדים כבר לא זוכרים איך {אתה נראה|את נראית}.' : 'שוב {חוזר|חוזרת} אחרי עשר? אני כבר לא זוכר[partner:|ת] איך {אתה נראה|את נראית}.'),
    recall: S => (S.people.partner && S.people.partner.swallowed ? 'ומאז הבגידה ההיא, כל ערב לבד מרגיש אחרת.' : ''),
    title: '@partner', text: '',
    choices: [
      { e: '🗓️', t: '"את/ה צודק/ת. אשנה את היומן"'.replace('את/ה צודק/ת', '[partner:אתה צודק|את צודקת]'), eff: { close: { partner: 8 } }, do: S => { S.plan.work = Math.max(25, S.plan.work - 10); S.plan.love += 10; }, text: 'פחות עבודה, יותר ארוחות ערב. היומן השתנה.' },
      { e: '💸', t: '"מישהו צריך לשלם את החשבונות"', eff: { close: { partner: -10 }, stress: 6 }, text: 'ישנתם עם הגב אחד לשני.' },
    ] },
  { id: 'fight_inlaws', e: '😒', who: 'partner', tone: 'life', w: 1.5, once: true, if: { who: ['partner', 'mom'], married: true },
    msg: 'אמא שלך שוב העירה לי על האוכל. אני לא באה/בא לשישי.'.replace('באה/בא', '[partner:בא|באה]'),
    title: '@partner', text: '',
    choices: [
      { e: '🛡️', t: 'להגן על @partner מול אמא', eff: { close: { partner: 10, mom: -10 } }, text: 'שיחה קשה עם אמא. @partner לא [partner:שכח|שכחה] שעמדת לצידה.'.replace('לצידה', '[partner:לצידו|לצידה]') },
      { e: '🕊️', t: '"זו אמא. תתעלם/י"'.replace('תתעלם/י', '[partner:תתעלם|תתעלמי]'), eff: { close: { partner: -8, mom: 3 } }, text: '"תמיד אמא שלך קודם."' },
    ] },
  { id: 'fight_friend', e: '😠', who: 'friend', tone: 'life', w: 1.2, cool: 8, if: { who: ['friend'], age: [22, 60] },
    msg: 'סיפרו לי מה אמרת עליי מאחורי הגב. לא ציפיתי ממך.',
    title: '@friend', text: '',
    choices: [
      { e: '🙏', t: 'להתנצל, גם אם לא אמרתי', eff: { close: { friend: 6 } }, text: '"טוב. בירה ביום חמישי, ואתה משלם."'.replace('אתה', '{אתה|את}') },
      { e: '😤', t: '"מי סיפר לך את השטויות האלה?"', chance: 0.5, win: { eff: { close: { friend: 4 } }, text: 'התברר שזה היה בכלל מישהו אחר. צחקתם.' }, lose: { eff: { close: { friend: -18 } }, text: 'שבועות של שתיקה בקבוצה.' } },
    ] },
  { id: 'fight_dad', e: '😤', who: 'dad', tone: 'life', w: S => (!S.job ? 2 : 0.4), cool: 6, if: { who: ['dad'], age: [22, 40], test: S => !S.job || (S.job.lvl < 1 && S.job.sector !== 'army' && !S.study) },
    msg: 'מתי {תתחיל|תתחילי} לעבוד במשהו רציני? בגילך כבר הייתה לי משפחה.',
    title: 'אבא', text: '',
    choices: [
      { e: '🗣️', t: 'לענות בכנות', chance: 0.55, win: { eff: { close: { dad: 10 } }, text: 'הוא שתק. ואז: "אני פשוט דואג לך."' }, lose: { eff: { close: { dad: -10 } }, text: 'צעקות. אמא נכנסה באמצע.' } },
      { e: '🙄', t: 'לשים על שקט', eff: { close: { dad: -4 }, stress: 3 }, text: 'וי כחול. בלי תשובה.' },
    ] },
  { id: 'kid_dropout', e: '🎒', who: 'kid', tone: 'life', w: 2, cool: 3, if: { kidAge: [15, 17] },
    msg: 'אני עוזב/ת את הבית ספר. אני רוצה להיות יוטיובר/ית. זה רציני.'.replace('עוזב/ת', '[kid:עוזב|עוזבת]').replace('יוטיובר/ית', '[kid:יוטיובר|יוטיוברית]'),
    title: '@kid', text: '',
    choices: [
      { e: '🤝', t: 'עסקה: בגרות קודם, ערוץ אחר כך', eff: { close: { kid: 6 } }, text: '[kid:הוא|היא] [kid:הסכים|הסכימה]. בקושי.' },
      { e: '🎥', t: 'לתמוך בחלום', chance: 0.3, win: { eff: { close: { kid: 15 }, money: -5000 }, text: '100 אלף עוקבים תוך שנה. מי היה מאמין.', mem: 'הערוץ של @kid', me: '🎥' }, lose: { eff: { close: { kid: 4 }, happiness: -4 }, text: 'הערוץ נסגר. הבגרות תחכה.' } },
      { e: '🚫', t: 'לאסור', eff: { close: { kid: -15 } }, text: 'דלת נטרקה. שבוע של שתיקה.' },
    ] },

  // ================= חברים, נסיעות ותחביבים =================
  { id: 'unit_trip', e: '✈️', group: 'unit', who: 'friend', tone: 'life', img: 'm_airport', w: 2, cool: 4, if: { who: ['friend'], age: [22, 45] },
    init: S => ({ dest: pick(['אמסטרדם', 'ברלין', 'תאילנד', 'בודפשט', 'אתונה']) }),
    msg: (S, d) => `${S.people.friend.name}: חבר'ה! ${d.dest} באביב, 5 ימים, טיסות ב-₪1,200. מי בפנים? 🙋`,
    title: 'הצוות מהצבא', text: '',
    choices: (S, d) => [
      { e: '🙋', t: 'בפנים!', cost: 7000, eff: { money: -7000, close: { friend: 10 }, happiness: 9, stress: -8 }, do: S2 => { if (S2.people.buddy2) S2.people.buddy2.close = clamp(S2.people.buddy2.close + 10); if (S2.people.buddy3) S2.people.buddy3.close = clamp(S2.people.buddy3.close + 10); }, text: `${d.dest}. חמישה ימים שבהם היינו שוב בני 20.`, mem: `${d.dest} עם הצוות`, me: '✈️', img: 'm_airport' },
      { e: '💸', t: 'אין לי כסף כרגע', eff: { close: { friend: -3 } }, text: 'ראית את התמונות. כאב.' },
    ] },
  { id: 'unit_reunion', e: '🪖', group: 'unit', who: 'friend', tone: 'life', w: 1, cool: 6, if: { who: ['friend'], age: [26, 60], test: S => !!S.people.friend.fromArmy },
    msg: S => `${S.people.buddy2 ? S.people.buddy2.name : 'מישהו'}: ${Math.max(5, Math.round((S.age - (S.releaseAge || 21)) / 5) * 5)} שנים לשחרור! מנגל אצלי בשבת, חובה להגיע 🔥`,
    title: 'הצוות מהצבא', text: '',
    choices: [
      { e: '🔥', t: 'מגיע/ה!'.replace('מגיע/ה', '{מגיע|מגיעה}'), eff: { close: { friend: 6 }, happiness: 5, network: 3 }, text: 'אותן בדיחות, יותר קרחות.', mem: 'המנגל של הצוות', me: '🪖', img: 'm_north' },
      { e: '🙈', t: 'לא הפעם', eff: { close: { friend: -4 } }, text: '"נו באמת."' },
    ] },
  { id: 'family_group', e: '👨‍👩‍👧', group: 'family', who: 'mom', tone: 'life', w: 1.5, cool: 3, if: { who: ['mom'] },
    msg: S => (who(S, 'sib') ? 'אמא: מי מביא מה לחג? אני עושה את הדג, @sib את הסלטים, ו{אתה|את}...?' : 'אמא: מי מביא מה לחג? אני עושה את הדג, ו{אתה|את}...?'),
    title: 'המשפחה', text: '',
    choices: [
      { e: '🍰', t: 'אני על הקינוחים', eff: { close: { parents: 5, sib: 3 }, money: -300 }, text: 'העוגה של סבתא, בפעם הראשונה בלי לשרוף.' },
      { e: '🍷', t: 'אני מביא/ה את היין'.replace('מביא/ה', '{מביא|מביאה}'), eff: { close: { parents: 3 } }, text: 'בקבוק יקר מדי. אבא הרים גבה.' },
      { e: '🙊', t: '[להשתיק את הקבוצה]', eff: { close: { parents: -5, sib: -3 } }, text: 'פספסת 214 הודעות ותמונה של הכלב של הדודה.' },
    ] },
  { id: 'start_hobby', e: '🎯', tone: 'life', w: 3, once: true, if: { age: [22, 50], test: S => !S.hobby }, grid: true,
    title: 'מה ממלא אותך?', text: 'משהו שהוא רק שלך. לא עבודה, לא חובה.',
    choices: Object.entries(HOBBIES).map(([k, H]) => ({ e: H.e, t: H.n, stay: true, do: S => { S.hobby = k; return ''; } })) },
  { id: 'hobby_peak', e: '🌟', tone: 'life', w: 2, cool: 5, if: { test: S => !!S.hobby, age: [24, 66] },
    title: S => ((S.hobbyPeaks || {})[S.hobby] ? { guitar: 'עוד הופעה, הפעם מול 200', running: 'עוד מרתון', painting: 'תערוכה שנייה', surf: 'עוד סערה', cooking: 'עונה שנייה בטלוויזיה', gaming: 'עוד טורניר', photo: 'תערוכה בגלריה', volunteer: 'הוקרה מהמדינה' } : { guitar: 'הופעה ראשונה', running: 'מרתון תל אביב', painting: 'תערוכה קטנה', surf: 'הגל הגדול', cooking: 'תחרות בישול בטלוויזיה', gaming: 'טורניר', photo: 'תערוכת צילום', volunteer: 'אות מתנדב השנה' })[S.hobby],
    text: S => ({ guitar: 'בר שכונתי, שלושים איש, ואת/ה על הבמה.', running: '42 קילומטר. אף פעם לא רצת יותר מעשרים.', painting: 'גלריה קטנה בפלורנטין מציעה קיר.', surf: 'סערה בים. כולם יוצאים.', cooking: 'הפקה של תוכנית בישול מחפשת מתמודדים.', gaming: 'טורניר עם פרס של ₪20,000.', photo: 'הצילומים שלך יוצגו בבית קפה.', volunteer: 'העירייה רוצה לכבד את מה שעשית.' }[S.hobby].replace('את/ה', '{אתה|את}')),
    choices: [
      { e: '🔥', t: 'הכול על הכול', chance: 0.55, win: { eff: { happiness: 12, reputation: 4, network: 4 }, do: S => { S.followers += 800; (S.hobbyPeaks ||= {})[S.hobby] = ((S.hobbyPeaks || {})[S.hobby] || 0) + 1; }, text: 'עשית את זה. חיוך של שבוע.', mem: S => `${HOBBIES[S.hobby].e} הרגע הגדול של התחביב`, me: '🌟', img: 'm_bday' },
        lose: { eff: { happiness: -3 }, text: 'לא הלך כמו שתכננת. אבל עשית את זה.' } },
      { e: '🛋️', t: 'לא מוכן/ה'.replace('מוכן/ה', '{מוכן|מוכנה}'), text: 'בשנה הבאה.' },
    ] },
  { id: 'friend_startup', e: '🚀', who: 'friend', tone: 'career', w: 1, once: true, if: { who: ['friend'], age: [26, 50], money: [60000, 1e12] },
    msg: 'מגייס סיד. רוצה להיות משקיע/ה ראשון/ה? ₪50K, אחוז אחד. מבטיח שזה יטוס 🚀'.replace('משקיע/ה ראשון/ה', '{משקיע ראשון|משקיעה ראשונה}'),
    title: '@friend', text: '',
    choices: [
      { e: '💸', t: '"אני בפנים, שם ₪50K"', cost: 50000, eff: { money: -50000, close: { friend: 10 } }, do: S => { S.angel = S.age; (S.later ||= []).push('angel_result'); }, text: 'חוזה של עמוד אחד ולחיצת יד.' },
      { e: '🙅', t: '"אוהב אותך, אבל כסף וחברות לא מתערבבים"'.replace('אוהב', '{אוהב|אוהבת}'), eff: { close: { friend: -4 } }, text: '"מבין. לגמרי." (לא הבין.)' },
    ] },
  { id: 'angel_result', e: '🎲', tone: 'career', w: 8, once: true, if: { who: ['friend'], test: S => S.angel != null && S.age - S.angel >= 4 },
    title: 'החברה של @friend', text: S => `${S.age - S.angel} שנים אחרי ה-₪50K ששמת על השולחן.`,
    choices: [{ e: '📬', t: 'לפתוח את המייל', chance: 0.18, win: { eff: { money: 1500000, happiness: 15, tag: 'exit' }, text: 'אקזיט. האחוז שלך שווה ₪1.5 מיליון.', mem: 'ההשקעה ב@friend', me: '🦄', img: 's_exit' }, lose: { eff: { happiness: -3 }, text: 'החברה נסגרה. לפחות נשארתם חברים.' } }] },
  { id: 'flip', e: '🏗️', tone: 'career', img: 'r_center', w: 1, cool: 10, if: { age: [28, 60], money: [350000, 1e12] },
    title: 'דירה על הנייר', text: 'פרויקט חדש בשכונה שעוד לא קיימת. 20% עכשיו, השאר במסירה.',
    choices: [
      { e: '🎲', t: 'לקנות ולמכור במסירה', cost: 350000, chance: 0.6, win: { eff: { money: 280000 }, text: 'השכונה התפוצצה. מכרת ברווח של ₪280K.', mem: 'הדירה על הנייר', me: '🏗️' }, lose: { eff: { money: -120000, stress: 12 }, text: 'הקבלן פשט רגל. שנתיים של עורכי דין.' } },
      { e: '🙅', t: 'לא מהמר/ת'.replace('מהמר/ת', '{מהמר|מהמרת}'), text: 'הכסף נשאר בבנק.' },
    ] },

  // ================= אינסטגרם =================
  { id: 'insta_10k', forced: true, via: 'insta', e: '📸', tone: 'career', img: 'w_arts', title: '10K עוקבים!', text: 'מותג קפה רוצה פוסט ממומן. ₪3,000.',
    choices: [
      { e: '🤝', t: 'לחתום על שיתוף פעולה', eff: { money: 3000 }, do: S => { S.sideIncome += 1500; S.tags.push('creator'); }, text: 'הכנסה מהצד, ותוכן כל שבוע.', mem: '10K עוקבים', me: '📸' },
      { e: '🙅', t: 'לא מוכר/ת את עצמי'.replace('מוכר/ת', '{מוכר|מוכרת}'), eff: { reputation: 2 }, text: 'אותנטיות לפני הכול.' },
    ] },
  { id: 'insta_100k', forced: true, via: 'insta', e: '🚀', tone: 'career', img: 'w_arts', title: '100K עוקבים', text: 'סוכנות תוכן מציעה ניהול מלא. הכנסה שמתחרה במשכורת.',
    choices: [
      { e: '🎥', t: 'להפוך את זה לעבודה', do: (S, api) => { api.leaveJob(S, 'מעבר ליצירת תוכן'); api.setJob(S, { d: 'media', spec: S.gender === 'f' ? 'יוצרת תוכן' : 'יוצר תוכן', role: 'own', lvl: 3, sector: 'small', bonus: 1.3, like: 15, company: '@' + S.name }); return 'מהיום זו העבודה שלך.'; }, mem: 'היום שהפכתי ליוצר/ת'.replace('ליוצר/ת', '{ליוצר|ליוצרת}'), me: '🎥', img: 'w_arts' },
      { e: '💼', t: 'להשאיר כתחביב', do: S => { S.sideIncome += 4000; return 'עוד הכנסה, בלי לוותר על הקריירה.'; } },
    ] },
  { id: 'insta_1m', forced: true, via: 'insta', e: '⭐', tone: 'career', img: 's_top', title: 'מיליון עוקבים', text: 'מזהים אותך ברחוב. תוכנית בוקר רוצה ראיון.',
    choices: [{ e: '🌟', t: 'לקחת את הבמה', eff: { reputation: 25, happiness: 10, stress: 10 }, do: S => { S.sideIncome += 15000; }, text: '{מפורסם|מפורסמת}. עם כל מה שבא עם זה.', mem: 'מיליון עוקבים', me: '⭐', img: 's_top' }] },

  // ================= נפש =================
  { id: 'depression', forced: true, e: '🌧️', tone: 'crisis', title: 'הכול אפור',
    text: 'כבר חודשים קשה לקום מהמיטה. אם המחשבות נעשות כבדות מדי: ער"ן זמינים 24/7 בטלפון 1201, ואפשר גם לפנות לרופא המשפחה.',
    choices: S => [
      { e: '🛋️', t: 'להתחיל טיפול', cost: 9000, eff: { money: -9000, happiness: 14, stress: -12 }, text: 'פגישה בשבוע. לאט לאט, מילים חוזרות.', mem: 'היום שביקשתי עזרה', me: '🌤️' },
      { e: '📞', t: `לספר ל${S.people.partner ? S.people.partner.name : S.people.friend ? S.people.friend.name : 'אמא'}`, eff: { happiness: 10, stress: -6, close: { partner: 8, friend: 8, mom: 6 } }, text: 'לא {היית לבד|היית לבד}. אף פעם לא {היית|היית}.' },
      { e: '💊', t: 'פסיכיאטר ותרופות', cost: 3000, eff: { money: -3000, happiness: 12, health: 2 }, text: 'אחרי חודש, הערפל התחיל להתפזר.' },
      { e: '🌑', t: 'להמשיך לבד', eff: { happiness: -4, stress: 6 }, do: S => { (S.later ||= []).push('depression_check'); }, text: 'ער"ן: 1201. זה בסדר לבקש עזרה.' },
    ] },
  { id: 'depression_check', forced: true, e: '🤍', tone: 'life', who: S => (S.people.friend ? 'friend' : 'mom'), title: 'מישהו שם לב', if: { test: S => S.happiness < 55 },
    msg: 'לא שמעתי ממך חודש. אני בדרך עם קפה, ולא מקבל/ת "לא".'.replace('מקבל/ת', '{מקבל|מקבלת}'), text: '',
    choices: [
      { e: '🚪', t: '"טוב. הדלת פתוחה"', eff: { happiness: 12, stress: -8, close: { friend: 12, mom: 8 } }, text: 'דיברתם שלוש שעות. בסוף קבעתם תור לטיפול.', mem: 'היום שמישהו דפק בדלת', me: '🤍' },
    ] },
  { id: 'realization', e: '🌈', tone: 'life', w: 6, once: true, if: { age: [21, 26], test: S => S.orient !== 'straight' },
    title: 'משהו שלא סיפרת', text: S => (S.orient === 'gay' ? `כבר מהצבא {אתה יודע|את יודעת}: {אתה נמשך|את נמשכת} ל${S.gender === 'f' ? 'נשים' : 'גברים'}.` : '{אתה נמשך|את נמשכת} גם לגברים וגם לנשים. זה מבלבל, וזה בסדר.'),
    choices: [
      { e: '🌈', t: 'לקבל את זה', eff: { happiness: 8, stress: -8 }, text: 'נשימה עמוקה. זה {אתה|את}.', mem: 'היום שקיבלתי את עצמי', me: '🌈' },
      { e: '🤜', t: 'לספר ל@friend', chance: 0.8, win: { eff: { close: { friend: 12 }, happiness: 10 }, text: '"ידעתי מזמן. מה, זה משנה משהו? בירה."', mem: 'סיפרתי ל@friend', me: '🌈' }, lose: { eff: { close: { friend: -15 }, happiness: -6 }, text: '[friend:הוא|היא] לא [friend:ידע|ידעה] מה להגיד. משהו השתנה.' } },
      { e: '🔒', t: 'להשאיר את זה בפנים', eff: { stress: 10, happiness: -6 }, text: 'עוד שנה של להעמיד פנים.' },
    ] },
];

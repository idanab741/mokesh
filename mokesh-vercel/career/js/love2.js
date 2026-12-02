// זוגיות בגדול: הצעה שמקבלים, בריחה מהחופה, חברים מהבית ויציאה מהארון.
import { clamp, pick, rnd, who } from './engine.js';
import { breakUp, wed } from './life.js';

const P = S => S.people.partner || {};
const A = S => (S.arc ||= {});

export const LOVE2 = [
  // ===== @partner מציע/ה =====
  { id: 'proposed_to', fork: true, max: 4, e: '💍', tone: 'life', who: 'partner', w: 0, if: { who: ['partner'], married: false, test: S => !P(S).engaged },
    title: '@partner על ברך אחת',
    text: S => `${pick(['ארוחת ערב רגילה ביום שלישי', 'הליכה בחוף בשקיעה', 'ערב שישי, אחרי שכל המשפחה הלכה'])}. פתאום @partner [partner:קם|קמה], [partner:כורע|כורעת] על ברך אחת ו[partner:מוציא|מוציאה] קופסה קטנה מהכיס. הידיים [partner:שלו|שלה] רועדות: "${S.age - (P(S).since ?? S.age)} שנים. אני לא רוצה עוד יום בלי לדעת שזה לתמיד. {תתחתן|תתחתני} איתי?"`,
    choices: [
      { e: '😭', t: '"כן! ברור שכן!"', eff: { close: { partner: 14 }, happiness: 12, queue: 'wedding', pset: { engaged: true } }, text: 'צעקת "כן" כל כך חזק שהשכנים מחאו כפיים מהמרפסת. הטבעת קצת גדולה. לא משנה.', mem: 'היום ש@partner [partner:הציע|הציעה]', me: '💍', img: 'm_wedding' },
      { e: '🤔', t: '"אני צריך{|ה} לחשוב"', eff: { close: { partner: -12 }, stress: 8 }, text: '@partner [partner:החזיר|החזירה] את הקופסה לכיס לאט. הערב נגמר מוקדם. בלילה שמעת [partner:אותו|אותה] מדבר[partner:|ת] בטלפון במרפסת.' },
      { e: '💔', t: '"לא. אני לא רוצה להתחתן"', chance: S => clamp(P(S).close / 140, 0.15, 0.55), hint: 'זה יכול לגמור את הקשר.',
        win: { eff: { close: { partner: -20 }, stress: 10 }, do: S => { P(S).noWedding = true; }, text: '"אז אנחנו לא מתחתנים. אבל אנחנו נשארים." זוג בלי חופה. גם זה סוג של בחירה.' },
        lose: { do: S => breakUp(S), eff: { happiness: -10, stress: 12 }, text: '"אז מה אנחנו עושים פה בכלל?" למחרת [partner:הוא|היא] [partner:ארז|ארזה] תיק. החיים שתכננתם נגמרו בערב אחד.', mem: 'הערב שאמרתי לא', me: '💔' } },
    ] },

  // ===== חברים מהבית =====
  { id: 'hm_back', m: true, once: true, e: '🏘️', tone: 'life', who: 'homie', w: 3, if: { who: ['homie'], age: [22, 30] },
    title: '@homie מהשכונה',
    text: '@homie, [homie:החבר|החברה] מהשכונה שהכרת מגיל 6, [homie:כותב|כותבת]: "אחרי הצבא כל אחד הלך לדרך שלו. אני בעיר שבוע. פלאפל אצל ציון, כמו פעם?"',
    choices: [
      { e: '🥙', t: 'פלאפל אצל ציון, עכשיו', eff: { close: { homie: 14 }, happiness: 5 }, text: 'ציון זיהה אתכם מרחוק: "הזוג מכיתה ג׳!" ישבתם על המדרכה ונזכרתם במורה למתמטיקה. כאבה הבטן מצחוק.', mem: 'הפלאפל אצל ציון עם @homie', me: '🥙' },
      { e: '📱', t: '"השבוע מטורף, נדבר"', eff: { close: { homie: -6 } }, text: '"בטח, בטח." [homie:הוא|היא] לא [homie:כתב|כתבה] שוב חצי שנה.' },
    ] },
  { id: 'hm_secret', m: true, once: true, e: '🤫', tone: 'life', who: 'homie', w: 2, if: { who: ['homie'], age: [26, 45], test: S => S.people.homie.close >= 55 },
    title: '@homie מספר[homie:|ת] סוד',
    text: 'שתיים בלילה, אחרי החתונה של בן דוד, על המדרגות בחוץ. @homie: "יש משהו שאני לא מספר[homie:|ת] לאף אחד. אני חושב[homie:|ת] לעזוב את [homie:אשתי|בעלי]. בכלל לא ידעת שזה רע, נכון?"',
    choices: [
      { e: '🫂', t: 'להקשיב עד הבוקר', eff: { close: { homie: 14 } }, text: 'הזריחה תפסה אתכם עדיין על המדרגות. "רק לך יכולתי להגיד את זה."' },
      { e: '😅', t: 'להפוך את זה לבדיחה', eff: { close: { homie: -8 } }, text: '[homie:הוא צחק|היא צחקה] איתך. ובפעם הבאה [homie:סיפר|סיפרה] את זה למישהו אחר.' },
    ] },
  { id: 'hm_trip', m: true, e: '🚐', tone: 'life', who: 'homie', w: 2, cool: 4, max: 2, if: { who: ['homie'], age: [24, 55] },
    title: 'החבר\'ה מהשכונה',
    text: '@homie [homie:מארגן|מארגנת] את כל החבר\'ה מהשכונה: אוטו שכור, ארבעה אנשים, וסופ"ש במדבר. "כמו בטיול השנתי, רק עם כסף."',
    choices: [
      { e: '🏜️', t: 'יאללה, נוסעים', eff: { money: -900, close: { homie: 10 }, happiness: 7, stress: -6 }, text: 'מדורה במכתש, שירים של שלמה ארצי בזיופים, וסיפורים שאי אפשר לספר בבית. רצו לעשות את זה כל שנה.', mem: 'סופ"ש במדבר עם החבר\'ה מהשכונה', me: '🏜️' },
      { e: '🏠', t: 'הפעם בלעדיי', eff: { close: { homie: -5 } }, text: 'בתמונות כולם נראים מאושרים. ומישהו שם צחק בדיוק על הבדיחה שלך.' },
    ] },
];

// הורה שלא קיבל: שנה-שלוש אחרי, הזדמנות לפיוס (או לא)
LOVE2.push({ id: 'reconcile', fork: true, max: 2, e: '🕊️', tone: 'life', who: S => (S.people.mom && S.people.mom.rejects != null && !S.people.mom.reconciled ? 'mom' : 'dad'), w: 40,
  if: { test: S => ['mom', 'dad'].some(r => { const p = S.people[r]; return p && p.alive !== false && p.rejects != null && !p.reconciled && S.age - p.rejects >= 1; }) },
  title: S => (S.people.mom && S.people.mom.rejects != null && !S.people.mom.reconciled ? 'אמא בדלת' : 'אבא בדלת'),
  text: S => { const r = S.people.mom && S.people.mom.rejects != null && !S.people.mom.reconciled ? 'mom' : 'dad'; const y = S.age - S.people[r].rejects; return `${y === 1 ? 'שנה' : y + ' שנים'} של שתיקה, של חגים בלי, של "תמסרו ד"ש". ועכשיו ${r === 'mom' ? 'אמא' : 'אבא'} עומד${r === 'mom' ? 'ת' : ''} בפתח, עם ${r === 'mom' ? 'סיר מרק' : 'שקית בורקסים'}, ולא יודע${r === 'mom' ? 'ת' : ''} מה להגיד.${S.people.partner ? ' @partner [partner:מסתכל|מסתכלת] עליך מהמטבח.' : ''}`; },
  choices: S => { const r = S.people.mom && S.people.mom.rejects != null && !S.people.mom.reconciled ? 'mom' : 'dad', p = S.people[r];
    return [
      { e: '🫂', t: 'לחבק', eff: { happiness: 10, stress: -8 }, do: S2 => { p.reconciled = true; p.close = clamp(p.close + 30); }, text: `${r === 'mom' ? 'היא בכתה' : 'הוא בכה'} על הכתף שלך במסדרון. "סליחה. לקח לי זמן להבין שזה לא עליי." ${S.people.partner ? 'בשישי הבא ' + (r === 'mom' ? 'היא שמה' : 'הוא שם') + ' צלחת גם ל' + S.people.partner.name + '.' : ''}`, mem: 'היום ש' + (r === 'mom' ? 'אמא חזרה' : 'אבא חזר'), me: '🕊️' },
      { e: '🚪', t: '"עוד לא. אני צריך{|ה} זמן"', eff: { stress: 6 }, do: S2 => { p.rejects = S2.age; }, text: 'סגרת את הדלת בעדינות. הסיר נשאר על השטיח.' },
    ]; } });

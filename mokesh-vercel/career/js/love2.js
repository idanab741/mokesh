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
      { e: '🤔', t: '"אני {צריך|צריכה} לחשוב"', eff: { close: { partner: -12 }, stress: 8 }, text: '@partner [partner:החזיר|החזירה] את הקופסה לכיס לאט. הערב נגמר מוקדם. בלילה שמעת [partner:אותו|אותה] מדבר[partner:|ת] בטלפון במרפסת.' },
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
      { e: '🚪', t: '"עוד לא. אני {צריך|צריכה} זמן"', eff: { stress: 6 }, do: S2 => { p.rejects = S2.age; }, text: 'סגרת את הדלת בעדינות. הסיר נשאר על השטיח.' },
    ]; } });

// ===== הרומן: פגישות, תשוקה, ופחד להיתפס =====
import { endAffair } from './social.js';
LOVE2.push({ id: 'af_meet', fork: true, max: 3, cool: 1, e: '🏨', tone: 'crisis', w: 40, who: S => (S.affair ? S.affair.key : 'partner'),
  if: { test: S => !!S.affair && !!S.people.partner && !!S.people[S.affair.key] && S.age > S.affair.age },
  title: 'שעתיים באמצע יום שלישי',
  text: S => { const n = S.affair.name, pn = S.people.partner.name; return pick([
    `מלון קטן בהרצליה, חדר 214. ${n} כבר שם, עם שני כוסות קפה שאף אחד לא שותה. הוילון חצי פתוח, הטלפון על שקט, וב-14:30 צריך לחזור לישיבה. בדרך החוצה מצאת שערה על המעיל, וניקית אותה בחניון לפני ש${pn} התקשר${S.people.partner.g === 'f' ? 'ה' : ''}.`,
    `${n} שולח{|ת} מיקום: דירה של חבר שבחו"ל. שעה וחצי של שקט, ידיים, וצחוק חנוק כשהשכנים דפקו בקיר. אחר כך, מול המראה במעלית, תרגלת את הפנים של "יום רגיל בעבודה".`.replace('שולח{|ת}', S.people[S.affair.key].g === 'f' ? 'שולחת' : 'שולח'),
    `סופ"ש "כנס מקצועי" באילת. ${n} בחדר הסמוך, דלת מקשרת. שני לילות של חופש מטורף, ובבוקר השלישי ${pn} שלח${S.people.partner.g === 'f' ? 'ה' : ''} תמונה של הילדים ליד הכנרת עם "מתגעגעים ❤️". נשמת עמוק לפני שענית.`]); },
  choices: S => [
    { e: '🔥', t: 'להמשיך. זה מרגיש חי', eff: { happiness: 6, stress: 8, close: { partner: -6 } }, do: S2 => { S2.affair.trace = (S2.affair.trace || 0) + 2; S2.affair.lies = (S2.affair.lies || 0) + 1; }, text: 'עוד שבוע, עוד תירוץ, עוד הודעה שצריך למחוק. החיים הכפולים מתחילים להיות שגרה. וזה הכי מסוכן.' },
    { e: '🛑', t: 'לסיים את זה, היום', eff: { stress: -6, happiness: -4 }, do: S2 => endAffair(S2), text: `"זה חייב להיגמר." ${S.affair.name} לא בכה{|תה}, רק הנהן. בדרך הביתה קנית פרחים, ולא ידעת אם זה בשביל ${S.people.partner.name} או בשבילך.`.replace('בכה{|תה}', S.people[S.affair.key] && S.people[S.affair.key].g === 'f' ? 'בכתה' : 'בכה') },
    { e: '💬', t: `לספר ל${S.people.partner.name} הכול, לבד`, chance: S2 => clamp(S2.people.partner.close / 130, 0.15, 0.6), hint: 'להודות לפני שתיתפס{|י}. אולי זה ההבדל.'.replace('שתיתפס{|י}', S.gender === 'f' ? 'שתיתפסי' : 'שתיתפס'),
      win: { eff: { close: { partner: -15 }, stress: 12 }, do: S2 => { endAffair(S2); S2.tags.push('forgiven'); }, text: 'הלילה הארוך בחיים שלכם. צעקות, שתיקה, ואז בכי משותף על הספה בארבע בבוקר. "אני לא יודע{|ת} אם אסלח. אבל אני רוצה לנסות." מחר מתקשרים לטיפול זוגי.'.replace('יודע{|ת}', S.people.partner.g === 'f' ? 'יודעת' : 'יודע'), mem: 'הלילה שסיפרתי הכול', me: '💔' },
      lose: { do: S2 => { endAffair(S2); breakUp(S2); }, eff: { stress: 18, happiness: -12 }, text: 'הבית התרוקן תוך שבוע. החברים התחלקו. ההודאה לא הצילה כלום, רק שמה את הסוף בידיים שלך.', mem: 'הבגידה שפירקה הכול', me: '💔' } },
  ] });

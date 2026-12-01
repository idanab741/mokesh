// סיפורים אישיים שנמשכים שנים: כל פרק תלוי במה שקרה ובמה שבחרת קודם.
// כל שלב נפתח רק אחרי שהשלב הקודם קרה, ואחרי מספר שנים. thread = באיזה חוט של החיים הוא מופיע.
import { who, clamp, pick, kshekel, newPerson, NAMES, chose, fact, ri, rnd } from './engine.js';
import { makePartner, breakUp } from './life.js';
import { REGIONS } from './events.js';

const after = (S, id, a, b = 99) => S.seen[id] != null && S.age - S.seen[id] >= a && S.age - S.seen[id] <= b;
const A = S => (S.arc ||= {});
// לכל חיים: אילו סיפורים יקרו בהם (מוגרל פעם אחת)
const rolled = (S, id, p) => { const R = (S.arcRoll ||= {}); if (R[id] == null) R[id] = rnd() < p; return R[id]; };
const ARC_W = 30; // שלב בסיפור שהגיע זמנו קודם לכל דבר אחר באותו חוט

export const ARCS = [
  // ================= החבר מהבית: חתונה, משבר, עזיבה, חזרה =================
  { id: 'fr_wed_news', thread: 'self', once: true, w: ARC_W, e: '💍', tone: 'life', who: 'friend', img: 'm_wedding',
    if: { who: ['friend'], age: [23, 31], test: S => S.people.friend.close >= 45 && rolled(S, 'fr', 0.75) },
    title: '@friend [friend:מתחתן|מתחתנת]',
    text: '@friend מתקשר[friend:|ת] באמצע הלילה, צועק[friend:|ת] מרוב שמחה: "אני [friend:מתחתן|מתחתנת]! ואני רוצה {אותך|אותך} לידי מתחת לחופה."',
    recall: S => (S.people.friend.fromArmy ? 'מאז השמירות בבסיס, אתם שם אחד בשביל השני.' : ''),
    choices: [
      { e: '🎤', t: 'ברור! ואני {כותב|כותבת} נאום', hint: 'הנאום בחתונה יהיה רגע גדול, לטוב או לרע.', eff: { close: { friend: 10 }, happiness: 5 }, do: S => { A(S).speech = 1; }, text: '"ידעתי שאפשר לסמוך {עליך|עלייך}." כבר התחלת לרשום רעיונות בטלפון.' },
      { e: '🤨', t: '"רגע... אתם ביחד רק שנה"', hint: 'כנות יכולה לחזק את החברות, או לפגוע בה.', chance: 0.5,
        win: { eff: { close: { friend: 4 } }, text: '[friend:הוא צחק|היא צחקה]: "אני יודע[friend:|ת]. ובכל זאת, כן." ועדיין רוצה {אותך|אותך} שם.' },
        lose: { eff: { close: { friend: -14 }, happiness: -4 }, do: S => { A(S).doubted = 1; }, text: 'שקט ארוך בטלפון. "חשבתי שתשמח[|י] בשבילי." [friend:הוא ניתק|היא ניתקה].'.replace('תשמח[|י]', '{תשמח|תשמחי}') } },
    ] },
  { id: 'fr_wedding', thread: 'self', once: true, w: ARC_W, e: '🥂', tone: 'life', who: 'friend', img: 'm_wedding',
    if: { who: ['friend'], test: S => after(S, 'fr_wed_news', 1, 6) },
    title: 'החתונה של @friend',
    text: S => (A(S).doubted ? 'הזמנה הגיעה בדואר, בלי טלפון לפני. {אתה יושב|את יושבת} בשולחן 14, רחוק מהחופה.' : '400 איש, אולם בשרון, ו@friend [friend:מחפש|מחפשת] אותך בעיניים כל הערב.'),
    recall: S => (A(S).speech ? `לפני ${S.age - S.seen.fr_wed_news === 1 ? 'שנה' : 'שנתיים'} {הבטחת|הבטחת} נאום. הדף בכיס.` : ''),
    choices: S => [
      { e: '🎤', t: 'לעלות לנאום', if: () => !!A(S).speech, hint: 'בדיחות מהעבר מול 400 איש.', chance: 0.65,
        win: { eff: { close: { friend: 10 }, happiness: 6, network: 4 }, text: 'כל האולם צחק, ואז בכה. @friend [friend:חיבק|חיבקה] אותך על הבמה.', mem: 'הנאום בחתונה של @friend', me: '🎤' },
        lose: { eff: { close: { friend: 2 }, happiness: -4 }, text: 'הבדיחה על האקסית נפלה רע מאוד. אחר כך כולם אמרו שזה היה "אמיץ".' } },
      { e: '💃', t: 'לרקוד עד שמכבים את האורות', eff: { close: { friend: 6 }, happiness: 6, health: -1 }, text: 'הנעליים נשארו באולם. החברות התחזקה.' },
      { e: '💬', t: 'להתקרב למישהו מהשולחן של המשפחה', if: () => !S.partner, hint: 'אולי מכאן יתחיל משהו.', eff: { happiness: 4 }, do: S2 => { (S2.later ||= []).push('meet_wedding'); }, text: 'החלפתם מספרים ליד הבר. "נדבר?"' },
      { e: '🙏', t: 'לבקש סליחה על מה שאמרת', if: () => !!A(S).doubted, chance: 0.6, win: { eff: { close: { friend: 14 } }, text: '"שכחתי מזה מזמן. תרקוד[|י] איתי."'.replace('תרקוד[|י]', '{תרקוד|תרקדי}') }, lose: { eff: { close: { friend: 3 } }, text: '"בסדר. תודה שבאת." מנומס. קר.' } },
    ] },
  { id: 'fr_crisis', thread: 'self', once: true, w: ARC_W, e: '🌙', tone: 'crisis', who: 'friend',
    if: { who: ['friend'], test: S => after(S, 'fr_wedding', 2, 10) },
    title: 'שתיים בלילה, דפיקה בדלת',
    text: '@friend עומד[friend:|ת] בפתח עם תיק. "הנישואים נגמרו. אפשר לישון אצלך?"',
    recall: S => (chose(S, 'fr_wedding', /לנאום/) ? 'לפני כמה שנים עמדת מול 400 איש ונאמת על האהבה שלהם.' : ''),
    choices: [
      { e: '🛋️', t: 'להכניס, להכין תה ולהקשיב כל הלילה', hint: 'לילה ארוך. חבר[friend:|ה] לכל החיים.', eff: { close: { friend: 14 }, stress: 5, health: -2 }, do: S => { A(S).sheltered = 1; }, text: 'דיברתם עד שהשמיים האירו. בבוקר [friend:הוא ישן|היא ישנה] על הספה שלך, ו{השארת|השארת} פתק: "כמה שצריך".', mem: 'הלילה שבו @friend הגיע[friend:|ה] עם התיק', me: '🌙' },
      { e: '🚗', t: 'לחטוף אותו לסופ"ש בצפון'.replace('אותו', '[friend:אותו|אותה]'), hint: 'כסף ויום חופש, וזמן לחשוב רחוק מהבית.', cost: 2500, eff: { money: -2500, close: { friend: 16 }, happiness: 3 }, do: S => { A(S).sheltered = 1; }, text: 'צימר, מדורה, ושתיקות ארוכות. ביום ראשון @friend אמר[friend:|ה]: "אני אהיה בסדר."' },
      { e: '🏠', t: '"תחזור הביתה ותדברו"'.replace('תחזור', '[friend:תחזור|תחזרי]'), hint: 'אולי זה נכון. אולי [friend:הוא|היא] יזכור את זה.', eff: { close: { friend: -12 } }, text: 'הדלת נסגרה. ראית אותו מהחלון מחכה למונית.'.replace('אותו', '[friend:אותו|אותה]') },
    ] },
  { id: 'fr_abroad', thread: 'self', once: true, w: ARC_W, e: '✈️', tone: 'life', who: 'friend', img: 'm_airport',
    if: { who: ['friend'], test: S => after(S, 'fr_crisis', 1, 8) },
    title: '@friend עוזב[friend:|ת]',
    text: '"קיבלתי עבודה בברלין. אני צריך[friend:|ה] להתחיל מאפס, רחוק מכל זה."',
    recall: S => (A(S).sheltered ? 'מאז הלילה ההוא על הספה שלך, אתם קרובים מתמיד.' : ''),
    choices: [
      { e: '🎉', t: 'לארגן מסיבת פרידה', hint: 'פרידה טובה שומרת על חברות גם ממרחק.', cost: 1500, eff: { money: -1500, close: { friend: 8 }, happiness: 2 }, do: S => { S.people.friend.loc = 'abroad:ברלין'; A(S).goodbye = 1; }, text: 'כל החבר\'ה מהשנים. מצגת, בכי, ו@friend [friend:אומר|אומרת]: "אני חוזר[friend:|ת] לבקר כל פסח."', mem: 'הפרידה מ@friend לפני ברלין', me: '✈️' },
      { e: '📱', t: '"שיחת וידאו כל יום חמישי. מבטיח[|ה]."'.replace('מבטיח[|ה]', '{מבטיח|מבטיחה}'), hint: 'הבטחה קלה לתת, קשה לקיים.', eff: { close: { friend: 4 } }, do: S => { S.people.friend.loc = 'abroad:ברלין'; A(S).calls = 1; }, text: 'החמישי הראשון היה שעתיים. השני עשר דקות.' },
      { e: '😠', t: '"אתה בורח"'.replace('אתה', '[friend:אתה|את]'), hint: 'כנות בזמן הלא נכון.', eff: { close: { friend: -15 } }, do: S => { S.people.friend.loc = 'abroad:ברלין'; }, text: '[friend:הוא טס|היא טסה] בלי להיפרד.' },
    ] },
  { id: 'fr_back', thread: 'self', once: true, w: ARC_W, e: '🏡', tone: 'life', who: 'friend',
    if: { who: ['friend'], test: S => after(S, 'fr_abroad', 3, 15) },
    title: '@friend חזר[friend:|ה]',
    text: S => (S.people.friend.close >= 55 ? '"נחתתי. אני בא[friend:|ה] ישר אליך מהשדה." כאילו לא עבר יום.' : 'שמעת מאחרים ש@friend חזר[friend:|ה] לארץ לפני חודש. [friend:הוא|היא] לא סיפר[friend:|ה] לך.'),
    recall: S => (A(S).goodbye ? 'מסיבת הפרידה, המצגת, ההבטחה לבקר כל פסח.' : A(S).calls ? 'השיחות של יום חמישי נגמרו אחרי חודשיים.' : ''),
    choices: S => S.people.friend.close >= 55 ? [
      { e: '🍺', t: 'בירה של חמישי, כמו פעם', eff: { close: { friend: 10 }, happiness: 6 }, do: S2 => { S2.people.friend.loc = S2.region; }, text: 'אותו בר, אותו שולחן. @friend מספר[friend:|ת] על ברלין, ו{אתה|את} מבין[|ה] כמה זה היה חסר.'.replace('מבין[|ה]', '{מבין|מבינה}'), mem: 'החזרה של @friend', me: '🍺' },
      { e: '🏠', t: 'להציע לו לגור אצלך עד שיתארגן'.replace('לו', '[friend:לו|לה]'), if: () => !S.partner, eff: { close: { friend: 14 }, stress: 3 }, do: S2 => { S2.people.friend.loc = S2.region; }, text: 'שלושה חודשים של שותפות. כמו בגיל 21.' },
    ] : [
      { e: '📱', t: 'לכתוב ראשון', hint: 'אולי עוד אפשר לתקן.', chance: 0.55, win: { eff: { close: { friend: 18 } }, do: S2 => { S2.people.friend.loc = S2.region; }, text: '"חיכיתי שתכתוב[|י]. התביישתי."'.replace('תכתוב[|י]', '{תכתוב|תכתבי}') }, lose: { eff: { close: { friend: -5 } }, text: 'שני וי כחולים. בלי תשובה.' } },
      { e: '🫥', t: 'לתת לזה להיגמר', eff: { close: { friend: -10 }, happiness: -3 }, text: 'יש חברויות שנגמרות בלי ריב. פשוט נגמרות.' },
    ] },

  // ================= האהבה מהתיכון =================
  { id: 'fl_hello', thread: 'love', once: true, w: ARC_W * 0.6, e: '📸', tone: 'life', img: 'm_date',
    if: { age: [24, 34], test: S => rolled(S, 'fl', 0.6) },
    init: S => { const gg = S.attract === 'b' ? pick(['m', 'f']) : (S.attract || (S.gender === 'm' ? 'f' : 'm')); return { p: newPerson(S, 'first', gg, { close: 40, age: S.age }) }; },
    title: 'בקשת חברות',
    text: (S, d) => `באינסטגרם: ${d.p.name}. האהבה הראשונה שלך, מכיתה י'. הנשיקה בטיול השנתי, והפרידה בטלפון בקיץ שלפני הצבא.`,
    choices: [
      { e: '💬', t: 'לאשר ולכתוב "מה נשמע?"', hint: 'סקרנות. ואולי יותר.', eff: { happiness: 3 }, do: (S, api, d) => { A(S).fl = 1; S.people.first = d.p; }, text: 'תוך דקה: "וואו. חשבתי עלייך בדיוק השבוע."'.replace('עלייך', '{עליך|עלייך}') },
      { e: '🙈', t: 'לאשר, ולא לכתוב כלום', eff: {}, text: 'רק עוקבים. לפעמים {אתה מסתכל|את מסתכלת} בסטוריז.' },
    ] },
  { id: 'fl_coffee', thread: 'love', once: true, w: ARC_W, e: '☕', tone: 'life', who: 'first',
    if: { who: ['first'], test: S => A(S).fl && after(S, 'fl_hello', 1, 6) },
    title: 'קפה עם האהבה מהתיכון',
    text: S => `בית קפה ליד התיכון. [first:הוא לא השתנה|היא לא השתנתה] בכלל, ו{אתה|את} כן.${S.partner ? ` בבית מחכה @partner, שלא [partner:יודע|יודעת] איפה {אתה|את}.` : ''}`,
    choices: S => S.partner ? [
      { e: '🫣', t: 'לא לספר ל@partner', hint: 'סוד קטן. בינתיים.', eff: { stress: 6, close: { first: 12 } }, do: S2 => { A(S2).secret = 1; }, text: 'שלוש שעות עפו. בדרך הביתה מחקת את ההודעות.' },
      { e: '🗣️', t: 'לספר ל@partner באותו ערב', hint: 'שקיפות. אבל איך [partner:הוא יגיב|היא תגיב]?', chance: 0.7, win: { eff: { close: { partner: 6 } }, text: '"תודה שסיפרת." [partner:הוא|היא] נגע[partner:|ה] לך ביד. זה היה מספיק.' }, lose: { eff: { close: { partner: -8 }, stress: 5 }, text: '"למה בכלל נפגשתם?" ויכוח עד חצות.' } },
    ] : [
      { e: '💘', t: 'להציע להמשיך לארוחת ערב', hint: 'הזדמנות שנייה, עשר שנים אחרי.', chance: 0.55,
        win: { do: S2 => { const f = S2.people.first; makePartner(S2, { g: f.g, name: f.name, img: f.img, met: 'האהבה מהתיכון' }); S2.people.first = null; }, eff: { happiness: 12 }, text: 'הלכתם עד הים ברגל. כמו פעם, רק בלי עוצר בעשר.', mem: 'האהבה מהתיכון חזרה', me: '💘' },
        lose: { eff: { happiness: -3, close: { first: -10 } }, text: '"היה כיף לראות {אותך|אותך}." נשיקה על הלחי. סגירת מעגל.' } },
      { e: '🙂', t: 'להשאיר את זה כזיכרון יפה', eff: { happiness: 2 }, text: 'סגירת מעגל. החיוך נשאר כל הדרך הביתה.' },
    ] },
  { id: 'fl_late', thread: 'love', once: true, w: ARC_W, e: '📱', tone: 'crisis', who: 'first',
    if: { who: ['first', 'partner'], test: S => A(S).secret && after(S, 'fl_coffee', 1, 5) },
    title: 'הודעה בחצות',
    text: '@first: "אני לא מפסיק[first:|ה] לחשוב על הקפה ההוא. אפשר לראות {אותך|אותך} שוב?" @partner ישן[partner:|ה] לידך.',
    recall: 'הקפה שלא סיפרת עליו ל@partner.',
    choices: [
      { e: '🛑', t: '"אני בזוגיות. אנחנו צריכים להפסיק"', hint: 'לסגור את הדלת לפני שזה מתחיל.', eff: { stress: -3, close: { partner: 4, first: -20 } }, do: S => { S.people.first = null; }, text: 'שלחת, חסמת, ונשמת. @partner התהפך[partner:|ה] בשינה והחזיק[partner:|ה] לך את היד.' },
      { e: '🔥', t: 'לקבוע פגישה', hint: 'מכאן אין דרך חזרה פשוטה.', eff: { stress: 10, happiness: 5, close: { partner: -10 } }, do: S => { S.affair = { name: S.people.first.name, age: S.age }; S.tags.push('affair'); }, text: 'פגישה אחת הפכה לשתיים. הטלפון כבר לא יוצא לך מהיד.' },
      { e: '💬', t: 'להעיר את @partner ולספר הכול', chance: S => clamp((S.people.partner.close || 60) / 110, 0.3, 0.85), win: { eff: { close: { partner: 10 }, stress: 6 }, do: S => { S.people.first = null; }, text: 'לילה ארוך של דיבורים. בבוקר [partner:הוא|היא] הכין[partner:|ה] קפה לשניכם.' }, lose: { eff: { close: { partner: -20 }, stress: 12 }, do: S => { S.people.first = null; }, text: '"שלושה חודשים {שתקת|שתקת}?" [partner:הוא|היא] ישן[partner:|ה] בסלון שבוע.' } },
    ] },

  // ================= האח/ות והעסק =================
  { id: 'sib_biz', thread: 'family', once: true, w: ARC_W * 0.7, e: '🏪', tone: 'life', who: 'sib', img: 'm_startup',
    if: { who: ['sib'], age: [25, 40], test: S => rolled(S, 'sb', 0.6) },
    title: '@sib [sib:פותח|פותחת] עסק',
    text: '"חומוסיה. במרכז העיר. חסרים לי ₪25K כדי לסגור את המקום. {אתה|את} הראשון שאני שואל[sib:|ת]."'.replace('הראשון', '{הראשון|הראשונה}'),
    recall: S => (chose(S, 'sib_loan', /לסרב/) ? 'פעם כבר סירבת להלוואה. @sib לא שכח[sib:|ה].' : ''),
    choices: [
      { e: '💸', t: 'להשקיע ₪25K', hint: 'אם יצליח, תקבל[|י] חלק. אם לא, הכסף הלך.'.replace('תקבל[|י]', '{תקבל|תקבלי}'), cost: 25000, eff: { money: -25000, close: { sib: 15 } }, do: S => { A(S).sibInv = 1; }, text: 'חתמתם על מפית. @sib [sib:בכה|בכתה] קצת.' },
      { e: '🧹', t: 'לא כסף, אבל לעזור בסופ"שים', hint: 'זמן במקום כסף.', eff: { close: { sib: 8 }, stress: 4 }, do: S => { A(S).sibHelp = 1; }, text: 'צבעת קירות, הרכבת שולחנות, ולמדת לקלף חומוס בכמויות.' },
      { e: '🤔', t: '"זה רעיון רע, תחשוב[sib:|י] שוב"', hint: 'אולי {אתה צודק|את צודקת}. אולי לא.', eff: { close: { sib: -10 } }, do: S => { A(S).sibNo = 1; }, text: '"תודה על התמיכה." [sib:הוא|היא] פתח[sib:|ה] בכל זאת.' },
    ] },
  { id: 'sib_biz2', thread: 'family', once: true, w: ARC_W, e: '🥙', tone: 'life', who: 'sib',
    if: { who: ['sib'], test: S => after(S, 'sib_biz', 2, 8) },
    title: 'החומוסיה של @sib',
    text: S => { const y = S.age - S.seen.sib_biz, w = y === 2 ? 'שנתיים' : `${y} שנים`; return A(S).sibInv ? `${w} אחרי ההשקעה שלך. @sib [sib:מזמין|מזמינה] אותך לשבת, עם מעטפה.` : A(S).sibHelp ? `${w} אחרי הסופ"שים ששפשפת שם רצפות. @sib [sib:מזמין|מזמינה] אותך לפתיחה של סניף שני.` : `${w} אחרי שאמרת ש"זה רעיון רע". @sib [sib:פותח|פותחת] סניף שני.`; },
    choices: S => [
      { e: '📬', t: 'לפתוח את המעטפה', if: () => !!A(S).sibInv, chance: 0.5, win: { eff: { money: 60000, close: { sib: 10 }, happiness: 8 }, text: 'צ\'ק של ₪60K. "אמרתי לך שזה יעבוד." תור עד הרחוב.', mem: 'החומוסיה של @sib הצליחה', me: '🥙' }, lose: { eff: { close: { sib: -4 }, happiness: -6 }, text: 'בפנים פתק: "סגרתי. אני אחזיר לך הכול, נשבע[sib:|ת]." הכסף לא חזר.' } },
      { e: '🎉', t: 'לבוא לפתיחת הסניף השני', if: () => !A(S).sibInv, eff: { close: { sib: A(S).sibNo ? 6 : 10 }, happiness: 4 }, text: S2 => (A(S2).sibNo ? '@sib [sib:נאם|נאמה] והודה לכל מי שהאמין. השם שלך לא עלה.' : '@sib [sib:הצביע|הצביעה] עליך מהבמה: "בלעדיך לא הייתי מצליח[sib:|ה]."') },
    ] },

  // ================= אבא מזדקן =================
  { id: 'dad_retire', thread: 'family', once: true, w: ARC_W * 0.7, e: '🎂', tone: 'life', who: 'dad',
    if: { who: ['dad'], age: [32, 48], test: S => S.seen.parent_ill == null && rolled(S, 'dd', 0.65) },
    title: 'אבא פורש',
    text: 'אחרי 38 שנה באותה עבודה. אבא מתקשר: "עכשיו יהיה לי זמן. אולי סוף סוף נעשה משהו ביחד?"',
    choices: [
      { e: '🗺️', t: 'טיול שורשים, רק שנינו', hint: 'שבוע בחו"ל עם אבא. זמן שלא יחזור.', cost: 9000, eff: { money: -9000, close: { dad: 18 }, happiness: 6 }, do: S => { A(S).dadTrip = 1; }, text: 'מרוקו. אבא הראה לך את הבית שבו נולד סבא. בפעם הראשונה ראית אותו בוכה.', mem: 'הטיול עם אבא', me: '🗺️', img: 'm_trip' },
      { e: '🎉', t: 'מסיבת הפתעה עם כל המשפחה', cost: 3000, eff: { money: -3000, close: { dad: 8, mom: 6, sib: 4 } }, text: 'אבא נאם. אף אחד לא ידע שהוא יודע לדבר ככה.' },
      { e: '📞', t: '"בטח אבא, נקבע משהו"', hint: 'כולם עסוקים. גם {אתה|את}.', eff: { close: { dad: -4 } }, text: 'לא קבעתם. השנה עברה.' },
    ] },
  { id: 'dad_forget', thread: 'family', once: true, w: ARC_W, e: '🧠', tone: 'crisis', who: 'dad',
    if: { who: ['dad'], test: S => after(S, 'dad_retire', 3, 8) },
    title: 'אבא שוכח',
    text: 'אמא מתקשרת בשקט: "אבא יצא לסופר ולא מצא את הדרך הביתה. השכן החזיר אותו."',
    recall: S => (A(S).dadTrip ? 'רק לפני כמה שנים הוא הראה לך את הבית של סבא במרוקו, וזכר כל רחוב.' : chose(S, 'dad_retire', /נקבע/) ? 'הטיול שאמרתם שתעשו. לא עשיתם.' : ''),
    choices: [
      { e: '🩺', t: 'לקחת אותו לבדיקות בעצמך', hint: 'ימי חופש, תורים וטפסים. אבל {אתה|את} שם.', eff: { close: { dad: 12, mom: 8 }, stress: 8 }, do: S => { if (S.job) S.job.paused = true; A(S).dadCare = 1; }, text: 'ארבעה רופאים, שני חודשים. האבחנה: תחילת דמנציה. אבא החזיק לך את היד כל הדרך הביתה.' },
      { e: '🏠', t: 'לעבור לגור קרוב אליהם', if: S => S.home !== 'own' && S.people.dad.loc && REGIONS[S.people.dad.loc] && S.people.dad.loc !== S.region, hint: 'לשנות אזור בשביל אבא.', eff: { close: { dad: 15, mom: 12 }, network: -5 }, do: S => { S.region = S.people.dad.loc; S.city = REGIONS[S.region].n; A(S).dadCare = 1; }, text: S => `ארזת ועברת ל${REGIONS[S.region].n}. עשר דקות מההורים.`, mem: 'החזרה הביתה בשביל אבא', me: '🏠' },
      { e: '📱', t: 'להשאיר לאמא ול@sib לטפל'.replace(' ול@sib', ''), hint: 'יש לך חיים משלך. אבל זה יזכר.', eff: { close: { dad: -4, mom: -8 } }, text: 'אמא אמרה "בסדר". זה לא היה בסדר.' },
    ] },
  { id: 'dad_lost', thread: 'family', once: true, w: ARC_W, e: '🕯️', tone: 'crisis', who: 'dad', img: 'm_hospital',
    if: { who: ['dad'], test: S => after(S, 'dad_forget', 2, 6) },
    title: 'אבא לא זיהה אותך',
    text: '"סליחה, את מי חיפשת?" הוא שואל, ומחייך בנימוס. כמו לזר.',
    recall: S => (A(S).dadCare ? 'מאז האבחנה {היית|היית} שם, כל שבוע.' : 'כמה זמן עבר מאז שבאת לבקר?'),
    choices: [
      { e: '🫂', t: 'לשבת ולספר לו את החיים שלך מההתחלה', hint: 'גם אם הוא לא זוכר, {אתה|את} כן.', eff: { close: { dad: 10 }, happiness: -4, stress: 4 }, text: 'סיפרת על השחרור, על העבודה, על כל מה שקרה. באמצע הוא אמר: "בן אדם טוב. ההורים שלך בטח גאים."'.replace('בן אדם טוב', '{בן אדם טוב|בן אדם טובה}').replace('{בן אדם טוב|בן אדם טובה}', '{בן אדם טוב|בחורה טובה}'), mem: 'השיחה האחרונה עם אבא', me: '🕯️' },
      { e: '👩‍⚕️', t: 'מטפל צמוד, בשביל אמא', hint: 'יקר, ומוריד מאמא משקל עצום.', cost: 45000, eff: { money: -45000, close: { mom: 14 }, stress: -4 }, text: 'אמא ישנה לילה שלם בפעם הראשונה מזה חודשים.' },
      { e: '🚗', t: 'לצאת לאוטו ולבכות', eff: { happiness: -8, stress: 8 }, text: 'עשרים דקות בחניה של בית האבות. אחר כך נכנסת שוב.' },
    ] },
];

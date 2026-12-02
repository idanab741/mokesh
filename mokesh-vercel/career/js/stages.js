// שלבים חדשים בחיים: סיפורים של כמה שנים, כל פרק זוכר את מה שבחרת בפרק הקודם.
// השכנים · הבוס החדש · זוג חברים · התחביב שהפך לעסק · המתבגר בבית
import { clamp, pick, ri, rnd, newPerson, avatarFor } from './engine.js';
import { HOBBIES } from './careers.js';

const after = (S, id, a, b = 99) => S.seen[id] != null && S.age - S.seen[id] >= a && S.age - S.seen[id] <= b;
const A = S => (S.arc ||= {});
const rolled = (S, id, p) => { const R = (S.arcRoll ||= {}); if (R[id] == null) R[id] = rnd() < p; return R[id]; };
const W = 30;
const hob = S => (S.hobby && HOBBIES[S.hobby] ? HOBBIES[S.hobby].n : 'התחביב');
const ALIVE = (S, r) => S.people[r] && S.people[r].alive !== false;
const who2 = S => ALIVE(S, 'sib');

// מה אפשר למכור מכל תחביב
const SELL = {
  guitar: ['שיעורי גיטרה', 'תלמידים', 'הופעה בבר'], running: ['קבוצת ריצה', 'מתאמנים', 'מרוץ קהילתי'], painting: ['ציורים בהזמנה', 'קונים', 'תערוכה'],
  surf: ['שיעורי גלישה', 'תלמידים', 'מחנה גלישה'], cooking: ['ארוחות שישי בהזמנה', 'לקוחות', 'דוכן בשוק'], gaming: ['סטרימינג', 'צופים', 'טורניר'],
  photo: ['צילומי אירועים', 'לקוחות', 'תערוכה'], volunteer: ['עמותה קטנה', 'מתנדבים', 'אירוע התרמה'],
};
const sell = (S, i) => (SELL[S.hobby] || ['שירות קטן', 'לקוחות', 'אירוע'])[i];

export const STAGES = [
  // ================= השכנים: היכרות, טובה, ועד בית =================
  { id: 'nb_hello', thread: 'home', once: true, w: W, e: '📦', tone: 'life', img: 'm_apartment',
    if: { home: ['rent', 'own'], age: [24, 60], test: S => rolled(S, 'nb', 0.8) },
    init: S => { const p = newPerson(S, 'neighbor', null, { close: 45 }); p.img = avatarFor('friend', p.g); return { p }; },
    title: 'שכנים חדשים בקומה',
    text: (S, d) => `ארגזים בחדר המדרגות, ילדה קטנה על קורקינט ו${d.p.name} ${d.p.g === 'f' ? 'שמחייכת' : 'שמחייך'} אלייך {מבויש|מבוישת}: "נראה לי שאנחנו הולכים לשמוע אחד את השני הרבה."`,
    choices: (S, d) => [
      { e: '🍰', t: 'לדפוק עם עוגה', hint: 'השקעה קטנה עכשיו. אולי חבר לשנים.', cost: 60, eff: { money: -60, happiness: 3 }, do: S => { S.people.neighbor = { ...d.p, role: 'neighbor', close: 62 }; A(S).nb = 'cake'; }, text: `${d.p.name} ${d.p.g === 'f' ? 'הזמינה' : 'הזמין'} אותך פנימה. ישבתם בין הארגזים ושתיתם קפה מכוסות חד פעמיות.` },
      { e: '🙂', t: 'שלום קצר במעלית', eff: {}, do: S => { S.people.neighbor = { ...d.p, role: 'neighbor', close: 45 }; A(S).nb = 'hi'; }, text: 'שלום, שלום. נחמדים. נראה.' },
      { e: '😤', t: '"הקורקינט הזה בשש בבוקר?"', hint: 'לשים גבולות מהיום הראשון.', eff: { stress: -2 }, do: S => { S.people.neighbor = { ...d.p, role: 'neighbor', close: 25 }; A(S).nb = 'cold'; }, text: `${d.p.name} ${d.p.g === 'f' ? 'התנצלה' : 'התנצל'}. בקול שאמר "נו, באמת".` },
    ] },
  { id: 'nb_favor', thread: 'home', once: true, w: W, e: '🔑', tone: 'life', who: 'neighbor',
    if: { who: ['neighbor'], test: S => after(S, 'nb_hello', 1, 4) },
    title: S => (A(S).nb === 'cold' ? 'הצפה אצל @neighbor' : '@neighbor [neighbor:צריך|צריכה] טובה'),
    text: S => (A(S).nb === 'cold' ? 'צינור התפוצץ אצלך, והמים יורדים ישר לתקרה של @neighbor. [neighbor:הוא עומד|היא עומדת] בפתח עם דלי. אחרי ההערה ההיא על הקורקינט.' : '"אנחנו טסים לשבוע לאילת. אפשר להשאיר אצלך מפתח ולהאכיל את החתול? אני יודע[neighbor:|ת] שזה הרבה."'),
    recall: S => (A(S).nb === 'cake' ? 'מאז העוגה ההיא, הדלת שלהם תמיד פתוחה.' : ''),
    choices: S => (A(S).nb === 'cold' ? [
      { e: '🙏', t: 'להתנצל ולשלם על הכול', cost: 2500, eff: { money: -2500, close: { neighbor: 25 } }, do: S => { A(S).nb = 'cake'; }, text: '"טוב. אז אנחנו תיקו," [neighbor:הוא אמר|היא אמרה] וצחק[neighbor:|ה]. סוף סוף.' },
      { e: '📄', t: 'שהביטוח יטפל', eff: { stress: 6, close: { neighbor: -10 } }, text: 'שלושה חודשים של שמאים וטפסים. בחדר המדרגות עכשיו מסתכלים לרצפה.' },
    ] : [
      { e: '🐈', t: 'ברור. גם לגדל את החתול אם צריך', eff: { close: { neighbor: 14 }, happiness: 2 }, do: S => { A(S).nbFriend = 1; }, text: 'החתול קוראים לו פיסטוק, והוא החליט שהוא שלך. כשחזרו הביאו לך מאילת מגנט ובקבוק יין.' },
      { e: '😬', t: 'דווקא השבוע אני לא כאן', eff: { close: { neighbor: -6 } }, text: '"אין בעיה, באמת." היה בעיה, קצת.' },
    ]) },
  { id: 'nb_vaad', thread: 'home', once: true, w: W, e: '🏗️', tone: 'life', who: 'neighbor',
    if: { who: ['neighbor'], test: S => after(S, 'nb_favor', 1, 5) },
    title: 'אסיפת דיירים: תמ"א 38',
    text: S => `יזם מציע לשפץ את הבניין: ממ"ד, מעלית ומרפסת לכל דירה. שנתיים של רעש ואבק. ${S.home === 'own' ? 'הדירה שלך שווה פתאום יותר.' : 'בעל הבית כבר מדבר על העלאת שכירות.'} @neighbor ${A(S).nbFriend ? '[neighbor:לוחש|לוחשת] לך: "אם את[ה|] בעד, גם אני."'.replace('את[ה|]', '{אתה|את}') : '[neighbor:מחכה|מחכה] לראות מה את[ה|] {אומר|אומרת}.'.replace('את[ה|]', '{אתה|את}')}`,
    choices: S => [
      { e: '✋', t: 'להוביל את ההתנגדות', hint: 'שקט עכשיו, בניין ישן בהמשך.', eff: { stress: 6, reputation: 3, close: { neighbor: A(S).nbFriend ? 8 : -6 } }, text: 'שלוש אסיפות, עורך דין אחד, והיזם הלך. הבניין נשאר שקט. והישן.' },
      { e: '🏗️', t: 'לחתום, ולסבול שנתיים', eff: { stress: 10, money: S.home === 'own' ? 180000 : -6000 }, do: S => { if (S.home === 'own') S.property += 180000; }, text: S.home === 'own' ? 'אבק בכל מקום, אבל הדירה עלתה בכמעט 200 אלף. וממ"ד.' : 'אבק, פטישים, ושכר דירה גבוה יותר בסוף. לפחות יש ממ"ד.', mem: 'השיפוץ של הבניין', me: '🏗️' },
      { e: '🍷', t: 'לארגן ערב דיירים לפני שמחליטים', chance: 0.6, win: { eff: { close: { neighbor: 12 }, happiness: 5 }, text: 'לראשונה כל הבניין ישב ביחד. ההחלטה עוד לא נסגרה, אבל עכשיו יש קבוצה של הבניין שבאמת עוזרת.' }, lose: { eff: { stress: 4 }, text: 'הערב נגמר בצעקות על החניה. כמו כל בניין בישראל.' } },
    ] },

  // ================= הבוס החדש =================
  { id: 'bs_new', thread: 'career', once: true, w: W, e: '🧊', tone: 'career', who: 'boss',
    if: { employed: true, who: ['boss'], notSector: ['army'], age: [25, 58], jobYears: 1, test: S => rolled(S, 'bs', 0.65) },
    init: S => ({ old: S.people.boss.name }),
    title: 'מנהל חדש בצוות',
    text: (S, d) => `${d.old} עובר תפקיד. במקומו מגיע מישהו מבחוץ, ובישיבה הראשונה הוא אומר: "אני לא מאמין בעבודה מהבית ולא באנשים שהולכים בחמש."`.replace('עובר', S.people.boss.g === 'f' ? 'עוברת' : 'עובר').replace('במקומו', S.people.boss.g === 'f' ? 'במקומה' : 'במקומו'),
    choices: [
      { e: '🫡', t: 'להתיישר ולהישאר עד מאוחר', hint: 'נקודות אצל הבוס, פחות ערבים בבית.', eff: { stress: 10, reputation: 4, close: { partner: -4 } }, do: S => { A(S).bs = 'yes'; S.people.boss = { ...newPerson(S, 'boss', 'm', { close: 55 }), role: 'boss' }; }, text: 'שבוע ראשון: יצאת אחרון מהמשרד שלוש פעמים. הוא שם לב. גם בבית שמו לב.' },
      { e: '🗣️', t: 'לבקש שיחה אחד על אחד', chance: 0.55, hint: 'להגדיר ציפיות לפני שזה מתפוצץ.', win: { eff: { reputation: 6 }, do: S => { A(S).bs = 'talk'; S.people.boss = { ...newPerson(S, 'boss', 'm', { close: 66 }), role: 'boss' }; }, text: '"אתה הראשון שבא לדבר איתי ישר." מאז יש ביניכם כבוד.'.replace('אתה הראשון', '{אתה הראשון|את הראשונה}') }, lose: { eff: { stress: 6 }, do: S => { A(S).bs = 'bad'; S.people.boss = { ...newPerson(S, 'boss', 'm', { close: 35 }), role: 'boss' }; }, text: '"אני אשפוט לפי תוצאות." והוא הסתכל בשעון.' } },
      { e: '📄', t: 'לעדכן קורות חיים, ליתר ביטחון', eff: { stress: 3, network: 4 }, do: S => { A(S).bs = 'cv'; S.people.boss = { ...newPerson(S, 'boss', 'm', { close: 45 }), role: 'boss' }; }, text: 'לינקדאין חזר לחיים. שני מגייסים כבר כתבו.' },
    ] },
  { id: 'bs_clash', thread: 'career', once: true, w: W, e: '⚡', tone: 'career', who: 'boss',
    if: { employed: true, who: ['boss'], test: S => after(S, 'bs_new', 1, 3) && A(S).bs },
    title: 'הפרויקט של @boss',
    text: S => (A(S).bs === 'yes' ? '@boss נותן לך את הפרויקט הכי גדול של הרבעון. ומספר לכולם שזה רעיון שלו.' : A(S).bs === 'talk' ? '@boss מבקש ממך להוביל צוות חדש. "סומך עלייך." זה גם אומר עוד 15 שעות בשבוע.'.replace('עלייך', '{עליך|עלייך}') : '@boss העביר את הפרויקט שלך למישהו אחר. בלי להגיד מילה.'),
    recall: S => ({ yes: 'מאז שהתחלת להישאר עד מאוחר, הוא סומך רק {עליך|עלייך}.', talk: 'השיחה ההיא בהתחלה עשתה את ההבדל.', cv: 'קורות החיים מעודכנים, למקרה ש...', bad: 'מהשיחה הראשונה הוא לא סובל אותך.' }[A(S).bs] || ''),
    choices: S => [
      { e: '🚀', t: 'לקחת את זה ולהצליח', chance: A(S).bs === 'bad' ? 0.35 : 0.6, win: { do: (S, api) => api.promote(S, 1), eff: { stress: 8 }, text: 'הפרויקט הצליח, וכולם ידעו של מי הוא. קידום.', mem: 'הקידום אחרי הפרויקט הגדול', me: '🚀' }, lose: { eff: { stress: 12, reputation: -4 }, text: 'הלו"ז קרס. ומי שאשם, לפי @boss, זה {אתה|את}.' } },
      { e: '👥', t: 'ללכת ל-HR', hint: 'נכון. לא תמיד חכם.', chance: 0.45, win: { eff: { reputation: 4, stress: -4 }, text: 'HR ישבו איתו. משהו השתנה. לא הכול.' }, lose: { eff: { stress: 8 }, do: S => { if (S.people.boss) S.people.boss.close = clamp(S.people.boss.close - 20); }, text: 'מישהו הדליף ש{התלוננת|התלוננת}. האווירה קפאה.' } },
      { e: '🚪', t: 'לחפש מקום אחר', if: () => S.job && S.job.lvl <= 3, do: (S, api) => api.offers(S, 3, { maxLvl: S.job.lvl + 1 }), text: '' },
    ] },

  // ================= זוג חברים =================
  { id: 'cp_meet', thread: 'love', once: true, w: W, e: '🍷', tone: 'life', img: 'm_shabbat',
    if: { who: ['partner'], age: [25, 55], test: S => S.people.partner.livesWith && S.age - (S.people.partner.since ?? S.age) >= 1 && rolled(S, 'cp', 0.75) },
    init: S => { const a = newPerson(S, 'cpa', 'm'), b = newPerson(S, 'cpb', 'f', {}); a.img = avatarFor('friend', 'm'); b.img = avatarFor('friend', 'f'); return { a, b }; },
    title: 'ארוחת ערב אצל זוג חדש',
    text: (S, d) => `${d.a.name} ו${d.b.name}, זוג מהגן של הכלב (או מהעבודה של @partner, אף אחד לא זוכר), הזמינו אתכם לארוחת שישי. היין טוב, הבדיחות טובות יותר, ובסוף ${d.b.name} אומרת: "חייבים לעשות את זה קבוע."`,
    choices: (S, d) => [
      { e: '🥂', t: 'כן! כל חודש אצל מישהו אחר', eff: { happiness: 5, close: { partner: 5 } }, do: S => { S.people.cpa = { ...d.a, role: 'cpa', close: 60 }; S.people.cpb = { ...d.b, role: 'cpb', close: 60 }; A(S).cp = 1; }, text: 'נולד מנהג: שישי אחרון בחודש. גם @partner מחכה לזה.' },
      { e: '🙂', t: 'נחמדים. לא חייבים קבוע', eff: {}, text: 'נשארתם בקשר של לייקים בפייסבוק. זה גם בסדר.' },
    ] },
  { id: 'cp_trip', thread: 'love', once: true, w: W, e: '🏖️', tone: 'life', img: 'm_greece',
    if: { who: ['partner', 'cpa'], test: S => after(S, 'cp_meet', 1, 4) && A(S).cp },
    title: 'חופשה משותפת ביוון',
    text: S => `@cpa ו@cpb מציעים שבוע באי קטן ביוון, ארבעתכם. ₪9,000 לזוג. @partner כבר [partner:שלח|שלחה] לך שלושה סמיילים.`,
    choices: [
      { e: '✈️', t: 'סוגרים!', cost: 9000, eff: { money: -9000, happiness: 9, close: { partner: 8, cpa: 10, cpb: 10 }, stress: -6 }, do: S => { A(S).cpTrip = 1; }, text: 'ערבים על המרפסת, משחקי קלפים עד שלוש, ו@cpb [cpb:בכתה|בכתה] בלילה האחרון ואמרה שאתם המשפחה שלה.', mem: 'השבוע ביוון עם @cpa ו@cpb', me: '🏖️', img: 'm_greece' },
      { e: '💸', t: 'לא השנה, הכסף צפוף', eff: { close: { partner: -3, cpa: -4, cpb: -4 } }, text: 'הם טסו בלעדיכם. התמונות באינסטגרם נראו מושלמות.' },
    ] },
  { id: 'cp_split', thread: 'love', once: true, w: W, e: '💔', tone: 'crisis', who: 'cpb',
    if: { who: ['cpa', 'cpb', 'partner'], test: S => after(S, 'cp_meet', 2, 9) && A(S).cp && rolled(S, 'cps', 0.6) },
    title: '@cpa ו@cpb נפרדים',
    text: S => `@cpb מתקשרת בוכה: "${pick(['הוא בגד בי', 'אנחנו כבר שנה ישנים בחדרים נפרדים', 'זה נגמר. פשוט נגמר'])}." עשר דקות אחר כך מגיעה הודעה מ@cpa: "אני מקווה שאתם לא לוקחים צד."`,
    recall: S => (A(S).cpTrip ? 'רק לפני שנתיים ישבתם ארבעתכם על המרפסת ביוון.' : ''),
    choices: [
      { e: '🫂', t: 'להיות שם בשביל @cpb', eff: { close: { cpb: 15, cpa: -20 }, stress: 4 }, do: S => { S.people.cpa = null; }, text: S => `${S.people.cpb.name} ישנה אצלכם שלושה לילות. ${S.people.cpa.name} כבר לא בקבוצה.` },
      { e: '🍺', t: 'לצאת לבירה עם @cpa', eff: { close: { cpa: 15, cpb: -20 } }, do: S => { S.people.cpb = null; }, text: S => `${S.people.cpa.name} סיפר את הצד שלו. מסובך יותר ממה שחשבת.` },
      { e: '⚖️', t: 'להישאר עם שניהם', chance: 0.4, win: { eff: { close: { cpa: 5, cpb: 5 } }, text: 'שתי ארוחות שישי נפרדות בחודש. מתיש, אבל עובד.' }, lose: { eff: { close: { cpa: -15, cpb: -15 }, happiness: -4 }, do: S => { S.people.cpa = null; S.people.cpb = null; }, text: 'ניסיתם לא לבחור, ושניהם הרגישו שבגדתם בהם. ככה מאבדים זוג חברים.' } },
      { e: '❤️', t: 'לחבק את @partner חזק יותר', eff: { close: { partner: 8 }, happiness: 2 }, text: 'באותו לילה דיברתם עד מאוחר על אתם. "שזה לא יקרה לנו, טוב?"' },
    ] },

  // ================= התחביב שהפך לעסק =================
  { id: 'hb_ask', thread: 'self', once: true, w: W, e: '💡', tone: 'life', img: 'm_startup',
    if: { age: [22, 60], test: S => { if (!S.hobby) return false; if (A(S).hbSince == null) A(S).hbSince = S.age; return S.age - A(S).hbSince >= 1 && rolled(S, 'hb', 0.7); } },
    title: S => `${hob(S)}: מישהו רוצה לשלם`,
    text: S => `חבר של חבר ראה פוסט שלך ושאל אם את[ה|] {עושה|עושה} ${sell(S, 0)}. "אני משלם, ברור." ככה מתחילים עסקים. או טעויות.`.replace('את[ה|]', '{אתה|את}'),
    choices: S => [
      { e: '🤝', t: 'לנסות. בערבים', hint: 'כסף קטן, הרבה ערבים.', eff: { stress: 5, happiness: 4 }, do: S => { S.sideIncome += 1200; A(S).hb = 1200; }, text: `הלקוח הראשון שילם ₪300 והמליץ לחברים. פתאום יש לך ${sell(S, 1)}.` },
      { e: '❤️', t: 'לא. זה שלי, לא עבודה', eff: { happiness: 2 }, text: 'יש דברים שעדיף שישארו בשביל הנשמה.' },
    ] },
  { id: 'hb_grow', thread: 'self', once: true, w: W, e: '📈', tone: 'life', img: 'm_startup',
    if: { test: S => after(S, 'hb_ask', 1, 4) && A(S).hb },
    title: S => `${sell(S, 0)}: זה גדל`,
    text: S => `${A(S).hb >= 1200 ? 'ההכנסה מהצד כבר ₪1,200 בחודש.' : ''} יש רשימת המתנה, ומישהו הציע לך לשכור סטודיו קטן ב-₪3,500 בחודש. ${S.job ? `ב${S.job.company} עוד לא יודעים.` : ''}`,
    recall: 'זה התחיל מפוסט אחד ומחבר של חבר.',
    choices: S => [
      { e: '🏠', t: 'לשכור סטודיו ולהכפיל', cost: 8000, hint: 'יותר לקוחות, יותר סיכון.', eff: { money: -8000, stress: 10 }, do: S => { S.sideIncome += 3500; A(S).hb += 3500; A(S).hbStudio = 1; }, text: `שלט קטן על הדלת, ו${sell(S, 1)} מגיעים גם בבקרים. ההכנסה מהצד: ₪${(A(S).hb + 3500).toLocaleString('he-IL')} בחודש.`, mem: 'הסטודיו הראשון', me: '🏠' },
      { e: '⚖️', t: 'להישאר קטן ונעים', eff: { happiness: 3 }, text: 'לא הכול צריך לגדול. ובשבת יש לך עדיין שבת.' },
      { e: '🛑', t: 'לסגור. זה הרס לי את האהבה לזה', eff: { stress: -8, happiness: 2 }, do: S => { S.sideIncome = Math.max(0, S.sideIncome - A(S).hb); A(S).hb = 0; }, text: 'מחקת את מספר העסק. בערב הראשון חזרת לעשות את זה סתם, בשביל הכיף.' },
    ] },
  { id: 'hb_leap', thread: 'self', once: true, w: W, e: '🎯', tone: 'life', img: 's_top',
    if: { test: S => after(S, 'hb_grow', 1, 5) && A(S).hbStudio },
    title: 'לעזוב הכול בשביל העסק?',
    text: S => `${sell(S, 2)} שארגנת השנה הביא 200 איש. העסק מכניס כמעט כמו ${S.job ? 'המשכורת' : 'עבודה מלאה'}. ${S.people.partner ? '@partner {אומר|אומרת}: "תעשה מה שעושה אותך מאושר. רק תגיד לי לפני."'.replace('{אומר|אומרת}', '[partner:אומר|אומרת]').replace('תעשה', '{תעשה|תעשי}').replace('תגיד', '{תגיד|תגידי}') : 'אף אחד לא יגיד לך מה לעשות.'}`,
    choices: S => [
      { e: '🚀', t: S.job ? 'להתפטר וללכת על זה' : 'ללכת על זה במלוא הכוח', chance: 0.55, hint: 'חלומות לא משלמים שכירות. לפעמים כן.',
        win: { do: (S, api) => { if (S.job) api.leaveJob(S, 'עסק עצמאי'); S.sideIncome += 9000; A(S).hb += 9000; }, eff: { happiness: 12, stress: 6 }, text: `שנה ראשונה כ{עצמאי|עצמאית}: יותר כסף מבמשרה, ואת[ה|] {קם|קמה} בבוקר עם חיוך.`.replace('את[ה|]', '{אתה|את}'), mem: 'היום שהתחביב הפך לעבודה', me: '🎯' },
        lose: { do: (S, api) => { if (S.job) api.leaveJob(S, 'עסק עצמאי'); }, eff: { money: -30000, stress: 16, happiness: -6 }, text: 'חצי שנה בלי מספיק לקוחות. החזרת את המפתח של הסטודיו, והתחלת לשלוח קורות חיים.' } },
      { e: '🧱', t: 'להמשיך גם וגם', eff: { stress: 8, money: 6000 }, text: 'שתי עבודות. עייפות כפולה, ביטחון כפול.' },
    ] },

  // ================= המתבגר בבית =================
  { id: 'tn_vape', thread: 'family', once: true, w: W, e: '💨', tone: 'life', who: 'kid',
    if: { kidAge: [14, 16], test: S => rolled(S, 'tn', 0.75) },
    title: 'מה זה בתיק של @kid?',
    text: '{חיפשת|חיפשת} מטען, ומצאת בתיק של @kid ויפ בטעם אבטיח. [kid:הוא בחדר|היא בחדר], האוזניות על האוזניים. שומע[kid:|ת] הכול.',
    choices: [
      { e: '🗣️', t: 'לשבת לדבר, בלי צעקות', chance: 0.55, hint: 'קשה, אבל בונה אמון.', win: { eff: { close: { kid: 10 } }, do: (S, api, d) => { A(S).tn = 'talk'; A(S).tnKid = d.kid; }, text: '"כולם עושים את זה." "אני יודע{|ת}. ואני עדיין דואג{|ת}." בסוף [kid:הוא זרק|היא זרקה] את זה לפח. לבד.' }, lose: { eff: { close: { kid: -4 } }, do: (S, api, d) => { A(S).tn = 'talk'; A(S).tnKid = d.kid; }, text: '"זה לא שלי." זה היה שלו[kid:|ה].'.replace('שלו[kid:|ה]', '[kid:שלו|שלה]') } },
      { e: '🚫', t: 'עונש: חודש בלי טלפון', eff: { close: { kid: -14 }, stress: 4 }, do: (S, api, d) => { A(S).tn = 'strict'; A(S).tnKid = d.kid; }, text: 'חודש של דלתות נטרקות. הוויפ נעלם. גם המילים.' },
      { e: '🤐', t: 'לשים בחזרה ולא להגיד כלום', eff: { stress: 6 }, do: (S, api, d) => { A(S).tn = 'quiet'; A(S).tnKid = d.kid; }, text: 'החזרת את זה בדיוק לאותו מקום. ואת[ה|] לא {ישן|ישנה} טוב.'.replace('את[ה|]', '{אתה|את}') },
    ] },
  { id: 'tn_love', thread: 'family', once: true, w: W, e: '💌', tone: 'life', who: 'kid',
    if: { test: S => after(S, 'tn_vape', 1, 3) && A(S).tnKid != null && S.children[A(S).tnKid] },
    init: S => ({ kid: A(S).tnKid }),
    title: 'הלב השבור הראשון של @kid',
    text: S => `@kid לא [kid:יצא|יצאה] מהחדר יומיים. אחר כך ${A(S).tn === 'talk' ? '[kid:הוא בא|היא באה] אלייך למטבח בלילה: "אפשר לדבר?"'.replace('אלייך', '{אליך|אלייך}') : A(S).tn === 'strict' ? '{שמעת|שמעת} [kid:אותו|אותה] בוכה בטלפון. עם סבתא. לא איתך.' : '{מצאת|מצאת} פתק מקומט בפח: "למה לא אני?"'}`,
    recall: S => ({ talk: 'מאז השיחה על הוויפ, [kid:הוא|היא] יודע[kid:|ת] שאפשר לדבר איתך.', strict: 'מאז החודש בלי הטלפון, משהו ביניכם נסגר.', quiet: 'גם על הוויפ אף פעם לא דיברתם.' }[A(S).tn] || ''),
    choices: S => [
      { e: '🍦', t: 'גלידה בשתיים בלילה ולהקשיב', eff: { close: { kid: 14 }, happiness: 4 }, text: 'לא אמרת כמעט כלום. זה בדיוק מה שהיה צריך.', mem: 'הגלידה בשתיים בלילה עם @kid', me: '🍦' },
      { e: '📖', t: 'לספר על הלב השבור הראשון שלך', chance: A(S).tn === 'strict' ? 0.35 : 0.7, win: { eff: { close: { kid: 18 } }, text: '"רגע, גם לך זה קרה?" בפעם הראשונה [kid:הוא ראה|היא ראתה] אותך כבן אדם.'.replace('כבן אדם', '{כבן אדם|כבת אדם}') }, lose: { eff: { close: { kid: -3 } }, text: '"זה לא אותו דבר. את[ה|] לא {מבין|מבינה}."'.replace('את[ה|]', '{אתה|את}') } },
      { e: '🚪', t: 'לתת לזה לעבור לבד', eff: { close: { kid: -6 } }, text: 'זה עבר. גם החלון להיות שם.' },
    ] },
  { id: 'tn_future', thread: 'family', once: true, w: W, e: '🎓', tone: 'life', who: 'kid',
    if: { test: S => after(S, 'tn_love', 1, 3) && A(S).tnKid != null && S.children[A(S).tnKid] && S.age - S.children[A(S).tnKid].born >= 16 },
    init: S => ({ kid: A(S).tnKid }),
    title: '@kid [kid:רוצה|רוצה] לעזוב את הבגרויות',
    text: '"אני רוצה ללמוד בישול. או מוזיקה. לא מתמטיקה חמש יחידות." [kid:הוא מסתכל|היא מסתכלת] עלייך, מחכה למלחמה.'.replace('עלייך', '{עליך|עלייך}'),
    recall: S => (S.children[A(S).tnKid] && S.children[A(S).tnKid].close >= 75 ? 'אחרי הלילה ההוא עם הגלידה, [kid:הוא|היא] באמת [kid:סומך|סומכת] {עליך|עלייך}.' : ''),
    choices: [
      { e: '🤝', t: 'לגבות, בתנאי שמסיימים בגרות בסיסית', eff: { close: { kid: 12 } }, text: 'עסקה. בסוף השנה [kid:הוא בישל|היא בישלה] ארוחה לכל המשפחה, והתעודה הגיעה גם.', mem: '@kid והחלום', me: '🎓' },
      { e: '✋', t: '"קודם בגרות מלאה, אחר כך חלומות"', eff: { close: { kid: -10 } }, text: '[kid:הוא סיים|היא סיימה] חמש יחידות. ולא [kid:דיבר|דיברה] איתך על זה שוב.' },
      { e: '💸', t: 'לממן קורס קיץ מקצועי', cost: 7000, eff: { money: -7000, close: { kid: 16 }, happiness: 4 }, text: 'אחרי חודש בקורס [kid:הוא חזר|היא חזרה] עם עיניים שלא {ראית|ראית} מאז שהיה[kid:|ת] [kid:בן|בנת] שש.'.replace('[kid:בן|בנת]', '[kid:בן|בת]') },
    ] },

  // ================= החבר שמסתבך בחובות =================
  { id: 'fd_ask', thread: 'self', once: true, w: W, e: '💸', tone: 'life', who: 'friend',
    if: { who: ['friend'], age: [26, 55], test: S => S.people.friend.close >= 50 && S.money > 20000 && rolled(S, 'fd', 0.55) },
    title: '@friend [friend:צריך|צריכה] ₪30K',
    text: '@friend [friend:מבקש|מבקשת] להיפגש בקפה, ולא [friend:מסתכל|מסתכלת] לך בעיניים: "אני בבלגן. הלוואה מהשוק האפור, והריבית רצה. ₪30K ואני יוצא[friend:|ת] מזה. אני נשבע[friend:|ת] שאחזיר."',
    choices: [
      { e: '🤝', t: 'לתת את כל הסכום', cost: 30000, hint: 'חבר בצרה. הכסף אולי לא יחזור.', eff: { money: -30000, close: { friend: 14 }, stress: 4 }, do: S => { A(S).fd = 'gave'; }, text: 'העברת. @friend [friend:בכה|בכתה] בטלפון: "לא אשכח לך את זה בחיים."' },
      { e: '🧾', t: 'לתת חצי, עם הסכם בכתב', cost: 15000, eff: { money: -15000, close: { friend: 4 } }, do: S => { A(S).fd = 'half'; }, text: 'חתמתם על דף מהמחברת של הילדים. מביך, אבל ברור.' },
      { e: '🙅', t: 'לסרב, ולעזור למצוא יועץ חובות', eff: { close: { friend: -8 } }, do: S => { A(S).fd = 'no'; }, text: '"חשבתי שאתה החבר שלי." [friend:הוא הלך|היא הלכה]. ביום למחרת [friend:התקשר|התקשרה] ליועץ.'.replace('שאתה החבר', '{שאתה החבר|שאת החברה}') },
    ] },
  { id: 'fd_silence', thread: 'self', once: true, w: W, e: '📵', tone: 'crisis', who: 'friend',
    if: { who: ['friend'], test: S => after(S, 'fd_ask', 1, 3) && A(S).fd },
    title: S => (A(S).fd === 'no' ? '@friend חזר[friend:|ה]' : 'איפה הכסף?'),
    text: S => (A(S).fd === 'no' ? 'שנה בלי מילה, ואז הודעה: "היועץ הציל אותי. סגרתי הכול. אני חייב[friend:|ת] לך בירה. או עשר."' : A(S).fd === 'gave' ? 'שנה עברה. @friend לא החזיר[friend:|ה] שקל, ובאינסטגרם [friend:הוא|היא] בחופשה בתאילנד.' : 'לפי ההסכם, @friend [friend:היה צריך|הייתה צריכה] להחזיר את החצי הראשון לפני חודשיים. בינתיים שקט.'),
    choices: S => (A(S).fd === 'no' ? [
      { e: '🍺', t: 'בירה, ולסגור את זה', eff: { close: { friend: 18 }, happiness: 4 }, text: 'ישבתם עד סגירה. "צדקת," [friend:הוא אמר|היא אמרה]. "שנאתי אותך על זה, וצדקת."', mem: 'הבירה עם @friend אחרי החובות', me: '🍺' },
      { e: '🙂', t: '"שמח{|ה} בשבילך"', eff: { close: { friend: 6 } }, text: 'משהו נשבר ביניכם, ומשהו גם התאחה. לאט.' },
    ] : [
      { e: '📞', t: 'להתקשר ולשאול ישירות', chance: 0.5, win: { eff: { money: A(S).fd === 'gave' ? 15000 : 7500, close: { friend: 4 } }, text: '"צודק{|ת}. אני מתבייש[friend:|ת]." חצי מהכסף חזר באותו שבוע.' }, lose: { eff: { close: { friend: -15 }, stress: 8 }, do: S => { S.people.friend.blocked = S.age; }, text: '"{אתה מלחיץ|את מלחיצה} אותי." [friend:חסם|חסמה] אותך בוואטסאפ. גם באינסטגרם.' } },
      { e: '⚖️', t: 'מכתב מעורך דין', cost: 2500, eff: { money: -2500, close: { friend: -30 }, stress: 6 }, do: S => { A(S).fdLaw = 1; }, text: 'הכסף יחזור, אולי, בתשלומים. החבר לא.' },
      { e: '🕊️', t: 'לשחרר. זה היה מתנה', eff: { stress: -4, happiness: -2 }, text: 'מחקת את זה מהראש. כמעט. בכל פעם שעובר טיסה לתאילנד, את[ה] {נזכר|נזכרת}.'.replace('את[ה] {נזכר|נזכרת}', '{אתה נזכר|את נזכרת}') },
    ]) },
  { id: 'fd_end', thread: 'self', once: true, w: W, e: '🤝', tone: 'life', who: 'friend',
    if: { who: ['friend'], test: S => after(S, 'fd_silence', 2, 6) && A(S).fd && A(S).fd !== 'no' && !A(S).fdLaw },
    init: S => { if (S.people.friend) S.people.friend.blocked = null; return {}; },
    title: 'מעטפה בתיבת הדואר',
    text: 'בתוך המעטפה צ\'ק, ופתק בכתב היד של @friend: "לקח לי זמן. סליחה. תודה שלא ויתרת עלי."',
    choices: [
      { e: '❤️', t: 'להתקשר מיד', eff: { money: 20000, close: { friend: 20 }, happiness: 6 }, text: 'דיברתם שעה, כמו פעם. הצ\'ק היה של ₪20K. הפתק שווה יותר.', mem: 'המעטפה מ@friend', me: '✉️' },
      { e: '🧊', t: 'להפקיד ולשתוק', eff: { money: 20000, close: { friend: 3 } }, text: 'הכסף בחשבון. החברות עוד צריכה זמן.' },
    ] },

  // ================= סבא וסבתא: עזרה, עייפות, ומעבר =================
  { id: 'gp_help', thread: 'family', once: true, w: W, e: '👵', tone: 'life', who: 'mom',
    if: { who: ['mom'], kidAge: [0, 4], test: S => rolled(S, 'gp', 0.7) },
    title: 'אמא רוצה לעזור עם הילדים',
    text: S => `"אני בפנסיה, מה אני עושה כל היום? תנו לי את ${S.children[S.children.length - 1].name} פעמיים בשבוע." ${S.people.partner ? '@partner [partner:מרים|מרימה] גבה. ' : ''}סבתא יש רק אחת, אבל דעות יש לה הרבה.`,
    choices: [
      { e: '👵', t: 'כן! ימי שני ורביעי אצל סבתא', eff: { money: 8000, close: { mom: 12, kids: 6, partner: -3 }, stress: -4 }, do: S => { A(S).gp = 'yes'; }, text: 'חסכתם על המטפלת, והילדים חוזרים עם עוגיות ועם מילים שלא לימדתם אותם.' },
      { e: '🤝', t: 'פעם בשבוע, ומטפלת בשאר', eff: { money: 2000, close: { mom: 6, kids: 3 } }, do: S => { A(S).gp = 'once'; }, text: 'פשרה שכולם קצת לא מרוצים ממנה. כלומר, פשרה טובה.' },
      { e: '🙏', t: 'תודה, אבל מעון', eff: { close: { mom: -6 } }, do: S => { A(S).gp = 'no'; }, text: '"בסדר. רק אל תגידו שלא הצעתי." היא אמרה את זה בכל שישי, חודשיים.' },
    ] },
  { id: 'gp_tired', thread: 'family', once: true, w: W, e: '🩹', tone: 'crisis', who: 'mom',
    if: { who: ['mom'], test: S => after(S, 'gp_help', 2, 5) && A(S).gp },
    title: 'אמא נפלה',
    text: S => `${A(S).gp === 'yes' ? 'באמצע יום רביעי, עם הילדים, אמא החליקה במטבח.' : 'אמא החליקה במדרגות של הבניין.'} שבר קטן בפרק כף היד, ופחד גדול. "זה כלום," היא אומרת. העיניים שלה אומרות משהו אחר.`,
    recall: S => (A(S).gp === 'yes' ? 'כבר שלוש שנים שהיא מגדלת את הילדים איתכם, פעמיים בשבוע.' : ''),
    choices: [
      { e: '🏥', t: 'לקחת שבוע חופש ולהיות איתה', eff: { close: { mom: 14 }, stress: 4, reputation: -2 }, text: 'שבוע של מרק, רופאים וטלוויזיה. היא סיפרה לך על אבא דברים שלא שמעת אף פעם.' },
      { e: '👩‍⚕️', t: 'לממן מטפלת לכמה שעות ביום', cost: 6000, eff: { money: -6000, close: { mom: 6 }, stress: -2 }, text: 'גלינה הגיעה ביום שלישי. ביום חמישי אמא כבר לימדה אותה לבשל קציצות.' },
      { e: '📞', t: 'להתקשר כל יום', eff: { close: { mom: 4 } }, text: 'כל ערב בשמונה. היא מחכה לצלצול כבר משבע וחצי.' },
    ] },
  { id: 'gp_move', thread: 'family', once: true, w: W, e: '🏡', tone: 'life', who: 'mom',
    if: { who: ['mom'], test: S => after(S, 'gp_tired', 1, 4) },
    title: 'להביא את אמא קרוב?',
    text: S => (who2(S) ? `@sib [sib:מציע|מציעה] רעיון: למכור את הדירה של ההורים ולקנות לאמא דירה קטנה ליד ${S.city}. "אני רחוק[sib:|ה], {אתה קרוב|את קרובה}."` : `אחרי הנפילה, אמא בעצמה אומרת את זה: "אולי הגיע הזמן שאגור קרוב אליכם, ליד ${S.city}."`),
    choices: [
      { e: '🏠', t: 'דירה לאמא ברחוב שלנו', eff: { close: { mom: 16, kids: 6 }, stress: 4 }, text: 'עכשיו היא חמש דקות הליכה מכם. הילדים קופצים אליה אחרי בית הספר, והיא קופצת אליכם בלי להודיע. הכול יש לו מחיר.', mem: 'אמא עברה לגור לידנו', me: '🏡' },
      { e: '🏢', t: 'דיור מוגן עם חוגים ושכנים', eff: { close: { mom: 4 }, money: -20000 }, text: 'בהתחלה היא כעסה. אחרי חודש היא כבר בחוג ברידג\' ויש לה חבר בשם צבי.' },
      { e: '🛋️', t: 'שתישאר בבית שלה, עם עזרה', eff: { close: { mom: 6 }, stress: 2 }, text: 'הבית שלה, הכורסה שלה, הכול במקום. ואת[ה] {נוסע|נוסעת} אליה פעמיים בשבוע.'.replace('ואת[ה] {נוסע|נוסעת}', 'ו{אתה נוסע|את נוסעת}') },
    ] },

  // ================= האח/ות שעובר/ת לגור אצלך =================
  { id: 'sm_ask', thread: 'home', once: true, w: W, e: '🧳', tone: 'life', who: 'sib',
    if: { who: ['sib'], home: ['rent', 'own'], age: [27, 55], test: S => rolled(S, 'sm', 0.55) },
    title: '@sib [sib:צריך|צריכה] מקום לישון',
    text: S => ((S.people.sib || {}).divorced ? '"זה נגמר עם [sib:האישה|הבעל]. אני לא [sib:יכול|יכולה] לחזור להורים, {אתה מבין|את מבינה}. רק כמה שבועות, עד שאמצא משהו."' : (S.people.sib || {}).ownsHome ? '"התחלתי שיפוץ בדירה, והקבלן נעלם עם חצי מהכסף. אין מטבח, אין מקלחת. אני לא [sib:יכול|יכולה] לחזור להורים, {אתה מבין|את מבינה}. רק כמה שבועות."' : '"בעל הבית מכר את הדירה, ונתן לי חודש. אני לא [sib:יכול|יכולה] לחזור להורים, {אתה מבין|את מבינה}. רק כמה שבועות, עד שאמצא משהו."'),
    choices: S => [
      { e: '🛋️', t: 'הספה שלך', eff: { close: { sib: 12 }, stress: 4 }, do: S => { A(S).sm = 1; }, text: 'מזוודה אחת, שני ארגזים, ו@sib [sib:בוכה|בוכה] במקלחת כשחושב[sib:|ת] שאף אחד לא שומע.' },
      { e: '💳', t: 'לעזור לשכור משהו קטן', cost: 6000, eff: { money: -6000, close: { sib: 6 } }, text: 'דירת סטודיו בפלורנטין, שלושה חודשים מראש. "אני אחזיר." זה בסדר אם לא.' },
      ...(S.people.partner ? [{ e: '🗣️', t: 'קודם לשאול את @partner', chance: 0.5, win: { eff: { close: { partner: 6, sib: 8 } }, do: S => { A(S).sm = 1; }, text: '@partner [partner:אמר|אמרה] "ברור, זו משפחה." קנית לו[partner:|ה] פרחים.' }, lose: { eff: { close: { sib: -10 } }, text: '@partner [partner:אמר|אמרה] לא. @sib [sib:עבר|עברה] לחבר. ביניכם, משהו התקרר.' } }] : []),
    ] },
  { id: 'sm_stay', thread: 'home', once: true, w: W, e: '🍝', tone: 'life', who: 'sib',
    if: { who: ['sib'], test: S => after(S, 'sm_ask', 1, 2) && A(S).sm },
    title: '"כמה שבועות" הפכו לשנה',
    text: S => `@sib עדיין על הספה. [sib:הוא מבשל|היא מבשלת] כל ערב, הילדים מתים [sib:עליו|עליה], ${S.people.partner ? 'אבל @partner כבר [partner:סופר|סופרת] את הימים.' : 'אבל הדירה שלך כבר לא באמת שלך.'}`,
    choices: [
      { e: '🗓️', t: 'לקבוע תאריך יציאה, בעדינות', eff: { close: { sib: -4, partner: 6 }, stress: -4 }, text: '"צודק{|ת}. סוף החודש." @sib אפילו [sib:נראה|נראתה] מוקל[sib:|ת].' },
      { e: '🏠', t: 'לעזור לחפש דירה ביחד', eff: { close: { sib: 10, partner: 3 }, money: -2000 }, text: 'שלושה סופי שבוע של דירות מוזנחות, ואז מצאתם אחת עם מרפסת. [sib:הוא|היא] חיבק[sib:|ה] אותך בפתח.', mem: 'השנה ש@sib גר[sib:|ה] אצלנו', me: '🧳' },
      { e: '🤷', t: 'שיישאר[sib:|ת] כמה שצריך'.replace('שיישאר[sib:|ת]', '[sib:שיישאר|שתישאר]'), eff: { close: { sib: 12, partner: -10 }, stress: 6 }, text: 'אחים זה לכל החיים. הזוגיות, מסתבר, צריכה תחזוקה.' },
    ] },

  // ================= חבר ילדות מוצא אותך =================
  { id: 'ch_find', thread: 'self', once: true, w: W, e: '👋', tone: 'life', img: 'm_bday',
    if: { age: [30, 60], test: S => rolled(S, 'ch', 0.65) },
    init: S => { const p = newPerson(S, 'kidfriend', S.gender); p.img = avatarFor('friend', p.g); return { p }; },
    title: (S, d) => `הודעה מ${d.p.name}`,
    text: (S, d) => `"וואו, זה באמת את[ה]? ${d.p.name} מהשכונה! ישבנו ביחד בכיתה ד', בנינו מחנה בוואדי. ${S.age - 9} שנה. בוא[|י] ניפגש?"`.replace('את[ה]', S.gender === 'f' ? 'את' : 'אתה').replace('בוא[|י]', S.gender === 'f' ? 'בואי' : 'בוא'),
    choices: (S, d) => [
      { e: '☕', t: 'קפה, השבוע', eff: { happiness: 5 }, do: S => { S.people.kidfriend = { ...d.p, role: 'kidfriend', close: 55 }; A(S).ch = 1; }, text: `זיהית את ${d.p.name} מהרגע הראשון. הצחוק אותו צחוק. ישבתם שלוש שעות.` },
      { e: '👍', t: 'לייק, ואולי פעם', eff: {}, text: 'פעם לא הגיעה. ככה זה עם פעם.' },
    ] },
  { id: 'ch_idea', thread: 'self', once: true, w: W, e: '💡', tone: 'life', who: 'kidfriend',
    if: { who: ['kidfriend'], test: S => after(S, 'ch_find', 1, 4) && A(S).ch },
    title: '@kidfriend עם רעיון',
    text: '"זוכר{|ת} את המחנה בוואדי? יש שם עכשיו שטח למכירה. בוא[kidfriend:|] נעשה מקום לקייטנות טבע. אני מביא[kidfriend:|ה] את הקשרים, את[ה] את הראש."'.replace('בוא[kidfriend:|]', '{בוא|בואי}').replace('את[ה] את הראש', '{אתה|את} את הראש'),
    choices: [
      { e: '🏕️', t: 'להשקיע ₪40K ולהיכנס כשותפ{|ה}', cost: 40000, chance: 0.5, win: { eff: { money: -40000, happiness: 8 }, do: S => { S.sideIncome += 2500; A(S).chBiz = 1; }, text: 'בקיץ הראשון: 120 ילדים, אפס פציעות, ועוד ₪2,500 בחודש. בניתם מחנה, שוב.', mem: 'הקייטנה בוואדי', me: '🏕️' }, lose: { eff: { money: -40000, stress: 8, close: { kidfriend: -10 } }, text: 'רישיונות, ביטוח, ושכן שהגיש התנגדות. אחרי שנה סגרתם. החברות שרדה. בקושי.' } },
      { e: '🍻', t: 'להישאר חברים, בלי עסקים', eff: { close: { kidfriend: 8 } }, text: '"אולי צדקת." נפגשים כל חודש, מדברים על הכול חוץ מכסף.' },
    ] },
];

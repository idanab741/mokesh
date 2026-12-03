// הודעות יזומות, רומן מהצד ואפליקציית ההיכרויות.
// [p:זכר|נקבה] ו-@p מתייחסים לאדם שאיתו מדברים. {זכר|נקבה} = השחקן.
import { g, clamp, rnd, pick, ri, feed, newPerson, kshekel, storyById, DEFAULT_PLAN, loveG, NAMES, remember, pushStory } from './engine.js';
import { breakUp, makePartner } from './life.js';
import { pickFace, faceImg } from './faces.js';

const T = (S, p, s) => g(S, (s || '').replace(/\[p:([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => (p && p.g === 'f' ? b : a)).replace(/@p\b/g, p ? p.name : ''));
// תוכן רומנטי (מעמוד ההגדרות): עדין כברירת מחדל, מלא רק כשהשחקן בחר
const hot = S => !!(S && S.cfg && S.cfg.romance === 1);
const personOf = (S, key) => (key.startsWith('kid') ? (S.children || [])[+key.slice(3)] : S.people[key]);
const roleOf = (S, key) => { if (key.startsWith('kid')) return 'kid'; const p = S.people[key]; if (!p) return null; if (S.affair && S.affair.key === key) return 'lover'; return ['buddy', 'buddy2', 'buddy3', 'oldfriend', 'homie', 'tripbuddy', 'local', 'kidfriend'].includes(p.role) || ['buddy2', 'buddy3', 'oldfriend'].includes(key) ? 'friend' : p.role; };
const queueOnce = (S, id) => { if (storyById(id) && S.seen[id] == null && !S.queue.includes(id)) S.queue.push(id); };

// ---------- כמה הודעות אפשר לשלוח השנה ----------
export const msgsLeft = S => { const P = S.plan || DEFAULT_PLAN; return Math.max(0, 10 + Math.round((P.love + P.friends) / 10) - ((S.acts && S.acts.msgs) || []).length); };
export const sentN = (S, key) => ((S.acts && S.acts.msgs) || []).filter(k => k === key).length;
export const sentTo = (S, key) => sentN(S, key) >= 3;
const usedIds = (S, key) => ((S.acts && S.acts.used) || {})[key] || [];
// אנשים שאפשר לכתוב להם
export function contacts(S) {
  const out = [];
  for (const [k, p] of Object.entries(S.people || {})) if (p && p.alive !== false && !['fallen', 'pet', 'rm'].includes(k) && p.name && composeFor(S, k).length) out.push(k);
  (S.children || []).forEach((c, i) => { if (S.age - c.born >= 6) out.push('kid' + i); });
  return out;
}

// ---------- מה אפשר לכתוב לכל אחד ----------
export function composeFor(S, key) {
  const p = personOf(S, key), r = roleOf(S, key);
  if (!p) return [];
  const P = S.people.partner, A = S.affair, O = [];
  const add = o => O.push(o);
  if (p.blocked != null && S.age - p.blocked < 4) return [];
  if (r === 'partner') {
    add({ e: '❤️', t: 'סתם רציתי להגיד שאני {אוהב|אוהבת} אותך', eff: { close: 5, happiness: 2 }, re: ['גם אני אותך. יותר ממה שאת[p:ה|] חושב[p:|ת] 🥹', 'מה קרה? 😄 גם אני אותך', '❤️❤️❤️ תחזור[p:|י] מוקדם?'] });
    add({ e: '🍷', t: 'הערב אני {מזמין|מזמינה} אותך לדייט. תתלבש[p:|י] יפה', cost: 450, eff: { close: 8, happiness: 4 }, re: ['יש!! לאן? 😍', 'סוף סוף. כבר שכחתי איך זה לצאת איתך 😉'] });
    if (!P.livesWith && !S.married && S.age - (P.since ?? S.age) >= 1) add({ e: '🏠', t: 'מה דעתך שנעבור לגור ביחד?', do: S => queueOnce(S, 'move_in'), eff: { close: 6 }, re: ['רגע. ברצינות? כן!! 😭', 'חיכיתי שתשאל[p:|י] את זה 🏠'], note: 'זה יעלה בהמשך השנה' });
    else if (P.livesWith && !S.married && S.age - (P.since ?? S.age) >= 2) add({ e: '💍', t: 'חשבת פעם על חתונה? כאילו, שלנו', do: S => queueOnce(S, 'proposal'), eff: { close: 6, stress: 3 }, re: ['...חשבתי. הרבה 🙈', 'אתה מציע[p:|ה] לי בוואטסאפ?? 😂 נדבר בבית'.replace('אתה מציע[p:|ה]', '{אתה מציע|את מציעה}')], note: 'זה יעלה בהמשך השנה' });
    else if (S.married && !S.kids && S.age < 43) add({ e: '👶', t: 'אולי הגיע הזמן שנדבר על ילד?', do: S => queueOnce(S, 'baby_talk'), eff: { close: 4, stress: 3 }, re: ['בוא[p:|י] נדבר הערב. בלי טלפונים ❤️', 'אני מפחד[p:|ת]. אבל כן. בוא[p:|י] נדבר'], note: 'זה יעלה בהמשך השנה' });
    if (P.close < 55) add({ e: '🗣️', t: 'אנחנו צריכים לדבר. על אנחנו', chance: clamp(P.close / 100 + 0.2, 0.2, 0.75), win: { eff: { close: 15, stress: -6 }, re: 'דיברנו עד שלוש בלילה. אני שמח[p:|ה] שכתבת ❤️' }, lose: { eff: { close: -8, stress: 8 }, re: 'אני לא יודע[p:|ת] אם יש לי כוח לשיחה הזאת עוד פעם.' } });
    add({ e: '💔', t: 'אני {חושב|חושבת} שאנחנו צריכים להיפרד', hint: 'מכאן אין חזרה פשוטה', do: S => { const n = S.people.partner && S.people.partner.name; breakUp(S); S.happiness = clamp(S.happiness - 6); S.stress = clamp(S.stress + 10); }, re: ['מה?? בוואטסאפ?? אתה רציני?'.replace('אתה רציני', '{אתה רציני|את רצינית}'), 'ידעתי שזה מגיע. רק לא חשבתי שככה.', '...'], note: 'נפרדתם. מכאן מתחיל פרק חדש' });
    if (A) add({ e: '🤥', t: 'אני חוזר{|ת} מאוחר היום. עבודה', eff: { stress: 5, close: -3 }, do: S => { S.affair.lies = (S.affair.lies || 0) + 1; }, re: ['שוב? בסדר.', 'זה כבר הפעם השלישית החודש. סתם אומר[p:|ת].'] });
  } else if ((r === 'mom' || r === 'dad') && !p.knowsOut && (S.attract === S.gender || S.attract === 'b' || (P && P.g === S.gender))) {
    add({ e: '🏳️‍🌈', t: `${r === 'mom' ? 'אמא' : 'אבא'}, יש משהו שאני {צריך|צריכה} לספר לך`, hint: 'לצאת מהארון. התגובה לא בשליטתך.', chance: clamp(0.35 + p.close / 200, 0.3, 0.8),
      win: { do: S => { p.knowsOut = true; S.tags.push('out'); }, eff: { close: 10, happiness: 10, stress: -8 }, re: r === 'mom' ? 'אתה חושב שלא ידעתי? אני אמא שלך. אני אוהבת אותך בדיוק אותו דבר. יותר, אפילו ❤️'.replace('אתה חושב', '{אתה חושב|את חושבת}') : '...לקח לי דקה. אני פה. אתה הבן שלי, וזה לא משתנה 🤍'.replace('אתה הבן שלי', '{אתה הבן שלי|את הבת שלי}'), note: 'יצאת מהארון. ההורים איתך' },
      lose: { do: S => { p.knowsOut = true; p.rejects = S.age; S.tags.push('out'); }, eff: { close: -30, happiness: -10, stress: 14 }, re: r === 'mom' ? 'אני לא יכולה לדבר על זה עכשיו.' : 'זה שלב. זה יעבור. אל תספר לסבתא.'.replace('תספר', '{תספר|תספרי}'), note: 'זה כואב. אולי עם הזמן' } });
  }
  if (r === 'mom' || r === 'dad') {
    add({ e: '❤️', t: '{מתגעגע|מתגעגעת}. אני בא{|ה} בשישי', eff: { close: 7 }, re: r === 'mom' ? ['סוף סוף! אני עושה את הקציצות שאת[ה|] אוהב[|ת] 😍'.replace('את[ה|] אוהב[|ת]', '{אתה אוהב|את אוהבת}'), 'אבא ישמח. הוא לא יגיד, אבל ישמח ❤️'] : ['אני מכין על האש. תביא[|י] רעב 🔥'.replace('תביא[|י]', '{תביא|תביאי}'), 'מצוין. יש משהו שאני רוצה להראות לך בגינה'] });
    if (S.money < 9000) add({ e: '💸', t: 'קצת קשה לי החודש. אפשר עזרה?', eff: { money: 3500, close: -2, happiness: -2 }, re: ['העברתי. ואל תגיד[|י] תודה, אני ההורה שלך'.replace('תגיד[|י]', '{תגיד|תגידי}'), 'העברתי 3,500. אבל בוא נשב על התקציב שלך, טוב?'] });
    add({ e: '📸', t: 'שולח{|ת} לך תמונה מהשבוע', eff: { close: 4 }, re: ['איזה יופי! שמרתי ברקע 😍', 'הדפסתי ושמתי על המקרר'] });
  } else if (r === 'sib') {
    add({ e: '☕', t: 'בוא[p:|י] ניפגש. רק אנחנו, בלי ההורים', cost: 120, eff: { close: 9, happiness: 2 }, re: ['סוף סוף 😅 חמישי?', 'יש לי כל כך הרבה לספר לך'] });
    if (S.people.mom || S.people.dad) add({ e: '👵', t: 'צריך לדבר על ההורים. הם מזדקנים', eff: { close: 5, stress: 3, parents: 3 }, re: ['כן. גם אני חושב[p:|ת] על זה. בוא[p:|י] נתחלק'] });
  } else if (r === 'friend') {
    add({ e: '🍺', t: 'בירה הערב? אני {מזמין|מזמינה}', cost: 150, eff: { close: 7, happiness: 3 }, re: ['כבר בדרך 🍻', 'אחרי עשר? יש לי שטויות בעבודה', 'סוף סוף מישהו מציע!'] });
    add({ e: '🏕️', t: 'סופ"ש בצפון. רק אנחנו, בלי טלפונים', cost: 1800, eff: { close: 14, happiness: 6, stress: -6 }, re: ['סגור!!! אני מביא[p:|ה] את המנגל 🔥', 'אתה זוכר מה קרה בפעם הקודמת? 😂 בפנים'.replace('אתה זוכר', '{אתה זוכר|את זוכרת}')] });
    add({ e: '😔', t: 'אני {צריך|צריכה} לדבר עם מישהו', eff: { stress: -8, close: 5 }, re: ['אני פה. מתקשר[p:|ת] עכשיו', 'מה קרה? אני מגיע[p:|ה] אלייך'.replace('אלייך', '{אליך|אלייך}')] });
  } else if (r === 'boss' && S.job) {
    add({ e: '📈', t: 'אפשר לקבוע שיחה? על השכר שלי', chance: clamp(0.22 + S.reputation / 220 + p.close / 300, 0.1, 0.72), once: 'raise',
      win: { do: S => { S.job.salary = Math.round(S.job.salary * 1.08); }, eff: { happiness: 5 }, re: 'קראתי. מגיע לך. 8% מהחודש הבא, ותמשיך[|י] ככה'.replace('תמשיך[|י]', '{תמשיך|תמשיכי}') },
      lose: { eff: { close: -6, stress: 5 }, re: 'זה לא הזמן. נדבר ברבעון הבא.' } });
    add({ e: '💡', t: 'יש לי רעיון לפרויקט. אפשר 10 דקות?', eff: { reputation: 5, stress: 5, close: 4 }, re: ['תביא[|י] מצגת ביום ראשון'.replace('תביא[|י]', '{תביא|תביאי}'), 'מעניין. כתוב[|י] לי עמוד אחד'.replace('כתוב[|י]', '{כתוב|כתבי}')] });
  } else if (r === 'coworker') {
    add({ e: '☕', t: 'קפה בהפסקה?', eff: { close: 6 }, re: ['עשר דקות, ליד המעלית', 'רק אם את[ה|] מזמין[|ה] 😏'.replace('את[ה|] מזמין[|ה]', '{אתה מזמין|את מזמינה}')] });
    if (P && !A && p.g === loveG(S)) add({ e: '😏', t: 'היה כיף איתך היום. אולי קצת יותר מדי כיף', flirt: true, chance: 0.55,
      win: { do: S => setAffair(S, key), eff: { happiness: 4, stress: 6 }, re: 'גם אני חשבתי על זה כל היום 🔥 רק שאף אחד לא ידע' },
      lose: { eff: { close: -12, stress: 4 }, re: 'אה... בוא[|י] נשמור על זה מקצועי, טוב?'.replace('בוא[|י]', '{בוא|בואי}') } });
  } else if (r === 'ex') {
    if (!P) add({ e: '👋', t: 'מה שלומך? חשבתי עלייך היום'.replace('עלייך', p.g === 'f' ? 'עלייך' : 'עליך'), chance: 0.3,
      win: { do: S => { const ex = S.people.ex; S.people.ex = null; makePartner(S, { ...ex, met: 'ex' }); if (S.chats) { S.chats.partner = [...(S.chats.ex || []), ...(S.chats.partner || [])]; S.chats.ex = []; } }, eff: { happiness: 8 }, re: 'גם אני חשבתי עלייך. קפה? כמו פעם?'.replace('עלייך', '{עליך|עלייך}'), note: 'חזרתם' },
      lose: { eff: { happiness: -3 }, re: 'טוב לשמוע ממך. אני עם מישהו עכשיו 🙂' } });
    else if (!A && p.g === loveG(S)) add({ e: '🌙', t: 'אני עדיין חושב{|ת} עלייך לפעמים'.replace('עלייך', p.g === 'f' ? 'עלייך' : 'עליך'), flirt: true, chance: 0.45,
      win: { do: S => setAffair(S, 'ex'), eff: { happiness: 3, stress: 7 }, re: 'גם אני. אולי ניפגש? רק לדבר...' },
      lose: { eff: { stress: 3 }, re: 'אל תכתוב[|י] לי דברים כאלה. יש לך מישהו.'.replace('תכתוב[|י]', '{תכתוב|תכתבי}') } });
  } else if (r === 'lover') {
    add({ e: '🔥', t: 'להיפגש הערב? אותו מקום', trace: 1, eff: { happiness: 5, stress: 5, close: 6 }, re: ['כבר מחכה 🔥', 'רק אם תבוא[|י] בזמן הפעם 😏'.replace('תבוא[|י]', '{תבוא|תבואי}')] });
    add({ e: '🛑', t: 'זה חייב להיגמר. אני לא יכול{|ה} יותר', do: S => endAffair(S), eff: { stress: -6, happiness: -4 }, re: ['ידעתי שזה יגיע. שמור[|י] על עצמך'.replace('שמור[|י]', '{שמור|שמרי}'), 'אתה עושה טעות.'.replace('אתה עושה', '{אתה עושה|את עושה}')], note: 'הרומן נגמר. כדאי למחוק את הצ׳אט' });
    if (P) add({ e: '💔', t: `אני עוזב{|ת} את ${P.name}. בשבילך`, do: S => leaveForLover(S), eff: { stress: 12, happiness: 2 }, re: ['באמת? אתה בטוח?? 😭'.replace('אתה בטוח', '{אתה בטוח|את בטוחה}')], note: 'פרידה. עכשיו זה רשמי' });
  } else if (r === 'kid') {
    add({ e: '❤️', t: 'רק רציתי להגיד שאני גא{ה|ה} בך', eff: { close: 6 }, re: ['די 😳 אבל תודה', '❤️ גם אני בך'] });
    add({ e: '🍕', t: 'פיצה הערב? רק שנינו', cost: 150, eff: { close: 9, happiness: 3 }, re: ['כןןן! עם תוספת זיתים', 'אפשר להביא חבר?'] });
  }
  // סולם רומנטי: עם כל מי שהדמות נמשכת אליו (חברים, קולגות, מקומיים, אקסים)
  if (ROMANCE.includes(key) && !key.startsWith('kid') && S.people[key] && p.g === loveG(S) && !(S.affair && S.affair.key === key) && P !== p) romance(S, key, p, add);
  if (r === 'partner') partnerSpice(S, p, add);
  return O.filter(o => !usedIds(S, key).includes(o.id || o.t));
}
const ROMANCE = ['homie', 'friend', 'coworker', 'local', 'tripbuddy', 'kidfriend', 'neighbor', 'ex', 'buddy2', 'buddy3', 'oldfriend'];
function romance(S, key, p, add) {
  const h = p.heat || 0, P = S.people.partner, she = p.g === 'f';
  if (h === 0) add({ id: 'r0', e: '😏', t: pick(['את[p:ה|] יודע[p:|ת] שאת[p:ה|] נראה[p:|ית] טוב היום? סתם, אומר{|ת}', 'חלמתי עלייך הלילה. לא אגיד מה 🙈', 'למה כל פעם שאני רואה אותך אני {מחייך|מחייכת} כמו {מטומטם|מטומטמת}?']).replace(/את\[p:ה\|\]/g, she ? 'את' : 'אתה').replace('עלייך', she ? 'עלייך' : 'עליך'), flirt: !!P, chance: clamp(0.45 + p.close / 300, 0.3, 0.8),
    win: { do: S2 => { p.heat = 1; }, eff: { happiness: 3 }, re: [`חחח מאיפה זה בא עכשיו? 😳 ...אבל אני לא מתלונ[p:ן|נת]`, 'אוקיי, עכשיו אני מסמיק[p:|ה] באמצע הישיבה. תודה רבה 😅❤️', 'רציתי להגיד לך את זה כבר מזמן, בעצם 🙈'], note: '[p:הוא|היא] לא נבהל[p:|ה]. משהו נפתח',
      fu: [{ t: 'אז אולי תגיד{|י} לי מה חלמת? 😉'.replace('תגיד{|י}', she ? 'תגידי' : 'תגיד'), re: 'לא בוואטסאפ 😏 אולי בבירה' }, { t: 'סתם, צחקתי 😅', re: 'ברור שצחקת 😂', eff: { close: -2 } }] },
    lose: { eff: { close: -3 }, re: ['חחח מה קרה לך היום? 😂 שתית?', 'אה... תודה? 😅', 'אני אעשה כאילו לא ראיתי את זה'], note: 'לא הפעם. אולי זה לא הכיוון' } });
  else if (h === 1) add({ id: 'r1', e: '🍷', t: 'דרינק השבוע? רק שנינו, בלי כל החבר\'ה', flirt: !!P, chance: clamp(0.5 + p.close / 300, 0.35, 0.85),
    win: { do: S2 => { p.heat = 2; }, eff: { happiness: 4, money: -250 }, re: ['כן. חמישי בתשע, הבר הקטן בלבונטין. ותלבש{|י} משהו יפה 😉', 'חיכיתי שתשאל{|י} 🙈 כן!'], note: 'דייט. או לפחות משהו שנראה כמו דייט',
      fu: [{ t: 'מה זה משהו יפה? 😏', re: 'תפתיע[p:|י] אותי 🔥' }, { t: 'מבטיח{|ה} לא לאחר', re: 'כבר מאחר{|ת} בחלום שלי 😂' }] },
    lose: { eff: { close: -4 }, re: ['אני... לא בטוח[p:|ה] שזה רעיון טוב. בוא{|י} נשאר חברים, טוב?', 'השבוע עמוס, נדבר 🙏'], note: '[p:הוא|היא] עוצר[p:|ת] את זה' } });
  else if (h === 2) add({ id: 'r2', e: '💋', t: 'לנסות לנשק', act: 'נפגשתם בבר. בסוף הערב, ליד הדלת, ניסית לנשק', flirt: !!P, chance: clamp(0.5 + p.close / 400, 0.4, 0.85), hint: 'אחרי הבר, ליד הדלת',
    win: { do: S2 => { p.heat = 3; if (P) { S2.affair ||= null; } }, eff: { happiness: 7, stress: P ? 6 : 0 }, re: ['...אני עדיין מרגיש[p:|ה] את זה על השפתיים 🔥', 'למה לקח לנו כל כך הרבה זמן?? 😍'], note: S2 => hot(S2) ? `עמדתם ליד הדלת דקה ארוכה מדי. ${she ? 'היא' : 'הוא'} הסתכל${she ? 'ה' : ''} לך בעיניים, ואז הנשיקה. ארוכה, איטית, והידיים כבר לא ידעו איפה לעצור.${P ? ' בדרך הביתה כיבית את הטלפון.' : ''}` : `עמדתם ליד הדלת דקה ארוכה מדי, ואז הנשיקה.${P ? ' בדרך הביתה כיבית את הטלפון.' : ''}`,
      fu: [{ t: 'אני רוצה עוד 😏', re: 'אז אל [p:תיתן|תיתני] לי ללכת בפעם הבאה 🔥' }, { t: 'זה היה טעות?', re: 'אם זה טעות, אני רוצה לטעות עוד הרבה 🙈' }] },
    lose: { do: S2 => { p.heat = 1; }, eff: { close: -8, stress: 4 }, re: ['רגע... לא. סליחה. אני לא יכול[p:|ה]', 'וואו. אוקיי. בוא{|י} נשכח שזה קרה'], note: 'רגע מביך ליד הדלת. מחר יהיה מוזר' } });
  else if (h === 3) add({ id: 'r3', e: '🔥', t: 'להזמין אליי הלילה', flirt: !!P, chance: 0.7, hint: P ? 'מכאן זו כבר בגידה' : 'אין דרך חזרה לחברות של פעם',
    win: { do: S2 => { p.heat = 4; if (P && !S2.affair) setAffair(S2, key); }, eff: { happiness: 9, stress: P ? 10 : -4 }, re: hot(S) ? ['עדיין לא ישנתי 😍 אתה בטוח שזה אמיתי?'.replace('אתה בטוח', '{אתה בטוח|את בטוחה}'), 'הלילה הזה 🔥🔥🔥 אני לא מסוגל[p:|ת] להתרכז בעבודה'] : ['עדיין מחייכ[p:|ת]. {אתה בטוח|את בטוחה} שזה אמיתי?', 'אני לא מסוגל[p:|ת] להתרכז בעבודה היום'],
      note: S2 => hot(S2) ? `${she ? 'היא' : 'הוא'} הגיע${she ? 'ה' : ''} בעשר עם בקבוק יין שלא נפתח. הבגדים נשארו במסדרון, השמיכה על הרצפה, והשכנים כנראה שמעו. בבוקר שתיתם קפה במיטה וצחקתם על כל השנים שבזבזתם.${P ? ' בשבע הטלפון הראה שלוש שיחות שלא נענו מ' + P.name + '.' : ''}` : `${she ? 'היא' : 'הוא'} הגיע${she ? 'ה' : ''} בעשר עם בקבוק יין. מה שקרה אחר כך נשאר ביניכם. בבוקר שתיתם קפה וצחקתם על כל השנים שבזבזתם.${P ? ' בשבע הטלפון הראה שלוש שיחות שלא נענו מ' + P.name + '.' : ''}` },
    lose: { eff: { close: -5 }, re: ['לא הלילה. אני [p:צריך|צריכה] רגע לחשוב על כל זה', 'אני רוצה. אבל לא ככה. לא עדיין'], note: '[p:הוא|היא] עוד לא שם' } });
  else if (h >= 4 && !P) {
    add({ id: 'r4', e: '💞', t: 'אז מה אנחנו? בוא{|י} נעשה את זה רשמי', chance: 0.7, win: { do: S2 => { const d = { ...p, met: 'החברות שהפכה לאהבה' }; S2.people[key] = null; makePartner(S2, d); if (S2.chats) { S2.chats.partner = [...(S2.chats[key] || []), ...(S2.chats.partner || [])]; S2.chats[key] = []; } }, eff: { happiness: 12 }, re: ['חשבתי שלא תשאל{|י} אף פעם 😭❤️ כן!!', 'כן. כן. כן. ועכשיו כולם יגידו "ידענו"'], note: 'מחברים לזוג. מכאן זה סיפור חדש' },
      lose: { eff: { close: -6, happiness: -4 }, re: ['אני... לא בטוח[p:|ה] שאני רוצה זוגיות עכשיו. זה היה מדהים, אבל', 'בוא{|י} לא נהרוס חברות טובה'], note: 'הלב רצה יותר ממה [p:שהוא|שהיא] [p:מוכן|מוכנה] לתת' } });
    add({ id: 'r5', e: '🌙', t: 'להשאיר את זה ככה, בלי הגדרות 😏', eff: { happiness: 5, close: 3 }, re: ['בלי הגדרות, עם הרבה לילות 🔥', 'עשינו עסק 😏 חמישי אצלך?'], note: 'חברים, עם הטבות' });
  }
}
function partnerSpice(S, p, add) {
  if (!hot(S)) add({ id: 'ps1', e: '🌙', t: 'מה יש לך הערב? רק שנינו', eff: { close: 4, happiness: 3 },
    re: ['עוד אין תוכניות. יש לך רעיון?', 'בשבילך אני פנוי[p:|ה]. תבוא{|י} מוקדם'], fu: [{ t: 'אני כבר בדרך', re: 'מחכה' }, { t: 'תשמר[p:|י] לי את הערב', re: 'מבטיח[p:|ה]. ואני גם קונה יין' }] });
  else add({ id: 'ps1', e: '😏', t: 'מה {אתה עושה|את עושה}... כלומר, מה את[p:ה|] לובש[p:|ת] עכשיו?'.replace('{אתה עושה|את עושה}... כלומר, ', ''), eff: { close: 4, happiness: 3 },
    re: ['מה פתאום אתה שואל באמצע היום 😳 ...שום דבר מיוחד. בינתיים 😏'.replace('אתה שואל', '{אתה שואל|את שואלת}'), 'תבוא{|י} הביתה ותראה{|י} בעצמך 🔥'], fu: [{ t: 'אני כבר בדרך 🏃', re: 'הדלת פתוחה 😏' }, { t: 'תשמר[p:|י] לי את זה להערב', re: 'מבטיח[p:|ה]. ואני גם קונה יין 🍷' }] });
  add({ id: 'ps2', e: '🎁', t: 'תחזור[p:|י] מוקדם היום. יש לי הפתעה בשבילך', eff: { close: 7, happiness: 4, money: -200 }, re: ['מה?? תגיד{|י} לפחות רמז 😍', 'אני עוזב[p:|ת] עכשיו. ברצינות.'], note: 'נרות, ארוחה שהזמנת מהמסעדה האהובה, ומוזיקה מהשנה שהכרתם. הקינוח כבר לא היה במטבח', fu: [{ t: 'רמז: הקינוח זה אני 😏', re: '...אני כבר באוטו 🔥🔥' }] });
}

// ---------- שליחה ----------
export function sendMsg(S, key, i) {
  const p = personOf(S, key), o = composeFor(S, key)[i];
  if (!p || !o || msgsLeft(S) <= 0 || sentTo(S, key)) return null;
  (S.acts.msgs ||= []).push(key);
  ((S.acts.used ||= {})[key] ||= []).push(o.id || o.t);
  const me = T(S, p, o.t);
  let br = o, won = null;
  if (o.chance != null) { won = rnd() < o.chance; br = won ? o.win : o.lose; }
  if (o.cost) S.money -= o.cost;
  const eff = { ...(o.eff || {}), ...(br.eff || {}) };
  for (const [k, v] of Object.entries(eff)) {
    if (k === 'close') p.close = clamp(p.close + v);
    else if (k === 'parents') ['mom', 'dad'].forEach(r => { const q = S.people[r]; if (q && q.alive !== false) q.close = clamp(q.close + v); });
    else if (k === 'money') S.money += v;
    else if (S[k] != null) S[k] = clamp(S[k] + v);
  }
  const reText = T(S, p, Array.isArray(br.re) ? pick(br.re) : br.re);
  if (br.do) br.do(S);
  if (S.affair && S.affair.key === key) S.affair.trace = (S.affair.trace || 0) + 2;
  const k2 = !key.startsWith('kid') && !S.people[key] && S.people.partner && S.people.partner.name === p.name ? 'partner' : key;
  (S.chats[k2] ||= []).push(o.act ? { f: 'n', x: '💋 ' + T(S, p, o.act), a: S.age } : { f: 'm', x: me, a: S.age });
  if (reText) S.chats[k2].push({ f: 't', x: reText, a: S.age });
  feed(S, o.e || '💬', `הודעה ל${p.name}`, `"${me}"`);
  const note = br.note || o.note || ''; const noteT = T(S, p, typeof note === 'function' ? note(S) : note);
  return { me, re: reText, won, note: noteT, cost: o.cost || 0, eff, fu: (br.fu || o.fu || []).map(f => ({ ...f, t: T(S, p, f.t), re: T(S, p, f.re) })), key: k2 };
}
// המשך שיחה: עוד סבב, בלי לבזבז הודעה
export function followUp(S, key, f) {
  const p = personOf(S, key); if (!p || !f) return null;
  (S.chats[key] ||= []).push({ f: 'm', x: f.t, a: S.age });
  if (f.re) S.chats[key].push({ f: 't', x: f.re, a: S.age });
  for (const [k, v] of Object.entries(f.eff || {})) { if (k === 'close') p.close = clamp(p.close + v); else if (S[k] != null) S[k] = clamp(S[k] + v); }
  if (S.affair && S.affair.key === key) S.affair.trace = (S.affair.trace || 0) + 1;
  return f;
}

// ---------- רומן ----------
export function setAffair(S, key, extra) {
  const p = S.people[key];
  if (!p) return;
  S.affair = { name: p.name, key, age: S.age, trace: 0, ...(extra || {}) };
  if (!S.tags.includes('affair')) S.tags.push('affair');
  affairMsgs(S, true);
}
// הודעות מהצד מגיעות לטלפון, וכל אחת שנשארת שם היא סיכון
export function affairMsgs(S, first) {
  const A = S.affair; if (!A) return;
  const p = S.people[A.key]; if (!p) return;
  const pn = S.people.partner ? S.people.partner.name : '';
  const L = first ? [hot(S) ? 'אני עדיין מרגיש[p:|ה] את אתמול 🔥' : 'אני עדיין חושב[p:|ת] על אתמול', '{תמחק|תמחקי} את זה אחרי {שתקרא|שתקראי} 🙈'] : pick([['מתגעגע[p:|ת]. מתי שוב?', 'יש לי שעה פנויה בחמישי 😏'], ['ראיתי אותך היום ולא יכולתי להגיד כלום', 'זה משגע אותי'], ['{חלמתי עליך|חלמתי עלייך}', pn ? `מתי {אתה מספר|את מספרת} ל${pn}?` : 'מתי נפסיק להסתתר?']]);
  for (const x of L) (S.chats[A.key] ||= []).push({ f: 't', x: T(S, p, x), a: S.age, secret: true });
  A.trace = (A.trace || 0) + L.length;
}
export function wipeChat(S, key) {
  if (S.chats) S.chats[key] = (S.chats[key] || []).filter(m => !m.secret && m.a !== S.age);
  if (S.affair && S.affair.key === key) { S.affair.trace = 0; S.affair.wiped = S.age; }
}
export function endAffair(S) {
  const A = S.affair; if (!A) return;
  S.affair = null; S.tags = S.tags.filter(t => t !== 'affair');
  if (A.key === 'fling') { S.people.oldfling = { ...S.people.fling, role: 'oldfling' }; S.people.fling = null; if (S.chats) { S.chats.oldfling = S.chats.fling || []; S.chats.fling = []; } }
  else if (S.people[A.key]) S.people[A.key].close = clamp(S.people[A.key].close - 20);
}
function leaveForLover(S) {
  const A = S.affair; if (!A) return;
  const p = S.people[A.key];
  breakUp(S);
  if (!p) return;
  if (A.key !== 'coworker') { S.people[A.key] = null; }
  makePartner(S, { ...p, met: 'affair' });
  if (S.chats) { S.chats.partner = [...(S.chats[A.key] || [])]; if (A.key !== 'coworker') S.chats[A.key] = []; }
}
// רומן בלי תיעוד בטלפון: מישהו בחוץ (נסיעה, ערב)
export function flingAffair(S) {
  const p = newPerson(S, 'fling', loveG(S), { close: 55, img: null });
  p.img = { m: 'p_m3', f: 'p_f3' }[p.g];
  S.people.fling = p;
  setAffair(S, 'fling');
}

// ---------- Match: חפיסת פרופילים לכל שנה, החלקה, התאמה ודייט ----------
const BIOS = {
  m: ['מהנדס ביום, מתופף בלילה', 'יש לי כלב בשם פלאפל. הוא בוחר את הדייטים', 'חובב שקשוקות ושקיעות בגורדון', 'רץ מרתונים. גם אחרי אוטובוסים', 'שף חובב. הלזניה שלי שוברת לבבות', 'מורה להיסטוריה. אספר לך הכול על 1948', 'גר עם 3 עציצים ומצליח לשמור על כולם', 'מחפש מישהו לטיול בצפון ולשיחות עד הבוקר', 'פיזיותרפיסט. אסדר לך את הגב ואת מצב הרוח', 'גיטרה, קפה שחור וספרים משומשים', 'חוזר מהודו כבר שלוש שנים', 'מתכנת שמבשל טוב יותר ממה שהוא כותב קוד', 'צלם חתונות. אצלי כולם יוצאים טוב', 'גולש בבוקר, עובד בצהריים, ישן מוקדם', 'אחים, משפחה, שבת אצל אמא. זה אני', 'סטודנט לרפואה. אין לי זמן, אבל בשבילך אמצא', 'עושה קרמיקה בסופי שבוע. הכוסות יוצאות עקומות', 'פודקאסטים, ריצה ושווארמה בשתיים בלילה'],
  f: ['פסיכולוגית. כן, אני כבר יודעת מה {אתה חושב|את חושבת}', 'יוגה בבוקר, בירה בערב', 'מעצבת. אל {תשלח|תשלחי} לי GIF עם Comic Sans', 'אחות בשניידר. הלב שלי במקום הנכון', 'גרה בפלורנטין עם חתולה בשם שקד', 'רוקדת סלסה כל רביעי. {אתה מצטרף|את מצטרפת}?', 'מחפשת {שותף|שותפה} לסופ"שים ולשקשוקה', 'עורכת דין ביום, קוראת ספרים בלילה', 'מורה לכיתה ג׳. יש לי סבלנות לכולם חוץ מלאיחורים', 'אדריכלית. אני אשפוט לך את הסלון', 'טיילתי בדרום אמריקה חצי שנה ועוד לא חזרתי בראש', 'שפית קונדיטורית. העוגיות עליי', 'רצה חצי מרתון. לאט, אבל מסיימת', 'סטודנטית לקולנוע. הסרט הראשון כבר בדרך', 'וטרינרית. כן, אני אוהבת חיות יותר מאנשים', 'מחפשת מישהו שיצחיק אותי בתור לסופר', 'קפה של הבוקר, ים של אחר הצהריים', 'עובדת בהייטק ושונאת לדבר על הייטק'],
};
// טינגל: אין הגבלה. כשהפרופילים נגמרים, מגיעים חדשים
function moreProfiles(S, D, n) {
  const gg = loveG(S), used = new Set([S.name, ...Object.values(S.people).filter(Boolean).map(p => p.name), ...D.list.map(p => p.name)]);
  let names = NAMES[gg].filter(n => !used.has(n));
  if (names.length < n) names = NAMES[gg].filter(x => !D.list.slice(-6).some(p => p.name === x));
  names = names.sort(() => rnd() - 0.5);
  const bios = BIOS[gg].filter(b => !D.list.some(p => p.bioK === b)).sort(() => rnd() - 0.5);
  const fs = new Set(D.list.slice(-12).map(p => p.face));
  for (let i = 0; i < n; i++) {
    const age = clamp(S.age + ri(-3, 4), 19, 70); let face = pickFace(S, gg, age), k = 0;
    while (fs.has(face) && k++ < 30) face = pickFace(S, gg, age); fs.add(face);
    const bk = bios[i % bios.length];
    D.list.push({ g: gg, name: names[i % names.length], face, img: faceImg(gg, face, age), age, bio: g(S, bk), bioK: bk, km: ri(2, 24), like: clamp(0.35 + rnd() * 0.4, 0.2, 0.8) });
  }
}
export function matchDeck(S) {
  if (S.mdeck && S.mdeck.list) { const D = S.mdeck; if (D.i > 40) { D.list.splice(0, 30); D.i -= 30; } if (D.list.length - D.i < 3) moreProfiles(S, D, 8); return D; }
  S.mdeck = { age: S.age, list: [], i: 0, matches: [], dated: 0 };
  moreProfiles(S, S.mdeck, 10);
  return S.mdeck;
}
export const matchOpen = S => S.age >= 18 && S.age <= 62;
export function swipe(S, right) {
  const D = matchDeck(S), p = D.list[D.i];
  if (!p) return null;
  D.i++;
  if (!right) return { p, matched: false };
  const matched = rnd() < p.like;
  if (matched) D.matches.push({ ...p, done: false });
  return { p, matched };
}
// דייט עם התאמה: עד שני דייטים בשנה
export function dateMatch(S, idx) {
  const D = matchDeck(S), m = D.matches[idx];
  if (!m || m.done) return null;
  m.done = true; D.dated++;
  // דייט אמיתי: סצנה שלמה (romance.js). אם משהו לא עובד, נופלים להטלה הישנה
  S._dateM = { g: m.g, name: m.name, img: m.img, age: m.age };
  const at = pushStory(S, 'md_date');
  if (at >= 0) return { scene: at };
  const cost = 220; S.money -= cost;
  const ok = rnd() < clamp(0.32 + (S.traits.social || 50) / 250 + S.happiness / 500, 0.3, 0.8);
  const he = m.g === 'f';
  if (ok && S.people.partner) {
    S.people.fling = { role: 'fling', g: m.g, name: m.name, img: m.img, close: 60, alive: true };
    setAffair(S, 'fling'); S.affair.trace += 2; S.happiness = clamp(S.happiness + 5); S.stress = clamp(S.stress + 6);
    feed(S, '🤫', `דייט עם ${m.name}`, 'אף אחד לא יודע. בינתיים.');
    return { ok, m, cost, text: g(S, `אמרת ל${S.people.partner.name} שיש לך ערב עבודה. בר אפלולי בדרום העיר, ${m.name} ${he ? 'צחקה' : 'צחק'} מכל מה שאמרת, ${hot(S) ? 'ובסוף הערב הידיים כבר לא נשארו על השולחן. הנשיקה בחניה הייתה ארוכה מדי בשביל "סתם".' : 'והערב נגמר בנשיקה בחניה, ארוכה מדי בשביל "סתם".'} בדרך הביתה מחקת את ההיסטוריה. כמעט את כולה.`) };
  }
  if (ok) {
    makePartner(S, { g: m.g, name: m.name, img: m.img, met: 'הדייט מטינגל' });
    S.happiness = clamp(S.happiness + 8);
    remember(S, '💘', `הדייט הראשון עם ${m.name}`, 'm_date');
    (S.chats.partner ||= []).push({ f: 't', x: he ? 'הגעתי הביתה. עדיין מחייכת כמו מטומטמת 🙈' : 'הגעתי הביתה. עדיין מחייך כמו מטומטם 🙈', a: S.age });
    feed(S, '💘', `דייט עם ${m.name}`, 'זה עבד. אתם ביחד.');
    return { ok, m, cost, text: g(S, `בר קטן בלבונטין. ${m.name} ${he ? 'הזמינה' : 'הזמין'} עוד סיבוב, ואז עוד אחד. בשתיים בלילה עוד עמדתם ליד האוטו, ולא רציתם ללכת. עכשיו אתם ביחד.`) };
  }
  S.happiness = clamp(S.happiness - 2);
  feed(S, '☕', `דייט עם ${m.name}`, 'לא היה ניצוץ.');
  return { ok, m, cost, text: pick([`${m.name} ${he ? 'הייתה נחמדה' : 'היה נחמד'}. רק נחמד. שלחתם "היה כיף" ושניכם ידעתם.`, `${m.name} ${he ? 'דיברה' : 'דיבר'} שעה על האקס. ${he ? 'היא' : 'הוא'} עוד לא שם.`, `ארבעים דקות איחור, ואז "${he ? 'סליחה, הייתי' : 'סליחה, הייתי'} בטוח${he ? 'ה' : ''} שזה מחר". לא.`]) };
}

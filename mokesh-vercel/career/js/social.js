// הודעות יזומות, רומן מהצד ואפליקציית ההיכרויות.
// [p:זכר|נקבה] ו-@p מתייחסים לאדם שאיתו מדברים. {זכר|נקבה} = השחקן.
import { g, clamp, rnd, pick, ri, feed, newPerson, kshekel, storyById, DEFAULT_PLAN, loveG } from './engine.js';
import { breakUp, makePartner } from './life.js';

const T = (S, p, s) => g(S, (s || '').replace(/\[p:([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => (p && p.g === 'f' ? b : a)).replace(/@p\b/g, p ? p.name : ''));
const personOf = (S, key) => (key.startsWith('kid') ? (S.children || [])[+key.slice(3)] : S.people[key]);
const roleOf = (S, key) => { if (key.startsWith('kid')) return 'kid'; const p = S.people[key]; if (!p) return null; if (S.affair && S.affair.key === key) return 'lover'; return ['buddy', 'buddy2', 'buddy3', 'oldfriend'].includes(p.role) || ['buddy2', 'buddy3', 'oldfriend'].includes(key) ? 'friend' : p.role; };
const queueOnce = (S, id) => { if (storyById(id) && S.seen[id] == null && !S.queue.includes(id)) S.queue.push(id); };

// ---------- כמה הודעות אפשר לשלוח השנה ----------
export const msgsLeft = S => { const P = S.plan || DEFAULT_PLAN; return Math.max(0, 3 + Math.round((P.love + P.friends) / 25) - ((S.acts && S.acts.msgs) || []).length); };
export const sentTo = (S, key) => ((S.acts && S.acts.msgs) || []).includes(key);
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
  if (r === 'partner') {
    add({ e: '❤️', t: 'סתם רציתי להגיד שאני {אוהב|אוהבת} אותך', eff: { close: 5, happiness: 2 }, re: ['גם אני אותך. יותר ממה שאת[p:ה|] חושב[p:|ת] 🥹', 'מה קרה? 😄 גם אני אותך', '❤️❤️❤️ תחזור[p:|י] מוקדם?'] });
    add({ e: '🍷', t: 'הערב אני {מזמין|מזמינה} אותך לדייט. תתלבש[p:|י] יפה', cost: 450, eff: { close: 8, happiness: 4 }, re: ['יש!! לאן? 😍', 'סוף סוף. כבר שכחתי איך זה לצאת איתך 😉'] });
    if (!P.livesWith && !S.married && S.age - (P.since ?? S.age) >= 1) add({ e: '🏠', t: 'מה דעתך שנעבור לגור ביחד?', do: S => queueOnce(S, 'move_in'), eff: { close: 6 }, re: ['רגע. ברצינות? כן!! 😭', 'חיכיתי שתשאל[p:|י] את זה 🏠'], note: 'זה יעלה בהמשך השנה' });
    else if (P.livesWith && !S.married && S.age - (P.since ?? S.age) >= 2) add({ e: '💍', t: 'חשבת פעם על חתונה? כאילו, שלנו', do: S => queueOnce(S, 'proposal'), eff: { close: 6, stress: 3 }, re: ['...חשבתי. הרבה 🙈', 'אתה מציע[p:|ה] לי בוואטסאפ?? 😂 נדבר בבית'.replace('אתה מציע[p:|ה]', '{אתה מציע|את מציעה}')], note: 'זה יעלה בהמשך השנה' });
    else if (S.married && !S.kids && S.age < 43) add({ e: '👶', t: 'אולי הגיע הזמן שנדבר על ילד?', do: S => queueOnce(S, 'baby_talk'), eff: { close: 4, stress: 3 }, re: ['בוא[p:|י] נדבר הערב. בלי טלפונים ❤️', 'אני מפחד[p:|ת]. אבל כן. בוא[p:|י] נדבר'], note: 'זה יעלה בהמשך השנה' });
    if (P.close < 55) add({ e: '🗣️', t: 'אנחנו צריכים לדבר. על אנחנו', chance: clamp(P.close / 100 + 0.2, 0.2, 0.75), win: { eff: { close: 15, stress: -6 }, re: 'דיברנו עד שלוש בלילה. אני שמח[p:|ה] שכתבת ❤️' }, lose: { eff: { close: -8, stress: 8 }, re: 'אני לא יודע[p:|ת] אם יש לי כוח לשיחה הזאת עוד פעם.' } });
    if (A) add({ e: '🤥', t: 'אני חוזר{|ת} מאוחר היום. עבודה', eff: { stress: 5, close: -3 }, do: S => { S.affair.lies = (S.affair.lies || 0) + 1; }, re: ['שוב? בסדר.', 'זה כבר הפעם השלישית החודש. סתם אומר[p:|ת].'] });
  } else if (r === 'mom' || r === 'dad') {
    add({ e: '❤️', t: '{מתגעגע|מתגעגעת}. אני בא{|ה} בשישי', eff: { close: 7 }, re: r === 'mom' ? ['סוף סוף! אני עושה את הקציצות שאת[ה|] אוהב[|ת] 😍'.replace('את[ה|] אוהב[|ת]', '{אתה אוהב|את אוהבת}'), 'אבא ישמח. הוא לא יגיד, אבל ישמח ❤️'] : ['אני מכין על האש. תביא[|י] רעב 🔥'.replace('תביא[|י]', '{תביא|תביאי}'), 'מצוין. יש משהו שאני רוצה להראות לך בגינה'] });
    if (S.money < 9000) add({ e: '💸', t: 'קצת קשה לי החודש. אפשר עזרה?', eff: { money: 3500, close: -2, happiness: -2 }, re: ['העברתי. ואל תגיד[|י] תודה, אני ההורה שלך'.replace('תגיד[|י]', '{תגיד|תגידי}'), 'העברתי 3,500. אבל בוא נשב על התקציב שלך, טוב?'] });
    add({ e: '📸', t: 'שולח{|ת} לך תמונה מהשבוע', eff: { close: 4 }, re: ['איזה יופי! שמרתי ברקע 😍', 'הדפסתי ושמתי על המקרר'] });
  } else if (r === 'sib') {
    add({ e: '☕', t: 'בוא[p:|י] ניפגש. רק אנחנו, בלי ההורים', cost: 120, eff: { close: 9, happiness: 2 }, re: ['סוף סוף 😅 חמישי?', 'יש לי כל כך הרבה לספר לך'] });
    if (S.people.mom || S.people.dad) add({ e: '👵', t: 'צריך לדבר על ההורים. הם מזדקנים', eff: { close: 5, stress: 3, parents: 3 }, re: ['כן. גם אני חושב[p:|ת] על זה. בוא[p:|י] נתחלק'] });
  } else if (r === 'friend') {
    add({ e: '🍺', t: 'בירה הערב? אני מזמין{|ה}', cost: 150, eff: { close: 7, happiness: 3 }, re: ['כבר בדרך 🍻', 'אחרי עשר? יש לי שטויות בעבודה', 'סוף סוף מישהו מציע!'] });
    add({ e: '🏕️', t: 'סופ"ש בצפון. רק אנחנו, בלי טלפונים', cost: 1800, eff: { close: 14, happiness: 6, stress: -6 }, re: ['סגור!!! אני מביא[p:|ה] את המנגל 🔥', 'אתה זוכר מה קרה בפעם הקודמת? 😂 בפנים'.replace('אתה זוכר', '{אתה זוכר|את זוכרת}')] });
    add({ e: '😔', t: 'אני צריך{|ה} לדבר עם מישהו', eff: { stress: -8, close: 5 }, re: ['אני פה. מתקשר[p:|ת] עכשיו', 'מה קרה? אני מגיע[p:|ה] אלייך'.replace('אלייך', '{אליך|אלייך}')] });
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
  return O;
}

// ---------- שליחה ----------
export function sendMsg(S, key, i) {
  const p = personOf(S, key), o = composeFor(S, key)[i];
  if (!p || !o || msgsLeft(S) <= 0 || sentTo(S, key)) return null;
  (S.acts.msgs ||= []).push(key);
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
  (S.chats[k2] ||= []).push({ f: 'm', x: me, a: S.age });
  if (reText) S.chats[k2].push({ f: 't', x: reText, a: S.age });
  feed(S, o.e || '💬', `הודעה ל${p.name}`, `"${me}"`);
  return { me, re: reText, won, note: (br.note || o.note) || '', cost: o.cost || 0, eff };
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
  const L = first ? ['אני עדיין מרגיש[p:|ה] את אתמול 🔥', '{תמחק|תמחקי} את זה אחרי {שתקרא|שתקראי} 🙈'] : pick([['מתגעגע[p:|ת]. מתי שוב?', 'יש לי שעה פנויה בחמישי 😏'], ['ראיתי אותך היום ולא יכולתי להגיד כלום', 'זה משגע אותי'], ['{חלמתי עליך|חלמתי עלייך}', pn ? `מתי {אתה מספר|את מספרת} ל${pn}?` : 'מתי נפסיק להסתתר?']]);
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

// ---------- Match ----------
export const matchOpen = S => !S.people.partner && S.age >= 18 && S.age <= 60 && !(S.acts && S.acts.match);

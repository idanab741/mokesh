// אפליקציות חדשות: טיולים עם יעדים אמיתיים, הימורים (חישגד ולוטו), ומפגשים עם חברים ותחביבים.
import { g, clamp, rnd, pick, ri, feed, remember, kshekel, canAfford, closeAdd, LIFESTYLE, DEFAULT_PLAN } from './engine.js';
import { HOBBIES as HOBBIES_ALL } from './careers.js';

const per = S => LIFESTYLE[(S.plan || DEFAULT_PLAN).life].mult;
const alive = (S, r) => S.people[r] && S.people[r].alive !== false && !(S.people[r].blocked != null && S.age - S.people[r].blocked < 4);

// ===================== טיולים =====================
// מחיר לאדם (טיסה, מלון, אוכל ובילויים), לפי רמת חיים רגילה
export const DESTS = [
  { id: 'eilat', n: 'אילת', flag: '🏖️', days: 4, cost: 3500, img: 'm_kinneret', joy: 4, blurb: 'ים, שמש ובופה. בלי דרכון.',
    acts: [['🤿', 'צלילה בשמורת האלמוגים', 'דג ליצן הסתכל עליך כאילו {אתה האורח|את האורחת}.'], ['🐪', 'טיול ג׳יפים בהרי אילת', 'השקיעה מהר צפחות צבעה הכול בכתום.'], ['🍹', 'בריכה ובר על החוף', 'קראת שני ספרים ונרדמת על שניהם.'], ['🛍️', 'קניות בלי מע"מ', 'קנית שעון שלא היית {צריך|צריכה}. יפה מאוד.']] },
  { id: 'crete', n: 'כרתים, יוון', flag: '🇬🇷', days: 7, cost: 6500, img: 'm_greece', joy: 7, blurb: 'כפרים לבנים, חופים טורקיז, וגירוס כל יום.',
    acts: [['🏖️', 'חוף בלוס', 'מים בצבע שלא קיים בישראל, וחול ורוד.'], ['🚗', 'סיבוב באוטו שכור בהרים', 'כבשים על הכביש, ומסעדה של סבתא יוונייה שלא ידעה מילה באנגלית.'], ['🏛️', 'הארמון של קנוסוס', 'מדריך מבוגר סיפר על המינוטאור בהתלהבות של ילד.'], ['🍷', 'ערב טברנה עם ריקודים', 'בסוף הערב שברו צלחות. גם {אתה|את}.']] },
  { id: 'rome', n: 'רומא', flag: '🇮🇹', days: 5, cost: 7500, img: 'm_trip', joy: 7, blurb: 'פסטה, היסטוריה, וקפה עומד בבר.',
    acts: [['🏟️', 'הקולוסיאום והפורום', 'עמדת במקום שבו עמדו גלדיאטורים, וחשבת על הישיבה של יום ראשון.'], ['🍝', 'קורס בישול פסטה טרייה', 'הנונה צעקה עליך באיטלקית. הפסטה יצאה מושלמת.'], ['⛲', 'לזרוק מטבע לפונטנה די טרווי', 'לפי האגדה תחזור{|י}. כבר תכננת.'], ['🛵', 'סיבוב וספה בעיר', 'כמעט נדרסת שלוש פעמים. הכי כיף בעולם.']] },
  { id: 'paris', n: 'פריז', flag: '🇫🇷', days: 5, cost: 9000, img: 'm_airport', joy: 8, blurb: 'מגדל אייפל, קרואסון בבוקר, ואהבה באוויר.',
    acts: [['🗼', 'פיקניק מול מגדל אייפל', 'בעשר בלילה המגדל נצץ, וכולם מסביב מחאו כפיים.'], ['🖼️', 'הלובר', 'המונה ליזה קטנה ממה שחשבת. התור לא.'], ['🥐', 'סיור מאפיות במארה', 'שש מאפיות, ארבעה קרואסונים, אפס חרטות.'], ['🚤', 'שייט על הסן בשקיעה', 'מישהו הציע נישואין בסירה שלידכם. כולם בכו.']] },
  { id: 'barcelona', n: 'ברצלונה', flag: '🇪🇸', days: 5, cost: 8500, img: 'm_trip', joy: 8, blurb: 'גאודי, טאפאס, ומשחק בקאמפ נואו.',
    acts: [['⛪', 'סגרדה פמיליה', 'האור דרך הוויטראז\'ים גרם לך לשתוק עשר דקות.'], ['⚽', 'משחק של ברצלונה', '90 אלף איש שרים. צרחת על שופט בספרדית שלא ידעת שיש לך.'], ['🍤', 'טאפאס בבוקריה', 'אכלת דברים שלא ידעת את השם שלהם. כולם טעימים.'], ['🌃', 'מסיבה עד הבוקר', 'בספרד ארוחת ערב בעשר ומסיבה בשתיים. חזרת למלון בשש.']] },
  { id: 'london', n: 'לונדון', flag: '🇬🇧', days: 5, cost: 9500, img: 'm_airport', joy: 7, blurb: 'מחזמר בווסט אנד, פאבים וגשם.',
    acts: [['🎭', 'מחזמר בווסט אנד', 'בשיר האחרון כל האולם קם. גם {אתה|את}.'], ['🍺', 'פאב קרול בקמדן', 'זוג אנגלים מבוגרים לימד אותך לשחק דארטס.'], ['🎡', 'הלונדון איי', 'כל העיר מתחתיך, אפורה ויפה.'], ['🛍️', 'שוק בורו', 'ניסית לאכול הכול. כמעט הצלחת.']] },
  { id: 'thailand', n: 'תאילנד', flag: '🇹🇭', days: 14, cost: 14000, img: 'm_trip', joy: 11, blurb: 'שבועיים: בנגקוק, איים, וצפון ירוק.',
    acts: [['🏝️', 'איי פי פי ומפרץ מאיה', 'מים צלולים, סירת זנב ארוך, ושיזוף שהחזיק חודשיים.'], ['🐘', 'מקלט פילים בצ\'יאנג מאי', 'רחצת פיל בנהר. הוא רחץ אותך בחזרה.'], ['🌙', 'מסיבת ירח מלא', 'צבע זוהר על הפנים ורקדת על החול עד הזריחה.'], ['💆', 'מסאז\' תאילנדי כל יום', 'כל יום. כל יום! החיים יכולים להיות ככה?']] },
  { id: 'nyc', n: 'ניו יורק', flag: '🇺🇸', days: 7, cost: 16000, img: 'm_airport', joy: 9, blurb: 'העיר שלא ישנה, וגם {אתה|את} לא.',
    acts: [['🏙️', 'תצפית מהאמפייר סטייט', 'בלילה, אורות עד האופק. הרגשת קטנ{|ה} ושמח{|ה}.'], ['🎭', 'מחזמר בברודוויי', 'הכרטיסים עלו כמו טיסה. שווה כל דולר.'], ['🌳', 'אופניים בסנטרל פארק', 'סנאי גנב לך חצי בייגל.'], ['🍕', 'סיור פיצה בברוקלין', 'שלוש פיצריות, ויכוח אחד מי הכי טובה. אין פתרון.']] },
  { id: 'japan', n: 'יפן', flag: '🇯🇵', days: 14, cost: 22000, img: 'm_trip', joy: 12, blurb: 'שבועיים: טוקיו, קיוטו, הר פוג\'י.',
    acts: [['🌸', 'פריחת הדובדבן בקיוטו', 'מקדשים, עלים ורודים, ושקט שאין בשום מקום אחר.'], ['🍣', 'סושי בשוק הדגים בחמש בבוקר', 'הטונה נמסה בפה. בכית קצת. מותר.'], ['🗻', 'לילה במלון מסורתי מול פוג\'י', 'קימונו, אמבט חם בחוץ, והר מושלם בזריחה.'], ['🎮', 'אקיהברה בלילה', 'שלוש שעות במשחקייה עם קומות. יצאת עם בובה ענקית.']] },
  { id: 'southam', n: 'דרום אמריקה', flag: '🇵🇪', days: 30, cost: 28000, img: 'm_trip', joy: 14, blurb: 'חודש: מאצ\'ו פיצ\'ו, פטגוניה, ובואנוס איירס.',
    acts: [['⛰️', 'שביל האינקה למאצ\'ו פיצ\'ו', 'ארבעה ימים של עלייה, ואז השער של השמש. שווה כל שלפוחית.'], ['🧊', 'קרחון פריטו מורנו', 'קיר קרח בגובה בניין נשבר מול העיניים שלך. הרעש נשאר איתך.'], ['💃', 'טנגו בבואנוס איירס', 'מורה בן 70 הוביל אותך כאילו {אתה רוקד|את רוקדת} כל החיים.'], ['🍖', 'אסאדו עם ישראלים מההוסטל', 'שמונה זרים, יין זול, ובסוף הלילה כולם היו חברים.']] },
];
export const tripsLeft = S => Math.max(0, 2 - ((S.acts && S.acts.trips) || []).length);
export function tripParty(S, w) {
  if (w === 'partner') return S.people.partner ? [S.people.partner.name] : null;
  if (w === 'friends') { const L = ['friend', 'homie', 'buddy2', 'buddy3'].filter(r => alive(S, r)).map(r => S.people[r].name); return L.length ? L : null; }
  if (w === 'family') return S.people.partner || S.kids ? [S.people.partner && S.people.partner.name, ...S.children.map(k => k.name)].filter(Boolean) : null;
  if (w === 'parents') { const L = ['mom', 'dad'].filter(r => alive(S, r)).map(r => (r === 'mom' ? 'אמא' : 'אבא')); return L.length ? L : null; }
  return [];
}
export function tripPrice(S, dest, w) {
  const party = tripParty(S, w) || [];
  const payers = w === 'friends' ? 1 : w === 'parents' ? 1 + party.length * 0.5 : w === 'family' ? 1 + (S.people.partner ? 1 : 0) + S.children.length * 0.6 : 1 + party.length;
  return Math.round(dest.cost * payers * per(S) / 100) * 100;
}
const TWISTS = [
  ['המזוודה הגיעה רק ביום השלישי. קנית בגדים חדשים, ובסוף התאהבת בהם.', 0],
  ['שדרוג במלון, בלי סיבה. סוויטה עם מרפסת. צילמת הכול.', 2],
  ['הטיסה חזרה בוטלה. עוד יומיים בחינם, על חשבון חברת התעופה.', 2],
  ['קלקול קיבה ביום השני. היום השלישי היה הכי טוב בטיול, כאילו מפצה.', -1],
  ['פגשתם ישראלים מהשכונה במסעדה הכי נידחת. "העולם קטן!"', 1],
  ['גשם שלושה ימים. משחקי קלפים, יין, וצחוק שלא נגמר.', 1],
];
export function bookTrip2(S, destId, w, acts) {
  const d = DESTS.find(x => x.id === destId); const party = tripParty(S, w);
  if (!d || !party || !tripsLeft(S)) return null;
  const cost = tripPrice(S, d, w); if (!canAfford(S, cost)) return null;
  S.money -= cost; (S.acts.trips ||= []).push(destId); S.acts.trip = destId;
  const [tw, tj] = pick(TWISTS);
  S.happiness = clamp(S.happiness + d.joy + tj); S.stress = clamp(S.stress - d.joy);
  const keys = w === 'partner' ? ['partner'] : w === 'friends' ? ['friend', 'homie', 'buddy2', 'buddy3'] : w === 'parents' ? ['mom', 'dad'] : w === 'family' ? ['partner', 'kids'] : [];
  keys.forEach(k => closeAdd(S, k, 8));
  const did = (acts || []).map(i => d.acts[i]).filter(Boolean);
  const withTxt = party.length ? `עם ${party.join(', ')}` : 'לבד';
  let romance = '';
  if (w === 'partner') romance = pick([' בלילה האחרון, על המרפסת, עם בקבוק יין ושמיכה אחת, נזכרתם למה אתם ביחד.', ' בלי ילדים, בלי טלפונים, ובלי לצאת מהחדר עד הצהריים. החופשה הכי טובה שלכם.', ' רבתם על המפה ביום השני, והשלמתם במקלחת. קלאסי.']);
  if (w === 'alone' && !S.people.partner && rnd() < 0.35) romance = ' בבר של המלון הכרת מישהו מקומי. שלושה לילות, אפס שפה משותפת, ואף חרטה.';
  const text = g(S, `${d.days} ימים ב${d.n}, ${withTxt}. ${did.map(a => a[2]).join(' ')} ${tw}${romance}`);
  remember(S, d.flag, `${d.n} ${withTxt}`, d.img);
  feed(S, '✈️', `${d.n} · ${withTxt}`, text.slice(0, 120), null, d.img);
  return { d, cost, text, did };
}

// ===================== הימורים =====================
export const gambleLeft = S => Math.max(0, 12 - ((S.acts && S.acts.bets) || 0));
// חישגד: כרטיס עם 6 משבצות, שלוש זהות = זכייה
const TIERS = { 10: [[0.12, 10], [0.06, 20], [0.02, 50], [0.004, 500], [0.0004, 10000], [0.00002, 100000]], 20: [[0.13, 20], [0.06, 50], [0.02, 100], [0.004, 1000], [0.0005, 30000], [0.00003, 500000]], 50: [[0.11, 50], [0.05, 100], [0.02, 300], [0.005, 5000], [0.0006, 100000], [0.00004, 1500000]] };
export function scratch(S, price) {
  if (!gambleLeft(S) || !canAfford(S, price)) return null;
  S.money -= price; S.acts.bets = (S.acts.bets || 0) + 1; S.gambled = (S.gambled || 0) + price;
  let prize = 0; const r = rnd(); let acc = 0;
  for (const [p, v] of [...TIERS[price]].reverse()) { acc += p; if (r < acc) { prize = v; break; } }
  const syms = ['🍒', '💎', '⭐', '🍀', '7️⃣', '🔔'];
  const win = prize ? pick(syms) : null;
  let cells = Array.from({ length: 6 }, () => pick(syms));
  if (win) { const idx = [0, 1, 2, 3, 4, 5].sort(() => rnd() - 0.5); cells = cells.map(c => (c === win ? pick(syms.filter(s => s !== win)) : c)); idx.slice(0, 3).forEach(i => { cells[i] = win; }); }
  else { const cnt = {}; cells.forEach(c => { cnt[c] = (cnt[c] || 0) + 1; }); cells = cells.map(c => (cnt[c] >= 3 ? syms[(syms.indexOf(c) + 1) % 6] : c)); }
  const labels = cells.map(() => '');
  S.money += prize; S.won = (S.won || 0) + prize;
  if (prize >= 10000) { remember(S, '🎟️', `זכייה של ${kshekel(prize)} בחישגד`, null); feed(S, '🎟️', 'חישגד!', `זכית ב-${kshekel(prize)}. ידיים רועדות בקיוסק.`); }
  return { cells, prize, labels };
}
// לוטו: 6 מספרים מ-37 + חזק מ-7
export const LOTTO_PRICE = 6, LOTTO_JACKPOT = 12000000;
const lottoPrize = (hit, sh) => (hit === 6 ? (sh ? LOTTO_JACKPOT : 1500000) : hit === 5 ? (sh ? 40000 : 6000) : hit === 4 ? (sh ? 900 : 200) : hit === 3 ? (sh ? 30 : 10) : 0);
// "חודש" במשחק: הזמן שעובר עד ההחלטה הבאה בחיים (המשחק רץ בשנים, הלוטו בחודשים)
const lottoMonthKey = S => S.age + ':' + (S.inbox || []).length;
// כמה הוצאת וזכית בלוטו: החודש ומתחילת השנה
export function lottoStats(S) {
  const L = S.lottoBook && S.lottoBook.age === S.age ? S.lottoBook : { age: S.age, y: 0, wy: 0, n: 0, m: 0, mk: lottoMonthKey(S) };
  return { month: L.mk === lottoMonthKey(S) ? L.m : 0, year: L.y, wonYear: L.wy, tickets: L.n };
}
// "להפסיק לחודש": בלי לוטו עד ההחלטה הבאה
export const lottoPaused = S => S.lottoPause === lottoMonthKey(S);
export function lottoPause(S) { S.lottoPause = lottoMonthKey(S); }
// שליחת טפסים: הגרלה אחת לכל הטפסים. המספרים נשמרים לפי סדר ההוצאה, כדי שהממשק יוכל להגריל אותם מול העיניים
const lottoValid = tickets => { const tix = (tickets || []).filter(t => t && t.n && t.n.length === 6 && t.s >= 1 && t.s <= 7); return tix.length && tix.length === (tickets || []).length ? tix : null; };
function lottoPay(S, tix) {
  const cost = LOTTO_PRICE * tix.length;
  if (gambleLeft(S) < tix.length || lottoPaused(S) || !canAfford(S, cost)) return null;
  S.money -= cost; S.acts.bets = (S.acts.bets || 0) + tix.length; S.gambled = (S.gambled || 0) + cost;
  const st = lottoStats(S);
  S.lottoBook = { age: S.age, y: st.year + cost, wy: st.wonYear, n: st.tickets + tix.length, m: st.month + cost, mk: lottoMonthKey(S) };
  return cost;
}
// הגרלה מיידית (נשאר בשביל תאימות). במשחק עצמו הטופס נשלח להגרלה של הערב: lottoSubmit, ואז lottoResolve
export function lottoDraw(S, tickets) {
  const tix = lottoValid(tickets); if (!tix) return null;
  const cost = lottoPay(S, tix); if (cost == null) return null;
  return lottoRun(S, tix, cost);
}
// טופס להגרלה של הערב: משלמים עכשיו, ההגרלה כשצופים בה, או לבד כשהזמן עובר (ההחלטה הבאה)
export const lottoPending = S => (S.lottoPend && S.lottoPend.tix && S.lottoPend.tix.length ? S.lottoPend : null);
export const lottoNow = S => lottoMonthKey(S);
export const lottoStale = S => { const P = lottoPending(S); return !!P && P.mk !== lottoMonthKey(S); };
export function lottoSubmit(S, tickets) {
  const tix = lottoValid(tickets), P = lottoPending(S);
  if (!tix || (P ? P.tix.length : 0) + tix.length > 3) return null;
  const cost = lottoPay(S, tix); if (cost == null) return null;
  if (P) { P.tix.push(...tix.map(t => ({ n: [...t.n], s: t.s }))); P.cost += cost; }
  else S.lottoPend = { age: S.age, mk: lottoMonthKey(S), tix: tix.map(t => ({ n: [...t.n], s: t.s })), cost };
  return S.lottoPend;
}
export function lottoResolve(S) {
  const P = lottoPending(S); if (!P) return null;
  S.lottoPend = null;
  const L = S.lottoBook && S.lottoBook.age === S.age ? S.lottoBook : (S.lottoBook = { age: S.age, y: 0, wy: 0, n: 0, m: 0, mk: lottoMonthKey(S) });
  const r = lottoRun(S, P.tix, P.cost, L);
  if (P.mk !== lottoMonthKey(S)) r.late = true;
  return r;
}
function lottoRun(S, tix, cost, L = S.lottoBook) {
  const pool = Array.from({ length: 37 }, (_, i) => i + 1).sort(() => rnd() - 0.5);
  // כדי שיהיה מעניין: הגרלה אמיתית, אבל עם "עזרה" קטנה לזכיות הקטנות
  let order = pool.slice(0, 6);
  if (rnd() < 0.06) { const keep = pick(tix).n.slice(0, 3); order = [...keep, ...pool.filter(n => !keep.includes(n)).slice(0, 3)].sort(() => rnd() - 0.5); }
  const draw = [...order].sort((a, b) => a - b), ds = ri(1, 7);
  const res = tix.map(t => { const hit = t.n.filter(n => draw.includes(n)).length, sh = t.s === ds; return { n: [...t.n], s: t.s, hit, sh, prize: lottoPrize(hit, sh) }; });
  const best = res.reduce((a, b) => (b.prize > a.prize || (b.prize === a.prize && b.hit > a.hit) ? b : a));
  const prize = res.reduce((a, b) => a + b.prize, 0);
  const hap = prize >= 1000000 ? 25 : prize >= 40000 ? 12 : prize >= 6000 ? 8 : prize >= 200 ? 3 : prize > 0 ? 1 : 0;
  S.money += prize; S.won = (S.won || 0) + prize; L.wy += prize;
  if (hap) { S.happiness = clamp(S.happiness + hap); S.stress = clamp(S.stress - Math.ceil(hap / 2)); }
  if (prize >= 6000) { remember(S, '🎱', `${best.hit} מספרים בלוטו: ${kshekel(prize)}`, null); feed(S, '🎱', 'לוטו!', `${best.hit} מספרים${best.sh ? ' והחזק' : ''}. ${kshekel(prize)}.`); }
  S.lastLotto = { age: S.age, id: (S.lastLotto ? S.lastLotto.id || 0 : 0) + 1, tix: res, order, draw, ds, hit: best.hit, sh: best.sh, prize, hap, cost, seen: false, mk: lottoMonthKey(S) };
  return S.lastLotto;
}
export function lotto(S, nums, strong) { const r = lottoDraw(S, [{ n: nums, s: strong }]); return r && { draw: r.draw, ds: r.ds, hit: r.hit, sh: r.sh, prize: r.prize }; }
// לשתף זכייה: פוסט בפיד
export function lottoShare(S) {
  const r = S.lastLotto;
  if (!r || !r.prize || r.shared) return false;
  r.shared = true;
  feed(S, '🎱', 'זכיתי בלוטו', `${r.hit} מספרים${r.sh ? ' והמספר החזק' : ''}. ${kshekel(r.prize)} נכנסו לחשבון.`);
  S.followers = (S.followers || 0) + (r.prize >= 6000 ? 12 : 2);
  return true;
}

// ===================== מפגשים ותחביבים =====================
export const MEETS = [
  { id: 'pub', e: '🍺', n: 'בירה בפאב', cost: 150, close: 7, lines: ['%a [a:הזמין|הזמינה] סיבוב, ואז עוד אחד, ואז מישהו התחיל לשיר את המנון הצוות. הברמן ביקש שתלכו בשתיים.', 'ויכוח של שעה מי היה המפקד הכי גרוע בצבא. %b ניצח[b:|ה] עם סיפור על שמירה ופרה.', '%a סיפר[a:|ה] על הדייט הכי גרוע [a:שלו|שלה]. נשפכה בירה מצחוק.'] },
  { id: 'dinner', e: '🍝', n: 'ארוחת שישי אצלך', cost: 400, close: 9, lines: ['הפסטה נשרפה, הקינוח הגיע מהמכולת, ו%a נשאר[a:|ה] לשטוף כלים עד אחת. ערב מושלם.', '%b הביא[b:|ה] יין יקר מדי והתעקש[b:|ה] שכולם יריחו אותו. אף אחד לא הבין מה מריחים.'] },
  { id: 'bbq', e: '🔥', n: 'מנגל בפארק', cost: 200, close: 7, lines: ['%a ניסה[a:|ה] להדליק את הגחלים עם מאוורר יד חצי שעה. בסוף הזמנתם פיצה ליד המנגל.', 'כדורגל על הדשא, ו%b נפל[b:|ה] על הקטשופ. הסרטון כבר בקבוצה.'] },
  { id: 'show', e: '🎤', n: 'הופעה', cost: 350, close: 8, lines: ['שרתם כל מילה, ו%a בכה[a:|ה] בשיר על אמא. אחר כך הכחיש[a:|ה].', 'עמדתם בשורה הראשונה, והזמר הצביע ישר על %b. [b:הוא|היא] עדיין לא מתאושש[b:|ת].'] },
  { id: 'escape', e: '🔐', n: 'חדר בריחה', cost: 150, close: 6, lines: ['נשארו 12 שניות כשמצאתם את הקוד. %a צרח[a:|ה] כאילו זכינו במונדיאל.', 'לא יצאתם. האחראי שחרר אתכם, ו%b עד היום [b:טוען|טוענת] שהמנעול היה שבור.'] },
  { id: 'games', e: '🎲', n: 'ערב משחקים', cost: 50, close: 6, lines: ['קטאן נגמר בשתי חברויות כמעט הרוסות. %a לא מדבר[a:|ת] עם %b עד יום ראשון.', 'שש שעות של מונופול. אף אחד לא ניצח. כולם הפסידו את הערב, ונהנו מכל דקה.'] },
  { id: 'karaoke', e: '🎙️', n: 'קריוקי', cost: 120, close: 7, lines: ['%a שר[a:|ה] "הלוואי" בזיוף כל כך מרגש שכל הבר מחא כפיים.', 'דואט שלך ושל %b ב"את ואני". יש סרטון. הוא לא יימחק לעולם.'] },
  { id: 'jeep', e: '🚙', n: 'טיול ג׳יפים בצפון', cost: 600, close: 11, lines: ['נתקעתם בבוץ שעה. %a [a:דחף|דחפה] ונפל[a:|ה]. הצילום הזה ייכנס לנאום בחתונה [a:שלו|שלה].', 'מעיין קפוא, נקניקיות על גזייה, ושירים של שלמה ארצי. חזרתם עם כאבי בטן מצחוק.'] },
];
const MEET_PEOPLE = ['friend', 'homie', 'buddy2', 'buddy3', 'sib', 'kidfriend', 'cpa', 'cpb', 'coworker', 'neighbor'];
export const meetCands = S => MEET_PEOPLE.filter(r => alive(S, r));
export const meetsLeft = S => { const P = S.plan || DEFAULT_PLAN; return Math.max(0, 1 + Math.round(P.friends / 15) - ((S.acts && S.acts.meets) || 0)); };
export function meetup(S, actId, roles) {
  const a = MEETS.find(x => x.id === actId), ppl = roles.filter(r => alive(S, r)).slice(0, 4);
  if (!a || !ppl.length || !meetsLeft(S) || !canAfford(S, a.cost)) return null;
  S.money -= a.cost; S.acts.meets = (S.acts.meets || 0) + 1;
  ppl.forEach(r => { S.people[r].close = clamp(S.people[r].close + a.close); });
  S.happiness = clamp(S.happiness + 3 + ppl.length); S.stress = clamp(S.stress - 3 - ppl.length);
  const A1 = S.people[ppl[0]], B1 = S.people[ppl[1] || ppl[0]];
  const line = pick(a.lines).replace(/%a/g, A1.name).replace(/%b/g, B1.name).replace(/\[a:([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => (A1.g === 'f' ? f : m)).replace(/\[b:([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => (B1.g === 'f' ? f : m));
  const text = g(S, line);
  feed(S, a.e, `${a.n} עם ${ppl.map(r => S.people[r].name).join(', ')}`, text);
  if (ppl.length >= 3 && rnd() < 0.3) remember(S, a.e, `${a.n} עם ${ppl.map(r => S.people[r].name).join(', ')}`, null);
  return { a, text, names: ppl.map(r => S.people[r].name), gain: a.close };
}
// חוגים: מקום להכיר אנשים (גם רומנטית, למי שלבד)
export const CLASSES = [
  { id: 'salsa', e: '💃', n: 'חוג סלסה', cost: 1800, h: 'me' }, { id: 'pottery', e: '🏺', n: 'סדנת קדרות', cost: 2200, h: 'painting' },
  { id: 'climb', e: '🧗', n: 'קיר טיפוס', cost: 2400, h: 'running' }, { id: 'choir', e: '🎶', n: 'מקהלה שכונתית', cost: 900, h: 'guitar' },
  { id: 'cook', e: '👨‍🍳', n: 'קורס בישול איטלקי', cost: 2600, h: 'cooking' }, { id: 'surf', e: '🏄', n: 'בית ספר לגלישה', cost: 2800, h: 'surf' },
];
export function joinClass(S, id) {
  const c = CLASSES.find(x => x.id === id);
  if (!c || (S.acts && S.acts.cls) || !canAfford(S, c.cost)) return null;
  S.money -= c.cost; S.acts.cls = id; S.happiness = clamp(S.happiness + 5); S.stress = clamp(S.stress - 4);
  if (c.h && c.h !== 'me' && !S.hobby && HOBBIES_ALL[c.h]) S.hobby = c.h;
  let text = pick([`${c.n}, כל יום שלישי בשבע. בשבוע השלישי כבר היו לך שני חברים חדשים וקבוצת וואטסאפ.`, `${c.n}. {המדריך|המדריכה} אמר{|ה} שיש לך כישרון. כנראה אומר{|ת} את זה לכולם. לא משנה.`]);
  if (!S.people.partner && rnd() < 0.45 && !(S.queue || []).includes('meet_singles')) { S.queue.push('meet_singles'); text += ' ומישהו מהקבוצה כבר שאל אם {אתה בא|את באה} לשתות משהו אחרי.'; }
  feed(S, c.e, c.n, g(S, text));
  return { c, text: g(S, text) };
}

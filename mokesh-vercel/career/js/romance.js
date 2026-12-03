// דייט אמיתי מ-Match: לא הטלת קובייה, אלא ערב שלם.
// קודם מתכתבים, בוחרים איפה נפגשים, הדייט עצמו עם תמונה של המקום, ואז סוף הערב.
import { clamp, pick, feed, remember, rnd } from './engine.js';
import { makePartner } from './life.js';
import { setAffair } from './social.js';

// מין של מי שמולך (לא של השחקן): mg(d, 'זכר', 'נקבה')
const mg = (d, m, f) => (d.m && d.m.g === 'f' ? f : m);
const SP = (S, d) => ({ name: d.m.name, img: d.m.img, g: d.m.g, sub: d.sub || 'Match · התאמה' });
const SP0 = (S, d) => ({ name: d.m.name, img: d.m.img, g: d.m.g, sub: `Match · ${d.m.age}` });

const PLACES = {
  bar: { n: 'בר קטן בלבונטין', img: 'feed/bar_cheers', cost: 260, hint: 'אור עמום, מוזיקה טובה, ושולחן קטן מדי בשביל שניים', nar: 'בר קטן ורועש. הזמנתם שני קוקטיילים עם שמות מטופשים.' },
  cafe: { n: 'קפה של בוקר', img: 'feed/cafe', cost: 90, hint: 'בלי אלכוהול ובלי לחץ. רק לראות אם יש על מה לדבר', nar: 'בית קפה שכונתי, שולחן ליד החלון. הקפה התקרר כי שכחתם לשתות.' },
  beach: { n: 'שקיעה על החוף', img: 'feed/beach', cost: 60, hint: 'בירות מהקיוסק, רגליים בחול, ושמיים כתומים', nar: 'בירות מהקיוסק, רגליים בחול, והשמש נעלמת בתוך הים.' },
  market: { n: 'סיבוב בשוק', img: 'feed/carmel_market', cost: 140, hint: 'לטעום הכול וללכת לאיבוד בין הדוכנים', nar: 'שוק מלא אנשים. טעמתם בורקס, זיתים ומשהו ששניכם לא הצלחתם לזהות.' },
  karaoke: { n: 'ערב קריוקי', img: 'feed/karaoke', cost: 180, hint: 'מסוכן: או שזה מביך, או שזה מושלם', nar: 'חדר קריוקי קטן עם מיקרופון שעובד רק חצי. בחרתם שיר ראשון בלי לחשוב.' },
  hike: { n: 'הליכה בפארק בערב', img: 'feed/picnic', cost: 0, hint: 'לזוז במקום לשבת. קל יותר לדבר כשהולכים', nar: 'שביל בפארק, פנסים נדלקים, ואנשים עם כלבים שעוברים לידכם.' },
};

const OPEN = [
  d => `היי. אני ${mg(d, 'גרוע', 'גרועה')} בהתכתבויות, אז בוא{|י} פשוט ניפגש?`,
  d => `ראיתי שגם {אתה|את} מהאזור. יש לי ערב פנוי ביום חמישי`,
  d => `אוקיי, הפרופיל שלך הצחיק אותי. איפה {אתה אוהב|את אוהבת} לשבת?`,
  d => `שלום לך. אני ${mg(d, 'מודה', 'מודה')} שהחלקתי ימינה בגלל החיוך. מתי {אתה פנוי|את פנויה}?`,
];

function endDate(S, d, kind) {
  const m = d.m, she = m.g === 'f';
  const P = PLACES[d.place] || PLACES.bar;
  if (kind === 'love' && S.people.partner) {
    S.people.fling = { role: 'fling', g: m.g, name: m.name, img: m.img, close: 60, alive: true };
    setAffair(S, 'fling'); S.affair.trace += 2; S.happiness = clamp(S.happiness + 4); S.stress = clamp(S.stress + 8);
    feed(S, '🤫', `דייט עם ${m.name}`, 'אף אחד לא יודע. בינתיים.');
    return `הנשיקה הייתה ארוכה מדי בשביל "סתם". בדרך הביתה מחקת את ההתכתבות עם ${m.name}, ו${S.people.partner.name} שאל[partner:|ה] איך היה ערב העבודה.`;
  }
  if (kind === 'love') {
    makePartner(S, { g: m.g, name: m.name, img: m.img, met: 'הדייט מ-Match' });
    S.happiness = clamp(S.happiness + 9);
    remember(S, '💘', `הדייט הראשון עם ${m.name}`, P.img);
    (S.chats.partner ||= []).push({ f: 't', x: she ? 'הגעתי הביתה. עדיין מחייכת כמו מטומטמת' : 'הגעתי הביתה. עדיין מחייך כמו מטומטם', a: S.age });
    feed(S, '💘', `דייט עם ${m.name}`, 'זה עבד. אתם ביחד.');
    return null;
  }
  S.happiness = clamp(S.happiness - 1);
  feed(S, '☕', `דייט עם ${m.name}`, 'לא היה ניצוץ.');
  return null;
}

export const DATE = [
  // 1. ההתכתבות: איפה נפגשים
  { id: 'md_date', forced: true, thread: 'love', e: '💘', tone: 'love', title: 'התאמה חדשה',
    init: S => { const ks = Object.keys(PLACES).sort(() => rnd() - 0.5).slice(0, 4); return { m: S._dateM, pl: ks, spark: 0, o: Math.floor(rnd() * OPEN.length) }; },
    speaker: SP0,
    lines: (S, d) => [['them', d.chatted ? `טוב, ${d.spark >= 2 ? 'עכשיו אני ממש ' + mg(d, 'סקרן', 'סקרנית') : 'שכנעת'}. אז איפה נפגשים?` : OPEN[d.o](d)]],
    choices: (S, d) => [
      ...d.pl.map(k => ({ e: '📍', t: PLACES[k].n, hint: PLACES[k].hint, say: `מה דעתך על ${PLACES[k].n}?`, eff: { money: -PLACES[k].cost },
        do: (S2, api, d2) => { d2.place = k; d2.sub = PLACES[k].n; }, go: 'md_date_b' })),
      ...(!d.chatted ? [{ e: '💬', t: 'לדבר עוד קצת בצ׳אט לפני', hint: 'להכיר קודם. אולי זה יגדיל את הניצוץ, ואולי ייגמר כאן', say: 'רגע, לפני שנפגשים. ספר{|י} לי משהו שאין בפרופיל', go: 'md_date_chat',
        do: (S2, api, d2) => { d2.chatted = true; } }] : []),
      { e: '✋', t: 'לבטל. זה לא הזמן', hint: 'לא כל התאמה צריכה להפוך לדייט', eff: { stress: -2 },
        do: S2 => { feed(S2, '✋', `ביטלת עם ${d.m.name}`, ''); }, text: `כתבת ל${d.m.name} שזה לא הזמן. ${mg(d, 'הוא', 'היא')} ענ${mg(d, 'ה', 'תה')} "בהצלחה" עם סמיילי אחד. מכובד.` },
    ] },

  // 1א. עוד קצת צ'אט
  { id: 'md_date_chat', forced: true, thread: 'love', e: '💬', tone: 'love', title: 'עוד קצת צ׳אט',
    speaker: SP0,
    lines: (S, d) => [['them', pick([`אוקיי. אני ${mg(d, 'מפחד', 'מפחדת')} מפרפרים. לא מג׳וקים, פרפרים`, `פעם נסעתי לאילת לסופ"ש ונשארתי חודש. עבדתי במלון`, `אני ${mg(d, 'מכין', 'מכינה')} את השקשוקה הכי טובה בעיר. זאת לא דעה, זאת עובדה`])], ['them', 'עכשיו תורך']],
    choices: (S, d) => [
      { e: '🎙️', t: 'לשלוח הודעה קולית', hint: 'הקול אומר יותר ממילים. או שזה יהיה מביך', say: 'שלחתי הודעה קולית של דקה וחצי', do: (S2, a, d2) => { d2.spark += 2; }, go: 'md_date' },
      { e: '🤔', t: 'לשאול שאלה אמיתית', hint: '"מה הדבר שהכי קשה לך לספר לאנשים?"', say: 'מה הדבר שהכי קשה לך לספר לאנשים?', do: (S2, a, d2) => { d2.spark += 2; d2.deep = true; }, go: 'md_date' },
      { e: '😜', t: 'לענות בבדיחה', hint: 'קליל ובטוח', say: 'אני {מפחד|מפחדת} רק מאנשים שאומרים "יש לי שאלה קטנה"', do: (S2, a, d2) => { d2.spark += 1; }, go: 'md_date' },
    ] },

  // 2. הדייט עצמו
  { id: 'md_date_b', forced: true, thread: 'love', e: '🍷', tone: 'love', title: 'הדייט',
    speaker: SP,
    lines: (S, d) => [['pic', (PLACES[d.place] || PLACES.bar).img], ['nar', (PLACES[d.place] || PLACES.bar).nar],
      ['them', d.deep ? 'אז... על השאלה ששאלת בצ׳אט. חשבתי עליה כל היום' : `אז מה הסיפור שלך? מה {אתה עושה|את עושה} בחיים, באמת?`]],
    choices: (S, d) => [
      { e: '💬', t: 'לספר את האמת, כולל מה שעוד לא ברור', hint: 'פגיע, אבל אמיתי', say: 'האמת? אני עוד {מחפש|מחפשת}. וזה מפחיד אותי לפעמים', do: (S2, a, d2) => { d2.spark += 2; }, go: 'md_date_c' },
      { e: '😂', t: 'לספר את הסיפור הכי מביך שלך', hint: 'אם זה עובד, זה עובד בגדול', say: 'אני אספר לך משהו שאף אחד לא יודע. זה קשור לחתונה של בת דודה שלי', do: (S2, a, d2) => { d2.spark += rnd() < 0.6 ? 3 : -1; }, go: 'md_date_c' },
      { e: '❓', t: 'להפוך את השאלה', hint: 'לתת ל' + mg(d, 'ו', 'ה') + ' לדבר. אנשים אוהבים שמקשיבים להם', say: 'קודם את{ה|}. מה הדבר שהכי גורם לך להתלהב?', do: (S2, a, d2) => { d2.spark += 1; d2.listened = true; }, go: 'md_date_c' },
      ...(S.tags.includes('traveled') ? [{ e: '🗺️', t: 'להראות תמונות מהטיול הגדול', hint: 'יש לך סיפורים. זה הזמן', say: 'רגע, אני חייב{|ת} להראות לך משהו', do: (S2, a, d2) => { d2.spark += 2; d2.trip = true; }, go: 'md_date_c' }] : []),
      { e: '📱', t: 'להציץ בטלפון כשמשהו מזמזם', hint: 'רק שנייה. בטוח?', say: 'סליחה, רק שנייה', do: (S2, a, d2) => { d2.spark -= 2; }, go: 'md_date_c' },
    ] },

  // 3. סוף הערב
  { id: 'md_date_c', forced: true, thread: 'love', e: '🌙', tone: 'love', title: 'סוף הערב',
    speaker: SP,
    lines: (S, d) => [
      ...(d.listened ? [['them', `וואו. אני לא זוכר${mg(d, '', 'ת')} מתי מישהו נתן לי לדבר ככה`]] : d.trip ? [['them', 'אני לא מאמינ' + mg(d, '', 'ה') + ' שעשית את כל זה. אני חייב' + mg(d, '', 'ת') + ' לטוס']] : []),
      ['nar', d.spark >= 3 ? 'עברו שלוש שעות. המלצר הביא חשבון בלי שביקשתם, ואף אחד מכם לא זז.' : d.spark >= 1 ? 'עברו שעתיים. היה נעים. השאלה אם זה יותר מנעים.' : 'היו כמה שתיקות ארוכות מדי. ' + d.m.name + ' הסתכל' + mg(d, '', 'ה') + ' פעמיים בשעון.'],
      ['them', d.spark >= 2 ? `אז... אני ${mg(d, 'צריך', 'צריכה')} לקום מוקדם מחר. אבל לא ממש בא לי ללכת` : `טוב, היה ממש נחמד. אני ${mg(d, 'אזוז', 'אזוז')}?`]],
    choices: (S, d) => [
      { e: '💋', t: 'לנשק', hint: d.spark >= 3 ? 'הרגע מרגיש נכון' : 'אולי מוקדם מדי', chance: clamp(0.25 + d.spark * 0.12 + ((S.traits && S.traits.social) || 50) / 500, 0.1, 0.9),
        win: { eff: { happiness: 10, stress: -4 }, do: (S2, a, d2) => endDate(S2, d2, 'love'), text: (S2, d2) => S2.people.partner ? '' : `נשיקה ליד האוטו, ואז עוד אחת. בשתיים בלילה ${d2.m.name} כתב${mg(d2, '', 'ה')}: "הגעתי. ומחר?". ככה זה מתחיל.` },
        lose: { eff: { happiness: -3 }, do: (S2, a, d2) => endDate(S2, d2, 'no'), text: (S2, d2) => `${d2.m.name} הסיט${mg(d2, '', 'ה')} את הראש בחיוך מבוכה. "אני... צריך${mg(d2, '', 'ה')} עוד זמן." הדרך לאוטו הייתה ארוכה.` } },
      { e: '📅', t: 'להציע דייט שני', hint: 'בלי לחץ. רק לא לסגור את הדלת', chance: clamp(0.4 + d.spark * 0.1, 0.15, 0.92),
        win: { eff: { happiness: 7 }, do: (S2, a, d2) => endDate(S2, d2, 'love'), text: (S2, d2) => S2.people.partner ? '' : `"כן. ממש כן." הדייט השני היה בשישי, השלישי ביום ראשון. אחרי שבועיים ${d2.m.name} השאיר${mg(d2, '', 'ה')} אצלך מברשת שיניים.` },
        lose: { eff: { happiness: -2 }, do: (S2, a, d2) => endDate(S2, d2, 'no'), text: (S2, d2) => `"נדבר," ${mg(d2, 'הוא אמר', 'היא אמרה')}. לא דיברתם.` } },
      { e: '🚶', t: 'ללוות הביתה, ולהגיד לילה טוב', hint: 'לתת ללילה להיגמר יפה', eff: { happiness: 3 },
        do: (S2, a, d2) => endDate(S2, d2, d2.spark >= 3 ? 'love' : 'no'),
        text: (S2, d2) => d2.spark >= 3 && S2.people.partner ? '' : d2.spark >= 3 ? `הלכתם לאט. ליד הכניסה ${d2.m.name} אמר${mg(d2, '', 'ה')}: "אתה יודע מה, תעלה לקפה".`.replace('אתה יודע מה, תעלה', S2.gender === 'f' ? 'את יודעת מה, תעלי' : 'אתה יודע מה, תעלה') + ' הקפה התקרר.' : `חיבוק קצר ליד הבניין. בבוקר הגיעה הודעה: "היה נחמד, אבל לא מרגיש${mg(d2, '', 'ה')} שזה זה". לפחות כנות.` },
      { e: '👋', t: 'להגיד שהיה נחמד וללכת', hint: 'לא הרגשת את זה', eff: { stress: -1 },
        do: (S2, a, d2) => endDate(S2, d2, 'no'), text: (S2, d2) => `"היה נחמד." שניכם התכוונתם לזה, ושניכם ידעתם שזה הכל. מחקת את ההתאמה עם ${d2.m.name} בדרך הביתה.` },
    ] },
];

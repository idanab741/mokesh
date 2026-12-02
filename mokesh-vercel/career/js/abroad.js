// לגור בחו"ל: מעבר עם המשפחה, אנשים מקומיים, עסק, געגועים, וההחלטה הגדולה אם לחזור.
import { clamp, pick, rnd, ri, kshekel, newPerson, avatarFor, remember } from './engine.js';

export const CITIES = {
  'ברלין': { e: '🇩🇪', names: { m: ['לוקאס', 'יונאס', 'פליקס'], f: ['לנה', 'האנה', 'קלרה'] }, lang: 'גרמנית', vibe: 'קלאבים עד הבוקר, אופניים בכל מקום, וחורף אפור שלא נגמר', food: 'דונר בקרויצברג' },
  'ליסבון': { e: '🇵🇹', names: { m: ['ז׳ואאו', 'טיאגו', 'מיגל'], f: ['אינס', 'ביאטריס', 'מריה'] }, lang: 'פורטוגזית', vibe: 'עליות תלולות, אריחים כחולים, ושקיעות מעל הנהר', food: 'פסטל דה נאטה חם' },
  'לונדון': { e: '🇬🇧', names: { m: ['ג׳יימס', 'הארי', 'אוליבר'], f: ['אמילי', 'שרלוט', 'סופי'] }, lang: 'אנגלית בריטית', vibe: 'גשם, פאבים, ומטרו שמגיע בזמן', food: 'פיש אנד צ׳יפס ביום שישי' },
  'ניו יורק': { e: '🇺🇸', names: { m: ['מייקל', 'ג׳ייק', 'דניאל'], f: ['אשלי', 'ג׳סיקה', 'אמה'] }, lang: 'אנגלית אמריקאית', vibe: 'שכר דירה מטורף, אנרגיה מטורפת, ואף אחד לא ישן', food: 'בייגל בשש בבוקר' },
  'אמסטרדם': { e: '🇳🇱', names: { m: ['ייס', 'ברם', 'טים'], f: ['סאנה', 'אווה', 'ליסה'] }, lang: 'הולנדית', vibe: 'תעלות, אופניים, ואנשים ישירים עד כאב', food: 'סטרופוופל מהשוק' },
  'ברצלונה': { e: '🇪🇸', names: { m: ['מארק', 'פאו', 'ז׳ורדי'], f: ['לאורה', 'מרטה', 'נוריה'] }, lang: 'ספרדית וקטלאנית', vibe: 'ים, ארוחות ערב בעשר, וסייסטה שמשבשת כל פגישה', food: 'טאפאס על הבר' },
  'טורונטו': { e: '🇨🇦', names: { m: ['ליאם', 'נוח', 'איתן'], f: ['אוליביה', 'אווה', 'קלואי'] }, lang: 'אנגלית קנדית', vibe: 'אנשים נחמדים מדי, חורף של מינוס עשרים, והוקי בכל בר', food: 'פוטין באמצע הלילה' },
};
const city = S => CITIES[S.abroad] || CITIES['ברלין'];
const ab = S => !!S.abroad;
const yrs = S => S.age - (S.abroadSince ?? S.age);

// מעבר לחו"ל: משתמש גם ברילוקיישן (מהעבודה) וגם בהחלטה עצמאית
export function moveAbroad(S, c, why) {
  S.abroad = c; S.abroadSince = S.age; S.abroadWhy = why; S.tags.push('abroad_ok', 'lived_abroad');
  const loc = 'abroad:' + c;
  if (S.people.partner && S.people.partner.livesWith !== false) S.people.partner.loc = loc;
  if (S.people.pet) S.people.pet.loc = loc;
  S.network = clamp(S.network - 10);
  remember(S, CITIES[c] ? CITIES[c].e : '🌍', `עברנו ל${c}`, 'm_berlin');
}
export function comeHome(S) {
  const c = S.abroad; S.abroad = null; S.abroadWhy = null; S.abroadBack = S.age;
  if (S.people.partner) S.people.partner.loc = S.region;
  if (S.job && S.job.sector === 'abroad') S.job.sector = 'corp';
  return c;
}
const local = S => S.people.local;
const rolledAb = S => { const R = (S.arcRoll ||= {}); if (R.ab == null) R.ab = rnd() < 0.55; return R.ab; };

export const ABROAD = [
  // ===== להחליט לעזוב הכול =====
  { id: 'ab_dream', fork: true, once: true, thread: 'home', e: '🌍', tone: 'life', img: 'm_berlin', w: 2,
    if: { age: [24, 52], test: S => !ab(S) && !S.tags.includes('lived_abroad') && rolledAb(S) && (S.happiness < 60 || S.stress > 55 || S.age >= 30) },
    title: 'לעזוב הכול?',
    text: S => `${pick(['שוב פקק באיילון, שוב חשבון חשמל, שוב אזעקה בלילה.', 'חבר שעבר לליסבון שולח תמונות מהחוף ביום שלישי בצהריים.', 'ישבת מול הלפטופ בעשר בלילה ושאלת את עצמך: זה מה שיהיה עוד עשרים שנה?'])} ${S.people.partner ? '@partner [partner:אמר|אמרה] חצי בצחוק: "בוא{|י} נעבור לחו"ל." ואף אחד מכם לא צחק.' : 'ומשהו בפנים אומר: עכשיו או אף פעם.'}`,
    choices: S => [
      ...['ליסבון', 'ברלין', 'אמסטרדם', 'ברצלונה'].map(c => ({ e: CITIES[c].e, t: `לעבור ל${c}`, hint: `${CITIES[c].vibe}. עולה כ-${kshekel(45000)} להתחיל מחדש.`, cost: 45000,
        do: (S2, api) => { S2.money -= 45000; if (S2.job) api.leaveJob(S2, `מעבר ל${c}`); moveAbroad(S2, c, 'move'); (S2.later ||= []).push('ab_land'); return `מכרת את האוטו, אחסנת את הספה אצל ההורים, ושתי מזוודות ענקיות נסעו איתך לנתב"ג. אמא בכתה בטרמינל. ${c}, הנה אנחנו.`; } })),
      { e: '🇮🇱', t: 'להישאר. החיים פה', text: 'סגרת את האתר של הדירות בליסבון. אולי בגלגול הבא.' },
    ] },

  // ===== השנה הראשונה =====
  { id: 'ab_land', fork: true, once: true, thread: 'home', e: '🧳', tone: 'life', img: 'm_berlin', w: 0, if: { test: ab },
    title: S => `שלושה חודשים ב${S.abroad}`,
    text: S => `${city(S).vibe}. הבנק לא מוכן לפתוח חשבון בלי כתובת, בעל הבית לא מוכן לחתום בלי חשבון בנק, ו${S.kids ? 'הילדים בוכים כל בוקר בדרך לבית הספר החדש' : 'כל ערב את[ה] אוכל{|ת} לבד מול נטפליקס'.replace('את[ה] אוכל{|ת}', '{אתה אוכל|את אוכלת}')}. מצד שני: ${city(S).food}.`,
    choices: S => [
      { e: '📚', t: `ללמוד ${city(S).lang} ברצינות`, cost: 4000, eff: { money: -4000, happiness: 4, network: 6 }, do: S2 => { S2.abLang = true; }, text: 'שלושה ערבים בשבוע בכיתה עם ברזילאי, יפנית וסורי. בחודש הרביעי הזמנת קפה בלי לעבור לאנגלית. הרגשת כמו אלוף העולם.' },
      { e: '🇮🇱', t: 'למצוא את הקהילה הישראלית', eff: { happiness: 6, stress: -6 }, text: 'קבוצת פייסבוק, שישי עם חומוס מיובא, ושש משפחות שמבינות בדיוק מה עובר עליך. בית קטן, רחוק מהבית.' },
      { e: '🧭', t: 'לזרוק את עצמי לחיים המקומיים', eff: { happiness: 3, stress: 4, network: 4 }, do: S2 => { const g2 = pick(['m', 'f']); const p = newPerson(S2, 'local', g2, { close: 55, loc: 'abroad:' + S2.abroad }); p.name = pick(city(S2).names[g2]); p.img = avatarFor('friend', g2); S2.people.local = p; }, text: S2 => 'מועדון ריצה, שוק של יום ראשון, ושכן שהזמין אותך לבירה. לאט לאט, העיר הזאת מתחילה להיות שלך.' },
    ] },

  // ===== חבר מקומי =====
  { id: 'ab_friend', fork: true, once: true, thread: 'self', e: '🤝', tone: 'life', w: 6, if: { test: S => ab(S) && yrs(S) >= 1 },
    init: S => { if (!local(S)) { const g2 = pick(['m', 'f']); const p = newPerson(S, 'local', g2, { close: 50, loc: 'abroad:' + S.abroad }); p.name = pick(city(S).names[g2]); p.img = avatarFor('friend', g2); S.people.local = p; } return {}; },
    title: S => `${S.people.local.name}`,
    text: S => `${S.people.local.name}, ${S.people.local.g === 'f' ? 'השכנה מלמטה' : 'השכן מלמטה'}, ${S.people.local.g === 'f' ? 'מזמינה' : 'מזמין'} אותך לארוחת ערב עם החברים ${S.people.local.g === 'f' ? 'שלה' : 'שלו'}. כולם מדברים ${city(S).lang}, כולם סקרנים עליך, ומישהו כבר שאל על "המצב אצלכם".`,
    choices: S => [
      { e: '🍷', t: 'ללכת ולהישאר עד הסוף', eff: { happiness: 7, network: 6, close: { local: 20 } }, text: `שתיים בלילה, ${S.people.local.name} מלמד{|ת} אותך לקלל ב${city(S).lang}, ואת[ה] מלמד{|ת} את כולם להגיד "יאללה". חברות אמיתית, בשפה שלישית.`.replace('מלמד{|ת} אותך', S.people.local.g === 'f' ? 'מלמדת אותך' : 'מלמד אותך').replace('ואת[ה] מלמד{|ת}', 'ו{אתה מלמד|את מלמדת}'), mem: `החברות עם ${S.people.local.name}`, me: '🤝' },
      { e: '🫣', t: 'להתנצל ולהישאר בבית', eff: { close: { local: -8 } }, text: 'עוד ערב מול נטפליקס, עם אוכל מישראל שעלה שלוש פעמים יותר.' },
      ...(!S.people.partner ? [{ e: '😍', t: 'להתעניין דווקא בחבר{|ה} של הצד השני של השולחן', chance: 0.5, win: { eff: { happiness: 10 }, do: S2 => { S2.abLove = true; }, text: 'מבטים מעל היין, הליכה ארוכה לאורך הנהר, ונשיקה מתחת לפנס שכל התיירים מצלמים. רומן בשפה שאת[ה] עוד לא {מבין|מבינה} עד הסוף.'.replace('שאת[ה] עוד לא {מבין|מבינה}', '{שאתה עוד לא מבין|שאת עוד לא מבינה}') }, lose: { text: 'צחוק נחמד, מספר טלפון, ואז "אני בעצם עם מישהו". ככה זה גם בחו"ל.' } }] : []),
    ] },

  // ===== עסק בחו"ל =====
  { id: 'ab_biz', fork: true, once: true, thread: 'career', e: '🏪', tone: 'career', img: 'm_startup', w: 5, if: { test: S => ab(S) && yrs(S) >= 1 && S.money > 60000 },
    title: S => `עסק ב${S.abroad}?`,
    text: S => `אין בכל השכונה מקום אחד עם שקשוקה נורמלית. ${local(S) ? local(S).name + ' ' + (local(S).g === 'f' ? 'אומרת' : 'אומר') + ': "אני משקיע{|ה} איתך, אם את[ה] {מבשל|מבשלת}."'.replace('משקיע{|ה}', local(S).g === 'f' ? 'משקיעה' : 'משקיע').replace('אם את[ה] {מבשל|מבשלת}', '{אם אתה מבשל|אם את מבשלת}') : 'הישראלים בקהילה כבר אומרים: "אם תפתח{|י}, נבוא כל יום."'}`,
    choices: [
      { e: '🍳', t: 'לפתוח ביסטרו ישראלי', cost: 60000, chance: 0.55, hint: 'השקעה של ₪60K. מסעדות נסגרות. או הופכות לתופעה.',
        win: { eff: { money: -60000, happiness: 12, reputation: 8 }, do: (S, api) => { if (S.job) api.leaveJob(S, 'הביסטרו'); S.sideIncome += 14000; S.abBiz = 'bistro'; }, text: 'תור עד הפינה בשבת בבוקר, ביקורת בעיתון המקומי עם הכותרת "הטעם של תל אביב", ושלושה עובדים מקומיים שכבר יודעים להגיד "סבבה".', mem: 'הביסטרו שלנו בחו"ל', me: '🍳' },
        lose: { eff: { money: -60000, stress: 15, happiness: -6 }, text: 'רגולציה, שכר דירה מטורף, ושף שעזב באמצע. אחרי שמונה חודשים, שלט "להשכרה" על הדלת.' } },
      { e: '💻', t: 'ייעוץ טכנולוגי לישראלים שמגיעים', cost: 15000, chance: 0.65,
        win: { eff: { money: -15000, reputation: 6 }, do: S => { S.sideIncome += 6000; S.abBiz = 'consult'; }, text: 'כל חברה ישראלית שמגיעה לעיר מקבלת את המספר שלך. אתה הגשר.'.replace('אתה הגשר', '{אתה הגשר|את הגשר}') },
        lose: { eff: { money: -15000, stress: 6 }, text: 'שלושה לקוחות, שניים לא שילמו. החזרת את הלוגו למגירה.' } },
      { e: '🤷', t: 'לא עכשיו', text: 'השקשוקה נשארה בבית. בינתיים.' },
    ] },

  // ===== געגועים =====
  { id: 'ab_holiday', fork: true, thread: 'family', max: 2, cool: 3, e: '🕯️', tone: 'life', w: 5, if: { test: S => ab(S) && yrs(S) >= 1 },
    title: 'ליל הסדר רחוק מהבית',
    text: S => `בקבוצה המשפחתית תמונה של השולחן: 26 איש, דוד שמעון, והכיסא ${S.people.partner || S.kids ? 'שלכם' : 'שלך'} ריק. ${S.people.mom && S.people.mom.alive !== false ? 'אמא כתבה מתחת: "חסרים לנו." עם שלושה לבבות.' : ''}`,
    choices: [
      { e: '✈️', t: 'לטוס הביתה לחג', cost: 9000, eff: { money: -9000, happiness: 8, close: { mom: 12, dad: 12, sib: 8 } }, text: 'נחתת יום לפני, עם מזוודה של שוקולדים. אמא חיבקה אותך בשדה כאילו לא ראתה אותך עשר שנים. אחרי יומיים כבר רבתם על משהו, כמו פעם.' },
      { e: '🍷', t: 'סדר עם הקהילה הישראלית', eff: { happiness: 3 }, text: 'שולחן ארוך בדירה של זרים, הגדה בשלוש גרסאות, ומצה שהגיעה במזוודה של מישהו. משפחה אחרת. גם משפחה.' },
      { e: '📱', t: 'שיחת וידאו מהסלון', eff: { close: { mom: 3 }, happiness: -3 }, text: 'ראית את כולם שרים "חד גדיא" דרך המסך, עם דיליי של שתי שניות. ניתקת ובכית קצת.' },
    ] },
  { id: 'ab_kids', fork: true, once: true, thread: 'family', e: '🗣️', tone: 'life', w: 6, if: { test: S => ab(S) && yrs(S) >= 2 && S.kids > 0 },
    title: 'הילדים לא מדברים עברית',
    text: S => `${S.children[0].name} ${S.children[0].g === 'f' ? 'עונה' : 'עונה'} לך ב${city(S).lang}, גם כשאת[ה] {שואל|שואלת} בעברית. סבתא בטלפון לא מבינה חצי ממה שהנכדים אומרים, ושותקת.`.replace('כשאת[ה] {שואל|שואלת}', '{כשאתה שואל|כשאת שואלת}'),
    choices: [
      { e: '🇮🇱', t: 'בבית מדברים רק עברית', eff: { close: { kids: -4, mom: 8 }, stress: 4 }, text: 'חודש של מחאות, ואז שיר של עידן רייכל שהם שרים בצעקות באוטו. סבתא בכתה בטלפון.' },
      { e: '🌍', t: 'לתת להם לגדול כמקומיים', eff: { close: { kids: 4, mom: -6 } }, text: 'הם מאושרים, יש להם חברים, והעברית שלהם נשמעת כמו של תיירים. משהו בך נסדק.' },
    ] },

  // ===== ההחלטה הגדולה =====
  { id: 'ab_decide', fork: true, thread: 'home', max: 3, cool: 3, e: '🏠', tone: 'life', img: 'm_airport', w: 8, if: { test: S => ab(S) && yrs(S) >= 3 },
    title: 'לחזור הביתה, או להישאר כאן לתמיד?',
    text: S => `${yrs(S)} שנים ב${S.abroad}. ${S.abBiz ? 'יש לך עסק שעובד, ' : ''}${local(S) ? 'יש לך את ' + local(S).name + ', ' : ''}${S.kids ? 'הילדים כבר חושבים בשפה אחרת, ' : ''}וההורים ${S.people.dad && S.people.dad.alive !== false ? 'מזדקנים בסרטונים בוואטסאפ' : 'רחוקים'}. הדרכון המקומי מחכה לחתימה. הכרטיס הביתה בלחיצה אחת.`,
    choices: S => [
      { e: '🇮🇱', t: 'לחזור הביתה', cost: 30000, eff: { money: -30000, happiness: 6, close: { mom: 15, dad: 15, sib: 10, friend: 8 } }, do: (S2, api) => { const c = comeHome(S2); if (S2.abBiz) { S2.sideIncome = Math.max(0, S2.sideIncome - 10000); } if (S2.job && S2.job.sector === 'corp' && rnd() < 0.5) api.leaveJob(S2, 'חזרה ארצה'); return `ארזתם ${yrs(S2)} שנים של חיים לחמש מזוודות. בנתב"ג חיכה כל השבט עם שלט. ${c} נשארה בתמונות, ובגעגוע שיופיע בכל חורף.`; }, mem: 'החזרה הביתה', me: '🇮🇱' },
      { e: S.abroad ? CITIES[S.abroad]?.e || '🌍' : '🌍', t: 'להישאר. הבית עכשיו כאן', eff: { happiness: 4, close: { mom: -8 } }, do: S2 => { S2.tags.push('emigrated'); S2.abroadWhy = 'home'; }, text: S2 => `חתמת על הדרכון המקומי. אמא אמרה "אני מבינה", ונשמעה כמו מי שלא מבינה. ${S2.abroad} היא הבית עכשיו.`, mem: 'ההחלטה להישאר בחו"ל', me: '🛂' },
      { e: '⏳', t: 'עוד שנה, ואז נחליט', text: 'עוד שנה. כמו בשנה שעברה.' },
    ] },
];

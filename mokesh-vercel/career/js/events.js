// תוכן המשחק: רקע הדמות ואירועי החיים (storylets).
// כל אירוע: id, title, text, if (תנאים), w (משקל), cool (שנים בין הופעות), once, forced, choices.
// טקסט: {זכר|נקבה} לפי הדמות, %title% %company% %spec% %domain% %qual% %study% %salary%.
import { DOMAINS, QUALS, ROLES } from './careers.js';
import { has, skill, hasQual, hasDegree, clamp, ri, rnd, pick, shekel, netWorth, admitChance } from './engine.js';

export const ARMY_TRACKS = {
  combat:  { n: 'שירות קרבי', short: 'לוחם/ת', skills: { security: 22 }, health: 8, network: 10, deposit: 20000, tags: ['army_combat'], keva: 'חי"ר' },
  intel:   { n: 'יחידת מודיעין', short: 'מודיעין', skills: { data: 14, security: 14 }, network: 8, tags: ['army_intel'], keva: 'מודיעין' },
  tech:    { n: 'יחידה טכנולוגית', short: 'טכנולוגיה', skills: { hitech_dev: 26, cyber: 16, data: 8 }, network: 12, tags: ['army_tech'], keva: 'תקשוב', extraYears: 1 },
  medic:   { n: 'מסלול רפואה (חובש/ת)', short: 'רפואה', skills: { health: 16 }, network: 5, tags: ['army_medic'], keva: 'טכנולוגיה ולוגיסטיקה' },
  maint:   { n: 'מסלול טכנאים (אוויר, שריון, מכונאות)', short: 'טכנאות', skills: { trades: 22, engineering: 5 }, network: 4, tags: ['army_tech_maint'], keva: 'טכנולוגיה ולוגיסטיקה' },
  admin:   { n: 'מנהלה, לוגיסטיקה ומשא"ן', short: 'מנהלה', skills: { business: 15 }, network: 5, tags: ['army_admin'], keva: 'טכנולוגיה ולוגיסטיקה' },
  edu:     { n: 'חינוך ות"ש', short: 'חינוך', skills: { education: 15, psych_social: 8 }, network: 5, tags: ['army_edu'], keva: 'חינוך והדרכה בצבא' },
  media:   { n: 'גלי צה"ל / דובר צה"ל', short: 'תקשורת', skills: { media: 25, marketing: 5 }, network: 14, tags: ['army_media'], keva: 'חינוך והדרכה בצבא' },
  pilot:   { n: 'קורס טיס ושירות כטייס/ת', short: 'טיס', skills: { transport: 30, security: 25 }, network: 14, deposit: 30000, tags: ['army_pilot'], keva: 'חיל האוויר', officer: true, extraYears: 6, pilot: true },
  national:{ n: 'שירות לאומי', short: 'שירות לאומי', skills: { education: 10, health: 6, nonprofit: 12 }, network: 4, deposit: 6000, tags: ['sherut_leumi'], noKeva: true },
};

export const REGIONS = {
  center: { n: 'גוש דן והמרכז', cost: 1.25, tech: 1.5, pub: 0.9, price: 2600000 },
  jlm:    { n: 'ירושלים', cost: 1.05, tech: 1.0, pub: 1.4, price: 2300000 },
  north:  { n: 'הצפון', cost: 0.85, tech: 0.6, pub: 1.3, price: 1300000 },
  south:  { n: 'הדרום', cost: 0.85, tech: 0.6, pub: 1.3, price: 1200000 },
};

export const FAMILIES = {
  rich: { n: 'משפחה מבוססת', money: 45000 },
  mid:  { n: 'משפחה ממעמד הביניים', money: 15000 },
  poor: { n: 'משפחה שמתקשה כלכלית', money: 2000 },
};

export const BAGRUT = [
  { n: 'בגרות חלקית', apt: 38 },
  { n: 'בגרות מלאה', apt: 55 },
  { n: 'בגרות מצטיינת', apt: 70 },
];

// ---------- עזרים לתוכן ----------
const OPEN = Object.keys(DOMAINS).filter(d => !DOMAINS[d].req);
function bestDomain(S, role) {
  let best = null, bv = -1;
  for (const [d, D] of Object.entries(DOMAINS)) {
    if (role && !D.roles.includes(role)) continue;
    if (D.req && !D.req.some(r => r.startsWith('tag:') ? has(S, r.slice(4)) : r.startsWith('skill:') ? skill(S, r.split(':')[1]) >= +r.split(':')[2] : hasQual(S, r))) continue;
    if (skill(S, d) > bv) { bv = skill(S, d); best = d; }
  }
  return best;
}
function ownJob(S, d, role, lvl) {
  const D = DOMAINS[d];
  const sector = D.sectors.includes('small') ? 'small' : D.sectors.find(s => s !== 'army');
  return { d, spec: pick(D.specs.map(s => Array.isArray(s) ? s[0] : s)), role, lvl, sector, bonus: 1, like: 10,
           company: role === 'ind' ? (S.gender === 'f' ? 'עצמאית' : 'עצמאי') : pick(['סטודיו ', 'קבוצת ', '']) + pick(['אלון', 'נבט', 'רקיע', 'גפן', 'שחר', 'ארז', 'מעיין', 'תמר']) };
}
const qualGrants = S => S.lastQual ? Object.keys(QUALS[S.lastQual].grants) : [];
const pct = p => (p >= 0.75 ? 'סיכוי גבוה' : p >= 0.45 ? 'סיכוי סביר' : p >= 0.2 ? 'סיכוי נמוך' : 'סיכוי קלוש');
const DEGREES = Object.keys(QUALS).filter(q => q.startsWith('deg:'));
const CERTS = Object.keys(QUALS).filter(q => q.startsWith('cert:'));
const promoChance = S => clamp(0.22 + skill(S, S.job.d) / 230 + S.reputation / 320 + S.network / 450 - S.job.lvl * 0.06, 0.05, 0.85);

// הבחירות של צומת "מה עכשיו?" — אחרי השחרור ואחרי טיול/עבודה זמנית
function crossroadsChoices(S, release) {
  const t = ARMY_TRACKS[S.track];
  return [
    { t: 'לחתום קבע', if: () => release && !t.noKeva,
      hint: has(S, 'officer') ? 'מסלול קצינים · משכורת קבועה ופנסיה בגיל 45 בערך' : 'מסלול נגדים · משכורת קבועה, יציבות',
      do: (S, api) => {
        api.setJob(S, { d: 'security', spec: t.keva, role: 'pro', lvl: t.pilot ? 1 : 0, sector: 'army', ladder: has(S, 'officer') ? 'officer' : 'nco', bonus: 1, like: 6, company: 'צה"ל' });
        return 'חתמת קבע. המדים נשארים, והפעם יש תלוש משכורת אמיתי.';
      } },
    { t: 'טיול גדול אחרי הצבא', off: S => S.money < 12000, hint: S => S.money < 12000 ? 'צריך לפחות ₪12,000 בחשבון' : 'דרום אמריקה או המזרח · כמה חודשים',
      do: (S) => {
        const cost = Math.min(S.money - 2000, 28000);
        S.money -= cost; S.happiness = clamp(S.happiness + 16); S.stress = clamp(S.stress - 18); S.network = clamp(S.network + 3);
        S.tags.push('traveled'); S.queue.push('crossroads');
        return `טסת לחצי שנה. ${shekel(cost)} הוצאת, וחזרת עם ראש נקי יותר.`;
      } },
    { t: 'עבודה מועדפת וחיסכון', if: () => release, hint: 'מענק מיוחד מהמדינה · עבודה פיזית ושעות ארוכות',
      do: (S, api) => {
        api.setJob(S, { d: 'security', spec: 'הגנת מתקנים', role: 'pro', lvl: 0, sector: 'small', bonus: 0.85, like: -6, company: 'חברת אבטחה' });
        S.money += 11000; S.tags.push('temp_job'); S.queue.push('end_temp');
        return 'שנה של משמרות. לא חלום, אבל החשבון מתמלא והמענק בדרך.';
      } },
    { t: 'מכינה ופסיכומטרי', hint: 'שנה של הכנה · משפר את הסיכוי להתקבל ללימודים',
      do: (S) => {
        S.money -= 9000; S.apt += has(S, 'prepped') ? 4 : 13; S.tags.push('prepped'); S.queue.push('choose_study');
        return 'נרשמת לקורס פסיכומטרי והשלמת בגרויות. שנה של שינון וסימולציות.';
      } },
    { t: 'ישר ללימודים', hint: 'תואר או מקצוע',
      do: (S, api) => api.study(S, null, { intro: 'מה ללמוד? הסיכוי להתקבל תלוי בבגרות ובפסיכומטרי.' }) },
    { t: 'חבר מהיחידה מציע להצטרף להייטק', if: S => has(S, 'army_tech') || has(S, 'army_intel'),
      hint: 'הקשרים מהצבא פותחים דלתות',
      do: (S, api) => api.offers(S, 3, { domains: ['hitech_dev', 'cyber', 'data', 'product'], maxLvl: 1 }, { intro: 'כמה הודעות בוואטסאפ, שתי שיחות, והנה ההצעות:' }) },
    { t: 'ישר לשוק העבודה', hint: 'מה שאפשר לקבל בלי תואר',
      do: (S, api) => api.offers(S, 3, { maxLvl: 1 }, { intro: 'שלחת קורות חיים. אלה החזירו תשובה:' }) },
  ];
}

// ---------- האירועים ----------
export const STORY = [
  // ===== שחרור וצמתים ראשונים =====
  { id: 'release', forced: true, tone: 'life', title: 'יום השחרור',
    text: S => `קיבלת את דף השחרור. ${ARMY_TRACKS[S.track].n} {מאחוריך|מאחורייך}. בחשבון ${shekel(S.money)}, וכולם שואלים את אותה שאלה: מה עכשיו?`,
    choices: S => crossroadsChoices(S, true) },
  { id: 'crossroads', forced: true, tone: 'life', title: 'מה הלאה?',
    text: 'חזרת. הטיול נגמר, והשאלה שחיכתה בבית עדיין כאן.',
    choices: S => crossroadsChoices(S, false) },
  { id: 'end_temp', forced: true, tone: 'life', title: 'סוף שנת החיסכון',
    if: { employed: true },
    text: 'שנה של משמרות מאחוריך. יש כסף בצד, ואפשר להתחיל לתכנן ברצינות.',
    choices: S => [
      { t: 'להמשיך בעבודה הזאת עוד קצת', do: () => 'נשארת עוד שנה. החיסכון גדל.' },
      ...crossroadsChoices(S, false).map(c => ({ ...c, do: (S, api, d) => { api.leaveJob(S, null); return c.do(S, api, d); } })),
    ] },
  { id: 'choose_study', forced: true, tone: 'study', title: 'ההרשמה נפתחה',
    text: 'תוצאות הפסיכומטרי הגיעו. הגיע הזמן להחליט מה ללמוד.',
    choices: [
      { t: 'להירשם לתואר', do: (S, api) => api.study(S, DEGREES, { intro: 'הסיכוי להתקבל מעודכן לפי הציון שלך.' }) },
      { t: 'הכשרה מקצועית קצרה', do: (S, api) => api.study(S, CERTS, { intro: 'הכשרות של שנה עד שנתיים.' }) },
      { t: 'בכל זאת לצאת לעבוד', do: (S, api) => api.offers(S, 3, { maxLvl: 1 }) },
    ] },

  // ===== לימודים =====
  { id: 'student_money', tone: 'study', title: 'איך מממנים את התואר?', w: 6, once: false, cool: 99,
    if: { studying: true, test: S => !S.studentJob && !S.study.evening },
    text: S => `שכר הלימוד ב${QUALS[S.study.q].n} הוא ${shekel(QUALS[S.study.q].cost)} לשנה, ויש גם שכר דירה ואוכל.`,
    choices: [
      { t: 'משמרות במסעדה או בחנות', hint: 'כסף קבוע, פחות זמן ללמוד',
        do: S => { S.studentJob = 'shift'; S.stress = clamp(S.stress + 6); return 'ערבים וסופי שבוע של משמרות. עייף, אבל משלם את החשבונות.'; } },
      { t: 'משרת סטודנט בתחום', hint: S => pct(clamp(0.2 + S.network / 150 + Object.keys(QUALS[S.study.q].grants).reduce((a, d) => a + skill(S, d), 0) / 250, 0, 0.9)),
        chance: S => clamp(0.2 + S.network / 150 + Object.keys(QUALS[S.study.q].grants).reduce((a, d) => a + skill(S, d), 0) / 250, 0, 0.9),
        win: { text: 'מצאת משרת סטודנט בתחום. ניסיון אמיתי, שורה בקורות החיים והכנסה סבירה.', do: S => { S.studentJob = 'field'; } },
        lose: { text: 'שלחת עשרות קורות חיים. אף אחד לא חזר. בסוף לקחת משמרות.', do: S => { S.studentJob = 'shift'; S.happiness = clamp(S.happiness - 4); } } },
      { t: 'להתרכז בלימודים, עם עזרה מההורים', if: S => S.family !== 'poor',
        do: S => { S.studentJob = 'parents'; S.apt += 3; return 'ההורים עוזרים. יש זמן ללמוד ברצינות, והציונים מראים את זה.'; } },
      { t: 'הלוואת סטודנטים', do: S => { S.studentJob = 'loan'; S.money += 30000; S.tags.push('student_loan'); S.queue.push('loan_repay'); return 'לקחת הלוואה של ₪30,000. {תצטרך|תצטרכי} להחזיר אותה אחר כך.'; } },
    ] },
  { id: 'loan_repay', tone: 'life', title: 'החזר הלוואת הסטודנטים', forced: true,
    if: { studying: false },
    text: 'ההחזרים על הלוואת הסטודנטים מתחילים.',
    choices: [{ t: 'לשלם', eff: { money: -34000 }, text: 'ההלוואה נסגרה, כולל ריבית.' }] },
  { id: 'exams', tone: 'study', title: 'תקופת מבחנים', w: 3, cool: 2,
    if: { studying: true },
    text: S => `סמסטר קשה ב${QUALS[S.study.q].n}. שלושה מבחנים בעשרה ימים.`,
    choices: [
      { t: 'ללמוד בלילות', hint: S => pct(clamp(S.apt / 90, 0.2, 0.92)),
        chance: S => clamp(S.apt / 90, 0.2, 0.92),
        win: { text: 'ציונים מצוינים. מרצה אחד אפילו ביקש לדבר איתך.', eff: { reputation: 4, stress: 6, tag: 'good_student' } },
        lose: { text: 'נכשלת בקורס חובה. צריך לחזור עליו, וזה מאריך את התואר בשנה.', eff: { stress: 8, happiness: -6 }, do: S => { S.study.left++; } } },
      { t: 'לעבור בשקט ולשמור על שפיות', eff: { stress: -4 }, text: 'ציונים סבירים. מספיק כדי להמשיך.' },
    ] },
  { id: 'study_doubt', tone: 'study', title: 'זה באמת בשבילי?', w: 1.2, cool: 6,
    if: { studying: true, test: S => S.study.left >= 2 },
    text: S => `באמצע ${QUALS[S.study.q].n} {אתה מתחיל|את מתחילה} להרגיש שזה לא המקום.`,
    choices: [
      { t: 'להמשיך עד הסוף', eff: { happiness: -3 }, text: 'החלטת לסיים את מה שהתחלת. תואר זה תואר.' },
      { t: 'לעבור למסלול אחר', do: (S, api) => { S.study = null; api.study(S, null, { intro: 'הפעם, מה באמת מעניין אותך?' }); } },
      { t: 'לעזוב ולצאת לעבוד', do: (S, api) => { S.study = null; S.tags.push('dropout'); api.offers(S, 3, { maxLvl: 1 }); } },
    ] },
  { id: 'research_assistant', tone: 'study', title: 'הצעה מהמחלקה', w: 1.5, once: true,
    if: { studying: true, tags: ['good_student'], test: S => S.study.q.startsWith('deg:') },
    text: 'מרצה מציע לך להיות {עוזר|עוזרת} מחקר במעבדה שלו. שכר נמוך, אבל זה הצעד הראשון לאקדמיה.',
    choices: [
      { t: 'לקבל', eff: { tag: 'research', skill: { academia: 15 }, network: 5, reputation: 5 }, do: S => { S.studentJob = 'field'; }, text: 'חצי מהזמן במעבדה. עולם חדש נפתח.' },
      { t: 'לסרב, להתמקד בשוק העבודה', text: 'תודה, אבל לא.' },
    ] },
  { id: 'graduated', forced: true, tone: 'study', title: 'סיום לימודים',
    text: S => `סיימת ${QUALS[S.lastQual].n}. התעודה ביד.${S.job ? '' : ' עכשיו מתחיל החלק הקשה.'}`,
    choices: S => [
      { t: 'לחפש עבודה בתחום', if: S => !S.job,
        do: (S, api) => api.offers(S, 3, { prefer: qualGrants(S) }, { intro: 'אחרי כמה ראיונות, אלה ההצעות:' }) },
      { t: 'להמשיך בעבודה הנוכחית, עם התואר ביד', if: S => !!S.job,
        do: S => { S.job.bonus *= 1.08; S.job.salary = Math.round(S.job.salary * 1.08); return 'התואר הוסיף נקודות בשיחת השכר.'; } },
      { t: 'לחפש עבודה חדשה עם התואר', if: S => !!S.job,
        do: (S, api) => api.offers(S, 3, { prefer: qualGrants(S) }) },
      { t: 'להמשיך לתואר שני', if: S => hasDegree(S) && !hasQual(S, 'adv:ma'),
        do: (S, api) => api.study(S, ['adv:ma', 'adv:mba'], { intro: 'תואר שני: מחקרי (פותח אקדמיה) או MBA (פותח ניהול).' }) },
      { t: 'הדוקטורט — להישאר באוניברסיטה', if: S => hasQual(S, 'adv:ma') && !S.job,
        do: (S, api) => api.offers(S, 2, { domains: ['academia'], role: 'acad', maxLvl: 0 }, { intro: 'משרות דוקטורט עם מלגה:' }) },
    ] },

  // ===== חיפוש עבודה =====
  { id: 'unemployed', forced: true, tone: 'career', title: S => S.gender === 'f' ? 'מחפשת עבודה' : 'מחפש עבודה',
    text: S => S.jobsHeld.length ? 'אין עבודה כרגע. החשבון יורד כל חודש.' : 'הגיע הזמן למצוא את העבודה הראשונה.',
    choices: S => {
      const own = bestDomain(S, 'own'), ind = bestDomain(S, 'ind');
      return [
        { t: 'לחפש עבודה ברמה שלי', do: (S, api) => api.offers(S, 3, {}, { intro: 'אלה ההצעות שהגיעו:' }) },
        { t: 'לקחת מה שיש, ומהר', hint: 'משרות התחלתיות בתחומים פתוחים',
          do: (S, api) => api.offers(S, 3, { domains: OPEN, maxLvl: 0 }) },
        { t: 'ללמוד מקצוע חדש', do: (S, api) => api.study(S, null) },
        { t: 'לצאת לעצמאות', if: () => ind && skill(S, ind) >= 30, hint: () => DOMAINS[ind].n,
          do: (S, api) => { api.setJob(S, ownJob(S, ind, 'ind', skill(S, ind) >= 55 ? 1 : 0)); return 'פתחת תיק במס הכנסה. מעכשיו כל לקוח הוא שלך.'; } },
        { t: 'להקים עסק', if: () => own && S.money >= 40000, hint: () => `${DOMAINS[own].n} · השקעה של ₪35,000`,
          do: (S, api) => { S.money -= 35000; api.setJob(S, ownJob(S, own, 'own', 1)); return 'השקעת את החסכונות בעסק משלך.'; } },
        { t: 'לקחת שנה הפסקה', eff: { happiness: 4, stress: -10, network: -3 }, text: 'שנה בלי לחץ. הכסף יורד, הראש מתנקה.' },
      ];
    } },

  // ===== קבע =====
  { id: 'army_course', tone: 'career', title: 'קורס פיקוד', w: 3, cool: 3,
    if: { sector: ['army'], lvl: [0, 4], jobYears: 2 },
    text: 'מציעים לך קורס שיכול להוביל לדרגה הבאה. זה אומר עוד שנים בצבא.',
    choices: [
      { t: 'לצאת לקורס', hint: S => pct(promoChance(S) + 0.1),
        chance: S => promoChance(S) + 0.1,
        win: { text: S => 'עברת בהצלחה. דרגה חדשה על הכתפיים.', do: (S, api) => { api.promote(S); S.reputation = clamp(S.reputation + 5); } },
        lose: { text: 'לא נבחרת הפעם. ההמלצה תחכה לשנה הבאה.', eff: { happiness: -5 } } },
      { t: 'לוותר הפעם', text: 'הבית מבקש יותר זמן. ויתרת.', eff: { happiness: 3 } },
    ] },
  { id: 'army_extend', tone: 'career', title: 'סוף ההתחייבות', w: 5, once: true,
    if: { sector: ['army'], age: [24, 32], jobYears: 3 },
    text: 'ההתחייבות שלך מסתיימת. אפשר להאריך, או לצאת לאזרחות כשיש עוד זמן להתחיל משהו חדש.',
    choices: [
      { t: 'להאריך ולהמשיך בצבא', eff: { like: 2 }, text: 'חתמת לעוד כמה שנים. הדרך לפנסיה התקציבית ממשיכה.' },
      { t: 'לצאת לאזרחות וללמוד', do: (S, api) => { api.leaveJob(S, 'השתחררת מהקבע.'); api.study(S, null, { intro: 'עם הניסיון מהקבע, מה ללמוד?' }); } },
      { t: 'לצאת לאזרחות ולעבוד', do: (S, api) => { api.leaveJob(S, 'השתחררת מהקבע.'); api.offers(S, 3, { prefer: ['security', 'business'] }); } },
    ] },
  { id: 'army_pension', tone: 'career', title: 'פרישה מצה"ל', w: 20, once: true,
    if: { sector: ['army'], test: S => (S.age >= 42 && S.job.lvl >= 2) || S.age >= 46 },
    text: 'אחרי עשרים ומשהו שנים במדים, הגיע זמן הפרישה. הפנסיה התקציבית מתחילה, ו{אתה עדיין צעיר|את עדיין צעירה} מכדי לא לעבוד.',
    choices: [
      { t: 'קריירה שנייה בתעשייה', do: (S, api) => { S.pension = Math.round(S.job.salary * 0.45); api.leaveJob(S, 'פרשת מצה"ל עם פנסיה.'); api.offers(S, 3, { prefer: ['security', 'business', 'government', 'cyber'], minLvl: 1 }, { intro: 'פורשי קבע מבוקשים. ההצעות:' }); } },
      { t: 'ללמוד משהו חדש לגמרי', do: (S, api) => { S.pension = Math.round(S.job.salary * 0.45); api.leaveJob(S, 'פרשת מצה"ל עם פנסיה.'); api.study(S, null, { intro: 'הפנסיה מכסה את הבסיס. מה תמיד רצית ללמוד?' }); } },
      { t: 'לפתוח עסק', do: (S, api) => { S.pension = Math.round(S.job.salary * 0.45); api.leaveJob(S, 'פרשת מצה"ל עם פנסיה.'); S.money -= 40000; api.setJob(S, ownJob(S, bestDomain(S, 'own') || 'business', 'own', 1)); return 'עם הפנסיה כרשת ביטחון, פתחת עסק.'; } },
    ] },

  // ===== קריירה =====
  { id: 'promotion', tone: 'career', title: 'תפקיד בכיר יותר', w: 4, cool: 3,
    if: { role: ['pro', 'mgr', 'acad'], notSector: ['army'], lvl: [0, 4], jobYears: 2 },
    text: 'נפתח תפקיד בכיר יותר. יש עוד מועמדים, וחלקם חזקים.',
    choices: [
      { t: 'להגיש מועמדות', hint: S => pct(promoChance(S)),
        chance: promoChance,
        win: { text: S => 'קיבלת את הקידום. מעכשיו: %title%.', do: (S, api) => { api.promote(S); S.happiness = clamp(S.happiness + 6); } },
        lose: { text: 'התפקיד הלך למישהו אחר. מאכזב, אבל קיבלת משוב שאפשר לעבוד איתו.', eff: { happiness: -6, like: -3, skillJob: 2 } } },
      { t: 'לא עכשיו', text: 'נוח לך איפה {שאתה|שאת}. נשארת.', eff: { stress: -3 } },
    ] },
  { id: 'manage_offer', tone: 'career', title: 'רוצים {אותך מנהל|אותך מנהלת}', w: 3, once: true,
    if: { role: ['pro'], notSector: ['army'], lvl: [2, 5], test: S => DOMAINS[S.job.d].roles.includes('mgr') },
    text: 'מציעים לך לנהל צוות. יותר כסף ויותר אחריות, ופחות זמן לעבודה המקצועית {שאתה אוהב|שאת אוהבת}.',
    choices: [
      { t: 'לעבור לניהול', do: (S) => { S.job.role = 'mgr'; S.job.lvl = S.job.lvl >= 4 ? 1 : 0; S.job.salary = S.job.salary * 1.2; S.job.bonus = 1.05; return 'עברת למסלול הניהולי. %title%.'; } },
      { t: 'להישאר במסלול המקצועי', text: 'המומחיות שלך היא מה שמחזיק אותך. נשארת.', eff: { skillJob: 3 } },
    ] },
  { id: 'poach', tone: 'career', title: 'הצעה מבחוץ', w: 3, cool: 3,
    if: { employed: true, notSector: ['army'], role: ['pro', 'mgr'], skillJob: 25, jobYears: 2 },
    text: 'מגייסת פנתה {אליך|אלייך} בלינקדאין. חברה אחרת רוצה אותך.',
    choices: [
      { t: 'לשמוע את ההצעות', do: (S, api) => api.offers(S, 2, { domains: [S.job.d], role: S.job.role, minLvl: S.job.lvl, notSector: S.job.sector }, { intro: 'ההצעות על השולחן:', declineText: 'נשארת במקום הנוכחי.' }) },
      { t: 'להשתמש בהצעה כדי לבקש העלאה', hint: S => pct(clamp(0.35 + S.reputation / 200, 0, 0.8)),
        chance: S => clamp(0.35 + S.reputation / 200, 0, 0.8),
        win: { text: 'הבוס לא רצה לאבד אותך: 12% העלאה.', eff: { salaryPct: 12 } },
        lose: { text: 'הבוס אמר "אם טוב לך שם, לך". האווירה נהייתה קרה.', eff: { like: -6, reputation: -3 } } },
      { t: '{לא מעוניין|לא מעוניינת}', text: 'נאמנות. לפחות בינתיים.' },
    ] },
  { id: 'layoffs', tone: 'crisis', title: 'גל פיטורים',
    w: S => (S.job ? { start: 3, corp: 1.4, small: 1.2, abroad: 1.2, npo: 1 }[S.job.sector] || 0 : 0), cool: 4,
    if: { employed: true, sector: ['start', 'corp', 'small', 'abroad', 'npo'], role: ['pro', 'mgr'] },
    text: S => `ב${S.job.company} מודיעים על קיצוץ של 20% מהעובדים. כולם מסתכלים על כולם.`,
    choices: [
      { t: 'לעבוד קשה ולהוכיח את עצמך', hint: S => pct(clamp(0.45 + skill(S, S.job.d) / 200 + S.reputation / 300, 0, 0.92)),
        chance: S => clamp(0.45 + skill(S, S.job.d) / 200 + S.reputation / 300, 0, 0.92),
        win: { text: 'שרדת את הגל. יש פחות אנשים ויותר עבודה, אבל נשארת.', eff: { stress: 10, reputation: 3 } },
        lose: { text: S => `פוטרת. ${shekel(S.job.salary * 2)} פיצויים ומכתב המלצה.`, do: (S, api) => { S.money += S.job.salary * 2; api.leaveJob(S, 'פוטרת בגל פיטורים.'); S.happiness = clamp(S.happiness - 10); } } },
      { t: 'להתחיל לחפש בשקט', do: (S, api) => api.offers(S, 2, { prefer: [S.job.d] }, { intro: 'עוד לפני ההודעה הרשמית:', declineText: 'נשארת וקיווית לטוב. הפעם זה עבר.' }) },
      { t: 'להתנדב לעזוב תמורת פיצויים מוגדלים', do: (S, api) => { S.money += S.job.salary * 4; api.leaveJob(S, 'עזבת עם חבילת פרישה.'); return 'ארבע משכורות פיצויים. זמן טוב לחשוב מחדש.'; } },
    ] },
  { id: 'bad_boss', tone: 'career', title: 'מנהל חדש', w: 1.6, cool: 6,
    if: { employed: true, role: ['pro', 'mgr', 'acad'], notSector: ['army'] },
    text: 'המנהל החדש מבקר כל דבר, מעביר פרויקטים לאחרים ולא נותן קרדיט.',
    choices: [
      { t: 'לשתוק ולעבוד', eff: { stress: 10, like: -6, happiness: -5 }, text: 'כל בוקר קשה יותר לקום לעבודה.' },
      { t: 'לבקש מעבר פנימי', hint: S => pct(clamp(0.3 + S.network / 150, 0, 0.8)), chance: S => clamp(0.3 + S.network / 150, 0, 0.8),
        win: { text: 'עברת לצוות אחר. נשימה.', eff: { like: 4, stress: -5 } },
        lose: { text: 'אין תקן פנוי. נשארת תחת אותו מנהל.', eff: { stress: 8, like: -5 } } },
      { t: 'להתפטר', do: (S, api) => { api.leaveJob(S, 'התפטרת בגלל מנהל.'); return 'לפעמים צריך ללכת.'; } },
    ] },
  { id: 'big_project', tone: 'career', title: 'פרויקט גדול', w: 2.5, cool: 3,
    if: { employed: true, notSector: ['army'] },
    text: 'יש פרויקט שכולם מדברים עליו, עם לוח זמנים לחוץ. מציעים לך להוביל אותו.',
    choices: [
      { t: 'לקחת את האחריות', hint: S => pct(clamp(0.35 + skill(S, S.job.d) / 150, 0, 0.9)),
        chance: S => clamp(0.35 + skill(S, S.job.d) / 150, 0, 0.9),
        win: { text: 'הפרויקט הצליח, והשם שלך עליו.', eff: { reputation: 9, skillJob: 5, stress: 8, network: 4 } },
        lose: { text: 'הפרויקט התפרק באמצע. לא רק באשמתך, אבל השם שלך היה עליו.', eff: { reputation: -6, stress: 12, happiness: -5 } } },
      { t: 'להציע שמישהו אחר יוביל', text: 'פחות סיכון, פחות במה.', eff: { stress: -2 } },
    ] },
  { id: 'go_independent', tone: 'career', title: 'לצאת לעצמאות?', w: 1.8, cool: 6,
    if: { employed: true, role: ['pro'], notSector: ['army'], skillJob: 40, test: S => DOMAINS[S.job.d].roles.includes('ind') },
    text: 'לקוחות של המשרד פונים {אליך|אלייך} ישירות. "למה שלא {תעבוד|תעבדי} לבד?"',
    choices: [
      { t: 'לפתוח עסק עצמאי', do: (S, api) => { const d = S.job.d, spec = S.job.spec; api.leaveJob(S, null); const j = ownJob(S, d, 'ind', S.network >= 45 ? 2 : S.network >= 25 ? 1 : 0); j.spec = spec; api.setJob(S, j); return 'פתחת תיק עוסק. החודשים הראשונים יגידו הכול.'; } },
      { t: 'להקים חברה ולהעסיק אנשים', if: S => S.money >= 80000 && DOMAINS[S.job.d].roles.includes('own'),
        do: (S, api) => { const d = S.job.d; api.leaveJob(S, null); S.money -= 70000; api.setJob(S, ownJob(S, d, 'own', 1)); return 'השקעת ₪70,000 והקמת חברה.'; } },
      { t: '{להישאר שכיר|להישאר שכירה}', text: 'הביטחון של תלוש משכורת שווה משהו.' },
    ] },
  { id: 'business_year', tone: 'career', title: 'שנה בעסק', w: 4, cool: 2,
    if: { role: ['ind', 'own'] },
    text: S => `${S.job.company}: ${S.job.luck && S.job.luck < 0.8 ? 'השנה שעברה הייתה חלשה.' : S.job.luck && S.job.luck > 1.2 ? 'השנה שעברה הייתה מצוינת.' : 'שנה רגילה עברה.'} מה עושים עכשיו?`,
    choices: [
      { t: 'להשקיע בשיווק ובגיוס לקוחות', hint: S => pct(clamp(0.3 + skill(S, S.job.d) / 200 + S.network / 200, 0, 0.85)) + ' · ₪25,000',
        chance: S => clamp(0.3 + skill(S, S.job.d) / 200 + S.network / 200, 0, 0.85),
        win: { text: 'ההשקעה החזירה את עצמה. העסק גדל.', eff: { money: -25000, network: 6 }, do: (S, api) => api.promote(S) },
        lose: { text: 'הקמפיין לא הביא לקוחות. כסף שהלך.', eff: { money: -25000, stress: 8 } } },
      { t: 'לשמור על עסק רזה', text: 'בלי סיכונים. העסק יציב.', eff: { stress: -3 } },
      { t: 'לסגור ולחזור לשכירות', do: (S, api) => { const d = S.job.d; api.leaveJob(S, 'סגרת את העסק.'); api.offers(S, 3, { domains: [d], role: 'pro' }); } },
    ] },
  { id: 'business_crash', tone: 'crisis', title: 'העסק בצרות', w: S => (S.job && S.job.luck < 0.7 ? 5 : 0.6), cool: 5,
    if: { role: ['own'], lvl: [0, 2] },
    text: 'לקוח גדול לא שילם, הספקים לוחצים והבנק מתקשר.',
    choices: [
      { t: 'הלוואה מהבנק כדי לשרוד', hint: S => pct(clamp(0.35 + skill(S, S.job.d) / 180, 0, 0.85)),
        chance: S => clamp(0.35 + skill(S, S.job.d) / 180, 0, 0.85),
        win: { text: 'שרדת את המשבר. העסק יצא ממנו חזק יותר.', eff: { money: -30000, reputation: 5, stress: 10 } },
        lose: { text: 'זה לא הספיק. סגרת את העסק עם חובות.', eff: { money: -80000, happiness: -12 }, do: (S, api) => api.leaveJob(S, 'העסק נסגר.') } },
      { t: 'לסגור עכשיו, לפני שזה מתדרדר', eff: { money: -20000, happiness: -8 }, do: (S, api) => api.leaveJob(S, 'סגרת את העסק.'), text: 'סגירה מסודרת. כואב, אבל נקי.' },
    ] },
  { id: 'investor', tone: 'career', title: 'קרן רוצה להשקיע', w: 2, once: true,
    if: { role: ['own'], lvl: [1, 3], test: S => S.job.sector === 'start' || skill(S, S.job.d) >= 50 },
    text: 'קרן הון סיכון מציעה להשקיע 2 מיליון דולר. בתמורה הם רוצים 25% מהחברה וקצב צמיחה מהיר.',
    choices: [
      { t: 'לקחת את הכסף', eff: { stress: 14, network: 10 }, do: (S, api) => { S.job.sector = 'start'; api.promote(S); S.tags.push('vc_backed'); return 'החברה גדלה פי שלושה בשנה. גם הלחץ.'; } },
      { t: 'לצמוח לאט, בכוחות עצמנו', text: 'החברה נשארת שלך. כולה.', eff: { happiness: 4 } },
    ] },
  { id: 'acquisition', tone: 'career', title: 'הצעת רכישה', w: 2.5, once: true,
    if: { role: ['own'], lvl: [3, 5] },
    text: S => `תאגיד בינלאומי מציע לקנות את ${S.job.company}.`,
    choices: [
      { t: 'למכור', do: (S, api) => { const v = Math.round(S.job.salary * 12 * (2 + S.job.lvl * 2) * (has(S, 'vc_backed') ? 0.75 : 1)); S.money += v; api.leaveJob(S, `מכרת את החברה ב-${shekel(v)}.`); S.happiness = clamp(S.happiness + 12); return `העסקה נחתמה. ${shekel(v)} נכנסו לחשבון.`; } },
      { t: 'לסרב ולהמשיך לבנות', eff: { reputation: 5 }, text: 'זה לא למכירה. עדיין לא.' },
    ] },
  { id: 'startup_exit', tone: 'career', title: 'אקזיט!', w: 0.5, once: true,
    if: { sector: ['start'], role: ['pro', 'mgr'], jobYears: 2 },
    text: S => `${S.job.company} נמכרה. לאופציות שלך יש פתאום ערך אמיתי.`,
    choices: [{ t: 'לממש', do: S => { const v = Math.round(S.job.salary * (6 + S.job.years * 4 + S.job.lvl * 6) * (S.job.role === 'mgr' ? 1.6 : 1)); S.money += v; S.happiness = clamp(S.happiness + 10); return `${shekel(v)} לפני מס. המשכנתא נראית פתאום אחרת.`; } }] },
  { id: 'ai_shift', tone: 'career', title: 'הבינה המלאכותית מגיעה למקצוע', w: S => (S.job ? DOMAINS[S.job.d].ai : 0), once: true,
    if: { employed: true, test: S => DOMAINS[S.job.d].ai >= 2 },
    text: 'כלים חדשים עושים בדקות חלק ממה שלקח לך יום. בחברה כבר מדברים על "התייעלות".',
    choices: [
      { t: 'ללמוד את הכלים לעומק', eff: { money: -6000, skillJob: 10, stress: 5, tag: 'ai_ready' }, text: '{הפכת לאחד שיודע|הפכת לאחת שיודעת} להפעיל את הכלים. ככה שורדים.' },
      { t: 'להמשיך כרגיל', eff: { tag: 'ai_behind' }, text: 'נראה מה יקרה.' },
    ] },
  { id: 'ai_fallout', tone: 'crisis', title: 'התפקיד משתנה', w: 4, once: true,
    if: { employed: true, tags: ['ai_behind'] },
    text: 'חצי מהמשימות שלך עברו לאוטומציה. הצוות קטן בחצי.',
    choices: [
      { t: 'הסבה מקצועית בתוך התחום', eff: { skillJob: -8, salaryPct: -10, untag: 'ai_behind', tag: 'ai_ready' }, text: 'ירידה בשכר, אבל {נשארת רלוונטי|נשארת רלוונטית}.' },
      { t: 'לעזוב וללמוד משהו אחר', do: (S, api) => { api.leaveJob(S, 'התפקיד בוטל.'); api.study(S, null, { intro: 'מקצוע שמכונה לא תחליף בקרוב?' }); } },
    ] },
  { id: 'mba', tone: 'study', title: 'MBA בערבים?', w: 1.5, once: true,
    if: { employed: true, studying: false, age: [27, 45], test: S => hasDegree(S) && !hasQual(S, 'adv:mba') },
    text: 'חברים מהעבודה נרשמו לתואר שני במנהל עסקים, יומיים בשבוע בערב.',
    choices: [
      { t: 'להירשם', do: (S, api) => api.study(S, ['adv:mba', 'adv:ma'], { evening: true, intro: 'לימודי ערב, בלי לעזוב את העבודה:' }) },
      { t: 'לא עכשיו', text: 'יש מספיק על הראש.' },
    ] },
  { id: 'evening_cert', tone: 'study', title: 'קורס בערבים', w: 1, cool: 8,
    if: { employed: true, studying: false, age: [24, 50] },
    text: 'ראית מודעה לקורס ערב. שנה אחת, ואולי כיוון חדש.',
    choices: [
      { t: 'לבחור קורס', do: (S, api) => api.study(S, CERTS, { evening: true }) },
      { t: 'לא מעניין', text: 'הערבים שלך.' },
    ] },
  { id: 'career_change', tone: 'career', title: 'זה לא זה', w: 3, cool: 5,
    if: { employed: true, happyBelow: 48, age: [25, 55] },
    text: 'כבר זמן מה {אתה קם|את קמה} בבוקר בלי חשק. אולי הגיע הזמן לשינוי גדול.',
    choices: [
      { t: 'הסבה מקצועית: ללמוד', do: (S, api) => api.study(S, null, { intro: 'הסבה. לאן?' }) },
      { t: 'לחפש תחום אחר עם מה שיש', do: (S, api) => api.offers(S, 3, { exclude: [S.job.d] }, { intro: 'מה פתוח {בפניך|בפנייך} מחוץ לתחום:' }) },
      { t: 'להחזיק מעמד', eff: { happiness: -2 }, text: 'לא כל שנה צריכה להיות מהפכה.' },
    ] },
  { id: 'relocation', tone: 'career', title: 'רילוקיישן', w: 1.4, once: true,
    if: { employed: true, notSector: ['abroad', 'army', 'pub'], skillJob: 45, age: [26, 48] },
    text: 'החברה מציעה לך לעבור לסניף בחו"ל לכמה שנים. שכר גבוה יותר, אבל הבית רחוק.',
    choices: [
      { t: 'לארוז', do: (S) => { S.job.sector = 'abroad'; S.job.company = S.job.company.split(' · ')[0] + ' · ' + pick(['לונדון', 'ניו יורק', 'ברלין', 'טורונטו', 'אמסטרדם']); S.job.salary = Math.round(S.job.salary * 1.45); S.tags.push('abroad_ok'); S.network = clamp(S.network - 8); S.happiness = clamp(S.happiness - 3); return 'עברת לחו"ל. הכול חדש, כולל השכר.'; } },
      { t: 'להישאר בארץ', text: 'הבית חשוב יותר.' },
    ] },
  { id: 'return_home', tone: 'life', title: 'לחזור הביתה?', w: 3, cool: 3,
    if: { sector: ['abroad'], jobYears: 3 },
    text: 'כמה שנים בחו"ל. הילדים של החברים גדלים, ההורים מזדקנים.',
    choices: [
      { t: 'לחזור לישראל', do: (S, api) => api.offers(S, 3, { domains: [S.job.d], minLvl: Math.max(0, S.job.lvl), notSector: 'abroad' }, { intro: 'עם הניסיון מחו"ל, אלה ההצעות בארץ:', declineText: 'בינתיים נשארת.' }) },
      { t: 'עוד כמה שנים', text: 'עדיין לא.' },
    ] },
  { id: 'public_wage', tone: 'career', title: 'הסכם שכר', w: 1.5, cool: 5,
    if: { sector: ['pub'] },
    text: 'הוועד חתם על הסכם שכר חדש אחרי שבועות של עיצומים.',
    choices: [{ t: 'סוף סוף', eff: { salaryPct: 6, happiness: 2 }, text: 'תוספת של 6% לתלוש.' }] },
  { id: 'residency', tone: 'career', title: 'תורנויות', w: 4, cool: 2,
    if: { domain: ['medicine'], lvl: [0, 1], role: ['pro'] },
    text: 'שבע תורנויות של 26 שעות בחודש. אין לילות ואין סופי שבוע.',
    choices: [
      { t: 'לשרוד את ההתמחות', eff: { stress: 12, health: -4, skillJob: 6 }, text: 'עוד שנה של התמחות מאחוריך. עוד צעד {לרופא מומחה|לרופאה מומחית}.' },
      { t: 'לעבור להתמחות פחות תובענית', do: (S) => { S.job.spec = pick(['רפואת משפחה', 'רפואת עור', 'רפואה תעסוקתית', 'רדיולוגיה']); S.stress = clamp(S.stress - 8); return 'עברת ל%spec%. השעות שפויות יותר.'; } },
    ] },
  { id: 'bar_exam', tone: 'study', title: 'בחינות לשכת עורכי הדין', w: 20,
    if: { tags: ['bar_pending'], domain: ['law'] },
    text: 'בחינת הלשכה. ערב הבחינה, כל הסטאז\'רים מתוחים.',
    choices: [{ t: 'להיבחן', chance: S => clamp(S.apt / 85, 0.3, 0.9),
      win: { text: 'עברת. {אתה עורך דין|את עורכת דין}.', eff: { untag: 'bar_pending', tag: 'bar', salaryPct: 25, happiness: 8 } },
      lose: { text: 'לא עברת הפעם. מועד ב\' בעוד כמה חודשים.', eff: { happiness: -8, stress: 6 } } }] },
  { id: 'cpa_exam', tone: 'study', title: 'בחינות מועצת רואי החשבון', w: 20,
    if: { tags: ['cpa_pending'], domain: ['accounting'] },
    text: 'הבחינה הסופית לרישיון רואה חשבון.',
    choices: [{ t: 'להיבחן', chance: S => clamp(S.apt / 90, 0.25, 0.88),
      win: { text: 'עברת. רישיון רואה חשבון.', eff: { untag: 'cpa_pending', tag: 'cpa', salaryPct: 22, happiness: 6 } },
      lose: { text: 'נכשלת בבחינה. ניסיון נוסף בשנה הבאה.', eff: { happiness: -6 } } }] },
  { id: 'teach_side', tone: 'career', title: 'להרצות?', w: 1, once: true,
    if: { employed: true, skillJob: 60, notSector: ['army'] },
    text: 'מכללה מציעה לך להעביר קורס בתחום, ערב אחד בשבוע.',
    choices: [
      { t: 'לקבל', eff: { reputation: 6, stress: 4, network: 5 }, do: S => { S.sideIncome += 2500; return 'הסטודנטים שואלים שאלות שגורמות לך לחשוב מחדש.'; } },
      { t: 'אין זמן', text: 'אולי בעתיד.' },
    ] },
  { id: 'board_seat', tone: 'career', title: 'הצעה לדירקטוריון', w: 1.2, once: true,
    if: { employed: true, lvl: [4, 5], age: [42, 66] },
    text: 'חברה ציבורית מציעה לך מקום בדירקטוריון.',
    choices: [
      { t: 'לקבל', do: S => { S.sideIncome += 9000; S.reputation = clamp(S.reputation + 6); return 'ישיבה פעם בחודש, ושורה מרשימה בקורות החיים.'; } },
      { t: 'לסרב', text: 'מספיק תפקידים.' },
    ] },
  { id: 'mentor', tone: 'career', title: 'חונכות', w: 1, once: true,
    if: { employed: true, lvl: [3, 5], age: [40, 66] },
    text: 'עובדים צעירים מבקשים ממך ללוות אותם.',
    choices: [
      { t: 'להקדיש לזה זמן', eff: { happiness: 6, reputation: 4, network: 5 }, text: 'לראות מישהו אחר גדל — סיפוק שקשה להסביר.' },
      { t: 'אין לי זמן לזה', text: 'הלו"ז מלא.' },
    ] },
  { id: 'side_project', tone: 'career', title: 'פרויקט צד', w: 1.3, cool: 8,
    if: { employed: true, age: [23, 55] },
    text: 'יש לך רעיון שלא עוזב אותך. אפשר לעבוד עליו בערבים.',
    choices: [
      { t: 'לבנות אותו בערבים', hint: 'סיכוי קטן שזה יהפוך למשהו',
        chance: S => clamp(0.12 + S.network / 300 + skill(S, S.job.d) / 400, 0, 0.4),
        win: { text: 'הפרויקט תפס. אנשים משלמים עליו.', eff: { stress: 6 }, do: (S, api) => { S.queue.push('side_takeoff'); } },
        lose: { text: 'אחרי חצי שנה זה נשאר רעיון. לפחות למדת משהו.', eff: { stress: 4, skillJob: 2 } } },
      { t: 'להשאיר את הערבים לבית', eff: { happiness: 2 }, text: 'יש דברים חשובים יותר.' },
    ] },
  { id: 'side_takeoff', forced: true, tone: 'career', title: 'הפרויקט ממריא',
    if: { employed: true },
    text: 'פרויקט הצד מכניס כמעט כמו המשכורת.',
    choices: [
      { t: 'לעזוב ולהתמסר אליו', do: (S, api) => { const d = S.job.d; api.leaveJob(S, null); api.setJob(S, ownJob(S, DOMAINS[d].roles.includes('own') ? d : 'business', 'own', 2)); return 'קפיצה למים. העסק שלך.'; } },
      { t: 'להמשיך את שניהם', do: S => { S.sideIncome += 5000; S.stress = clamp(S.stress + 10); return 'שתי עבודות. הכנסה כפולה, שינה חצי.'; } },
      { t: 'למכור את הפרויקט', eff: { money: 120000 }, text: 'מישהו קנה את הפרויקט ב-₪120,000.' },
    ] },
  { id: 'networking', tone: 'career', title: 'כנס מקצועי', w: 1.2, cool: 3,
    if: { employed: true },
    text: 'הכנס השנתי של התחום. כולם שם.',
    choices: [
      { t: 'לעבור בין אנשים ולהכיר', eff: { network: 7, stress: 2 }, text: 'כמה כרטיסי ביקור שיכולים להיות שווים משהו בעתיד.' },
      { t: 'להעביר הרצאה', hint: S => pct(clamp(0.3 + skill(S, S.job.d) / 120, 0, 0.9)), chance: S => clamp(0.3 + skill(S, S.job.d) / 120, 0, 0.9),
        win: { text: 'ההרצאה התקבלה מצוין. השם שלך מתחיל להסתובב.', eff: { reputation: 8, network: 8 } },
        lose: { text: 'ההרצאה עברה בלי הד. היה מביך קצת.', eff: { reputation: -2 } } },
      { t: 'לדלג', text: 'יש עבודה.' },
    ] },
  { id: 'burnout', tone: 'crisis', title: 'שחיקה', w: 6, cool: 4,
    if: { employed: true, stress: 72 },
    text: 'קשה להירדם וקשה לקום. הגוף מאותת.',
    choices: [
      { t: 'חופשה ללא תשלום לכמה חודשים', eff: { stress: -30, happiness: 6 }, do: S => { S.job.paused = true; return 'שלושה חודשים בבית. חוזרים לאט.'; } },
      { t: 'לרדת בתפקיד', if: S => S.job.lvl > 0, do: S => { S.job.lvl--; S.job.salary = Math.round(S.job.salary * 0.85); S.stress = clamp(S.stress - 20); return 'פחות אחריות, פחות כסף, יותר אוויר.'; } },
      { t: 'להמשיך לדחוף', eff: { health: -14, stress: 5 }, text: 'הלחץ ממשיך. משהו יצטרך להישבר.' },
      { t: 'להתפטר', do: (S, api) => { api.leaveJob(S, 'התפטרת בגלל שחיקה.'); S.stress = clamp(S.stress - 25); return 'הדבר הנכון לעשות, גם אם מפחיד.'; } },
    ] },
  { id: 'miluim', tone: 'crisis', title: 'צו מילואים', w: 2.5, cool: 3,
    if: { age: [22, 45], anyTag: ['army_combat', 'officer', 'army_pilot', 'army_medic'], notTags: ['army_pensioner'], test: S => !S.job || S.job.sector !== 'army' },
    text: 'צו 8 לסבב ארוך. היחידה שלך צריכה אותך.',
    choices: [
      { t: 'להתייצב', do: S => {
          S.network = clamp(S.network + 4); S.reputation = clamp(S.reputation + 3); S.stress = clamp(S.stress + 10);
          if (S.job && ['ind', 'own'].includes(S.job.role)) { S.money -= 20000; return 'התייצבת. שלושה חודשים בחוץ, והעסק שלך ספג מכה. הפיצוי מהמדינה לא סגר את הפער.'; }
          if (S.study) return 'התייצבת. הסמסטר נדחה, ההבנה של המרצים משתנה.';
          return 'התייצבת. הצוות בעבודה מחכה, וחברי היחידה הם משפחה.'; } },
      { t: 'לבקש דחייה', hint: 'בהתאם לנסיבות', eff: { reputation: -2 }, text: 'ביקשת דחייה וקיבלת אותה. יש תחושה לא נוחה.' },
    ] },

  // ===== חיים =====
  { id: 'move_out', tone: 'life', title: 'לעזוב את הבית', w: 3, once: true,
    if: { home: ['parents'], age: [21, 32] },
    text: 'גרים אצל ההורים. נוח וזול, אבל לא לנצח.',
    choices: [
      { t: 'דירת שותפים', eff: { home: 'shared', happiness: 6, network: 3 }, text: 'שלושה חדרים, ארבעה שותפים ומקרר אחד.' },
      { t: 'דירה לבד', off: S => S.money < 15000, hint: S => S.money < 15000 ? 'צריך ₪15,000 לפיקדון ולצ\'קים' : 'שכר דירה מלא', eff: { home: 'rent', happiness: 8, money: -10000 }, text: 'הדירה הראשונה שלך. קטנה, אבל שלך.' },
      { t: 'להישאר עוד קצת', eff: { money: 0 }, text: 'עוד שנה בבית. חוסכים.' },
    ] },
  { id: 'relationship', tone: 'life', title: 'מישהו מיוחד', w: S => (S.age < 34 ? 3 : 1.4), cool: 3,
    if: { partner: false, age: [21, 55] },
    text: 'התחלת קשר שמרגיש שונה מהקודמים.',
    choices: [
      { t: 'להשקיע בזה', chance: 0.65,
        win: { text: 'זה רציני. אתם ביחד.', eff: { happiness: 10 }, do: S => { S.partner = true; S.partnerIncome = ri(7000, 14000); if (S.home !== 'own') S.home = 'rent'; } },
        lose: { text: 'אחרי כמה חודשים זה נגמר. כואב.', eff: { happiness: -6 } } },
      { t: 'עכשיו הקריירה בראש', eff: { skill: {} }, text: 'לא הזמן. נשארת {ממוקד|ממוקדת}.' },
    ] },
  { id: 'wedding', tone: 'life', title: 'חתונה?', w: 3, once: true,
    if: { partner: true, married: false, age: [23, 50] },
    text: 'אחרי כמה שנים ביחד, השאלה עולה.',
    choices: [
      { t: 'חתונה גדולה', do: S => { S.married = true; S.money -= 25000; S.happiness = clamp(S.happiness + 10); S.network = clamp(S.network + 3); return '400 מוזמנים, די.ג\'יי ושולחן בר. המתנות כיסו את רוב ההוצאות.'; } },
      { t: 'חתונה קטנה ואינטימית', do: S => { S.married = true; S.money -= 12000; S.happiness = clamp(S.happiness + 9); return 'רק המשפחה והחברים הקרובים.'; } },
      { t: 'ככה טוב לנו', text: 'לא צריך טקס.' },
    ] },
  { id: 'kids', tone: 'life', title: 'ילד?', w: S => (S.kids === 0 ? 4 : 2), cool: 2,
    if: { partner: true, age: [24, 44], kids: [0, 3] },
    text: S => S.kids === 0 ? 'מדברים על ילדים.' : `${S.kids === 1 ? 'יש ילד אחד' : `יש ${S.kids} ילדים`}. עוד אחד?`,
    choices: [
      { t: 'כן', do: S => {
          S.kids++; S.happiness = clamp(S.happiness + 8); S.stress = clamp(S.stress + 8);
          if (S.job && S.gender === 'f') { S.job.paused = true; return 'נולד תינוק. חופשת לידה, לילות בלי שינה ואהבה שקשה לתאר.'; }
          return 'נולד תינוק. לילות בלי שינה ואהבה שקשה לתאר.'; } },
      { t: 'עוד לא', text: 'בהמשך.' },
      { t: 'לא, זה מספיק לנו', if: S => S.kids > 0, eff: { tag: 'done_kids' }, text: 'המשפחה שלמה.' },
    ] },
  { id: 'buy_home', tone: 'life', title: 'לקנות דירה?', w: 3, cool: 4,
    if: { home: ['rent', 'shared', 'parents'], age: [25, 60], test: S => S.money >= REGIONS[S.region].price * 0.25 * (S.family === 'rich' ? 0.6 : 1) },
    text: S => `דירה ב${REGIONS[S.region].n} עולה כ-${shekel(REGIONS[S.region].price)}. צריך 25% הון עצמי ומשכנתא לשלושים שנה.`,
    choices: S => {
      const price = REGIONS[S.region].price, help = S.family === 'rich' ? price * 0.1 : 0, down = price * 0.25 - help;
      const pay = Math.round(price * 0.75 * 0.0052);
      return [
        { t: 'לקנות', hint: `הון עצמי ${shekel(down)}${help ? ' + עזרה מההורים' : ''} · החזר חודשי ${shekel(pay)}`,
          do: S => { S.money -= down; S.property = price; S.mortgage = price * 0.75; S.mortgagePay = pay; S.home = 'own'; S.happiness = clamp(S.happiness + 8); S.stress = clamp(S.stress + 5); return 'חתמתם. המפתחות אצלכם, והמשכנתא לשלושים שנה.'; } },
        { t: 'לקנות דירה להשקעה בפריפריה', off: S => S.money < 300000, hint: S => S.money < 300000 ? 'צריך ₪300,000 הון עצמי' : 'דירה של ₪1,100,000 · ההחזר מכוסה משכר הדירה',
          do: S => { S.money -= 300000; S.property += 1100000; S.mortgage += 800000; return 'דירה מושכרת בעיר אחרת. השכירות מכסה את המשכנתא.'; } },
        { t: 'להמשיך לשכור', text: 'השוק לא בורח. ואולי כן.' },
      ];
    } },
  { id: 'move_region', tone: 'life', title: 'לעבור דירה, לעבור אזור', w: 0.8, cool: 10,
    if: { age: [24, 60], home: ['rent', 'shared', 'parents'] },
    text: S => `החיים ב${REGIONS[S.region].n} — ${S.region === 'center' ? 'יקרים מדי' : 'רחוקים מהעבודות הטובות'}.`,
    choices: S => Object.entries(REGIONS).filter(([k]) => k !== S.region).map(([k, R]) => ({
      t: `לעבור ל${R.n}`, do: S2 => { S2.region = k; S2.happiness = clamp(S2.happiness + 2); S2.network = clamp(S2.network - 4); return `עברת ל${R.n}.`; } }))
      .concat([{ t: 'להישאר', text: 'נשארים.' }]) },
  { id: 'parents_help', tone: 'life', title: 'ההורים צריכים עזרה', w: 2, cool: 8,
    if: { age: [25, 60], test: S => S.family === 'poor' && S.money > 20000 },
    text: 'ההורים מתקשים לסגור את החודש ומתביישים לבקש.',
    choices: [
      { t: 'לעזור', eff: { money: -18000, happiness: 3 }, text: 'זה המעט שאפשר לעשות.' },
      { t: 'לעזור קצת', eff: { money: -6000 }, text: 'עזרה צנועה. יותר אי אפשר עכשיו.' },
    ] },
  { id: 'parent_ill', tone: 'life', title: 'אבא בבית חולים', w: 1.5, once: true,
    if: { age: [38, 62] },
    text: 'טלפון בשתיים בלילה. אבא אושפז. החודשים הקרובים יהיו קשים.',
    choices: [
      { t: 'להיות שם, גם על חשבון העבודה', eff: { happiness: -4, stress: 8, like: -2 }, do: S => { if (S.job) S.job.paused = true; return 'החודשים האלה בבית החולים — {לא תשכח|לא תשכחי} אותם, ולא {תתחרט|תתחרטי}.'; } },
      { t: 'לשכור מטפלת ולהמשיך לעבוד', eff: { money: -40000, stress: 6 }, text: 'הוא בידיים טובות. את הלב קשה לחלק.' },
    ] },
  { id: 'inheritance', tone: 'life', title: 'ירושה', w: 1, once: true,
    if: { age: [45, 66], test: S => S.family !== 'poor' },
    text: 'אחרי פטירת ההורים, הדירה שלהם נמכרה וחולקה בין האחים.',
    choices: [{ t: 'לקבל', do: S => { const v = S.family === 'rich' ? 900000 : 350000; S.money += v; S.happiness = clamp(S.happiness - 6); return `${shekel(v)}. כסף שהיית {מוותר|מוותרת} עליו בשמחה.`; } }] },
  { id: 'health_check', tone: 'life', title: 'בדיקה תקופתית', w: S => (S.age > 45 ? 2.5 : 0.5), cool: 5,
    if: { age: [35, 66] },
    text: 'הרופאה מסתכלת על התוצאות ומרימה גבה. לחץ דם, כולסטרול.',
    choices: [
      { t: 'לשנות הרגלים: ספורט ותזונה', eff: { health: 10, stress: -6, money: -4000 }, text: 'שלוש פעמים בשבוע הליכה. הגוף מודה.' },
      { t: 'אין זמן לזה', eff: { health: -5 }, text: 'בפעם הבאה.' },
    ] },
  { id: 'health_crisis', forced: true, tone: 'crisis', title: 'משבר בריאותי',
    text: 'אשפוז. הרופאים אומרים בבירור: ככה אי אפשר להמשיך.',
    choices: [
      { t: 'להאט באמת', do: (S, api) => { S.health = 55; S.stress = 20; if (S.job && S.job.lvl > 0) { S.job.lvl--; S.job.salary = Math.round(S.job.salary * 0.8); } return 'סדרי עדיפויות חדשים. הבריאות קודם.'; } },
      { t: 'פרישה מוקדמת', if: S => S.age >= 50, do: (S, api) => { S.health = 60; api.leaveJob(S, 'פרישה מוקדמת מסיבות בריאות.'); S.ended = true; S.endWhy = 'health'; S.screen = { kind: 'end' }; return ''; } },
    ] },
  { id: 'debt', forced: true, tone: 'crisis', title: 'מינוס עמוק',
    text: S => `החשבון ב-${shekel(S.money)}. הבנק מתקשר כל שבוע.`,
    choices: [
      { t: 'איחוד הלוואות ותוכנית חיסכון', eff: { stress: 10, happiness: -6 }, do: S => { S.money = Math.round(S.money * 0.85); return 'תוכנית קשוחה ל-3 שנים.'; } },
      { t: 'לחזור לגור אצל ההורים', if: S => S.home !== 'own', eff: { home: 'parents', happiness: -8 }, text: 'צעד אחורה כדי להתייצב.' },
      { t: 'הסדר חובות בבית המשפט', if: S => S.money < -250000, hint: 'מוחק חלק מהחוב · פוגע במוניטין ובאשראי לשנים',
        do: S => { S.money = -60000; S.reputation = clamp(S.reputation - 12); S.happiness = clamp(S.happiness - 12); S.tags.push('insolvency'); return 'הליך חדלות פירעון. חלק מהחוב נמחק, ומתחילים מחדש עם הרבה פחות.'; } },
      { t: 'למכור את הדירה', if: S => S.home === 'own', do: S => { S.money += S.property - S.mortgage; S.property = 0; S.mortgage = 0; S.mortgagePay = 0; S.home = 'rent'; return 'הדירה נמכרה. החובות נסגרו.'; } },
    ] },
  { id: 'recession', tone: 'crisis', title: 'מיתון', w: 0.7, cool: 12,
    if: { age: [23, 66] },
    text: 'הבורסה צונחת, חברות מקפיאות גיוסים, והחדשות מדברות על "החורף".',
    choices: [
      { t: 'לשמור על הראש ולא למכור', do: S => { if (S.money > 0) S.money *= 0.88; S.queue.push('recovery'); return 'התיק ירד ב-12%. מחכים.'; } },
      { t: 'למכור הכול ולשבת על מזומן', do: S => { if (S.money > 0) S.money *= 0.93; return 'הפסדת פחות. גם {תרוויח|תרוויחי} פחות כשזה יעלה.'; } },
    ] },
  { id: 'recovery', forced: true, tone: 'life', title: 'השוק התאושש',
    text: 'שנתיים אחרי, השווקים חזרו לשיא.',
    choices: [{ t: 'יופי', do: S => { if (S.money > 0) S.money *= 1.15; return 'מי {שהחזיק|שהחזיקה} — {הרוויח|הרוויחה}.'; } }] },
  { id: 'midlife', tone: 'life', title: 'אמצע הדרך', w: 3, once: true,
    if: { age: [42, 52] },
    text: S => `${S.age}. חצי מהדרך מאחוריך. המקצוע: ${S.job ? '%title%' : 'עוד לא ברור'}. זה מה שרצית?`,
    choices: [
      { t: 'שינוי גדול: מקצוע חדש', do: (S, api) => api.study(S, null, { intro: 'אף פעם לא מאוחר מדי. מה ללמוד?' }) },
      { t: 'להעמיק במה {שאני יודע|שאני יודעת} לעשות', if: S => !!S.job, eff: { skillJob: 6, reputation: 4 }, text: 'המומחיות היא היתרון שלך.' },
      { t: 'להאט ולהשקיע במשפחה', eff: { stress: -12, happiness: 6, like: -2 }, text: 'פחות שעות, יותר ארוחות ערב.' },
    ] },
  { id: 'early_retire', tone: 'life', title: 'פרישה מוקדמת?', w: 3, cool: 3,
    if: { age: [55, 66], test: S => netWorth(S) > 3500000 },
    text: S => `השווי הנקי שלך ${shekel(netWorth(S))}. אפשר להפסיק לעבוד.`,
    choices: [
      { t: 'לפרוש', do: (S, api) => { api.leaveJob(S, 'פרשת מוקדם.'); S.ended = true; S.endWhy = 'early'; S.screen = { kind: 'end' }; return ''; } },
      { t: 'עוד לא', text: 'העבודה עדיין נותנת משמעות.' },
    ] },
  { id: 'local_politics', tone: 'career', title: 'רשימה מקומית', w: 0.8, once: true,
    if: { age: [32, 62], test: S => S.reputation >= 55 },
    text: 'מציעים לך מקום ריאלי ברשימה לבחירות המקומיות.',
    choices: [
      { t: 'להתמודד', chance: S => clamp(S.network / 120, 0.15, 0.7),
        win: { text: 'נבחרת למועצת העיר.', eff: { reputation: 8, stress: 8, network: 10 }, do: S => { S.sideIncome += 3000; } },
        lose: { text: 'הרשימה לא עברה את אחוז החסימה.', eff: { happiness: -4, network: 4 } } },
      { t: 'לא בשבילי', text: 'פוליטיקה זה לא בשבילך.' },
    ] },
  { id: 'quiet_year', tone: 'life', title: 'שנה שקטה',
    text: 'שנה בלי דרמות. איפה לשים את האנרגיה?',
    choices: [
      { t: 'בעבודה', if: S => !!S.job, eff: { skillJob: 4, reputation: 2, stress: 3 }, text: 'עוד שנה של התקדמות שקטה.' },
      { t: 'בבריאות', eff: { health: 6, stress: -5 }, text: 'ריצה בבוקר, אוכל טוב, שינה מסודרת.' },
      { t: 'בחברים ובמשפחה', eff: { happiness: 5, network: 3 }, text: 'ארוחות שישי, טיולים, ימי הולדת.' },
      { t: 'בלימודים', if: S => !!S.study, eff: { apt: 3, stress: 2 }, text: 'ממוצע הציונים עולה.' },
    ] },
];

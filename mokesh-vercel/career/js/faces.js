// בנק הפנים: 100 אנשים (50 נשים, 50 גברים), כל אחד מצויר ב-8 גילים (img/people/<שכבה>/<מגדר>_<מספר>.webp).
// כל דמות במשחק מקבלת מספר פנים קבוע, והתמונה מתחלפת לפי הגיל שלה. כך אמא מזדקנת, וילד גדל מתינוק לנער.
// השחקן עצמו מגיע מ-img/hero לפי גיל.

const BANDS = [[2, 'a01'], [6, 'a04'], [11, 'a08'], [18, 'a14'], [30, 'a18'], [50, 'a45'], [72, 'a65'], [999, 'a80']];
const band = age => BANDS.find(([max]) => age < max)[1];
// פנים שמופיעות רק אצל מבוגרים (לפי README של בנק הפנים)
const ADULT_ONLY = { f: [7, 8, 23, 28, 30, 38, 50], m: [28, 50] };
const pad = n => String(n).padStart(3, '0');
// פנים שלא מתאימות למשפחה של הגיבור (בהיר, חילוני): עור כהה, כיסוי ראש דתי, שיער בצבע לא טבעי
const NOT_FAMILY = { f: [3, 7, 8, 11, 14, 18, 23, 28, 30, 32, 38, 43, 46, 50], m: [4, 8, 20, 21, 28, 31, 48, 50] };
const FAMILY = new Set(['mom', 'dad', 'sib', 'grandma', 'grandpa', 'uncle', 'aunt', 'cousin']);
const HERO = [18, 22, 26, 30, 35, 40, 48, 56, 66, 78];
// תמונות ישנות שמוחלפות בפנים מהבנק
const LEGACY = new Set(['mom', 'dad', 'sib_m', 'sib_f', 'friend_m', 'friend_f', 'co_m', 'co_f', 'boss_m', 'boss_f', 'kid_m', 'kid_f', 'p_m1', 'p_m2', 'p_m3', 'p_m4', 'p_f1', 'p_f2', 'p_f3', 'p_f4']);

export const faceImg = (g, face, age) => `people/${band(Math.max(0, age))}/${g}_${pad(face)}`;
export const heroImg = (g, age) => `hero/${g}_${[...HERO].reverse().find(a => age >= a) || 18}`;

function usedFaces(S) {
  const u = new Set();
  // מטינגל רק פרופילים שעוד לא ראית וההתאמות, אחרת החפיסה הארוכה תופסת את כל הפנים
  const D = S.mdeck, deck = D && D.list ? [...D.list.slice(D.i || 0), ...(D.matches || [])] : [];
  for (const p of [...Object.values(S.people || {}), ...(S.children || []), ...deck]) if (p && p.face) u.add(p.g + p.face);
  return u;
}
// מספר פנים פנוי למגדר. מי שעוד לא בן 18 לא מקבל פנים שמופיעות רק אצל מבוגרים.
export function pickFace(S, g, age, fam = false, avoid = null) {
  const u = usedFaces(S); if (avoid) for (const x of avoid) u.add(x);
  const ok = n => !u.has(g + n) && (age >= 18 || !ADULT_ONLY[g].includes(n)) && (!fam || !NOT_FAMILY[g].includes(n));
  const free = Array.from({ length: 50 }, (_, i) => i + 1).filter(ok);
  const pool = free.length ? free : Array.from({ length: 50 }, (_, i) => i + 1);
  return pool[Math.floor(Math.random() * pool.length)];
}

const needsFace = p => p && p.g && (p.g === 'm' || p.g === 'f') && (!p.img || LEGACY.has(p.img) || p.face);
// מעדכן את התמונות של כולם לפי הגיל הנוכחי. נקרא בכל רינדור, זול ובטוח לשמירות ישנות.
export function refreshFaces(S) {
  if (!S) return;
  if (S.gender) S.img = heroImg(S.gender, S.age);
  for (const [k, p] of Object.entries(S.people || {})) {
    if (!needsFace(p) || k === 'pet') continue;
    if (p.age == null) p.age = S.age;
    // משפחה שנוצרה עם פנים שלא מתאימות לגיבור מקבלת פנים חדשות
    if (FAMILY.has(k) && p.face && NOT_FAMILY[p.g].includes(p.face)) p.face = 0;
    if (!p.face) p.face = pickFace(S, p.g, p.age, FAMILY.has(k));
    p.img = faceImg(p.g, p.face, p.age);
  }
  const par = S.people && S.people.partner, mixed = par && par.face && NOT_FAMILY[par.g].includes(par.face);
  for (const c of S.children || []) {
    if (!needsFace(c)) continue;
    const age = S.age - c.born;
    if (!c.face) c.face = pickFace(S, c.g, 0, !mixed);
    c.img = faceImg(c.g, c.face, age);
  }
  for (const m of (S.mdeck && S.mdeck.list) || []) {
    if (!needsFace(m)) continue;
    if (!m.face) m.face = pickFace(S, m.g, m.age);
    m.img = faceImg(m.g, m.face, m.age);
  }
}

// חלומות, הישגים, כישלונות וציון חיים.
import { netWorth, who } from './engine.js';

const nw = S => netWorth(S);
const g2 = (S, a, b) => (S.gender === 'f' ? b : a);

// החלום נבחר בתחילת המשחק. p = התקדמות 0..1, done = הוגשם (נבדק בסוף החיים)
export const DREAMS = {
  rich:   { e: '💰', t: 'להיות עשיר', tf: 'להיות עשירה', goal: 'שווי נקי של ₪10M', p: S => nw(S) / 10e6, done: S => nw(S) >= 10e6 },
  top:    { e: '🏆', t: 'להגיע לפסגה', goal: 'הדרגה הגבוהה ביותר במקצוע', p: S => (S.maxLvl || 0) / 5, done: S => (S.maxLvl || 0) >= 5 },
  family: { e: '👨‍👩‍👧‍👦', t: 'משפחה גדולה', goal: 'זוגיות ו-3 ילדים קרובים', p: S => (S.partner ? 0.34 : 0) + Math.min(S.kids, 3) / 3 * 0.66,
            done: S => S.partner && S.kids >= 3 && S.children.every(k => k.close >= 50) },
  fame:   { e: '⭐', t: 'להתפרסם', goal: 'מוניטין 90', p: S => S.reputation / 90, done: S => S.reputation >= 90 },
  peace:  { e: '🕊️', t: 'שקט ואושר', goal: 'אושר 75 בסוף הדרך', p: S => S.happiness / 75, done: S => S.happiness >= 75 },
  free:   { e: '🏖️', t: 'חופש כלכלי', goal: 'לפרוש לפני גיל 56', p: S => nw(S) / 4e6, done: S => S.endWhy === 'early' && S.age <= 56 },
};
export const dreamTitle = (S, k) => (S.gender === 'f' && DREAMS[k].tf) || DREAMS[k].t;

// הישגים (good) וצלקות (bad). נבדקים בכל שנה ואחרי כל החלטה.
export const ACH = [
  { id: 'home', e: '🏡', t: 'דירה משלך', test: S => S.home === 'own' },
  { id: 'million', e: '💰', t: S => g2(S, 'מיליונר', 'מיליונרית'), test: S => nw(S) >= 1e6 },
  { id: 'ten', e: '💎', t: '₪10 מיליון', test: S => nw(S) >= 10e6 },
  { id: 'top', e: '🏆', t: 'פסגת המקצוע', test: S => S.job && S.job.lvl >= 5 },
  { id: 'ceo', e: '👔', t: S => g2(S, 'מנכ"ל', 'מנכ"לית'), test: S => S.job && S.job.role === 'mgr' && S.job.lvl >= 5 },
  { id: 'founder', e: '🦄', t: 'חברה משלך', test: S => S.job && S.job.role === 'own' && S.job.lvl >= 4 },
  { id: 'exit', e: '🎉', t: 'אקזיט', test: S => S.tags.includes('exit') },
  { id: 'general', e: '🎖️', t: S => g2(S, 'אלוף', 'אלופה'), test: S => S.job && S.job.sector === 'army' && S.job.lvl >= 5 },
  { id: 'prof', e: '🎓', t: S => g2(S, 'פרופסור', 'פרופסורית'), test: S => S.job && S.job.role === 'acad' && S.job.lvl >= 4 },
  { id: 'judge', e: '⚖️', t: S => g2(S, 'שופט', 'שופטת'), test: S => S.tags.includes('judge') },
  { id: 'mk', e: '🏛️', t: S => g2(S, 'חבר כנסת', 'חברת כנסת'), test: S => S.tags.includes('mk') },
  { id: 'minister', e: '🇮🇱', t: S => g2(S, 'שר', 'שרה'), test: S => S.tags.includes('minister') },
  { id: 'star', e: '⭐', t: S => g2(S, 'מפורסם', 'מפורסמת'), test: S => S.reputation >= 88 },
  { id: 'married', e: '💍', t: 'חתונה', test: S => S.married },
  { id: 'parent', e: '👶', t: S => g2(S, 'אבא', 'אמא'), test: S => S.kids >= 1 },
  { id: 'bigfam', e: '👨‍👩‍👧‍👦', t: 'משפחה גדולה', test: S => S.kids >= 3 },
  { id: 'grand', e: '👵', t: S => g2(S, 'סבא', 'סבתא'), test: S => S.tags.includes('grandkid') },
  { id: 'bestie', e: '🤜', t: 'חבר לכל החיים', test: S => S.age >= 45 && who(S, 'friend') && who(S, 'friend').close >= 85 },
  { id: 'world', e: '🌍', t: 'חיים בחו"ל', test: S => S.tags.includes('abroad') },
  { id: 'fit', e: '💪', t: 'בריאות של ברזל', test: S => S.age >= 64 && S.health >= 94 },
  // צלקות
  { id: 'bankrupt', bad: true, e: '💸', t: 'פשיטת רגל', test: S => S.tags.includes('bankrupt') },
  { id: 'fired', bad: true, e: '✂️', t: S => g2(S, 'פוטרת', 'פוטרת'), test: S => S.tags.includes('fired') },
  { id: 'burnout', bad: true, e: '🪫', t: 'קריסה משחיקה', test: S => S.tags.includes('collapse') },
  { id: 'divorce', bad: true, e: '💔', t: 'גירושים', test: S => S.tags.includes('divorced') },
  { id: 'scandal', bad: true, e: '📰', t: 'שערורייה', test: S => S.tags.includes('scandal') },
  { id: 'heart', bad: true, e: '🚑', t: 'אשפוז חירום', test: S => S.tags.includes('health_hit') },
];

export const achTitle = (S, a) => (typeof a.t === 'function' ? a.t(S) : a.t);

export function checkAch(S) {
  S.ach ||= []; S.newAch ||= [];
  for (const a of ACH) {
    if (S.ach.includes(a.id)) continue;
    if (a.test(S)) { S.ach.push(a.id); S.newAch.push(a.id); }
  }
}

// ציון חיים 0-100
export function lifeScore(S) {
  const D = S.dream && DREAMS[S.dream];
  const dreamDone = D ? D.done(S) : false;
  const dream = D ? (dreamDone ? 30 : Math.min(1, Math.max(0, D.p(S))) * 15) : 10;
  const happy = S.happiness / 100 * 20;
  const ppl = [...Object.entries(S.people).filter(([r, p]) => p && p.alive !== false && ['mom', 'dad', 'sib', 'friend', 'partner'].includes(r)).map(([, p]) => p.close), ...S.children.map(k => k.close)]
    .sort((a, b) => b - a).slice(0, 5);
  const people = ppl.length ? ppl.reduce((a, b) => a + b, 0) / 5 / 100 * 20 : 0;
  const health = S.health / 100 * 10;
  const wealth = Math.max(0, Math.min(2, Math.log10(Math.max(nw(S), 1)) - 5)) / 2 * 10;
  const good = (S.ach || []).filter(id => !ACH.find(a => a.id === id)?.bad).length;
  const bad = (S.ach || []).filter(id => ACH.find(a => a.id === id)?.bad).length;
  const achv = Math.max(-10, Math.min(10, good * 1.5 - bad * 2.5));
  const score = Math.round(Math.max(0, Math.min(100, dream + happy + people + health + wealth + achv)));
  const grade = score >= 85 ? 'אגדה' : score >= 70 ? 'חיים מעולים' : score >= 55 ? 'חיים טובים' : score >= 40 ? g2(S, 'שרדת', 'שרדת') : 'חיים קשים';
  return { score, grade, dreamDone, parts: { dream, happy, people, health, wealth, achv } };
}

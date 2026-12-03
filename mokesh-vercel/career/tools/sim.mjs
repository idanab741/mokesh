// סימולטור: מריץ חיים שלמים במנוע של "מסלול" בלי ממשק, עם בחירות אקראיות,
// ומחפש קריסות, מקומות שנתקעים, וטקסט שבור (תבניות שלא הוחלפו, undefined, NaN).
// הרצה: node tools/sim.mjs <מספר חיים> [seed] > out.json
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

const N = +(process.argv[2] || 200);
let seed = +(process.argv[3] || Date.now() % 1e9);
// אקראיות שאפשר לשחזר: אותו seed נותן את אותם חיים
Math.random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const E = await import(pathToFileURL(resolve('js/engine.js')).href);
const SO = await import(pathToFileURL(resolve('js/social.js')).href);

const BAD = [/[{}]/, /\[\w+:[^\]]*\]/, /@[a-z]\w*/, /%\w+%/, /undefined/, /\bNaN\b/, /\bnull\b/, /\[object/, /[\u05d0-\u05ea]\/[\u05d0-\u05ea]/];
const R = { missingPic: {}, longSay: {}, trip: [], rest: [], gender: { f: { lives: 0, choices: 0, ages: [], paths: {} }, m: { lives: 0, choices: 0, ages: [], paths: {} } }, genderText: {}, lives: 0, ended: {}, crashes: {}, stuck: {}, badText: {}, events: {}, choicesMade: 0, ch1: {}, ages: [], paths: {}, careers: new Set(), money: [], bank: {} };
const bump = (o, k, ex) => { const x = (o[k] ||= { n: 0, ex: ex || '' }); x.n += 1; if (!x.ex && ex) x.ex = ex; };
// לשון: לדמות אישה פונים ב"את", לא ב"אתה" (בדיקה גסה, מסמנת לבדיקה ידנית)
let curG = 'm';
// תמונות בשורות ['pic', ...] חייבות להיות קיימות ב-img/
const picCheck = (where, t) => { if (typeof t === 'string' && !existsSync(resolve('img', t + '.webp'))) bump(R.missingPic, where, t); };
const gcheck = (where, t) => { if (curG === 'f' && typeof t === 'string' && /(^|[\s"׳(])אתה([\s,.?!"]|$)/.test(t)) bump(R.genderText, where, t.slice(0, 160)); };
const check = (where, t) => { gcheck(where, t); if (typeof t !== 'string') return; for (const re of BAD) if (re.test(t)) { bump(R.badText, where + ' :: ' + re.source, t.slice(0, 160)); return; } };

function pickIdx(n) { return Math.floor(Math.random() * n); }

function live(i) {
  const gender = Math.random() < 0.5 ? 'f' : 'm';
  // סגנון בנקאי (קבוע לפי מספר החיים, בלי לגעת באקראיות): כלום, חוסך, לווה, נותן
  const style = ['none', 'saver', 'borrower', 'giver'][i % 4];
  const S = E.createCharacter({ name: gender === 'f' ? 'נועה כהן' : 'איתי לוי', gender, region: ['center', 'sharon', 'jlm', 'haifa', 'north', 'south'][pickIdx(6)] });
  curG = gender;
  let bankAge = -1, steps = 0, sameSince = 0, lastSig = '', ch1n = 0, tripn = 0, restn = 0;
  while (!S.ended && steps < 6000) {
    steps++;
    // פעם בשנה (כשהגיל מתחלף): פעולות בנק לפי הסגנון
    if (S.age !== bankAge && !S.screen && S.track && style !== 'none') { bankAge = S.age; bankMoves(S, style); }
    const sc = S.screen;
    const sig = (sc ? sc.kind + ':' + (sc.id || '') : 'none') + '|' + S.age + '|' + (S.inbox || []).length;
    if (sig === lastSig) { if (++sameSince > 40) { bump(R.stuck, sig, `age ${S.age}`); break; } } else { sameSince = 0; lastSig = sig; }
    try {
      if (!sc) {
        // לפעמים: לפתוח את Match, להחליק, ולצאת לדייט (סצנה שלמה)
        if (S.age >= 18 && S.age <= 40 && Math.random() < 0.08 && SO.matchOpen(S)) {
          const D = SO.matchDeck(S); for (let k = 0; k < 4 && D.list[D.i]; k++) SO.swipe(S, Math.random() < 0.7);
          const mi = D.matches.findIndex(m => !m.done);
          if (mi >= 0 && D.dated < 2) { const r = SO.dateMatch(S, mi); if (r && r.scene != null) { R.dates = (R.dates || 0) + 1; E.openItem(S, r.scene); continue; } }
        }
        if ((S.inbox || []).length) { E.openItem(S, 0); continue; }
        E.endTurn(S); continue;
      }
      if (sc.kind === 'story') {
        const v = E.storyView(S);
        bump(R.events, sc.id);
        check('title:' + sc.id, v.title); check('text:' + sc.id, v.text);
        (v.lines || []).forEach(([w, t]) => (w === 'pic' ? picCheck('pic:' + sc.id, t) : check('line:' + sc.id, t)));
        v.choices.forEach(c => { check('choice:' + sc.id, c.t); if (c.hint) check('hint:' + sc.id, c.hint); if (c.say && /^(bt_|c1_rest)/.test(sc.id) && c.say.length > 32) bump(R.longSay, sc.id, c.say); });
        const ok = v.choices.map((c, k) => [c, k]).filter(([c]) => !c.off);
        if (!ok.length) { bump(R.stuck, 'no-choices:' + sc.id, `age ${S.age}`); break; }
        // הפרק הראשון: סצנות c1_, וגם הטיול הגדול (bt_) כשזה המסלול
        if (/^(c1_|bt_)/.test(sc.id)) ch1n++;
        if (/^bt_/.test(sc.id)) tripn++;
        if (/^c1_(rest|pick)/.test(sc.id)) restn++;
        E.choose(S, ok[pickIdx(ok.length)][1]);
        R.choicesMade++; R.gender[gender].choices++;
        if (S.screen && S.screen.kind === 'outcome') check('outcome:' + sc.id, S.screen.text);
        continue;
      }
      if (sc.kind === 'outcome' || sc.kind === 'recap') { E.choose(S, 0); continue; }
      if (sc.kind === 'plan') { E.setPlan(S, S.plan); S.screen = null; continue; }
      if (sc.kind === 'offers') { E.choose(S, pickIdx(sc.offers.length + 1)); R.choicesMade++; continue; }
      if (sc.kind === 'negotiate') { E.choose(S, pickIdx(2), pickIdx(30)); R.choicesMade++; continue; }
      if (sc.kind === 'study') { E.choose(S, pickIdx((sc.options || []).length + 1)); R.choicesMade++; continue; }
      if (sc.kind === 'mortgage') { E.choose(S, pickIdx(2), { down: 25 + pickIdx(30), years: 20 + pickIdx(11) }); R.choicesMade++; continue; }
      if (sc.kind === 'end') break;
      bump(R.stuck, 'unknown-screen:' + sc.kind, `age ${S.age}`); break;
    } catch (err) {
      bump(R.crashes, (sc ? sc.kind + ':' + (sc.id || '') : 'none') + ' :: ' + err.message, (err.stack || '').split('\n').slice(1, 3).join(' | '));
      break;
    }
  }
  R.lives++; R.gender[gender].lives++; R.gender[gender].ages.push(S.age); if (S.ch1) R.gender[gender].paths[S.ch1.path] = (R.gender[gender].paths[S.ch1.path] || 0) + 1;
  R.ended[S.ended ? (S.endReason || 'ended') : 'not-ended'] = (R.ended[S.ended ? (S.endReason || 'ended') : 'not-ended'] || 0) + 1;
  R.ages.push(S.age); R.money.push(Math.round(E.netWorth(S)));
  const B = (R.bank[style] ||= { nw: [], loans: 0, missed: 0 }); B.nw.push(Math.round(E.netWorth(S))); B.missed += (S.bankTx || []).filter(t => /לא שולם/.test(t.n)).length;
  (S.bankTx || []).forEach(t => { check('bankTx', t.n); check('bankTx', t.s); });
  if (tripn) R.trip.push(tripn);
  if (restn) R.rest.push(restn);
  if (S.ch1) { R.paths[S.ch1.path] = (R.paths[S.ch1.path] || 0) + 1; (R.ch1[S.ch1.path] ||= []).push(ch1n); }
  for (const j of [...(S.jobsHeld || []), ...(S.job ? [S.job] : [])]) R.careers.add(`${j.d}|${j.spec}|${j.sector}`);
}

// פעולות בנק בסוף כל שנה, לפי הסגנון: לבדוק שהלוואות וחיסכון לא שוברים את האיזון
function bankMoves(S, style) {
  if (style === 'saver' && S.money > 20000) E.saveIn(S, Math.round(S.money * 0.4));
  if (style === 'saver' && S.money < -5000 && S.savings > 0) E.saveOut(S, Math.min(S.savings, -S.money));
  if (style === 'borrower') {
    const room = E.loanRoom(S);
    if ((S.money < 0 || (S.age <= 30 && !E.loanLeft(S))) && room >= 5000) { E.takeLoan(S, S.money < 0 ? Math.min(room, -S.money + 5000) : room, S.money < 0 ? 3 : 5); R.bank.borrower.loans = (R.bank.borrower.loans || 0) + 1; }
    else if (S.money > 60000 && E.loanLeft(S)) E.repayLoan(S, Math.min(E.loanLeft(S), S.money - 40000));
  }
  if (style === 'giver' && S.money > 3000) E.transfer(S, 'mom', 1000) || E.transfer(S, 'friend', 500);
}
R.bank.borrower = { nw: [], loans: 0, missed: 0 };
for (let i = 0; i < N; i++) live(i);
const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
const top = (o, n = 40) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1].n - a[1].n).slice(0, n));
console.log(JSON.stringify({
  lives: R.lives, dates: R.dates || 0, choicesMade: R.choicesMade, perLife: Math.round(R.choicesMade / R.lives), ended: R.ended, avgEndAge: avg(R.ages),
  medianNetWorth: R.money.sort((a, b) => a - b)[Math.floor(R.money.length / 2)], distinctCareers: R.careers.size, distinctEvents: Object.keys(R.events).length,
  restPath: { rest: R.events.c1_rest ? R.events.c1_rest.n : 0, pick: R.events.c1_pick ? R.events.c1_pick.n : 0 }, paths: R.paths, ch1Decisions: Object.fromEntries(Object.entries(R.ch1).map(([k, a]) => [k, avg(a)])), restDecisions: { lives: R.rest.length, avg: avg(R.rest) }, tripDecisions: { lives: R.trip.length, avg: avg(R.trip), min: Math.min(...R.trip), max: Math.max(...R.trip) },
  byGender: Object.fromEntries(Object.entries(R.gender).map(([k, v]) => [k, { lives: v.lives, choicesPerLife: Math.round(v.choices / Math.max(1, v.lives)), avgEndAge: avg(v.ages), paths: v.paths }])), genderText: top(R.genderText, 60),
  bankStyles: Object.fromEntries(Object.entries(R.bank).map(([k, v]) => [k, { lives: v.nw.length, medianNetWorth: [...v.nw].sort((a, b) => a - b)[Math.floor(v.nw.length / 2)], loans: v.loans, missedPayments: v.missed }])),
  missingPic: top(R.missingPic), longSay: top(R.longSay), crashes: top(R.crashes), stuck: top(R.stuck), badText: top(R.badText, 80),
}, null, 1));

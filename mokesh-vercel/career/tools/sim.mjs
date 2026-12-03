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
const RP = await import(pathToFileURL(resolve('js/replies.js')).href);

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

// ---------- מנוע התשובות (js/replies.js): טקסט שבור, לשון, כפילויות, ריקים ----------
const GX = { selfHit: 0, selfTotal: 0, typedFree: 0, sets: 0, replies: 0, reactions: 0, mapped: 0, side: 0, viaGen: 0, free: 0, freeTurns: 0, budgetHit: 0, distinct: new Set(), bad: {}, gender: {}, dup: {}, empty: {}, long: {}, emoji: {}, map: {} };
const NL = '[^\\u05d0-\\u05ea]';
const wre = ws => new RegExp(`(^|${NL})(${ws})(?![\\u05d0-\\u05ea])`);
const IMP_M = wre('תגיד|תבוא|בוא|תספר|תעשה|תדאג|תתקשר|תכתוב|תאכל|תשמור|תמהר|תחליט|תפסיק|קח|תביא|תמשיך|תראה|עזוב|תן|תסמוך|דע');
const IMP_F = wre('תגידי|תבואי|בואי|תספרי|תעשי|תדאגי|תתקשרי|תכתבי|תאכלי|תשמרי|תמהרי|תחליטי|תפסיקי|שלחי|קחי|תביאי|תמשיכי|תראי|עזבי|תני|תסמכי|דעי');
const IMP_P = wre('תגידו|תבואו|בואו|תספרו|תעשו|תדאגו|תמשיכו|תראו|עזבו|תנו|תהיו');
const ME_M = /אני (מבין|עסוק|בטוח|יודע|צריך|הולך|בא|גמור|מצטער|מבטיח|חושב|אוהב|מתגעגע|מקליט|מוסיף|צוחק|מת|מחזיק|מעריך|שמח|רושם|מתבייש|מסכים)(?![\u05d0-\u05ea])/;
const ME_F = /אני (מבינה|עסוקה|בטוחה|יודעת|צריכה|הולכת|באה|גמורה|מצטערת|מבטיחה|חושבת|אוהבת|מתגעגעת|מקליטה|מוסיפה|צוחקת|מתה|מחזיקה|מעריכה|שמחה|רושמת|מתביישת|מסכימה)(?![\u05d0-\u05ea])/;
const ATA = wre('אתה');
const EMOJI = /\p{Extended_Pictographic}/u;
// addr: למי הטקסט פונה (m/f/grp), self: מי כותב (m/f)
function gx(where, t, addr, self) {
  if (typeof t !== 'string' || !t.trim()) { bump(GX.empty, where, String(t)); return; }
  GX.distinct.add(t);
  for (const re of [...BAD, /[<>|#~]/]) if (re.test(t)) { bump(GX.bad, where + ' :: ' + re.source, t); return; }
  if (EMOJI.test(t)) bump(GX.emoji, where, t);
  if (t.length > 44) bump(GX.long, where, t);
  const g = (why) => bump(GX.gender, where + ' :: ' + why, t);
  if (addr === 'f' && (ATA.test(t) || IMP_M.test(t))) g('masc to female');
  if (addr === 'm' && IMP_F.test(t)) g('fem to male');
  if (addr === 'grp' && (IMP_M.test(t) || IMP_F.test(t))) g('singular to group');
  if (addr !== 'grp' && IMP_P.test(t)) g('plural to one');
  if (self === 'f' && ME_M.test(t)) g('masc self, female speaker');
  if (self === 'm' && ME_F.test(t)) g('fem self, male speaker');
}
// תגובה בקבוצה: "שם: טקסט" — המגדר של מי שכתב
function gxLine(where, S, c, line) {
  let self = c.pg, t = line;
  if (c.cls === 'grp') { const m = /^([^:]+): (.*)$/.exec(line); const mem = m && c.members.find(x => x.p.name === m[1]); if (!mem) { bump(GX.bad, where + ' :: group line without member', line); return; } self = mem.p.g; t = m[2]; }
  gx(where, t, S.gender, self);
}
function gxSet(where, S, c, L) {
  GX.sets++;
  const seen = new Set();
  for (const r of L) {
    GX.replies++;
    if (r.kind === 'text' || r.kind === 'photo') { gx(where + ':' + r.intent, r.text, c.pg, S.gender); if (seen.has(r.text)) bump(GX.dup, where, r.text); seen.add(r.text); }
    if (!r.label) bump(GX.empty, where + ':label', r.intent);
    if (r.kind === 'photo') picCheck('genpic', r.img);
    const re = RP.react(S, c, r);
    GX.reactions++;
    if (!re.lines.length) bump(GX.empty, where + ':react:' + r.intent, '');
    re.lines.forEach(l => gxLine(where + ':react:' + r.intent, S, c, l));
  }
}
// הקלדה חופשית: טקסטים אמיתיים שהשחקן עשוי לכתוב
const TYPED = ['כן', 'בטח, אני בא', 'סגור יאללה', 'לא', 'אין מצב', 'לא יכולה השבוע', 'מה קרה?', 'למה?', 'אוהבת אותך', 'סליחה', 'חחח', 'asdkjh', 'תודה', 'אולי', 'נמאס לי מזה', 'אני פה בשבילך', 'קפה מחר?', 'היי מה קורה'];
// סצנה עם מישהו: מקלידים, ובודקים שההתאמה תקינה, שההבהרה נקייה, ושאחרי שני ניסיונות לא ברורים ממשיכים
function genBeat(S, v) {
  if (!v.who) return -1;
  const key = v.who.key === 'sp' ? null : v.who.key;
  const c = RP.ctxOf(S, key, { view: v });
  const ok = v.choices.map((x, k) => [x, k]).filter(([x]) => !x.off);
  // בדיקת עקביות: להקליד בדיוק את הטקסט של בחירה צריך להפעיל אותה
  const [oc, ok0] = ok[pickIdx(ok.length)], self = RP.matchText(S, v, oc.say || oc.t);
  GX.selfTotal++; if (self.i === ok0) GX.selfHit++;
  if (Math.random() > 0.4) return -1;
  const t = Math.random() < 0.3 ? (oc.say || oc.t) : TYPED[pickIdx(TYPED.length)];
  const m = RP.matchText(S, v, t);
  if (m.i >= 0) {
    if (m.i >= v.choices.length || v.choices[m.i].off) { bump(GX.bad, 'matchText invalid index', S.screen.id); return -1; }
    bump(GX.map, 'typed -> choice'); GX.mapped++; return m.i;
  }
  S.screen.unclear = (S.screen.unclear || 0) + 1;
  if (S.screen.unclear >= 2) { const n = RP.neutralChoice(S, v); bump(GX.map, 'typed -> neutral after 2'); if (!v.choices[n] || v.choices[n].off) { bump(GX.bad, 'neutral invalid', S.screen.id); return -1; } return n; }
  GX.side++; bump(GX.map, 'typed -> clarify');
  const L = RP.clarify(S, c, t);
  if (!L.length) bump(GX.empty, 'clarify:' + c.cls, t);
  L.forEach(l => gxLine('clarify:' + c.cls, S, c, l));
  // ניסיון שני, שוב לא ברור: חייבים להתקדם (בחירה ניטרלית), אף פעם לא נתקעים
  if (Math.random() < 0.5 && RP.matchText(S, v, 'asdkjh').i < 0) { S.screen.unclear++; const n = RP.neutralChoice(S, v); bump(GX.map, 'typed -> neutral after 2'); if (!v.choices[n] || v.choices[n].off) { bump(GX.bad, 'neutral invalid', S.screen.id); return -1; } return n; }
  return -1;
}
// צ׳אט חופשי עם מישהו מהחיים, פעם בשנה
function genFree(S) {
  const keys = Object.keys(S.people).filter(k => S.people[k] && S.people[k].alive !== false && S.people[k].name && k !== 'pet' && k !== 'fallen');
  (S.children || []).forEach((k, i) => keys.push('kid' + i));
  keys.push('grp_family', 'grp_unit');
  const key = keys[pickIdx(keys.length)];
  const c0 = RP.ctxOf(S, key, { mode: 'free' });
  if (c0.cls === 'grp' && !c0.members.length) return;
  for (let k = 0; k < 3; k++) {
    const t = TYPED[pickIdx(TYPED.length)], before = RP.budgetLeft(S, key), out = RP.freeChat(S, RP.ctxOf(S, key, { mode: 'free', last: t }), t);
    GX.typedFree++;
    if (!before && out.eff) bump(GX.bad, 'budget ignored (typed)', key);
    if (!out.lines.length) bump(GX.empty, 'typed-free:' + c0.cls, t);
    out.lines.forEach(l => gxLine('typed-free:' + c0.cls, S, c0, l));
  }
  let L = RP.openers(S, c0, 8);
  gxSet('free-open:' + c0.cls, S, c0, L);
  if (!L.length) return;
  GX.free++;
  let fc = null, r = L[pickIdx(L.length)];
  for (let k = 0; k < 6; k++) {
    const c = RP.ctxOf(S, key, { mode: 'free', last: fc ? fc.last : undefined });
    const before = RP.budgetLeft(S, key), t = RP.freeTurn(S, c, r, fc);
    GX.freeTurns++;
    if (!before && t.eff) bump(GX.bad, 'budget ignored', key);
    if (!before) GX.budgetHit++;
    if (!t.lines.length) bump(GX.empty, 'free-turn:' + c.cls, r.label);
    t.lines.forEach(l => gxLine('free-turn:' + c.cls, S, c, l));
    fc = t.fc;
    if (!fc) break;
    const c2 = RP.ctxOf(S, key, { mode: 'free', last: fc.last });
    L = RP.genReplies(S, c2, 8);
    gxSet('free-next:' + c2.cls, S, c2, L);
    if (!L.length) break;
    r = L[pickIdx(L.length)];
  }
}

function live(i) {
  const gender = Math.random() < 0.5 ? 'f' : 'm';
  // סגנון בנקאי (קבוע לפי מספר החיים, בלי לגעת באקראיות): כלום, חוסך, לווה, נותן
  const style = ['none', 'saver', 'borrower', 'giver'][i % 4];
  const S = E.createCharacter({ name: gender === 'f' ? 'נועה כהן' : 'איתי לוי', gender, region: ['center', 'sharon', 'jlm', 'haifa', 'north', 'south'][pickIdx(6)] });
  curG = gender;
  let bankAge = -1, freeAge = -1, steps = 0, sameSince = 0, lastSig = '', ch1n = 0, tripn = 0, restn = 0;
  while (!S.ended && steps < 6000) {
    steps++;
    // פעם בשנה (כשהגיל מתחלף): פעולות בנק לפי הסגנון
    if (S.age !== bankAge && !S.screen && S.track && style !== 'none') { bankAge = S.age; bankMoves(S, style); }
    if (S.age !== freeAge && !S.screen && S.track) { freeAge = S.age; genFree(S); }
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
        const gi = genBeat(S, v);
        E.choose(S, gi >= 0 ? gi : ok[pickIdx(ok.length)][1]);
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

// מעבר מלא על המחולל: כל תפקיד × מגדר × רמז × קרבה × מצב, עם כמה "עוד תשובות" לכל אחד
const CUE_LINES = ['', 'מה שלומך?', 'בא לך לבוא בשישי?', 'אבא בבית חולים. זה לא טוב', 'אני צריך שתחזיר לי את הכסף', 'אני כל כך גאה בך', 'למה לא התקשרת? נמאס לי', 'התקבלתי!! מזל טוב לי'];
for (const gender of ['m', 'f']) {
  const S = E.createCharacter({ name: gender === 'f' ? 'נועה כהן' : 'איתי לוי', gender, region: 'center' });
  curG = gender;
  const other = gender === 'f' ? 'm' : 'f';
  S.track = 'work';
  S.people.partner = { role: 'partner', g: other, name: other === 'f' ? 'שירה' : 'עומר', close: 70, alive: true };
  for (const [k, gg] of [['sib', 'f'], ['friend', 'm'], ['buddy2', 'f'], ['buddy3', 'm'], ['boss', 'f'], ['coworker', 'm'], ['crush', other], ['ex', other], ['oldboss', 'm']]) S.people[k] = E.newPerson(S, k === 'buddy2' || k === 'buddy3' ? 'buddy' : k, gg);
  S.children = [{ name: 'יואב', g: 'm', close: 70, born: S.age - 10 }, { name: 'עלמה', g: 'f', close: 70, born: S.age - 8 }];
  const keys = [...Object.keys(S.people).filter(k => S.people[k] && S.people[k].name && k !== 'pet' && k !== 'fallen'), 'kid0', 'kid1', 'grp_family', 'grp_unit'];
  const states = [{}, { money: -8000, happiness: 30, stress: 80, job: null }, { money: 120000, happiness: 80, stress: 20, married: true }];
  for (const st of states) {
    const sv = { money: S.money, happiness: S.happiness, stress: S.stress, job: S.job, married: S.married };
    Object.assign(S, st);
    if (!('job' in st) && !S.job) S.job = { company: 'נובה Labs', spec: 'מפתח/ת', d: 'tech', years: 1, salary: 15000, level: 1, like: 50, sector: 'private' };
    for (const key of keys) for (const close of [20, 55, 85]) {
      const p = key.startsWith('kid') ? S.children[+key.slice(3)] : S.people[key];
      if (p) p.close = close;
      for (const last of CUE_LINES) {
        const c = RP.ctxOf(S, key, { last, mode: 'story' });
        for (let k = 0; k < 3; k++) gxSet('full:' + c.cls, S, c, RP.genReplies(S, c, 8));
      }
      const cf = RP.ctxOf(S, key, { mode: 'free' });
      const L = RP.openers(S, cf, 8);
      gxSet('full-open:' + cf.cls, S, cf, L);
      for (const r of L) { const t = RP.freeTurn(S, cf, r, null); t.lines.forEach(l => gxLine('full-answer:' + cf.cls, S, cf, l)); }
      for (const t of TYPED) { const o = RP.freeChat(S, RP.ctxOf(S, key, { mode: 'free', last: t }), t); o.lines.forEach(l => gxLine('full-typed:' + cf.cls, S, cf, l)); RP.clarify(S, cf, t).forEach(l => gxLine('full-clarify:' + cf.cls, S, cf, l)); }
    }
    Object.assign(S, sv);
  }
  // תקציב רך: אחרי BUDGET חילופים בשנה, לאותו אדם, אין יותר השפעה
  S.rbud = {};
  const cb = RP.ctxOf(S, 'mom', { mode: 'free' });
  let applied = 0;
  for (let k = 0; k < RP.BUDGET + 5; k++) if (RP.apply(S, cb, { intent: 'warm' }, { close: 1, happiness: 0, stress: 0 })) applied++;
  if (applied !== RP.BUDGET) bump(GX.bad, 'budget not enforced', String(applied));
  else GX.budgetHit += 5;
}
const avg = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
const top = (o, n = 40) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1].n - a[1].n).slice(0, n));
console.log(JSON.stringify({
  lives: R.lives, dates: R.dates || 0, choicesMade: R.choicesMade, perLife: Math.round(R.choicesMade / R.lives), ended: R.ended, avgEndAge: avg(R.ages),
  medianNetWorth: R.money.sort((a, b) => a - b)[Math.floor(R.money.length / 2)], distinctCareers: R.careers.size, distinctEvents: Object.keys(R.events).length,
  restPath: { rest: R.events.c1_rest ? R.events.c1_rest.n : 0, pick: R.events.c1_pick ? R.events.c1_pick.n : 0 }, paths: R.paths, ch1Decisions: Object.fromEntries(Object.entries(R.ch1).map(([k, a]) => [k, avg(a)])), restDecisions: { lives: R.rest.length, avg: avg(R.rest) }, tripDecisions: { lives: R.trip.length, avg: avg(R.trip), min: Math.min(...R.trip), max: Math.max(...R.trip) },
  byGender: Object.fromEntries(Object.entries(R.gender).map(([k, v]) => [k, { lives: v.lives, choicesPerLife: Math.round(v.choices / Math.max(1, v.lives)), avgEndAge: avg(v.ages), paths: v.paths }])), genderText: top(R.genderText, 60),
  bankStyles: Object.fromEntries(Object.entries(R.bank).map(([k, v]) => [k, { lives: v.nw.length, medianNetWorth: [...v.nw].sort((a, b) => a - b)[Math.floor(v.nw.length / 2)], loans: v.loans, missedPayments: v.missed }])),
  replies: { problems: RP.PROBLEMS, sets: GX.sets, replies: GX.replies, reactions: GX.reactions, distinctTexts: GX.distinct.size, typedMatched: GX.mapped, clarified: GX.side, selfMatch: `${GX.selfHit}/${GX.selfTotal}`, typedFree: GX.typedFree, freeChats: GX.free, freeTurns: GX.freeTurns, budgetExhaustedTurns: GX.budgetHit,
    mapping: Object.fromEntries(Object.entries(GX.map).map(([k, v]) => [k, v.n])), bad: top(GX.bad), genderText: top(GX.gender, 60), dup: top(GX.dup), empty: top(GX.empty), long: top(GX.long), emoji: top(GX.emoji) },
  missingPic: top(R.missingPic), longSay: top(R.longSay), crashes: top(R.crashes), stuck: top(R.stuck), badText: top(R.badText, 80),
}, null, 1));

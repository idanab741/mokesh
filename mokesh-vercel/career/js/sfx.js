// צלילים, רטט ומוזיקת רקע של הטלפון. הכול נוצר בדפדפן (WebAudio), בלי קבצי שמע.
// הדפדפן מרשה לנגן רק אחרי נגיעה ראשונה של השחקן, אז ההקשר נפתח בלחיצה הראשונה.
let ctx = null, master = null, music = null, unlocked = false;

function ac() {
  if (ctx) return ctx;
  const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!C) return null;
  try { ctx = new C(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); } catch (e) { ctx = null; }
  return ctx;
}
// נגיעה ראשונה: פותחים את השמע
export function unlock() {
  if (unlocked) return;
  const c = ac(); if (!c) return;
  unlocked = true;
  if (c.state === 'suspended') c.resume().catch(() => {});
}
const ready = () => { const c = ac(); return c && unlocked && c.state !== 'closed' ? c : null; };

// צליל אחד קצר: תדר, משך, צורת גל ועוצמה
function tone(c, f, t0, dur, type = 'sine', vol = 0.25, f2) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}

// צליל הודעה: 0 פופ, 1 צלצול, 2 שקט
export function ping(kind) {
  const c = ready(); if (!c || kind === 2) return false;
  const t = c.currentTime + 0.01;
  if (kind === 1) { tone(c, 1318, t, 0.35, 'triangle', 0.22); tone(c, 1760, t + 0.14, 0.5, 'triangle', 0.18); }
  else { tone(c, 520, t, 0.12, 'sine', 0.3, 980); tone(c, 1040, t + 0.06, 0.1, 'sine', 0.12); }
  return true;
}
// נקישה עדינה כשמחליטים
export function tick() {
  const c = ready(); if (!c) return false;
  tone(c, 880, c.currentTime + 0.005, 0.06, 'sine', 0.08, 660);
  return true;
}
export function buzz(pattern) {
  try { if (typeof navigator !== 'undefined' && navigator.vibrate) return navigator.vibrate(pattern); } catch (e) {}
  return false;
}

// מוזיקת רקע: אקורד רך שמתחלף לאט. mood 0..100: שמח = מז'ור, עצוב = מינור
const CH_MAJ = [[220, 277.2, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 329.6]];
const CH_MIN = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 233.1, 293.7], [164.8, 207.7, 246.9]];
export function musicOn(on, mood = 60) {
  const c = ac();
  if (!on || !c || !unlocked) { if (music) { const m = music; music = null; try { m.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.4); setTimeout(() => m.oscs.forEach(o => { try { o.stop(); } catch (e) {} }), 1500); clearInterval(m.iv); } catch (e) {} } return !!music; }
  const set = mood >= 50 ? CH_MAJ : CH_MIN;
  if (music) { music.set = set; return true; }
  const g = c.createGain(); g.gain.value = 0.0001; g.connect(master);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
  const oscs = [0, 1, 2].map(i => { const o = c.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = set[0][i]; o.detune.value = (i - 1) * 4; o.connect(lp); o.start(); return o; });
  g.gain.setTargetAtTime(0.045, c.currentTime, 1.5);
  music = { g, oscs, set, k: 0 };
  music.iv = setInterval(() => {
    if (!music) return;
    music.k = (music.k + 1) % music.set.length;
    const ch = music.set[music.k], t = c.currentTime;
    music.oscs.forEach((o, i) => o.frequency.setTargetAtTime(ch[i], t, 1.2));
  }, 6000);
  return true;
}
export const musicPlaying = () => !!music;

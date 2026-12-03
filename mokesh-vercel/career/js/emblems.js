// אייקון לכל חיל ויחידה: צבע ואייקון קו משלו. לא העתקה של סמלים רשמיים.
import { SVG } from './icons.js';
import { CORPS, unitName } from './army.js';

const CC = { inf: ['#9a7a4a', '#4b5a2a', 'swords'], special: ['#55556a', '#121218', 'compass'], armor: ['#6a6f76', '#24282d', 'shield'], air: ['#6ab4f0', '#1d4f9a', 'plane'], navy: ['#3a62b0', '#0f1f45', 'anchor'], intel: ['#3fc4b4', '#0f5a66', 'satellite'], tech: ['#6a8cff', '#2a3fb0', 'laptop'], medical: ['#ff8a8a', '#b8283a', 'stethoscope'], support: ['#f29ac0', '#a8306a', 'book-open'], homefront: ['#ffcf4a', '#c27a0a', 'siren'], media: ['#ffb45a', '#c2501a', 'radio'], national: ['#7ad894', '#1f8a48', 'hand-heart'] };
const TYPE = { combat: 'swords', pilot: 'plane', maint: 'wrench', intel: 'eye', tech: 'monitor', medic: 'stethoscope', edu: 'book-open', media: 'mic', national: 'hand-heart', admin: 'clipboard-list' };
const U = {
  'גולני': ['#b0803f', '#5a3a18'], 'גבעתי': ['#a46ad8', '#4b237a'], 'צנחנים': ['#e0505a', '#7a1424', 'mountain-snow'], 'נח"ל': ['#9ad46a', '#3a7a2a', 'sprout'], 'כפיר': ['#c9b27a', '#6a5a2a'],
  'סיירת מטכ"ל': ['#5a5a6a', '#141418', 'compass'], 'שייטת 13': ['#3a5a9a', '#0f1f45', 'waves'], 'דובדבן': ['#d04a6a', '#5a1428', 'scan-face'], 'אגוז': ['#7a9a5a', '#2a3a1a', 'leaf'],
  'שריון': ['#7a8088', '#24282d', 'shield'], 'תותחנים': ['#e0a845', '#7a4a10', 'target'], 'הנדסה קרבית': ['#a0a0ae', '#3a3a48', 'hammer'], 'משמר הגבול': ['#4a9a72', '#1a3a2a', 'shield-check'],
  'קורס טיס': ['#7ab8f0', '#1d4f9a', 'plane'], 'לוחמי 669': ['#ff9a4a', '#a03a10', 'heart-pulse'], 'לוחמי ספינות': ['#4a70c0', '#14245a', 'anchor'], 'צוללות': ['#34508a', '#0a1230', 'waves'],
  '8200': ['#4ad0c0', '#0f5a66', 'radio-tower'], '81': ['#5aa0d0', '#123a6a', 'microscope'], 'מחקר באמ"ן': ['#7a8ad8', '#2a3070', 'search'], 'תצפיתניות': ['#5ac0a0', '#1a5a4a', 'eye'],
  'ממר"ם': ['#6a8cff', '#2a3fb0', 'monitor'], 'תלפיות': ['#b08aff', '#4a2ab0', 'flask-conical'], 'גלי צה"ל': ['#ffb45a', '#c2501a', 'radio'], 'דובר צה"ל': ['#ff8a6a', '#b03a2a', 'megaphone'],
  'לוגיסטיקה': ['#c0a070', '#6a4a20', 'truck'], 'חילוץ והצלה': ['#ffb03a', '#b8540a', 'siren'], 'מוקד פיקוד העורף': ['#f0c040', '#8a6a0a', 'radio'],
};
// באותה שפה של שאר המשחק: עיגול בגרדיאנט עם אייקון קו לבן, וכוכב קטן ליחידות מובחרות
function shield(c1, c2, icon, star) {
  return `<span class="emc" style="background:linear-gradient(150deg,${c1},${c2})"><svg viewBox="0 0 24 24" aria-hidden="true">${SVG[icon] || SVG.shield}</svg>${star ? '<i class="st"></i>' : ''}</span>`;
}
export function corpsBadge(name) {
  const c = CORPS.find(x => x.n === name); if (!c) return '';
  const [a, b, ic] = CC[c.id] || CC.inf; return shield(a, b, ic);
}
export function unitBadge(corpsId, text, gender) {
  const c = CORPS.find(x => x.id === corpsId); if (!c) return '';
  const u = c.units.find(x => unitName(x[0], gender) === text || x[0] === text); if (!u) return '';
  const key = u[0].split('/')[0], s = U[key] || U[u[0]], base = CC[c.id];
  return shield(s ? s[0] : base[0], s ? s[1] : base[1], (s && s[2]) || TYPE[u[1]] || base[2], u[3] === 'elite');
}

// היחידה עצמה (שם, סוג שירות, תיאור), לכרטיס הפירוט
export function unitOf(corpsId, text, gender) {
  const c = CORPS.find(x => x.id === corpsId); if (!c) return null;
  return c.units.find(x => unitName(x[0], gender) === text || x[0] === text) || null;
}
export function corpsOf(name) { return CORPS.find(x => x.n === name) || null; }

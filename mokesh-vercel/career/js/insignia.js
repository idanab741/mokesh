// סמלי דרגות: צה"ל, משטרה וכבאות. ציור מקורי בהשראת הדרגות האמיתיות, בלי סמלים רשמיים (סמל צה"ל, תג משטרה).
// insignia(key) מחזיר SVG. צריך לשים את INSIGNIA_DEFS פעם אחת בעמוד.
export const INSIGNIA_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="insG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e8bd52"/><stop offset="1" stop-color="#c08a22"/></linearGradient>
<linearGradient id="insS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d4dae3"/><stop offset="1" stop-color="#8e99a8"/></linearGradient>
<linearGradient id="insGu" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="24"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e8bd52"/><stop offset="1" stop-color="#c08a22"/></linearGradient>
</defs></svg>`;
const G = 'url(#insG)', S = 'url(#insS)';
const O = f => `stroke="${f === S ? '#4b5563' : '#5a3d08'}" stroke-width=".6"`;
const stripes = (n, f, dy = 0) => { let h = '', H = n * 4 + (n - 1) * 2.4, y = 16 - H / 2 + dy; for (let i = 0; i < n; i++) { h += `<path d="M9 ${y} L27 ${y} L23 ${y + 4} L5 ${y + 4}Z" fill="${f}" ${O(f)}/>`; y += 6.4; } return h; };
const chevs = (n, f, y0) => { let h = ''; for (let i = 0; i < n; i++) { const y = y0 + i * 6; h += `<path d="M6 ${y} L16 ${y + 6} L26 ${y} L26 ${y + 3.6} L16 ${y + 9.6} L6 ${y + 3.6}Z" fill="${f}" ${O(f)}/>`; } return h; };
const bars = (n, f) => { let h = '', H = n * 5 + (n - 1) * 2.5, y = 16 - H / 2; for (let i = 0; i < n; i++) { h += `<rect x="8" y="${y}" width="16" height="5" rx="1" fill="${f}" ${O(f)}/>`; y += 7.5; } return h; };
const leaf = (cx, cy, sc, f) => `<g transform="translate(${cx} ${cy}) scale(${sc})"><path d="M0 -10 C5 -10 8 -5 6 -1 C10 1 8 7 3 6 C3 9 1 10 0 12 C-1 10 -3 9 -3 6 C-8 7 -10 1 -6 -1 C-8 -5 -5 -10 0 -10Z" fill="${f}" ${O(f)}/><path d="M0 -6 L0 10" stroke="rgba(0,0,0,.35)" stroke-width=".8"/></g>`;
const sprig = (cx, cy, sc, rot, f) => `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${sc})"><path d="M0 12 C1 4 1 -4 0 -12" fill="none" stroke="${f}" stroke-width="1.6"/>${[-8, -3, 2, 7].map((y, i) => `<ellipse cx="${i % 2 ? 3.2 : -3.2}" cy="${y}" rx="1.8" ry="3.6" transform="rotate(${i % 2 ? 35 : -35} ${i % 2 ? 3.2 : -3.2} ${y})" fill="${f}" ${O(f)}/>`).join('')}<ellipse cx="0" cy="-12.5" rx="1.6" ry="3" fill="${f}"/></g>`;
const swordOlive = (cx, cy, sc, f) => `<g transform="translate(${cx} ${cy}) scale(${sc})"><g transform="rotate(40)"><path d="M-1.3 -13 L1.3 -13 L1.3 6 L-1.3 6Z" fill="${f}" ${O(f)}/><path d="M0 -15 L1.3 -13 L-1.3 -13Z" fill="${f}"/><rect x="-5" y="6" width="10" height="2.2" rx=".8" fill="${f}" ${O(f)}/><rect x="-1.2" y="8.2" width="2.4" height="5" fill="${f}" ${O(f)}/></g>${sprig(0, 0, .95, -40, f)}</g>`;
const rosette = (cx, cy, r, f) => `<g transform="translate(${cx} ${cy})">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="0" cy="${-r * .55}" rx="${r * .3}" ry="${r * .48}" transform="rotate(${a})" fill="${f}" ${O(f)}/>`).join('')}<circle r="${r * .34}" fill="${f}" stroke="rgba(0,0,0,.45)" stroke-width=".6"/></g>`;
const flower = (cx, cy, r, f) => `<g transform="translate(${cx} ${cy})">${[0, 60, 120, 180, 240, 300].map(a => `<path d="M0 0 C${r * .55} ${-r * .35} ${r * .45} ${-r} 0 ${-r} C${-r * .45} ${-r} ${-r * .55} ${-r * .35} 0 0Z" transform="rotate(${a})" fill="${f}" ${O(f)}/>`).join('')}<circle r="${r * .28}" fill="${f}" stroke="rgba(0,0,0,.45)" stroke-width=".6"/></g>`;
const star6 = (cx, cy, r, f) => { let d = ''; for (let i = 0; i < 12; i++) { const a = Math.PI / 6 * i - Math.PI / 2, rr = i % 2 ? r * .5 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); } return `<path d="${d}Z" fill="${f}" ${O(f)}/><circle cx="${cx}" cy="${cy}" r="${r * .22}" fill="rgba(0,0,0,.3)"/>`; };
const star5 = (cx, cy, r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); } return `<path d="${d}Z" fill="${f}" ${O(f)}/>`; };
const arc = (cx, cy, r, f) => `<g transform="translate(${cx} ${cy})"><path d="M${r * .5} ${-r * .87} A${r} ${r} 0 1 0 ${r * .5} ${r * .87}" fill="none" stroke="${f}" stroke-width="1.6"/>${[150, 180, 210, 120, 240].map(a => { const x = r * Math.cos(a * Math.PI / 180), y = r * Math.sin(a * Math.PI / 180); return `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="1.4" ry="2.8" transform="rotate(${a} ${x.toFixed(2)} ${y.toFixed(2)})" fill="${f}"/>`; }).join('')}</g>`;
const none = f => `<circle cx="16" cy="16" r="2.2" fill="${f}" opacity=".55"/>`;
const V = h => `<svg viewBox="0 0 32 32">${h}</svg>`;

const RAW = {
  // צה"ל
  idf_pvt: () => none(G), idf_pfc: () => stripes(1, G), idf_cpl: () => stripes(2, G), idf_sgt: () => stripes(3, G),
  idf_ssgt: () => swordOlive(16, 7.5, .42, G) + stripes(3, G, 4.5),
  idf_msgt: () => chevs(1, G, 12), idf_sgm: () => chevs(2, G, 9), idf_asgm: () => star5(16, 7, 3.6, G) + chevs(1, G, 14),
  idf_ssgm: () => star5(16, 6, 3.6, G) + chevs(2, G, 12), idf_wo: () => chevs(3, G, 6), idf_cwo: () => star5(16, 5, 3.4, G) + chevs(3, G, 10),
  idf_2lt: () => bars(1, G), idf_lt: () => bars(2, G), idf_cpt: () => bars(3, G),
  idf_maj: () => leaf(16, 16, .78, G), idf_ltc: () => leaf(16, 9.5, .62, G) + leaf(16, 23, .62, G),
  idf_col: () => leaf(16, 6, .42, G) + leaf(16, 16, .42, G) + leaf(16, 26, .42, G),
  idf_bg: () => swordOlive(16, 16, .95, G), idf_mg: () => leaf(16, 7.5, .5, G) + swordOlive(16, 21.5, .78, G),
  idf_ltg: () => leaf(10.5, 7.5, .45, G) + leaf(21.5, 7.5, .45, G) + swordOlive(16, 21.5, .78, G),
  // משטרה
  pol_0: () => none(S), pol_1: () => chevs(1, S, 11), pol_2: () => chevs(2, S, 8), pol_3: () => chevs(3, S, 6),
  pol_4: () => rosette(16, 6, 3.6, S) + chevs(3, S, 11),
  pol_ins1: () => rosette(16, 16, 6, S), pol_ins2: () => rosette(10.5, 16, 5, S) + rosette(21.5, 16, 5, S),
  pol_ins3: () => rosette(6, 16, 4.3, S) + rosette(16, 16, 4.3, S) + rosette(26, 16, 4.3, S),
  pol_rpk: () => flower(16, 16, 8, S), pol_snz: () => flower(11, 16, 6.5, S) + rosette(23.5, 16, 4.3, S),
  pol_nzm: () => flower(8, 16, 5.8, S) + rosette(19, 16, 3.9, S) + rosette(27, 16, 3.9, S),
  pol_tnz: () => sprig(16, 16, 1.05, -30, S), pol_nz: () => sprig(9, 16, .85, -30, S) + flower(21, 16, 6.5, S),
  pol_rnz: () => sprig(6.5, 16, .72, -30, S) + flower(16.5, 16, 5.5, S) + rosette(26.5, 16, 3.8, S),
  // כבאות
  fire_1: () => stripes(1, S), fire_2: () => stripes(2, S), fire_3: () => stripes(3, S), fire_4: () => stripes(4, S),
  fire_nco1: () => star6(16, 7, 3.6, S) + stripes(2, S, 5), fire_nco2: () => star6(16, 6, 3.6, S) + stripes(3, S, 5),
  fire_o1: () => star6(16, 16, 6.5, S), fire_o2: () => star6(10.5, 16, 5.5, S) + star6(21.5, 16, 5.5, S),
  fire_o3: () => star6(6, 16, 4.5, S) + star6(16, 16, 4.5, S) + star6(26, 16, 4.5, S),
  fire_rr: () => arc(12, 16, 8, S) + star6(13, 16, 4.5, S), fire_st: () => arc(10, 16, 7.5, S) + star6(11, 16, 4, S) + star6(23, 16, 4.6, S),
  fire_tm: () => arc(9, 16, 7, S) + star6(10, 16, 3.8, S) + star6(20, 16, 3.8, S) + star6(28, 16, 3.4, S),
  fire_tt: () => sprig(16, 16, 1.05, -30, S), fire_t: () => sprig(10, 16, .85, -30, S) + star6(21.5, 16, 5.5, S),
  fire_rt: () => sprig(6.5, 16, .72, -30, S) + star6(16.5, 16, 4.6, S) + star6(26.5, 16, 4.6, S),
};
export const insignia = (key, dark) => { const f = RAW[key]; if (!f) return ''; let h = f(); if (dark) h = h.replace(/url\(#insG\)/g, '#4a3a10'); return V(h); };
export const hasInsignia = key => !!RAW[key];

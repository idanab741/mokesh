// The bar at the bottom of the phone. A small file of its own, loaded first in every page, so the bar is there
// with the page's first paint and does not wait for the rest of the site's code.
const BOTTOM_TABS = [
  { id:'home',     label:'ראשי',   href:'/spot',          icon:'<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z"/>', full:'<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z" fill="currentColor"/>' },
  { id:'feed',     label:'רילס', href:'/spot/feed',     icon:'<path d="M4 3h16v18H4z"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>', full:'<path d="M4 3h16v18H4zM10 8v8l6-4z" fill="currentColor" stroke="none"/><path d="M4 3h16v18H4z"/>' },
  { id:'discover', label:'גלה',    href:'/spot/discover', icon:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', full:'<circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity=".22"/><path d="M16.5 16.5L21 21" stroke-width="3.4"/>' },
  { id:'saved',    label:'שמור',   href:'/spot/saved',    icon:'<path d="M6 3h12v18l-6-5-6 5z"/>', full:'<path d="M6 3h12v18l-6-5-6 5z" fill="currentColor"/>' },
];
(function(){
const calm = () => { try { if(JSON.parse(localStorage.getItem('flow_calm') || '[]').includes(1)) return true; } catch(e){} return matchMedia('(prefers-reduced-motion:reduce)').matches; };
const face = (t, icon) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">${icon}</svg><span>${t.label}</span>`;
const KEY = 'flow_glass';
window.mountBar = active => {
  if(document.querySelector('.tabbar')) return;
  // The drop holds its own copy of the row, in orange and slightly larger, so what is under it looks seen through
  // a lens. Two more copies, bent further and in split colours, show at its rim while it moves.
  const copy = BOTTOM_TABS.map(t => `<span class="tab">${face(t, t.full)}</span>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<nav class="tabbar glass" aria-label="ניווט ראשי"><div class="gl-row">${BOTTOM_TABS.map(t =>
    `<a class="tab${t.id === active ? ' on' : ''}" href="${t.href}" draggable="false"${t.id === active ? ' aria-current="page"' : ''}>${face(t, t.icon)}</a>`).join('')}</div>
    <div class="lens" aria-hidden="true"><s></s><div class="gl-copy">${copy}</div><div class="lens-rim"><div class="gl-copy a">${copy}</div><div class="gl-copy b">${copy}</div></div><i></i></div></nav>`);
  glass(document.querySelector('.tabbar'));
};
// The page of a tab, brought to the device again when it is older than a minute. The finger's touch asks for it, before it lifts.
const brought = {};
window.bringTab = href => { if(Date.now() - (brought[href] || 0) < 60e3) return; brought[href] = Date.now(); fetch(href, { cache:'no-cache' }).catch(() => { brought[href] = 0; }); };

// The drop sits under the finger exactly, glides to the tab it is let go on, and a quick flick carries it one tab on.
// The next page picks the movement up where this one left it, so a tap reads as one motion.
function glass(bar){
  const $ = q => bar.querySelector(q), row = $('.gl-row'), lens = $('.lens'), white = $('.lens s'), shine = $('.lens i'), rim = $('.lens-rim'), main = $('.lens>.gl-copy'), ra = $('.gl-copy.a'), rb = $('.gl-copy.b');
  const links = [...row.querySelectorAll('a')], still = calm(), home = links.find(a => a.classList.contains('on')) || null;
  let over = null, down = null, chosen = null, finger = null, off = 0, skip = false;
  let x = null, v = 0, w = 0, lift = 0, lv = 0, frame = 0, last = 0, spots = [], size = 0, wide = -1, rimOn = null;
  const measure = () => { size = bar.offsetWidth; spots = links.map(a => ({ a, x: a.offsetLeft + a.offsetWidth / 2, w: a.offsetWidth })); };
  const nearest = px => spots.reduce((m, s) => Math.abs(s.x - px) < Math.abs(m.x - px) ? s : m);
  const inside = px => Math.max(spots.at(-1).x, Math.min(spots[0].x, px));
  // Only transforms and opacity change here, so the phone moves the drop without drawing the bar again.
  const paint = () => {
    const pull = Math.min(.26, Math.abs(v) / 6000), up = Math.max(0, Math.min(1.15, lift)), sx = 1 + pull + up * .14, sy = 1 - pull * .4 + up * .26, m = 1 + up * .12;
    if(Math.abs(w - wide) > .05){ wide = w; lens.style.width = w + 'px'; }
    lens.style.transform = `translate3d(${x - w / 2}px,0,0) scale(${sx},${sy})`;
    main.style.transform = `translateX(${w / 2 - x * m / sx}px) scale(${m / sx},${m / sy})`;
    white.style.opacity = shine.style.opacity = Math.min(1, up);
    const on = up > .03; if(on !== rimOn){ rimOn = on; rim.style.display = on ? '' : 'none'; }
    if(on){ rim.style.opacity = Math.min(1, up) * .8; ra.style.transform = `translateX(${w / 2 - 4 - x * 1.5}px) scale(1.5,1.32)`; rb.style.transform = `translateX(${w / 2 + 5 - x * 1.72}px) scale(1.72,1.46)`; }
  };
  const tick = now => {
    const goal = chosen || over || home, to = finger !== null ? { x: inside(finger), w: nearest(finger).w } : spots.find(s => s.a === goal); frame = 0;
    if(!to){ lens.classList.remove('in'); x = null; return; }
    if(x === null){ x = to.x; w = to.w; v = 0; }
    lens.classList.add('in');
    const dt = Math.min(.05, (now - last) / 1000 || .016), held = down || Math.abs(to.x - x) > 7 ? 1 : 0; last = now;
    if(finger !== null){                                     // under the finger: what is left of the first gap closes, and from then on there is none
      off *= Math.exp(-dt / .035); if(Math.abs(off) < .3) off = 0;
      const nx = to.x + off; v += ((nx - x) / dt - v) * Math.min(1, dt * 22); x = nx;
    }
    for(let left = dt; left > 0; left -= .004){
      const d = Math.min(.004, left);
      if(finger === null){ v += (420 * (to.x - x) - 33 * v) * d; x += v * d; }
      lv += (520 * (held - lift) - 38 * lv) * d; lift += lv * d;
      w += (to.w - w) * Math.min(1, d * 20);
    }
    const rest = finger === null && Math.abs(to.x - x) < .15 && Math.abs(v) < 4 && Math.abs(held - lift) < .004 && Math.abs(lv) < .05 && Math.abs(to.w - w) < .2;
    if(rest || still){ x = to.x; v = 0; w = to.w; lift = still ? 0 : held; lv = 0; }
    paint();
    if(!rest && !still) frame = requestAnimationFrame(tick);
  };
  const go = () => { if(!frame){ last = performance.now(); frame = requestAnimationFrame(tick); } };
  const start = () => {
    measure(); if(!size) return;
    let was = null; try { was = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch(e){}
    if(was && home && Date.now() - was.at < 4000 && was.size === size && !still){ x = was.x; v = was.v; w = was.w; lift = was.lift; } else x = null;
    last = performance.now(); cancelAnimationFrame(frame); tick(last);
  };
  const keep = () => { if(x !== null && chosen) try { sessionStorage.setItem(KEY, JSON.stringify({ x, v, w, lift, size, at: Date.now() })); } catch(e){} };
  const here = a => new URL(a.href).pathname === location.pathname;
  const open = a => {
    if(here(a)){ go(); if(scrollY > 40) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); else location.reload(); return; }   // the open tab again: up to the top, and from there a new page
    chosen = a; keep(); go(); location.href = a.href;
  };

  bar.addEventListener('pointerover', e => { if(e.pointerType === 'mouse'){ over = e.target.closest('.gl-row a'); go(); } });
  bar.addEventListener('pointerleave', e => { if(e.pointerType === 'mouse'){ over = null; go(); } });
  bar.addEventListener('focusin', e => { if(e.target.matches(':focus-visible')){ over = e.target; bar.classList.add('keys'); go(); } });
  bar.addEventListener('focusout', () => { if(bar.classList.contains('keys')){ over = null; bar.classList.remove('keys'); go(); } });
  // Touch. The bar also takes a finger that lands a little outside it (.tabbar::before).
  bar.addEventListener('pointerdown', e => {
    skip = false; if(e.pointerType === 'mouse' || !e.isPrimary || chosen) return;
    const box = bar.getBoundingClientRect(), at = e.clientX - box.left;
    down = { id: e.pointerId, x: e.clientX, left: box.left, top: box.top, end: box.bottom, last: at, t: e.timeStamp, speed: 0 };
    over = down.from = nearest(at).a; bringTab(over.href); try { bar.setPointerCapture(e.pointerId); } catch(err){}
    go();
  });
  bar.addEventListener('pointermove', e => {
    if(!down || e.pointerId !== down.id) return;
    const at = e.clientX - down.left, dt = e.timeStamp - down.t;
    if(dt > 0){ down.speed += ((at - down.last) / dt - down.speed) * Math.min(1, dt / 30); down.last = at; down.t = e.timeStamp; }
    if(finger === null){ if(Math.abs(e.clientX - down.x) < 5) return; off = (x ?? at) - inside(at); }
    finger = at; const n = nearest(at).a; if(n !== over){ over = n; bringTab(n.href); }
    go();
  });
  const up = e => {
    if(!down || e.pointerId !== down.id) return;
    const d = down, moved = finger !== null, away = e.clientY < d.top - 70 || e.clientY > d.end + 50;
    let to = null;
    if(e.type === 'pointerup' && !away){
      const at = e.clientX - d.left, speed = e.timeStamp - d.t > 90 ? 0 : d.speed, from = nearest(at);
      to = moved && from.a === d.from ? nearest(inside(at + Math.max(-.6, Math.min(.6, speed)) * 110)) : from;      // a short flick opens the next tab; a finger that already reached another tab opens that one
      to = to.a;
    }
    down = finger = over = null; off = 0; skip = true;
    if(to && !(moved && here(to))) open(to); else go();
  };
  bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  bar.addEventListener('click', e => {
    const a = e.target.closest('.gl-row a');
    if(skip){ skip = false; e.preventDefault(); return; }     // the finger was already answered when it lifted
    if(a && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey){ e.preventDefault(); open(a); }
  });
  bar.addEventListener('contextmenu', e => { if(down) e.preventDefault(); });
  addEventListener('pagehide', keep);
  addEventListener('pageshow', e => { if(e.persisted){ chosen = over = finger = down = null; start(); } });      // back to a page kept in memory
  start();
  new ResizeObserver(() => { if(bar.offsetWidth !== size) start(); }).observe(bar);
}
})();

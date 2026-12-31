// The bar at the bottom of the phone. A small file of its own, loaded first in every page, so the bar is there
// with the page's first paint and does not wait for the rest of the site's code.
const BOTTOM_TABS = [
  { id:'home',     label:'ראשי',   href:'/spot',          icon:'<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z"/>', full:'<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z" fill="currentColor"/>' },
  { id:'feed',     label:'פיד רום', href:'/spot/feed',     icon:'<path d="M4 3h16v18H4z"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>', full:'<path d="M4 3h16v18H4zM10 8v8l6-4z" fill="currentColor" stroke="none"/><path d="M4 3h16v18H4z"/>' },
  { id:'discover', label:'גלה',    href:'/spot/discover', icon:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', full:'<circle cx="11" cy="11" r="7" fill="currentColor" fill-opacity=".22"/><path d="M16.5 16.5L21 21" stroke-width="3.4"/>' },
  { id:'saved',    label:'שמור',   href:'/spot/saved',    icon:'<path d="M6 3h12v18l-6-5-6 5z"/>', full:'<path d="M6 3h12v18l-6-5-6 5z" fill="currentColor"/>' },
];
(function(){
const calm = () => { try { if(JSON.parse(localStorage.getItem('flow_calm') || '[]').includes(1)) return true; } catch(e){} return matchMedia('(prefers-reduced-motion:reduce)').matches; };
const face = (t, icon) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">${icon}</svg><span>${t.label}</span>`;
const KEY = 'flow_glass';
window.mountBar = active => {
  if(document.querySelector('.tabbar')) return;
  // At rest the drop is a quiet pill with its own copy of the row in it. While it moves, a real lens is drawn over it (refraction, below).
  const copy = BOTTOM_TABS.map(t => `<span class="tab">${face(t, t.full)}</span>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<nav class="tabbar glass" aria-label="ניווט ראשי"><div class="gl-row">${BOTTOM_TABS.map(t =>
    `<a class="tab${t.id === active ? ' on' : ''}" href="${t.href}" draggable="false"${t.id === active ? ' aria-current="page"' : ''}>${face(t, t.icon)}</a>`).join('')}</div>
    <div class="lens" aria-hidden="true"><s></s><div class="gl-copy">${copy}</div><i></i></div></nav>`);
  glass(document.querySelector('.tabbar'));
};
// The page of a tab, brought to the device again when it is older than a minute. The finger's touch asks for it, before it lifts.
const brought = {};
window.bringTab = href => { if(Date.now() - (brought[href] || 0) < 60e3) return; brought[href] = Date.now(); fetch(href, { cache:'no-cache' }).catch(() => { brought[href] = 0; }); };

// The drop sits under the finger exactly, glides to the tab it is let go on, and a quick flick carries it one tab on.
// The next page picks the movement up where this one left it, so a tap reads as one motion.
function glass(bar){
  const $ = q => bar.querySelector(q), row = $('.gl-row'), lens = $('.lens'), white = $('.lens s'), shine = $('.lens i'), main = $('.lens>.gl-copy');
  const links = [...row.querySelectorAll('a')], still = calm(), home = links.find(a => a.classList.contains('on')) || null;
  let over = null, down = null, chosen = null, leaving = '', finger = null, off = 0, skip = false;
  let x = null, v = 0, w = 0, lift = 0, lv = 0, frame = 0, last = 0, spots = [], size = 0, wide = -1, glassy = null, tall = 0, hid = false;
  const optics = () => glassy ||= refraction(bar, main);
  const measure = () => { size = bar.offsetWidth; tall = lens.offsetHeight; spots = links.map(a => ({ a, x: a.offsetLeft + a.offsetWidth / 2, w: a.offsetWidth })); };
  const nearest = px => spots.reduce((m, s) => Math.abs(s.x - px) < Math.abs(m.x - px) ? s : m);
  const inside = px => Math.max(spots.at(-1).x, Math.min(spots[0].x, px));
  // Only transforms and opacity change here, so the phone moves the drop without drawing the bar again.
  const paint = () => {
    const pull = Math.min(.3, Math.abs(v) / 5200), up = Math.max(0, Math.min(1.15, lift)), sx = 1 + pull + up * .2, sy = 1 - pull * .3 + up * .34, m = 1 + up * .08;
    if(Math.abs(w - wide) > .05){ wide = w; lens.style.width = w + 'px'; }
    lens.style.transform = `translate3d(${x - w / 2}px,0,0) scale(${sx},${sy})`;
    main.style.transform = `translateX(${w / 2 - x * m / sx}px) scale(${m / sx},${m / sy})`;
    const drawn = !still && up > .02 && optics().draw(x, w * sx / 2, tall * sy / 2, m, up);
    if(!drawn && glassy) glassy.clear();
    white.style.opacity = shine.style.opacity = drawn ? 0 : Math.min(1, up);
    const hide = drawn && up > .6; if(hide !== hid){ hid = hide; lens.style.visibility = hide ? 'hidden' : ''; }
  };
  const tick = now => {
    const goal = chosen || over || home, to = finger !== null ? { x: inside(finger), w: nearest(finger).w } : spots.find(s => s.a === goal); frame = 0;
    if(!to){ lens.classList.remove('in'); x = null; return; }
    if(x === null){ x = to.x; w = to.w; v = 0; }
    lens.classList.add('in');
    const dt = Math.min(.05, (now - last) / 1000 || .016), gap = Math.abs(to.x - x), held = down || gap > (leaving ? 24 : 7) ? 1 : 0; last = now;
    if(leaving && gap < 14) leave();
    if(finger !== null){                                     // under the finger: what is left of the first gap closes, and from then on there is none
      off *= Math.exp(-dt / .035); if(Math.abs(off) < .3) off = 0;
      const nx = to.x + off; v += ((nx - x) / dt - v) * Math.min(1, dt * 22); x = nx;
    }
    for(let left = dt; left > 0; left -= .004){
      const d = Math.min(.004, left);
      if(finger === null){ v += (340 * (to.x - x) - 27 * v) * d; x += v * d; }
      lv += (460 * (held - lift) - 29 * lv) * d; lift += lv * d;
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
    if(was && home && Date.now() - was.at < 4000 && was.size === size && !still && Math.abs(was.x - spots.find(s => s.a === home).x) > 16){ x = was.x; v = was.v; w = was.w; lift = was.lift; } else x = null;
    last = performance.now(); cancelAnimationFrame(frame); tick(last);
  };
  const keep = () => { if(x !== null && chosen) try { sessionStorage.setItem(KEY, JSON.stringify({ x, v, w, lift, size, at: Date.now() })); } catch(e){} };
  const here = a => new URL(a.href).pathname === location.pathname;
  // The drop first gets to its tab and only then is the page changed: a page that starts loading in the middle stops the movement.
  const leave = () => { const to = leaving; leaving = ''; if(to){ keep(); location.href = to; } };
  const open = a => {
    if(here(a)){ go(); if(scrollY > 40) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); else location.reload(); return; }   // the open tab again: up to the top, and from there a new page
    chosen = a; leaving = a.href; if(still) return leave(); go(); setTimeout(leave, 300);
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
  addEventListener('pageshow', e => { if(e.persisted){ chosen = over = finger = down = null; leaving = ''; start(); } });      // back to a page kept in memory
  start();
  new ResizeObserver(() => { if(bar.offsetWidth !== size){ if(glassy) glassy.stale(); start(); } }).observe(bar);
  if(!still) setTimeout(() => { if(bar.offsetWidth) optics(); }, 350);                       // ready before the first touch, and not in the way of the page's own drawing
}

// The lens itself. The row under it is drawn once as a picture; for every point of the drop the graphics chip works out
// where the glass bends the light to, a little differently for each colour, which is what leaves the rainbow at the rim.
function refraction(bar, copy){
  const MX = 30, MY = 26, cv = document.createElement('canvas'), none = { draw: () => false, clear(){}, stale(){} };
  const gl = cv.getContext('webgl', { alpha:true, premultipliedAlpha:true, antialias:false, depth:false, stencil:false }); if(!gl) return none;
  cv.className = 'lens-gl'; cv.setAttribute('aria-hidden', 'true'); bar.append(cv);
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform sampler2D row;uniform vec2 size,bar,at,half_;uniform float dpr,mag,up;uniform vec3 page;
float cap(vec2 p,vec2 b){float r=min(b.x,b.y);vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 seen(vec2 p){float k=smoothstep(.8,-.8,cap(p-size*.5,bar*.5));vec4 t=texture2D(row,p/size);return mix(page,vec3(1.),k)*(1.-t.a)+t.rgb;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr,q=p-at;float d=cap(q,half_);
  float shade=.17*exp(-max(cap(q-vec2(0.,5.),half_),0.)/7.)*up;
  if(d>1.){gl_FragColor=vec4(0.,0.,0.,shade);return;}
  vec2 n=normalize(vec2(cap(q+vec2(.5,0.),half_)-cap(q-vec2(.5,0.),half_),cap(q+vec2(0.,.5),half_)-cap(q-vec2(0.,.5),half_))+1e-5);
  float t=clamp(1.+d/22.,0.,1.),bump=t*t*(1.-t)*6.75,rim=t*t*t*t;
  vec2 base=at+q/mag;vec3 c=vec3(0.),sum=vec3(0.);
  for(int i=0;i<9;i++){float l=float(i)/8.,s=1.+(l-.5)*1.1*t;                       // red bends least, blue most
    vec3 w=max(vec3(1.-abs(l-.1)*2.4,1.-abs(l-.5)*2.4,1.-abs(l-.9)*2.4),0.);
    c+=w*seen(base+n*(bump*mix(5.,9.5,abs(n.y))-rim*mix(36.,21.,abs(n.y)))*s*up);sum+=w;}
  c/=sum;
  float top=-n.y*.5+.5;
  c=mix(c,vec3(1.),smoothstep(3.6,1.2,abs(d+3.))*(.25+.35*top)*up);                 // light caught along the edge
  c=mix(c,vec3(.07),smoothstep(1.3,.2,abs(d+.5))*.3*up);                            // the edge itself
  float a=smoothstep(.6,-.6,d);
  gl_FragColor=vec4(c*a,a+shade*(1.-a))*smoothstep(0.,.4,up);
}`;
  let U = null, W = 0, H = 0, dpr = 1, fresh = false, shown = false, lost = false;
  const setup = () => {
    const pr = gl.createProgram();
    for(const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]){ const sh = gl.createShader(k); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(pr, sh); }
    gl.linkProgram(pr); if(!gl.getProgramParameter(pr, gl.LINK_STATUS)){ U = null; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for(const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    U = Object.fromEntries(['size', 'bar', 'at', 'half_', 'dpr', 'mag', 'up', 'page'].map(k => [k, gl.getUniformLocation(pr, k)])); fresh = false;
  };
  // the row as a picture: the same icons and words, at the same places, taken from the copy that is already on the page
  const picture = () => {
    const bw = bar.offsetWidth, bh = bar.offsetHeight; if(!bw) return false;
    dpr = Math.min(3, devicePixelRatio || 1); W = bw + MX * 2; H = bh + MY * 2; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText += `;left:${-MX}px;top:${-MY}px;width:${W}px;height:${H}px`;
    const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = cv.width; k.height = cv.height;
    [...copy.children].forEach((tab, i) => {
      const a = bar.querySelectorAll('.gl-row a')[i], ic = a.querySelector('svg'), tx = a.querySelector('span'), box = bar.getBoundingClientRect(), r = ic.getBoundingClientRect(), t = tx.getBoundingClientRect(), z = r.width / 24;
      c.setTransform(dpr * z, 0, 0, dpr * z, (MX + r.left - box.left) * dpr, (MY + r.top - box.top) * dpr);
      const ink = getComputedStyle(tab).color; c.fillStyle = c.strokeStyle = ink;
      for(const e of tab.querySelector('svg').children){
        let f; if(e.tagName === 'circle'){ f = new Path2D(); f.arc(+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r'), 0, 7); } else f = new Path2D(e.getAttribute('d'));
        if(e.getAttribute('fill')){ c.globalAlpha = +(e.getAttribute('fill-opacity') || 1); c.fill(f); c.globalAlpha = 1; }
        if(e.getAttribute('stroke') !== 'none'){ c.lineWidth = +(e.getAttribute('stroke-width') || 2.2); c.stroke(f); }
      }
      const st = getComputedStyle(tab.querySelector('span')); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; c.fillStyle = st.color; c.textAlign = 'center'; c.direction = 'rtl';
      const m = c.measureText(tx.textContent), up = m.fontBoundingBoxAscent || 12, dn = m.fontBoundingBoxDescent || 4;
      c.fillText(tx.textContent, MX + t.left - box.left + t.width / 2, MY + t.top - box.top + (t.height - up - dn) / 2 + up);
    });
    gl.viewport(0, 0, cv.width, cv.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k);
    const pg = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || []).map(Number), dark = pg.length >= 3 && pg[3] !== 0 && pg[0] + pg[1] + pg[2] < 300;
    gl.uniform2f(U.size, W, H); gl.uniform2f(U.bar, bw, bh); gl.uniform1f(U.dpr, dpr); gl.uniform3f(U.page, ...(dark ? [.2, .2, .22] : [.87, .865, .86]));
    return fresh = true;
  };
  const clear = () => { if(shown){ shown = false; cv.style.opacity = 0; } };
  // it stays on the page, unseen, and is drawn once in advance: making it at the first touch held the first movement back
  cv.style.opacity = 0; setup(); if(U && picture()) gl.drawArrays(gl.TRIANGLES, 0, 3);
  document.fonts?.ready.then(() => { fresh = false; if(U && !lost) picture(); });      // drawn again now, not at the first touch
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; clear(); });
  cv.addEventListener('webglcontextrestored', () => { lost = false; setup(); });
  return { clear, stale: () => { fresh = false; }, draw(x, a, b, mag, up){
    if(lost || !U || (!fresh && !picture())) return false;
    gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, Math.floor((MX + x - a - 26) * dpr)), 0, Math.ceil((a * 2 + 52) * dpr), cv.height);      // only the drop and its shadow
    gl.uniform2f(U.at, MX + x, H / 2); gl.uniform2f(U.half_, a, b); gl.uniform1f(U.mag, mag); gl.uniform1f(U.up, Math.min(1, up)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if(!shown){ shown = true; cv.style.opacity = 1; }
    return true;
  } };
}
})();

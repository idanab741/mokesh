/* 2027: fireworks in the top bar, and under the flashes a line of cities that lights up as midnight goes round the world.
   Lives until noon of 1.1.2027 (Israel), when midnight reaches Hawaii. A grave security report, or any story marked 'quiet', takes it down. */
(() => {
  const H = 36e5, IL = Date.UTC(2026, 11, 31, 22), END = IL + 12 * H, SINCE = Date.UTC(2026, 11, 31, 14, 50);
  const CITIES = [['סידני', -9], ['טוקיו', -7], ['דובאי', -2], ['ישראל', 0], ['פריז', 1], ['לונדון', 2], ['ניו יורק', 7]], HOME = 3;
  const TO = { 1:'בפריז', 2:'בלונדון', 7:'בניו יורק' };
  const two = n => String(n).padStart(2, '0');

  // one firework: rays in two lengths, the long ones end in a dot
  const burst = (x, y, r, n, w, wait) => {
    let s = '';
    for(let i = 0; i < n; i++){
      const a = i / n * 2 * Math.PI + .1, k = i % 2 ? 1 : .72, at = d => `${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`;
      s += `<path d="M${at(r * .3 * k)}L${at(r * k)}"/>`;
      if(i % 2) s += `<path d="M${at(r * 1.14)}h.01" stroke-width="${(w * 1.7).toFixed(1)}"/>`;
    }
    return `<g stroke-width="${w}" style="--w:${wait}s">${s}</g>`;
  };
  const sky = (cls, w, h, list) => `<svg class="ny-sky ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${list.map(b => burst(...b)).join('')}</svg>`;
  const PHONE = [[305, 52, 25, 18, 1.4, 0], [103, 10, 19, 16, 1.4, -1.7], [366, 8, 17, 14, 1.2, -3.1], [14, 76, 18, 14, 1.2, -4.2], [100, 66, 12, 12, 1.2, -2.5], [284, 9, 12, 12, 1.2, -5]];
  const spark = '<svg class="ny-on" viewBox="0 0 26 26" aria-hidden="true">' + burst(13, 13, 10, 12, 1.5, 0) + '</svg>';

  const quiet = () => ((window.SPOT && SPOT.articles) || []).some(a => (a.blocks || []).includes('quiet') ||
    (a.rank === 5 && a.mag === 'now' && (a.blocks || []).includes('security') && !/-live(-|$)/.test(a.id) && +new Date(a.created_at) > SINCE && Date.now() - new Date(a.created_at) < 8 * H));

  const now = () => Date.now();
  function draw(box){
    const t = (now() - IL) / H, on = CITIES.filter(c => t >= c[1]).length, next = CITIES[on];
    const spot = i => (i + .5) / CITIES.length, a = CITIES[on - 1];      // where a city stands on the line, 0 to 1 from the right
    box.style.setProperty('--at', next ? (spot(on - 1) + (spot(on) - spot(on - 1)) * Math.min(.85, Math.max(.15, (t - a[1]) / (next[1] - a[1])))).toFixed(3) : 1.2);
    if(box.dataset.on !== String(on)){
      box.dataset.on = on;
      box.querySelector('b').textContent = t < 0 ? 'מי כבר ב־2027?' : '2027 כבר כאן';
      box.querySelector('.ny-l').innerHTML = CITIES.map(([name, h], i) => `<li class="${i < on ? 'in' : ''}${i === HOME ? ' me' : ''}">${i < on ? spark : '<i></i>'}<strong>${name}</strong><small>${i < on ? '2027' : two((h + 24) % 24) + ':00'}</small></li>`).join('');
      box.querySelector('.ny-w').textContent = !next ? 'בהוואי בעוד' : next[1] === 0 || t < 0 ? 'אצלנו בעוד' : TO[next[1]] + ' בעוד';
    }
    const left = Math.max(0, Math.ceil(((t < 0 ? IL : next ? IL + next[1] * H : END) - now()) / 1000));
    box.querySelector('.ny-c').innerHTML = [left / 3600 | 0, (left / 60 | 0) % 60, left % 60].map(n => [...two(n)].map(d => `<i>${d}</i>`).join('')).join('<u>:</u>');
  }

  let timer;
  window.mountNewYear = () => {
    clearInterval(timer);
    const step = () => {
      const show = now() < END && !quiet(), list = document.getElementById('newsList');
      let box = document.querySelector('.ny');
      if(!show){ document.querySelectorAll('.ny,.ny-sky').forEach(e => e.remove()); return; }
      if(!box && list){
        list.insertAdjacentHTML('afterend', '<a class="ny" href="/spot/a/new-year-2027-live" aria-label="מי כבר ב־2027? לעדכונים מהסילבסטר בעולם"><span class="ny-h"><b></b><span><span class="ny-w"></span><span class="ny-c" dir="ltr" aria-hidden="true"></span></span></span><ol class="ny-l"></ol></a>');
        box = document.querySelector('.ny');
      }
      const bar = document.getElementById('topBar'), wide = document.querySelector('.w-bar');
      if(bar && !bar.querySelector('.ny-sky')) bar.insertAdjacentHTML('afterbegin', sky('', 390, 83, PHONE));
      if(wide && !wide.querySelector('.ny-sky')) wide.insertAdjacentHTML('afterbegin', ['ny-r', 'ny-e'].map(c => sky(c, 200, 72, [[c === 'ny-r' ? 120 : 80, 34, 26, 18, 1.4, 0], [40, 14, 15, 14, 1.2, -2], [170, 56, 14, 14, 1.2, -3.6]])).join(''));
      document.documentElement.classList.toggle('ny-party', now() >= IL && now() < IL + H);
      if(box) draw(box);
    };
    step(); timer = setInterval(step, 1000);
  };
})();

// The three lines at the top of the home page: everything the reader can choose, in one place.
// All of it is kept on this device (FS). Nothing here is sent anywhere.
(function(){
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>', GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
  const SIZES = [['', 'רגיל'], ['l', 'גדול'], ['xl', 'גדול מאוד']];
  const arts = () => (window.SPOT && SPOT.articles) || [];
  let box = null, opener = null, before = '', sure = 0, aside = [];

  const row = (act, name, value, more = '') => `<button class="mn-row" data-act="${act}"><b>${name}</b><span>${value}</span>${more || GO}</button>`;
  const flip = (act, name, say, on) => `<button class="mn-row flip" role="switch" aria-checked="${on}" data-act="${act}"><b>${name}<small>${say}</small></b><i></i></button>`;
  const countries = () => { const l = chosenCountries(arts()).map(c => c.name); return l.length > 3 ? `${l.slice(0, 2).join(', ')} ועוד ${l.length - 2}` : l.join(', '); };
  const mags = () => CHANNELS.filter(c => c.logo);

  function draw(){
    const follow = FS.get('follow').filter(id => mags().some(c => c.id === id)), subs = FS.get('subs'), size = FS.get('text')[0] || '', hidden = FS.get('muted').length, kept = FS.get('saved').length + FS.get('liked').length;
    const city = window.WX && WX.city();
    box.querySelector('.mn-in').innerHTML = `
      <section><h2>המגזינים שלי</h2><p>${follow.length ? (follow.length === 1 ? 'מגזין אחד במעקב' : follow.length + ' מגזינים במעקב') + '. הם יופיעו אצלכם יותר.' : 'בחרו מה מעניין אתכם, וזה יופיע אצלכם יותר.'}</p>
        <div class="mn-mags">${mags().map(c => `<button data-mag="${c.id}" aria-pressed="${follow.includes(c.id)}" aria-label="${esc(c.name)}, ${esc(c.heb)}"><i style="background:${CHAN_BG[c.id]}"><img src="${markOf(c)}" alt="" style="height:${Math.round(logoH(c.id, 15))}px"></i><span>${esc(c.heb)}</span></button>`).join('')}</div></section>
      ${subs.length ? `<section><h2>נושאים במעקב</h2><p>נגיעה בנושא מסירה אותו.</p><div class="mn-subs">${subs.map(s => `<button data-sub="${esc(s)}" aria-label="להסיר את ${esc(s)}">${esc(s)}${X}</button>`).join('')}</div></section>` : ''}
      <section><h2>המקום שלי</h2>
        ${city ? row('city', 'מזג האוויר', esc(city)) : ''}${countries() ? row('world', 'העולם עכשיו', esc(countries())) : ''}
        ${window.SHABBAT ? `<a class="mn-row" href="/spot/shabbat"><b>כניסת השבת</b><span>${SHABBAT.time()}</span>${GO}</a>` : ''}</section>
      <section><h2>תצוגה</h2>
        <div class="mn-size" role="group" aria-label="גודל הטקסט בכתבות"><b>גודל הטקסט בכתבות</b><div>${SIZES.map(([k, n]) => `<button data-size="${k}" aria-pressed="${k === size}">${n}</button>`).join('')}</div><p>ככה ייראה הטקסט בכתבה.</p></div>
        ${flip('calm', 'פחות תנועה', 'המגזינים לא יסתובבו לבד', FS.has('calm', 1))}</section>
      <section><h2>התוכן שלי</h2>
        <a class="mn-row" href="/spot/saved"><b>שמורים ואהבתי</b><span>${kept || ''}</span>${GO}</a>
        ${hidden ? row('unhide', 'סיפורים שהסתרתי', 'להחזיר ' + (hidden === 1 ? 'אחד' : hidden), ' ') : ''}
        ${row('forget', 'ניקוי היסטוריית הקריאה', sure ? 'בטוח? נגיעה נוספת מנקה' : '', ' ')}</section>
      <section><h2>FEED</h2>
        <a class="mn-row" href="/spot/contact"><b>יצירת קשר</b>${GO}</a>
        <a class="mn-row" href="/spot/privacy"><b>פרטיות</b>${GO}</a>
        <a class="mn-row" href="/spot/accessibility"><b>הצהרת נגישות</b>${GO}</a></section>
      <p class="mn-note">ההעדפות נשמרות רק במכשיר הזה.</p>`;
  }
  const state = () => JSON.stringify([FS.get('follow'), FS.get('calm'), FS.get('reads')]);

  function open(from){
    if(box) return;
    opener = from; before = state(); sure = 0;
    box = document.createElement('div'); box.className = 'menu'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'הגדרות והעדפות');
    box.innerHTML = `<div class="mn-sheet"><header><h1>הגדרות</h1><button class="mn-x" aria-label="סגירה">${X}</button></header><div class="mn-in"></div></div>`;
    draw(); box.addEventListener('click', click);
    aside = [...document.body.children].filter(x => !x.inert); aside.forEach(x => { x.inert = true; });   // the keyboard stays inside
    document.body.appendChild(box); document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => requestAnimationFrame(() => box && box.classList.add('in')));
    box.querySelector('.mn-x').focus({ preventScroll: true });
  }
  function close(){
    if(!box) return;
    const b = box; box = null; aside.forEach(x => { x.inert = false; }); b.classList.remove('in'); document.documentElement.style.overflow = '';
    setTimeout(() => b.remove(), 280); opener?.focus?.({ preventScroll: true });
    if(state() !== before && document.getElementById('home') && arts().length) renderHome();    // the page answers what was chosen
  }
  // draw again without losing the reader's place or the keyboard's
  function again(find){ draw(); if(find) box.querySelector(find)?.focus({ preventScroll: true }); }
  function click(e){
    if(e.target === box || e.target.closest('.mn-x')) return close();
    const b = e.target.closest('button'); if(!b) return;
    const act = b.dataset.act; if(act !== 'forget') sure = 0;
    if(b.dataset.mag){ FS.toggle('follow', b.dataset.mag); return again(`[data-mag="${b.dataset.mag}"]`); }
    if('sub' in b.dataset){ FS.toggle('subs', b.dataset.sub); return again(); }
    if('size' in b.dataset){ FS.set('text', b.dataset.size ? [b.dataset.size] : []); applyText(); return again(`[data-size="${b.dataset.size}"]`); }
    if(act === 'calm'){ FS.toggle('calm', 1); applyAccess(); return again('[data-act=calm]'); }
    if(act === 'city') return WX.pick(() => box && again('[data-act=city]'));
    if(act === 'world') return openCountries(arts(), b, () => { if(box){ document.documentElement.style.overflow = 'hidden'; again('[data-act=world]'); } });
    if(act === 'unhide'){ FS.set('muted', []); return again(); }
    if(act === 'forget'){
      if(!sure){ sure = 1; return again('[data-act=forget]'); }
      FS.set('reads', []); FS.set('readEnts', []); sure = 0; again('[data-act=forget]');
      box.querySelector('[data-act=forget] span').textContent = 'נוקה';
    }
  }
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && box && !document.querySelector('.cpick,.wx-pick')) close(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-menu]'); if(b) open(b); });
})();

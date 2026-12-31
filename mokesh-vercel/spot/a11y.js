// Accessibility, on every page: the button at the side, its panel, and the link that skips to the content.
// The choices are kept on this device (FS) and put on <html> as classes (applyAccess in spot.js), so they hold on every page.
(function(){
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>', GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
  const MAN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.2" r="2.2"/><path d="M4 8.6l8 1.6 8-1.6M12 10.200v5M12 15.200l-3.600 6.300M12 15.200l3.600 6.300"/></svg>';
  const SIZES = [['', 'רגיל'], ['l', 'גדול'], ['xl', 'גדול מאוד']];
  const FLIPS = [['hc', 'ניגודיות חזקה', 'צבעים כהים יותר מאחורי הטקסט'], ['calm', 'עצירת תנועה', 'בלי אנימציות ובלי סיבוב'], ['ln', 'קו מתחת לקישורים', 'רואים מיד על מה אפשר ללחוץ'], ['rf', 'גופן פשוט', 'אותיות רגילות, עם יותר רווח']];
  const on = k => k === 'calm' ? FS.has('calm', 1) : FS.has('a11y', k), main = document.querySelector('main');
  let d = null, calmWas = false;

  // Tab first meets a way past the menus
  if(main){
    if(!main.id) main.id = 'main'; main.tabIndex = -1;
    document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#${main.id}">דילוג לתוכן</a>`);
    document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); main.scrollIntoView(); });
  }
  document.body.insertAdjacentHTML('beforeend', `<button class="ax" data-access aria-label="תפריט נגישות" aria-haspopup="dialog">${MAN}</button>`);

  // on the phone it would cover the ends of the lines, so it steps aside while reading down
  const ax = document.querySelector('.ax'); let was = 0;
  addEventListener('scroll', () => { const y = scrollY; if(Math.abs(y - was) < 12) return; ax.classList.toggle('away', y > was && y > 80); was = y; }, { passive: true });

  function draw(){
    const size = FS.get('text')[0] || '';
    d.querySelector('.mn-in').innerHTML = `<section>
        <div class="mn-size" role="group" aria-label="גודל הטקסט בכתבות"><b>גודל הטקסט בכתבות</b><div>${SIZES.map(([k, n]) => `<button data-size="${k}" aria-pressed="${k === size}">${n}</button>`).join('')}</div><p>ככה ייראה הטקסט בכתבה.</p></div>
        ${FLIPS.map(([k, n, say]) => `<button class="mn-row flip" role="switch" aria-checked="${on(k)}" data-flip="${k}"><b>${n}<small>${say}</small></b><i></i></button>`).join('')}
        <button class="mn-row" data-reset><b>איפוס</b><span>חזרה לתצוגה הרגילה</span></button></section>
      <section><a class="mn-row" href="/spot/accessibility"><b>הצהרת נגישות</b>${GO}</a>
        <a class="mn-row" href="/spot/contact?about=access"><b>דיווח על בעיית נגישות</b>${GO}</a></section>
      <p class="mn-note">להגדלת כל העמוד: Ctrl ו־+ במחשב, או שתי אצבעות בטלפון. ההעדפות נשמרות רק במכשיר הזה.</p>`;
  }
  function again(find){ applyText(); applyAccess(); draw(); d.querySelector(find)?.focus({ preventScroll: true }); }
  function open(from){
    if(d) return;
    calmWas = on('calm');
    document.body.insertAdjacentHTML('beforeend', `<dialog class="menu ax-d" aria-label="נגישות"><div class="mn-sheet"><header><h1>נגישות</h1><button class="mn-x" aria-label="סגירה">${X}</button></header><div class="mn-in"></div></div></dialog>`);
    d = document.querySelector('.ax-d'); draw();
    d.addEventListener('click', e => {
      if(e.target === d || e.target.closest('.mn-x')) return d.close();
      const b = e.target.closest('button'), v = b && b.dataset; if(!b) return;
      if('size' in v){ FS.set('text', v.size ? [v.size] : []); return again(`[data-size="${v.size}"]`); }
      if(v.flip){ v.flip === 'calm' ? FS.toggle('calm', 1) : FS.toggle('a11y', v.flip); return again(`[data-flip=${v.flip}]`); }
      if('reset' in v){ FS.set('text', []); FS.set('a11y', []); FS.set('calm', []); return again('[data-reset]'); }
    });
    d.addEventListener('close', () => { d.remove(); d = null; document.documentElement.style.overflow = ''; from?.focus?.({ preventScroll: true }); if(on('calm') !== calmWas) location.reload(); });
    document.documentElement.style.overflow = 'hidden'; d.showModal(); requestAnimationFrame(() => requestAnimationFrame(() => d && d.classList.add('in')));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-access]'); if(b) open(b); });
})();

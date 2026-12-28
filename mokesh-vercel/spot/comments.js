// FLOW comments: the sheet that opens from a reel and from a story page.
// Everything is checked in the database (length, links, phone numbers, abuse, speed, reports);
// the key below is public by design and can only call those checked functions.
const CM_URL = 'https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/rpc/', CM_KEY = 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj';
async function cmCall(name, args){
  const r = await fetch(CM_URL + 'spot_comment_' + name, { method:'POST', headers:{ apikey:CM_KEY, 'Content-Type':'application/json' }, body:JSON.stringify(args) });
  if(!r.ok) throw new Error('comments ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const cmKey = () => {                                       // proves which comments were written on this device
  let k = FS.get('cmKey')[0];
  if(!k){ k = [...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, '0')).join(''); FS.set('cmKey', [k]); }
  return k;
};
const CM_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18v13H11l-5 4v-4H3z"/></svg>';
const CM_SAY = {
  name:'צריך שם של 2 עד 24 תווים', length:'תגובה של 2 עד 500 תווים', link:'אי אפשר לפרסם קישורים', private:'בלי מספרי טלפון ומיילים, לשמירה על הפרטיות',
  words:'יש בתגובה מילים פוגעניות. נסחו אותה אחרת', fast:'רגע, חכו קצת לפני התגובה הבאה', again:'כבר פרסמתם את התגובה הזו'
};
const cmWhen = at => { const m = Math.max(0, (Date.now() - new Date(at)) / 6e4);
  return m < 1 ? 'עכשיו' : m < 60 ? `לפני ${Math.floor(m)} דק׳` : m < 1440 ? `לפני ${Math.floor(m / 60)} שע׳` : shortDate(at); };

/** The number of comments of each story: {id: n} */
async function commentCounts(ids){
  try { return Object.fromEntries((await cmCall('counts', { p_articles: ids })).map(r => [r.article_id, r.n])); } catch(e){ return {}; }
}

function openComments(id, changed = () => {}){
  document.querySelector('.cm')?.remove();
  const box = document.createElement('dialog'); box.className = 'cm'; box.setAttribute('aria-labelledby', 'cmT');
  box.innerHTML = `<div class="cm-in"><header><h2 id="cmT">תגובות</h2><button class="cm-x" aria-label="סגירה"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>
    <div class="cm-list" aria-live="polite"><p class="cm-note">טוען תגובות</p></div>
    <form novalidate><input name="name" maxlength="24" autocomplete="nickname" placeholder="השם שלך" aria-label="השם שלך" value="${esc(FS.get('cmName')[0] || '')}">
      <textarea name="body" maxlength="500" rows="2" placeholder="מה דעתך?" aria-label="התגובה שלך"></textarea>
      <p class="cm-err" role="alert"></p><button class="cm-send">פרסום</button></form></div>`;
  document.body.append(box); box.showModal(); box.querySelector('.cm-x').focus();
  const list = box.querySelector('.cm-list'), form = box.querySelector('form'), err = box.querySelector('.cm-err'), send = box.querySelector('.cm-send');
  let all = null;
  const draw = () => {
    const mine = FS.get('cmMine');
    list.innerHTML = all.length ? all.map(c => `<article data-c="${c.id}"><p class="cm-by"><b>${esc(c.name)}</b><span>${cmWhen(c.created_at)}</span><button>${mine.includes(c.id) ? 'מחיקה' : 'דיווח'}</button></p><p class="cm-tx">${esc(c.body)}</p></article>`).join('')
      : '<p class="cm-note">עוד אין תגובות. אפשר להיות הראשונים.</p>';
    changed(all.length);
  };
  const load = () => cmCall('list', { p_article: id }).then(r => { all = r; draw(); }).catch(() => { list.innerHTML = '<p class="cm-note">התגובות לא נטענו. <button data-retry>לנסות שוב</button></p>'; });
  load();
  // the phone's keyboard covers the page: the sheet stays in the part that is still seen
  const vv = window.visualViewport, fit = () => { box.style.height = vv.height + 'px'; box.style.top = vv.offsetTop + 'px'; };
  if(vv){ fit(); vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  box.addEventListener('close', () => { vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit); box.remove(); });
  box.addEventListener('click', async e => {
    if(e.target === box || e.target.closest('.cm-x')) return box.close();
    if(e.target.closest('[data-retry]')) return load();
    const b = e.target.closest('article button'); if(!b) return;
    const c = +b.closest('article').dataset.c, own = FS.get('cmMine').includes(c);
    b.disabled = true;
    try {
      if(own){ await cmCall('remove', { p_id: c, p_key: cmKey() }); all = all.filter(x => x.id !== c); draw(); }
      else { await cmCall('report', { p_id: c }); b.textContent = 'תודה, דווח'; }
    } catch(x){ b.disabled = false; b.textContent = 'לא הצליח, שוב?'; }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const body = form.elements.body.value.trim();
    const wrong = form.elements.name.value.trim().length < 2 ? 'name' : body.length < 2 ? 'length' : '';
    if(wrong){ err.textContent = CM_SAY[wrong]; form.elements[wrong === 'name' ? 'name' : 'body'].focus(); return; }
    send.disabled = true;
    try {
      const c = await cmCall('add', { p_article: id, p_name: form.elements.name.value.trim(), p_body: body, p_key: cmKey() });
      if(c.error) err.textContent = CM_SAY[c.error] || 'התגובה לא פורסמה. נסו שוב';
      else {
        FS.set('cmName', [c.name]); FS.set('cmMine', [...FS.get('cmMine'), c.id].slice(-200));
        all = [c, ...(all || [])]; form.elements.body.value = ''; form.elements.body.blur(); draw(); list.scrollTop = 0;
      }
    } catch(x){ err.textContent = 'אין חיבור. התגובה לא פורסמה'; }
    send.disabled = false;
  });
}

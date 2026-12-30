// The contact form: the message goes to the editor's private page (desk) and is not shown anywhere else.
(function(){
  const f = document.getElementById('ct'), err = f.querySelector('.in-err'), go = f.querySelector('.in-go');
  const ERR = { length: 'כתבו לנו לפחות כמה מילים', reply: 'המייל או הטלפון לא נראים תקינים', fast: 'נשלחו כמה הודעות ברצף. נסו שוב בעוד שעה' };
  const about = new URLSearchParams(location.search).get('about'), pick = [...f.elements.kind].find(x => x.value === about); if(pick) pick.checked = true;
  f.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    if(f.elements.body.value.trim().length < 5){ err.textContent = ERR.length; return f.elements.body.focus(); }
    go.disabled = true; go.textContent = 'שולח…';
    try {
      const r = await fetch('https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/rpc/spot_letter_add', { method: 'POST', headers: { apikey: 'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj', 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_kind: f.elements.kind.value, p_name: f.elements.name.value, p_reply: f.elements.reply.value, p_body: f.elements.body.value }) });
      if(!r.ok) throw new Error(r.status);
      const got = await r.json();
      if(got.ok){ const back = f.elements.reply.value.trim(); f.outerHTML = `<div class="in-ok" role="status" tabindex="-1"><h2>קיבלנו, תודה</h2><p>${back ? 'אם יהיה צורך, נחזור אליכם.' : 'ההודעה הגיעה למערכת.'}</p><a href="/spot">לעמוד הראשי</a></div>`; document.querySelector('.in-ok').focus(); return scrollTo(0, 0); }
      err.textContent = ERR[got.error] || 'משהו השתבש. נסו שוב';
      if(got.error === 'reply') f.elements.reply.focus();
    } catch(x){ err.textContent = 'ההודעה לא נשלחה. בדקו את החיבור ונסו שוב'; }
    go.disabled = false; go.textContent = 'שליחה';
  });
})();

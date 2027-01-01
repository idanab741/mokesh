// Shabbat: when it comes in and when it goes out, in every city, and the week's portion. The page (/spot/shabbat) and a strip on the home page.
(function(){
  // from 2.1.2027, one Saturday after another: portion (by its place in parasha.js, two when they are read together) | Hebrew date | a name of its own
  const FIRST = Date.UTC(2027, 0, 2, 12), WEEK = 6048e5, CAL = '12|כ״ג בטבת;13|א׳ בשבט;14|ח׳ בשבט;15|ט״ו בשבט|שבת שירה וט״ו בשבט;16|כ״ב בשבט;17|כ״ט בשבט;18|ו׳ באדר א׳;19|י״ג באדר א׳;20|כ׳ באדר א׳;21|כ״ז באדר א׳|שבת שקלים;22|ד׳ באדר ב׳;23|י״א באדר ב׳|שבת זכור;24|י״ח באדר ב׳|שבת פרה;25|כ״ה באדר ב׳|שבת החודש;26|ג׳ בניסן;27|י׳ בניסן;|י״ז בניסן|שבת חול המועד פסח;28|כ״ד בניסן;29|א׳ באייר;30|ח׳ באייר;31|ט״ו באייר;32|כ״ב באייר;33|כ״ט באייר;34|ז׳ בסיון;35|י״ד בסיון;36|כ״א בסיון;37|כ״ח בסיון;38|ה׳ בתמוז;39|י״ב בתמוז;40|י״ט בתמוז;41+42|כ״ו בתמוז;43|ד׳ באב;44|י״א באב;45|י״ח באב;46|כ״ה באב;47|ב׳ באלול;48|ט׳ באלול;49|ט״ז באלול;50+51|כ״ג באלול;|א׳ בתשרי|ראש השנה;52|ח׳ בתשרי;|ט״ו בתשרי|סוכות;|כ״ב בתשרי|שמחת תורה;0|כ״ט בתשרי;1|ו׳ בחשון;2|י״ג בחשון;3|כ׳ בחשון;4|כ״ז בחשון;5|ד׳ בכסלו;6|י״א בכסלו;7|י״ח בכסלו;8|כ״ה בכסלו|שבת חנוכה;9|ב׳ בטבת|שבת חנוכה;10|ט׳ בטבת;11|ט״ז בטבת;12|כ״ג בטבת;13|א׳ בשבט;14|ח׳ בשבט;15|ט״ו בשבט|שבת שירה וט״ו בשבט;16|כ״ב בשבט;17|כ״ט בשבט|שבת שקלים;18|ו׳ באדר;19|י״ג באדר|שבת זכור;20|כ׳ באדר|שבת פרה;21+22|כ״ז באדר|שבת החודש;23|ה׳ בניסן;24|י״ב בניסן;|י״ט בניסן|שבת חול המועד פסח;25|כ״ו בניסן;26+27|ג׳ באייר;28+29|י׳ באייר;30|י״ז באייר;31+32|כ״ד באייר;33|ב׳ בסיון;34|ט׳ בסיון;35|ט״ז בסיון;36|כ״ג בסיון;37|ל׳ בסיון;38|ז׳ בתמוז;39|י״ד בתמוז;40|כ״א בתמוז;41+42|כ״ח בתמוז;43|ו׳ באב;44|י״ג באב;45|כ׳ באב;46|כ״ז באב;47|ד׳ באלול;48|י״א באלול;49|י״ח באלול;50+51|כ״ה באלול;52|ג׳ בתשרי;|י׳ בתשרי|יום כיפור;|י״ז בתשרי|שבת חול המועד סוכות;0|כ״ד בתשרי;1|א׳ בחשון;2|ח׳ בחשון'.split(';').map(x => x.split('|'));
  const NAMES = 'בראשית,נח,לך לך,וירא,חיי שרה,תולדות,ויצא,וישלח,וישב,מקץ,ויגש,ויחי,שמות,וארא,בא,בשלח,יתרו,משפטים,תרומה,תצווה,כי תשא,ויקהל,פקודי,ויקרא,צו,שמיני,תזריע,מצורע,אחרי מות,קדושים,אמור,בהר,בחוקותי,במדבר,נשא,בהעלותך,שלח לך,קורח,חוקת,בלק,פנחס,מטות,מסעי,דברים,ואתחנן,עקב,ראה,שופטים,כי תצא,כי תבוא,ניצבים,וילך,האזינו,וזאת הברכה'.split(',');
  const BOOK = i => i < 12 ? 'בראשית' : i < 23 ? 'שמות' : i < 33 ? 'ויקרא' : i < 43 ? 'במדבר' : 'דברים';
  // a holiday that touches Shabbat changes what the hours mean
  const NOTE = { '2027-06-12': 'חג השבועות חל ביום שישי. את הנרות מדליקים מאש שכבר דולקת.', '2027-10-02': 'ראש השנה נמשך גם ביום ראשון, ולכן החג לא יוצא במוצאי שבת.', '2027-10-16': 'בשבת הזאת חל החג הראשון של סוכות.', '2027-10-23': 'בשבת הזאת חלים שמיני עצרת ושמחת תורה.', '2028-09-23': 'ראש השנה חל בחמישי ובשישי. את הנרות מדליקים מאש שכבר דולקת.', '2028-09-30': 'בשבת הזאת חל יום הכיפורים. השעות הן של כניסת הצום ויציאתו.' };
  // place, and how many minutes before sunset the candles are lit there by custom (18 unless said)
  const PLACES = { jerusalem:['ירושלים',31.778,35.235,40], 'tel-aviv':['תל אביב',32.08,34.78], haifa:['חיפה',32.794,34.99,30], 'beer-sheva':['באר שבע',31.252,34.79], ashdod:['אשדוד',31.8,34.65], lod:['לוד',31.95,34.89], tzfat:['צפת',32.965,35.496],
    tiberias:['טבריה',32.79,35.53], afula:['עפולה',32.61,35.29], 'beit-shean':['בית שאן',32.5,35.5], katzrin:['קצרין',32.99,35.69], hermon:['צפון הגולן',33.2,35.77], nazareth:['נוף הגליל',32.7,35.32], 'ein-gedi':['עין גדי',31.46,35.39], 'mitzpe-ramon':['מצפה רמון',30.61,34.8], eilat:['אילת',29.557,34.95] };
  const SHOWN = ['jerusalem', 'tel-aviv', 'haifa', 'beer-sheva', 'ashdod', 'tzfat', 'tiberias', 'afula', 'beit-shean', 'katzrin', 'mitzpe-ramon', 'eilat'];
  const il = (o, at) => new Date(at).toLocaleString('he-IL', { timeZone:'Asia/Jerusalem', ...o }), two = n => String(n).padStart(2, '0');
  const clock = at => il({ hour:'2-digit', minute:'2-digit', hour12:false }, at), dayMonth = at => il({ day:'numeric', month:'numeric' }, at);

  // the minute the sun's centre is alt degrees over the western horizon
  function sunset(day, lat, lon, alt){
    const D = Math.PI / 180, n = Math.round(day / 864e5 - 10957.5 + lon / 360), J = n - lon / 360, M = (357.5291 + .98560028 * J) % 360;
    const l = (M + 1.9148 * Math.sin(M * D) + .02 * Math.sin(2 * M * D) + 282.9372) % 360, noon = J + .0053 * Math.sin(M * D) - .0069 * Math.sin(2 * l * D), dec = Math.asin(Math.sin(l * D) * Math.sin(23.44 * D));
    return (noon + Math.acos((Math.sin(alt * D) - Math.sin(lat * D) * Math.sin(dec)) / (Math.cos(lat * D) * Math.cos(dec))) / D / 360 + 10957.5) * 864e5;
  }
  // Checked against the printed tables for nine weeks in four cities: candles are never later than printed, the end never earlier
  const MIN = 6e4;
  function hours(id, i){
    const [, lat, lon, before = 18] = PLACES[id], sat = FIRST + i * WEEK;
    return { in: Math.round(sunset(sat - 864e5, lat, lon, -.833) / MIN) * MIN - before * MIN, out: Math.ceil(sunset(sat, lat, lon, -8.5) / MIN + .25) * MIN };
  }
  const city = () => { const id = new URLSearchParams(location.search).get('city') || FS.get('city')[0]; return PLACES[id] ? id : 'tel-aviv'; };
  const weekNow = id => { let i = Math.max(0, Math.floor((Date.now() - FIRST) / WEEK)); while(hours(id, i).out <= Date.now()) i++; return i; };
  function week(i){
    const [p = '', heb = '', own = ''] = CAL[i] || [], ids = p ? p.split('+').map(Number) : [], name = ids.map(x => NAMES[x]).join('־');
    return { ids, heb, own, portion: name, title: name ? 'שבת פרשת ' + name : own || 'שבת', key: new Date(FIRST + i * WEEK).toISOString().slice(0, 10) };
  }
  function left(ms){
    const m = Math.max(0, Math.ceil(ms / MIN)), d = m / 1440 | 0, h = (m % 1440) / 60 | 0;
    const H = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : h + ' שעות', MM = m % 60 === 1 ? 'דקה' : m % 60 + ' דקות';
    if(d) return (d === 1 ? 'יום' : d === 2 ? 'יומיים' : d + ' ימים') + (h ? ' ו' + (h > 2 ? '־' : '') + H : '');
    return h ? H + (m % 60 ? ' ו' + (m % 60 > 1 ? '־' : '') + MM : '') : MM;
  }
  const state = t => Date.now() < t.in ? ['השבת נכנסת', 'בעוד ' + left(t.in - Date.now())] : ['שבת שלום', 'השבת יוצאת בעוד ' + left(t.out - Date.now())];

  const pic = (f, alt, by, lic, url) => `<figure><img src="/spot/assets/shabbat/${f}.webp" alt="${alt}" loading="lazy" decoding="async"><figcaption>צילום: <a href="https://commons.wikimedia.org/wiki/File:${url}" target="_blank" rel="noopener">${by}</a>, ${lic}</figcaption></figure>`;
  const say = (t, l) => `<details><summary>${t}</summary><div>${l.map(x => `<p>${x}</p>`).join('')}</div></details>`;
  const ME = 'ברוך אתה ה׳ אלוהינו מלך העולם, ';
  const TABLE = [
    ['challah', 'שתי חלות, ולא אחת', 'הן זכר למן שירד במדבר. ביום שישי ירדה מנה כפולה, כדי שלא יצטרכו לאסוף בשבת.', pic('challah', 'חלה קלועה עם שומשום על מגש חגיגי', 'Aviv Hod', 'CC BY 3.0', 'Challah_Bread_Six_Braid_1.JPG'), say('הברכה על החלה', [ME + 'המוציא לחם מן הארץ.'])],
    ['kiddush', 'לגביע הזה יש סוד', 'הוא הורכב לפני יותר ממאה שנה מחלקי כסף שלא היו קשורים בכלל ליהדות. היום הוא במוזיאון היהודי של שווייץ.', pic('kiddush', 'גביע קידוש מכסף, גבוה ומעוטר', 'Dieter Hofer', 'CC BY-SA 4.0', 'Silver_kiddush_cup.jpg'), say('הקידוש המלא לליל שבת', ['ויהי ערב ויהי בוקר יום השישי. ויכולו השמים והארץ וכל צבאם. ויכל אלוהים ביום השביעי מלאכתו אשר עשה, וישבות ביום השביעי מכל מלאכתו אשר עשה. ויברך אלוהים את יום השביעי ויקדש אותו, כי בו שבת מכל מלאכתו אשר ברא אלוהים לעשות.', 'סברי מרנן. ' + ME + 'בורא פרי הגפן.', ME + 'אשר קידשנו במצוותיו ורצה בנו, ושבת קודשו באהבה וברצון הנחילנו, זיכרון למעשה בראשית. כי הוא יום תחילה למקראי קודש, זכר ליציאת מצרים. כי בנו בחרת ואותנו קידשת מכל העמים, ושבת קודשך באהבה וברצון הנחלתנו. ברוך אתה ה׳, מקדש השבת.', '<small>בין הנוסחים של העדות יש הבדלים קטנים.</small>'])],
    ['table', 'למה מכסים את החלות?', 'הלחם בדרך כלל מגיע ראשון, אבל בשבת היין מקדים אותו. מכסים את החלות, כך מספרים לילדים, כדי שלא ייעלבו.', pic('table', 'שולחן שבת ערוך: חלות מכוסות, גביע, נרות ופרחים צהובים', 'Crzrussian', 'CC BY-SA 2.5', 'Shabbat_table_setting.jpg'), say('הברכה על הנרות', [ME + 'אשר קידשנו במצוותיו וציוונו להדליק נר של שבת.'])],
    ['havdalah', 'יין, ריח ואש', 'כך נפרדים מהשבת: גביע יין, בשמים להריח ונר קלוע עם כמה פתילות. מדליקים אותו רק אחרי שהשבת יצאה.', pic('havdalah', 'נר הבדלה קלוע בכחול ולבן, גביע ומגדל בשמים מכסף', 'Olaf Herfurth', 'CC BY-SA 3.0', 'Havdalah.jpg'), say('ברכות ההבדלה', [ME + 'בורא פרי הגפן.', ME + 'בורא מיני בשמים.', ME + 'בורא מאורי האש.', ME + 'המבדיל בין קודש לחול, בין אור לחושך, בין ישראל לעמים, בין יום השביעי לששת ימי המעשה. ברוך אתה ה׳, המבדיל בין קודש לחול.'])],
  ];

  let sky = null;                                           // the forecast, if weather.js has it
  function skyHTML(id, sat){
    if(!sky || !window.WX || !WX.icon) return '';
    const c = sky.cities.find(x => x.id === id); if(!c) return '';
    const days = [['שישי', sat - 864e5], ['שבת', sat]].map(([n, at]) => [n, c.days.find(d => d.date === new Date(at).toISOString().slice(0, 10))]).filter(x => x[1]);
    return days.length ? `<a class="sh-sky" href="/spot/weather" data-vw="0"><b>מזג האוויר</b>${days.map(([n, d]) => `<span>${n}${WX.icon(d.k)}<i>${d.hi}°</i></span>`).join('')}</a>` : '';
  }
  const portionHTML = w => w.ids.map(i => { const p = (window.PARASHA || [])[i]; return p ? `<div class="sh-p"><small>פרשת ${NAMES[i]} · ספר ${BOOK(i)}</small><h2>${p[0]}</h2><p>${p[1]}</p><div class="sh-ask"><b>שאלה לשולחן</b><span>${p[2]}</span></div></div>` : ''; }).join('');

  function pageHTML(){
    const id = city(), i = weekNow(id), w = week(i), t = hours(id, i), s = state(t), sat = FIRST + i * WEEK, next = [1, 2, 3, 4, 5, 6].map(n => [week(i + n), hours(id, i + n), FIRST + (i + n) * WEEK]);
    return `<section class="sh-top"><figure><img src="/spot/assets/shabbat/candles.webp" alt="נרות שבת דולקים ליד גביע קידוש וחלות מכוסות" fetchpriority="high"><figcaption>צילום: <a href="https://commons.wikimedia.org/wiki/File:Shabbat_Candles.jpg" target="_blank" rel="noopener">Olaf.herfurth</a>, CC BY-SA 3.0</figcaption></figure>
      <div class="sh-in"><div class="wx-top"><b>${PLACES[id][0]}</b><button type="button" data-sh-pick>להחליף עיר</button></div>
        <h1>${s[0]}<span>${s[1]}</span></h1>
        <div class="sh-t"><div><b>כניסה</b><time>${clock(t.in)}</time><small>שישי, ${dayMonth(t.in)}</small></div><div><b>יציאה</b><time>${clock(t.out)}</time><small>שבת, ${dayMonth(t.out)}</small></div></div>
        <p class="sh-w"><b>${w.title}</b>${[w.portion ? w.own : '', w.heb].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</p>${NOTE[w.key] ? `<p class="sh-n">${NOTE[w.key]}</p>` : ''}
        <button type="button" class="sh-send" data-sh-send>לשלוח את השעות למשפחה</button></div></section>
      ${skyHTML(id, sat)}
      ${w.ids.length ? `<section class="sh-por">${portionHTML(w)}</section>` : ''}
      <section class="sh-tab"><h2>מה יש על השולחן?</h2><div>${TABLE.map(x => `<article class="${x[0]}">${x[3]}<h3>${x[1]}</h3><p>${x[2]}</p>${x[4]}</article>`).join('')}</div></section>
      <section class="sh-list sh-cit"><h2>השעות בכל הארץ</h2><div class="sh-r h"><span></span><span>כניסה</span><span>יציאה</span></div><div class="sh-rows">${SHOWN.map(c => { const h = hours(c, i); return `<button type="button" class="sh-r${c === id ? ' me' : ''}" data-sh-city="${c}"><b>${PLACES[c][0]}</b><time>${clock(h.in)}</time><time>${clock(h.out)}</time></button>`; }).join('')}</div></section>
      <section class="sh-list sh-nx"><h2>השבתות הבאות ב${PLACES[id][0]}</h2><div class="sh-rows">${next.map(([n, h, at]) => `<div class="sh-r"><b>${n.portion || n.own || 'שבת'}<small>${dayMonth(at)}${n.portion && n.own ? ' · ' + n.own : ''}</small></b><time>${clock(h.in)}</time><time>${clock(h.out)}</time></div>`).join('')}</div></section>
      <p class="sh-src">השעות מחושבות לפי השקיעה בכל עיר ולפי המנהג: 40 דקות לפני השקיעה בירושלים, 30 בחיפה ו־18 בשאר הערים. בין לוחות שונים ייתכן הבדל של דקה או שתיים, ולכן כדאי להדליק כמה דקות קודם.</p>`;
  }
  let drawn = '';
  function draw(){
    const page = document.getElementById('shPage'); if(!page) return;
    const open = [...page.querySelectorAll('details')].map(d => d.open), html = pageHTML(); if(html === drawn) return;
    drawn = html; page.innerHTML = html; page.querySelectorAll('details').forEach((d, i) => { d.open = !!open[i]; });
  }
  const choose = id => { FS.set('city', [id]); if(/[?&]city=/.test(location.search)) history.replaceState(null, '', location.pathname); draw(); };
  async function send(b){
    const id = city(), i = weekNow(id), t = hours(id, i), w = week(i), text = `${w.title}, ${PLACES[id][0]}\nכניסה: ${clock(t.in)}\nיציאה: ${clock(t.out)}\nשבת שלום!`, url = location.origin + location.pathname;
    try { if(navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(text + '\n' + url); b.textContent = 'הועתק. אפשר להדביק בוואטסאפ'; } } catch(e){}
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sh-pick],[data-sh-send],[data-sh-city]'); if(!b) return;
    if('shSend' in b.dataset) return send(b);
    if(b.dataset.shCity){ choose(b.dataset.shCity); scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' }); return; }
    if(window.WX) WX.load().then(() => WX.pick(() => { if(/[?&]city=/.test(location.search)) history.replaceState(null, '', location.pathname); draw(); })).catch(() => document.querySelector('.sh-cit').scrollIntoView({ behavior: 'smooth' }));
  });

  window.SHABBAT = {
    page(){ draw(); setInterval(draw, 15000); if(window.WX) WX.load().then(d => { sky = d; draw(); }).catch(() => {}); },
    time(){ const id = city(), t = hours(id, weekNow(id)); return clock(t.in); },
  };
  // the strip on the home page: from Thursday evening until Shabbat is over
  window.mountShabbat = () => {
    clearInterval(mountShabbat.t);
    const step = () => {
      const id = city(), i = weekNow(id), t = hours(id, i), w = week(i), on = t.in - Date.now() < 24 * 36e5;
      let box = document.querySelector('.sh-strip');
      if(!on){ if(box) box.remove(); return; }
      if(!box){
        const after = document.querySelector('.ny') ? document.querySelector('#home .lead') : document.getElementById('newsList'); if(!after) return;
        after.insertAdjacentHTML('afterend', '<a class="sh-strip" data-vw="0" href="/spot/shabbat"></a>'); box = document.querySelector('.sh-strip');
      }
      const html = `<img src="/spot/assets/shabbat/candles.webp" alt=""><span class="sh-sn"><b>${w.title}</b><small>${PLACES[id][0]}</small></span><span class="sh-st"><i>כניסה<time>${clock(t.in)}</time></i><i>יציאה<time>${clock(t.out)}</time></i></span>`;
      if(box.dataset.h !== html){ box.dataset.h = html; box.innerHTML = html; }
    };
    step(); mountShabbat.t = setInterval(step, 30000);
  };
})();

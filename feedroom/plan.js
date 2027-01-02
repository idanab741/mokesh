// Which story goes where on the home page. Used by the home page (home.js) and by the desk (desk.js).

// "העולם עכשיו" is what a country is busy with right now, not any story that mentions it.
// A story gets in with the mark `world` (what people there talk about, up to 3 days), and until
// a country has one, with a news story from there of the last 2 days. A country with neither is left out.
// (COUNTRIES itself is in spot.js: the reels page shows the names too)
const WORLD_ROWS = 5;                                       // countries shown before the reader chooses
const photoHTML = photoSpan;
const labelOf = a => ((SPOT.topics || []).find(t => t.id === a.topic) || {}).label || '';

/* ---------- which story goes where ---------- */
const marked = a => (a.blocks || []).includes('world');
const hoursOld = a => (Date.now() - new Date(a.created_at || 0)) / 36e5;
const hotStories = arts => arts.filter(a => a.country && a.country !== 'il' && (marked(a) ? hoursOld(a) < 72 : a.mag === 'now' && hoursOld(a) < 48))
  .sort((a, b) => marked(b) - marked(a) || new Date(b.created_at) - new Date(a.created_at));
const hotIn = (c, arts) => hotStories(arts).find(a => a.country === c.id);
// the countries with something going on, the hottest first
function worldCountries(arts){ return [...new Set(hotStories(arts).map(a => a.country))].map(id => COUNTRIES.find(c => c.id === id)).filter(Boolean); }
function chosenCountries(arts){
  const open = worldCountries(arts), mine = FS.get('countries');
  const picked = open.filter(c => mine.includes(c.id));
  return picked.length ? picked : open.slice(0, WORLD_ROWS);
}
// Topics the reader opened, saved or liked count towards "בשבילך"; with no history it is a varied mix.
function forYou(pool, n){
  const score = {};
  FS.get('reads').forEach(t => { score[t] = (score[t] || 0) + 1; });
  [...FS.get('saved'), ...FS.get('liked')].forEach(id => { const a = articleOf(id); if(a) score[a.topic] = (score[a.topic] || 0) + 2; });
  const follow = FS.get('follow');                          // magazines chosen in the settings
  const out = [], used = {};
  while(out.length < n && out.length < pool.length){
    let best = null, top = -Infinity;
    pool.forEach((a, i) => {
      if(out.includes(a)) return;
      const s = (score[a.topic] || 0) / (1 + (used[a.topic] || 0)) - (used[a.topic] || 0) * .6 - i * .01 + (follow.includes(magOf(a)?.id) ? 2 : 0);
      if(s > top){ top = s; best = a; }
    });
    out.push(best); used[best.topic] = (used[best.topic] || 0) + 1;
  }
  return out;
}
// Up to three cards of "בשבילך" can be chosen by the desk (home-you), for three days.
const deskYou = list => list.filter(a => !a.pick && (a.blocks || []).includes('home-you') && Date.now() - new Date(a.created_at || a.date || 0) < 3 * 864e5)
  .sort((a, b) => (b.rank || 3) - (a.rank || 3)).slice(0, 3);
// The home page is about what came in now: a new story gets a push that fades within hours.
const justIn = a => 3 * Math.exp(-Math.max(0, Date.now() - new Date(a.created_at || a.date || 0)) / 144e5);
const homeHeat = a => heat(a) + justIn(a);
// The editor sets the top in the desk: slot 1 is the main story, 2 to 4 are the three beside it. What was set holds
// for one hour (scripts/spot/front-hold.sql), whatever else comes in, and then gives its place back; an empty slot is filled by itself.
// The main story never goes back: the database remembers what already led (scripts/spot/lead-memory.sql) and sends it as slot 1; opener() is only for when it sent none.
// A very big security report (rank 5) that came after the editor's choice is offered to the editor in the desk (newerSecurity).
// The editor's definition of a main story: security, a serious impact on life in Israel (lead:life), a big political
// event (lead:politics) or a dramatic event that just happened (lead:drama). The database chooses among those.
const isFresh = a => Date.now() - new Date(a.created_at || a.date || 0) < 432e5;
const isLead = a => (a.blocks || []).includes('home-lead') && isFresh(a);
const isSecurity = a => { const b = a.blocks || []; return a.mag === 'now' && isFresh(a) && (b.includes('security') || (b.includes('now-1') && b.some(x => /^live:.*(איראן|לבנון|חיזבאללה|עזה|חמאס|תימן|סוריה)/.test(x)))); };
const byHeat = (a, b) => homeHeat(b) + shownCost(b) - homeHeat(a) - shownCost(a);   // a refresh does not move the big news from the top; only the leisure place changes
function opener(list){
  const can = list.filter(a => !a.pick && a.photo), now = can.filter(a => a.mag === 'now' && isFresh(a));
  const from = [now.filter(a => isSecurity(a) || (a.blocks || []).some(b => b.startsWith('lead:'))), can.filter(isLead), now].find(l => l.length) || [];
  return [...from].sort(byHeat)[0] || can[0];
}
// The three beside it, each place with its own kind: two pieces of today's news, then travel or leisure at the bottom.
const LEISURE = { go: 1, bite: 0, frame: 0, echo: 0, life: 0 };
function underLead(list){
  // the two news places only move forward: the big ones by the hour they came in, never by a score that rises and falls
  // and a big one gives its place to newer news after three hours
  const big = a => (a.rank || 3) >= 4 && Date.now() - new Date(a.created_at) < 108e5 ? 1 : 0;
  // the editor's rule: beside the main story go court, politics, investigations and the wider world (home-news). Anything else in NOW only when there are none
  const hard = a => (a.blocks || []).includes('home-news') && Date.now() - new Date(a.created_at) < 288e5 ? 1 : 0;
  const news = list.filter(a => a.mag === 'now' && isFresh(a)).sort((a, b) => hard(b) - hard(a) || (hard(a) ? 0 : big(b) - big(a)) || new Date(b.created_at) - new Date(a.created_at)), rest = list.filter(a => a.mag !== 'now');
  const fun = rest.filter(a => a.mag in LEISURE && a.photo).sort((a, b) => homeHeat(b) + LEISURE[b.mag] - homeHeat(a) - LEISURE[a.mag])[0];
  const more = rest.filter(a => a !== fun);
  return { 2: news[0] || more.shift(), 3: news[1] || more.shift(), 4: fun || more.shift() };
}
// "5 דקות פנויות?" holds only long stories: the ones the desk marked (home-long) first, then the longest
// there are. A story under three minutes never gets in, and with fewer than three the block stays hidden.
const LONG_MIN = 3;
function longReads(list){
  const desk = a => (a.blocks || []).includes('home-long') ? 1 : 0;
  return list.filter(a => a.photo && readTime(a) >= LONG_MIN).sort((a, b) => desk(b) - desk(a) || readTime(b) - readTime(a)).slice(0, 5);
}
// "בחירת העורך": a story the editor marked (pick) holds the place for a day. After that the place changes
// by itself every four hours, between the longest full stories of the last days. All were approved by the editor.
const PICK_HOURS = 4;
function editorPick(list){
  const age = a => Date.now() - new Date(a.created_at || a.date || 0), marked = list.find(a => a.pick && age(a) < 864e5);
  if(marked) return marked;
  const can = list.filter(a => a.photo && (a.rank || 3) >= 4 && a.mag !== 'now' && age(a) < 3 * 864e5 && !(a.blocks || []).includes('home-long'))
    .sort((a, b) => readTime(b) - readTime(a) || (a.id < b.id ? -1 : 1)).slice(0, 12);
  return can[Math.floor(Date.now() / (PICK_HOURS * 36e5)) % (can.length || 1)];
}
function planHome(arts){
  let left = mixed(arts, homeHeat);
  const seen = new Set();                                   // photos already on the page: no section shows one again
  const take = list => { list.forEach(a => seen.add(photoKey(a))); left = left.filter(a => !list.includes(a) && !(a.photo && seen.has(photoKey(a)))); return list; };
  const set = {}; (SPOT.front || []).forEach(f => { const a = arts.find(x => x.id === f.article_id); if(a) set[f.slot] = a; });
  // a story of the whole day keeps the lowest of the three small places (home-side) until its hour (parts.until), unless the editor chose another
  const side = arts.find(a => (a.blocks || []).includes('home-side') && new Date((a.parts || {}).until || 0) > new Date());
  if(side && !set[4] && !Object.values(set).includes(side)) set[4] = side;
  const placed = Object.values(set), free = left.filter(a => !placed.includes(a));
  const first = set[1] || opener(free), live = liveEvents(arts), running = live.flatMap(e => e.list), chosen = deskYou(free.filter(a => a !== first && !running.includes(a)));
  const auto = underLead(onePhoto(free.filter(a => !a.pick && a !== first && !chosen.includes(a) && !running.includes(a)), new Set([first, ...placed].filter(Boolean).map(photoKey))));
  // while a war leads the page, the three beside it are its own newest stories too, not yesterday's leisure: the big ones of the last three hours first
  const event = first && isSecurity(first) && live.find(e => e.list.includes(first));
  if(event){
    const big = a => (a.rank || 3) >= 4 && Date.now() - new Date(a.created_at) < 108e5 ? 1 : 0;
    const own = onePhoto(event.list.filter(a => a !== first && a.photo && isFresh(a) && !placed.includes(a)).sort((a, b) => big(b) - big(a) || new Date(b.created_at) - new Date(a.created_at) || (b.rank || 3) - (a.rank || 3)), new Set([first, ...placed].filter(Boolean).map(photoKey)));
    if(own.length >= 3) [2, 3, 4].forEach((n, k) => auto[n] = own[k]);
  }
  const lead = take([first, ...[2, 3, 4].map(n => set[n] || auto[n])].filter(Boolean));
  take(running);
  const open = left.filter(a => !chosen.includes(a) && !a.pick);
  const world = chosenCountries(open).map(c => ({ c, a: take([hotIn(c, left.filter(a => open.includes(a)))].filter(Boolean))[0] })).filter(w => w.a);
  const five = take(longReads(onePhoto(left.filter(a => !chosen.includes(a) && !a.pick), new Set(chosen.map(photoKey)))));
  const mine = take(chosen);
  const pick = take([editorPick(left)].filter(Boolean))[0];
  const you = take(forYou(onePhoto(left), 5 - mine.length));
  mine.forEach((a, i) => you.splice([0, 1, 3][i], 0, a));     // the reader's own stories stay between the desk's
  const hot = take(onePhoto(left).slice(0, 8));
  return { lead, live, pick, world, you: you.length > 2 ? you : [], five: five.length > 2 ? five : [], hot, more: onePhoto(left).slice(0, 6) };
}
const newerSecurity = (arts, id, at) => arts.find(a => a.id !== id && a.photo && a.rank === 5 && isSecurity(a) && new Date(a.created_at) > new Date(at));

/* ---------- the top as it is set this very moment ---------- */
// Read straight from the database, past every copy on the way, so a choice in the desk is on open pages within seconds.
const frontKey = f => (f || []).map(x => x.slot + ':' + x.article_id).join('|');
async function askFront(){
  const r = await fetch('https://tbnhqvabnzuxaxtrlmkg.supabase.co/rest/v1/spot_top?select=slot,article_id,at&order=slot', { cache:'no-store', headers:{ apikey:'sb_publishable_uTj27DrHLr05T-dBY12jMw_6ZVa0WDj' } });
  if(!r.ok) throw new Error('front ' + r.status);
  return r.json();
}
// Puts the current choice into data (what the page holds), with any story the page does not have yet; true when it changed.
async function syncFront(data){
  const now = await askFront(), miss = now.map(f => f.article_id).filter(id => !data.articles.some(a => a.id === id));
  if(frontKey(now) === frontKey(data.front)) return false;
  if(miss.length) data.articles.push(...((await askSpot('?ids=' + miss.map(encodeURIComponent).join(',') + '&fresh=' + Math.floor(Date.now() / 15000))).articles || []));
  data.front = now; return true;
}
// Before the first drawing: a copy kept on the way may hold the top of a few minutes ago, and must not flash it. Waits up to a second.
const topFirst = () => Promise.race([syncFront(SPOT).catch(() => {}), new Promise(r => setTimeout(r, 1000))]);

-- The flashes (מבזקים): short updates, apart from FEED's own stories. The feeds are only leads: a row is
-- shown once `said` holds the same news in our own words (update spot_flash set said = '...' where id = ...);
-- the table refuses five words in a row from the source. Twice a minute spot_flash_tick() lays the answers that came from the
-- feeds on the table, and once a minute it asks the feeds again. /api/spot-flash shows them.
-- To take one off the site:  update spot_flash set hidden = true where id = ...
-- To stop them all:          select cron.unschedule('flow-flash')
create table if not exists public.spot_flash (
  id bigint generated always as identity primary key,
  url text not null unique, title text not null, topic text not null, source text not null,
  at timestamptz not null, seen_at timestamptz not null default now(), hidden boolean not null default false,
  said text, said_at timestamptz);
create index if not exists spot_flash_at on public.spot_flash (at desc);
alter table public.spot_flash enable row level security;
create policy spot_flash_public_read on public.spot_flash for select to anon, authenticated using (not hidden and said is not null);
revoke all on public.spot_flash from anon, authenticated;                                       -- the source's own headline never leaves
grant select (id, said, said_at, source, url, at, hidden) on public.spot_flash to anon, authenticated;

-- picky: a feed that also carries columns and analysis; only what reads like news passes
create table if not exists public.spot_flash_feeds (
  url text primary key, source text not null, topic text not null, picky boolean not null default false,
  active boolean not null default true, asked bigint, asked_at timestamptz, ok_at timestamptz, note text,
  every int not null default 50);                                                                         -- seconds between two readings
alter table public.spot_flash_feeds enable row level security;
insert into public.spot_flash_feeds (url, source, topic, picky) values
  ('https://www.ynet.co.il/Integration/StoryRss1854.xml', 'ynet', 'news', false),
  ('https://www.ynet.co.il/Integration/StoryRss6.xml', 'ynet', 'money', true),
  ('https://www.ynet.co.il/Integration/StoryRss3.xml', 'ynet', 'sport', true),
  ('https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=2', 'גלובס', 'money', true),
  ('https://www.ynet.co.il/Integration/StoryRss2.xml', 'ynet', 'news', true),
  ('https://www.ynet.co.il/Integration/StoryRss538.xml', 'ynet', 'entertainment', true),
  ('https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=9917', 'גלובס', 'news', true),
  ('https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=585', 'גלובס', 'money', true),
  ('https://www.inn.co.il/Rss.aspx', 'ערוץ 7', 'news', false)
on conflict (url) do nothing;
-- Not here on purpose: Walla (its feed is for non-commercial use only), The Times of Israel and Maariv (they refuse automated readers).
insert into public.spot_flash_feeds (url, source, topic, picky, every) values
  ('https://www.srugim.co.il/feed', 'סרוגים', 'news', true, 110),
  ('https://api.axios.com/feed/', 'Axios', 'news', true, 300),
  ('https://www.cbsnews.com/latest/rss/main', 'CBS News', 'news', true, 110),
  ('https://feeds.nbcnews.com/nbcnews/public/news', 'NBC News', 'news', true, 110),
  ('https://moxie.foxnews.com/google-publisher/world.xml', 'Fox News', 'news', true, 300),
  ('https://rss.politico.com/politics-news.xml', 'Politico', 'news', true, 600),
  ('https://www.aljazeera.com/xml/rss/all.xml', 'אל-ג׳זירה', 'news', true, 110),
  ('https://www.france24.com/en/rss', 'France 24', 'news', true, 170),
  ('https://www.euronews.com/rss', 'Euronews', 'news', true, 110),
  ('https://www.tmz.com/rss.xml', 'TMZ', 'entertainment', true, 170),
  ('https://variety.com/feed/', 'Variety', 'entertainment', true, 170)
on conflict (url) do nothing;

create or replace function public.spot_flash_text(s text) returns text language sql immutable set search_path = '' as $f$
  select btrim(regexp_replace(regexp_replace(replace(replace(replace(replace(replace(replace(replace(
    regexp_replace(regexp_replace(regexp_replace(coalesce(s, ''), '<!\[CDATA\[|\]\]>', '', 'g'), '&#(0?39|821[67]|x27|x2019);', '''', 'g'), '&#(822[01]|0?34);', '"', 'g'),
    '&#8211;', '-'), '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&apos;', ''''), '&nbsp;', ' '), '&amp;', '&'),
    '<[^>]*>', ' ', 'g'), '\s+', ' ', 'g')) $f$;

-- the words that carry a headline, without the letter Hebrew glues to their front
create or replace function public.spot_flash_words(s text) returns text[] language sql immutable set search_path = '' as $f$
  select coalesce(array_agg(distinct case when length(w) >= 5 then regexp_replace(w, '^[והבלכמש]', '') else w end), '{}')
  from regexp_split_to_table(regexp_replace(s, '["''״׳]', '', 'g'), '[^א-תa-zA-Z0-9]+') w where length(w) >= 3 $f$;

-- How much a lead weighs. 1 = breaking, 2 = important, 3 = the rest. `echo` = other desks that told the same story since.
alter table public.spot_flash add column if not exists echo text[] not null default '{}', add column if not exists level smallint not null default 3;
-- A story people tell each other, though nobody was hurt: a denial, a split, a lawsuit, an apology, a leaked tape. Never below level 2.
create or replace function public.spot_flash_talk(t text) returns boolean language sql immutable set search_path = '' as $f$
  select t !~ '^(סקר|מדד) |^נתניהו' and (t ~ 'מכחיש|הכחיש|התגרש|גירוש|נפרד(ו|ה)? |התארס|מאורס|התחתנ|חתונה|בהריון|הריון|תובע|תבע|התנצל|הודלף|הוקלט|הקלטה|פליטת|סערה|נחשפ|חושפ?ף|חושפת|התוודה|סקנדל|שערורי|פוטר|מסתורי|נעלם|נעלמה|(^| )שיא '
    or t ~* '\m(den(y|ies|ied)|divorc\w*|splits?|engaged|married|marries|wedding|pregnant|dating|lawsuit|sues|sued|fired|apologi\w+|leaked|slams|feud|cheat\w*|secret|scandal|stolen|missing|viral|bizarre|record|first ever|on leave|reunite\w*|quits)\M') $f$;
revoke all on function public.spot_flash_talk(text) from public, anon, authenticated;
alter table public.spot_flash add column if not exists talk boolean generated always as (public.spot_flash_talk(title)) stored;
create or replace function public.spot_flash_level(t text, echo text[]) returns smallint language sql immutable set search_path = '' as $f$
  with p as (select
      case when t ~ 'הרוג|נהרג|נרצח|נספ[הו]|פיגוע|יירוט|אזעק|חוסל|חיסול|מת בגיל|הלך לעולמו|הלכה לעולמה|רעידת אדמה|צונאמי|התרסק|קרס|הפסקת אש|הכריז[הו]? מלחמה|מצב חירום|חטופ|שיגור|התפטר|הודח|פורש'
             or t ~* '\m(killed|dead|dies|died|attack|earthquake|tsunami|crash(es|ed)?|explosion|ceasefire|resigns?|assassinat|shooting|state of emergency|breaking)' then 3 else 0 end
    + case when t ~ 'תקף|תקפ|תקיפה|מתקפה|לתקוף|השמיד|ירי|ירו |חילופי אש|טיל|כטב|פיצוץ|פינוי|כוננות|קבינט|פיקוד העורף|הצנזורה|נעצר|פסק דין|הורשע|שביתה|שריפה|סופה|שיטפון|עסקה|אקזיט|ריבית'
             or t ~* '\m(strikes?|missiles?|drones?|troops|arrest(s|ed)?|verdict|guilty|evacuat|wildfire|hurricane|sanctions|deal|recall|outage)\M' then 2 else 0 end
    + case when t ~ 'טראמפ|איראן|חיזבאללה|לבנון|סוריה|עזה|חמאס|צה["״]?ל|ראש הממשלה|רה["״]מ|פוטין|ארה["״]ב'
             or t ~* '\m(trump|iran|israeli?|hezbollah|gaza|lebanon|putin|white house)\M' then 1 else 0 end
    + 2 * cardinality(echo)
    - case when t ~ '^[^:|]{2,34}: ["״]|["״]$|^["״]|\?$|^צפו|^תיעוד|^שידור חי' then 2 else 0 end                 -- somebody said something
    - case when t ~ '(רוכב|הולך רגל|קורקינט).*(נפצע|בינוני|קל)' then 2 else 0 end as n)
  select (case when n >= 5 then 1 when n >= 3 or public.spot_flash_talk(t) then 2 else 3 end)::smallint from p $f$;
revoke all on function public.spot_flash_level(text, text[]) from public, anon, authenticated;

-- When a source changes a headline we already told. After another look: a new said, or recheck = null if ours still holds.
alter table public.spot_flash add column if not exists recheck timestamptz;
create or replace function public.spot_flash_numbers(t text) returns text[] language sql immutable set search_path = '' as $f$
  select array(select m[1] from regexp_matches(coalesce(t, ''), '(\d+)', 'g') m order by 1) $f$;
revoke all on function public.spot_flash_numbers(text) from public, anon, authenticated;
-- One number for whoever waits to write: how many heavy leads of the last 45 minutes nobody has said or put aside (hidden) yet.
create or replace function public.spot_pulse() returns json language sql stable security definer set search_path = '' as $f$
  select json_build_object('now', count(*) filter (where level = 1), 'soon', count(*) filter (where level = 2), 'last', coalesce(max(id), 0))
  from public.spot_flash where (said is null and seen_at > now() - interval '45 minutes' or recheck > now() - interval '45 minutes') and not hidden and level < 3 and at > now() - interval '3 hours' $f$;
revoke all on function public.spot_pulse() from public;
grant execute on function public.spot_pulse() to anon, authenticated;

create or replace function public.spot_flash_tick() returns text language plpgsql security definer set search_path = '' as $f$
declare f record; r record; e bigint; i text; t text; u text; d timestamptz; w text[]; n int := 0; k int := 0; begin
  for f in select * from public.spot_flash_feeds where active and asked is not null loop
    select status_code, content, error_msg into r from net._http_response where id = f.asked;
    if not found then continue; end if;
    k := k + 1; delete from net._http_response where id = f.asked;                                      -- some feeds are heavy, and the project is small
    if r.status_code is distinct from 200 then
      update public.spot_flash_feeds set asked = null, note = left(coalesce(r.error_msg, 'HTTP ' || r.status_code), 200) where url = f.url; continue;
    end if;
    begin
      for i in select m[1] from regexp_matches(r.content, '<item>(.*?)</item>', 'g') m limit 30 loop
        begin
          t := public.spot_flash_text(substring(i from '<title>(.*?)</title>'));
          u := public.spot_flash_text(substring(i from '<link>(.*?)</link>'));
          d := least(public.spot_flash_text(coalesce(substring(i from '<pubDate>(.*?)</pubDate>'), substring(i from '<dc:date>(.*?)</dc:date>')))::timestamptz, now());
        exception when others then continue; end;
        if u !~ '^https://' or u ~ '/(video|videos|podcasts?|programmes?)/' or length(t) not between (case when t ~ 'אזעק(ה|ות)|שיגורים|התרע(ה|ות)|לצאת מה' then 10 else 18 end) and 130 or d is null or d < now() - interval '24 hours' then continue; end if;
        if t ~ '^אנשי השנה|תוכן (שיווקי|ממומן|מקודם|פרסומי)|^(בשיתוף|בחסות) ' then continue; end if;   -- paid series, not news
        if f.picky and (length(t) < 32 or t ~ '[?!|…]' or t ~ '^["''״]' or t ~ '(^|[ :])(למה|איך|מה|כמה|מדוע|האם|כך|הכירו|דעה|פרשנות|זה|זמן) ') then continue; end if;
        if exists (select 1 from public.spot_flash x where x.url = u) then
          -- the desk there changed its headline: ours stays up and asks for another look (recheck). It comes down only if a number changed, or if theirs now reads like ours.
          update public.spot_flash x set title = t, recheck = now(), level = public.spot_flash_level(t, x.echo),
            said = case when public.spot_flash_numbers(t) = public.spot_flash_numbers(x.title) and btrim(x.said) <> btrim(t) and not public.spot_flash_copied(x.said, t) then x.said end
            where x.url = u and x.title <> t; continue;
        end if;
        w := public.spot_flash_words(t);
        select x.id into e from public.spot_flash x                                                      -- told already, by another desk: the story grows (a siren is never an old story)
             cross join lateral (select public.spot_flash_words(x.title) xw) a
             cross join lateral (select count(*) c from unnest(w) q where q = any(a.xw)) b
             where t !~ 'אזעק(ה|ות)|זוהו שיגורים|התרע(ה|ות) מקדימ|לצאת מהמרחב|הסתיים האירוע|האירוע הסתיים' and x.source <> f.source and x.at between d - interval '6 hours' and d + interval '6 hours'
               and b.c >= 3 and b.c * 2 >= least(cardinality(w), cardinality(a.xw)) order by b.c desc limit 1;
        if found then
          update public.spot_flash x set echo = x.echo || f.source, level = public.spot_flash_level(x.title, x.echo || f.source) where x.id = e and f.source <> all(x.echo); continue;
        end if;
        insert into public.spot_flash (url, title, topic, source, at, level) values (u, t, f.topic, f.source, d, public.spot_flash_level(t, '{}')) on conflict (url) do nothing;
        n := n + 1;
      end loop;
      update public.spot_flash_feeds set asked = null, ok_at = now(), note = null where url = f.url;
    exception when others then update public.spot_flash_feeds set asked = null, note = left(sqlerrm, 200) where url = f.url; end;
  end loop;
  -- asks again once a minute; an answer that never came is given up after two
  update public.spot_flash_feeds x set asked_at = now(), asked = net.http_get(url := x.url,
      headers := '{"User-Agent":"SpotBot/1.0 (+content discovery; contact via site)","Accept":"application/rss+xml, application/xml, text/xml"}'::jsonb, timeout_milliseconds := 15000)
    where active and (asked_at is null or asked_at < now() - make_interval(secs => every)) and (asked is null or asked_at < now() - interval '2 minutes');
  if extract(minute from now()) = 7 then                                                                -- the clock's own diary, two runs a minute
    delete from cron.job_run_details where jobid in (select jobid from cron.job where jobname = 'flow-flash') and end_time < now() - interval '6 hours';
  end if;
  return k || ' feeds, ' || n || ' new';
end $f$;
revoke all on function public.spot_flash_tick() from public, anon, authenticated;
revoke all on function public.spot_flash_text(text), public.spot_flash_words(text) from public, anon, authenticated;
-- true when five words in a row of ours stand in theirs
create or replace function public.spot_flash_copied(ours text, theirs text) returns boolean language sql immutable set search_path = '' as $f$
  with w as (select array_remove(regexp_split_to_array(regexp_replace(ours, '["''״׳]', '', 'g'), '[^א-תa-zA-Z0-9]+'), '') o,
                    ' ' || array_to_string(array_remove(regexp_split_to_array(regexp_replace(theirs, '["''״׳]', '', 'g'), '[^א-תa-zA-Z0-9]+'), ''), ' ') || ' ' t)
  select coalesce(bool_or(position(' ' || array_to_string(o[i:i+4], ' ') || ' ' in t) > 0), false) from w, generate_series(1, greatest(cardinality(o) - 4, 0)) i $f$;
create or replace function public.spot_flash_own() returns trigger language plpgsql set search_path = '' as $f$ begin
  if new.said is null then new.said_at := null; return new; end if;
  if tg_op = 'UPDATE' and new.said is not distinct from old.said then return new; end if;
  if length(new.said) not between 12 and 90 then raise exception 'flash %: 12 to 90 letters', new.id; end if;
  if btrim(new.said) = btrim(new.title) or public.spot_flash_copied(new.said, new.title) then raise exception 'flash %: copied from the source, say it in our words', new.id; end if;
  new.said_at := now(); new.recheck := null; return new;
end $f$;
create or replace trigger spot_flash_own before insert or update on public.spot_flash for each row execute function public.spot_flash_own();
revoke all on function public.spot_flash_copied(text, text), public.spot_flash_own() from public, anon, authenticated;

select cron.schedule('flow-flash', '30 seconds', 'select public.spot_flash_tick()');

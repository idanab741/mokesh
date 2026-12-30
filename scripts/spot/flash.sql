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
  active boolean not null default true, asked bigint, asked_at timestamptz, ok_at timestamptz, note text);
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

create or replace function public.spot_flash_text(s text) returns text language sql immutable set search_path = '' as $f$
  select btrim(regexp_replace(regexp_replace(replace(replace(replace(replace(replace(replace(replace(
    regexp_replace(coalesce(s, ''), '<!\[CDATA\[|\]\]>', '', 'g'),
    '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&apos;', ''''), '&#39;', ''''), '&nbsp;', ' '), '&amp;', '&'),
    '<[^>]*>', ' ', 'g'), '\s+', ' ', 'g')) $f$;

-- the words that carry a headline, without the letter Hebrew glues to their front
create or replace function public.spot_flash_words(s text) returns text[] language sql immutable set search_path = '' as $f$
  select coalesce(array_agg(distinct case when length(w) >= 5 then regexp_replace(w, '^[והבלכמש]', '') else w end), '{}')
  from regexp_split_to_table(regexp_replace(s, '["''״׳]', '', 'g'), '[^א-תa-zA-Z0-9]+') w where length(w) >= 3 $f$;

create or replace function public.spot_flash_tick() returns text language plpgsql security definer set search_path = '' as $f$
declare f record; r record; i text; t text; u text; d timestamptz; w text[]; n int := 0; k int := 0; begin
  for f in select * from public.spot_flash_feeds where active and asked is not null loop
    select status_code, content, error_msg into r from net._http_response where id = f.asked;
    if not found then continue; end if;
    k := k + 1;
    if r.status_code is distinct from 200 then
      update public.spot_flash_feeds set asked = null, note = left(coalesce(r.error_msg, 'HTTP ' || r.status_code), 200) where url = f.url; continue;
    end if;
    begin
      for i in select m[1] from regexp_matches(r.content, '<item>(.*?)</item>', 'g') m limit 30 loop
        begin
          t := public.spot_flash_text(substring(i from '<title>(.*?)</title>'));
          u := public.spot_flash_text(substring(i from '<link>(.*?)</link>'));
          d := least(public.spot_flash_text(substring(i from '<pubDate>(.*?)</pubDate>'))::timestamptz, now());
        exception when others then continue; end;
        if u !~ '^https://' or length(t) not between 18 and 130 or d is null or d < now() - interval '24 hours' then continue; end if;
        if t ~ '^אנשי השנה|תוכן (שיווקי|ממומן|מקודם|פרסומי)|^(בשיתוף|בחסות) ' then continue; end if;   -- paid series, not news
        if f.picky and (length(t) < 32 or t ~ '[?!|…]' or t ~ '^["''״]' or t ~ '(^|[ :])(למה|איך|מה|כמה|מדוע|האם|כך|הכירו|דעה|פרשנות|זה|זמן) ') then continue; end if;
        if exists (select 1 from public.spot_flash x where x.url = u) then
          update public.spot_flash x set title = t, said = null where x.url = u and x.title <> t; continue;   -- the desk there corrected it: say it again
        end if;
        w := public.spot_flash_words(t);
        if exists (select 1 from public.spot_flash x                                                     -- told already, by another desk
             cross join lateral (select public.spot_flash_words(x.title) xw) a
             cross join lateral (select count(*) c from unnest(w) q where q = any(a.xw)) b
             where x.source <> f.source and x.at between d - interval '6 hours' and d + interval '6 hours'
               and b.c >= 3 and b.c * 2 >= least(cardinality(w), cardinality(a.xw))) then continue; end if;
        insert into public.spot_flash (url, title, topic, source, at) values (u, t, f.topic, f.source, d) on conflict (url) do nothing;
        n := n + 1;
      end loop;
      update public.spot_flash_feeds set asked = null, ok_at = now(), note = null where url = f.url;
    exception when others then update public.spot_flash_feeds set asked = null, note = left(sqlerrm, 200) where url = f.url; end;
  end loop;
  -- asks again once a minute; an answer that never came is given up after two
  update public.spot_flash_feeds x set asked_at = now(), asked = net.http_get(url := x.url,
      headers := '{"User-Agent":"SpotBot/1.0 (+content discovery; contact via site)","Accept":"application/rss+xml, application/xml, text/xml"}'::jsonb, timeout_milliseconds := 15000)
    where active and (asked_at is null or asked_at < now() - interval '50 seconds') and (asked is null or asked_at < now() - interval '2 minutes');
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
  if tg_op = 'UPDATE' and new.said is not distinct from old.said and new.title = old.title then return new; end if;
  if length(new.said) not between 12 and 90 then raise exception 'flash %: 12 to 90 letters', new.id; end if;
  if btrim(new.said) = btrim(new.title) or public.spot_flash_copied(new.said, new.title) then raise exception 'flash %: copied from the source, say it in our words', new.id; end if;
  new.said_at := now(); return new;
end $f$;
create or replace trigger spot_flash_own before insert or update on public.spot_flash for each row execute function public.spot_flash_own();
revoke all on function public.spot_flash_copied(text, text), public.spot_flash_own() from public, anon, authenticated;

select cron.schedule('flow-flash', '30 seconds', 'select public.spot_flash_tick()');

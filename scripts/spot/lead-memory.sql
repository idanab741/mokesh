-- The main story of the home page has a memory: once a story led and gave its place, the site never brings it back by itself.
-- A story with parts.lead_until (a time in UTC) keeps the top until then; only breaking news (NOW, rank 5) that came after it takes its place.
-- Runs every 30 seconds (cron job flow-lead). The site and the desk read the result from spot_top.
create table if not exists public.spot_lead (article_id text primary key references public.spot_articles(id) on delete cascade, at timestamptz not null default now());
alter table public.spot_lead enable row level security;
create policy "read the lead" on public.spot_lead for select to anon, authenticated using (true);
grant select on public.spot_lead to anon, authenticated;
create or replace function public.spot_lead_tick() returns void language plpgsql security definer set search_path to '' as $f$
declare pin text; cur record; nxt text; alarm text;
begin
  perform pg_advisory_xact_lock(771204);
  select l.article_id, l.at, a.rank, a.created_at, (coalesce(a.blocks,'{}') @> '{security}' and a.mag = 'now') sec,
      coalesce((a.parts->>'lead_until')::timestamptz > now(), false) held,
      (a.mag = 'now' and a.rank < 5 and coalesce(a.blocks,'{}') @> '{now-5}' and not coalesce(a.blocks,'{}') @> '{now-4}') far into cur
    from public.spot_lead l join public.spot_articles a on a.id = l.article_id and a.status = 'published' order by l.at desc limit 1;
  select f.article_id into pin from public.spot_front f join public.spot_articles a on a.id = f.article_id and a.status = 'published'
    where f.slot = 1 and f.at > now() - interval '1 hour';
  if pin is not null then                                   -- the editor's choice leads, and is remembered
    if cur.article_id is distinct from pin then
      insert into public.spot_lead values (pin, now()) on conflict (article_id) do update set at = excluded.at;
    end if;
    return;
  end if;
  -- the editor's rule: when there is a security report it always leads. Nothing else takes its place for 12 hours, except another security report or a huge story (rank 5)
  select a.id into alarm from public.spot_articles a
    where a.status = 'published' and a.mag = 'now' and a.rank = 5 and coalesce(a.blocks,'{}') @> '{security}' and a.photo->>'url' is not null
      and a.created_at > now() - interval '12 hours' and a.created_at <= now() order by a.created_at desc limit 1;
  if alarm is not null and not coalesce(cur.sec, false) and not coalesce(cur.held, false) and coalesce(cur.rank, 0) < 5 then
    insert into public.spot_lead values (alarm, now()) on conflict (article_id) do update set at = excluded.at;
    return;
  end if;
  select a.id into nxt from public.spot_articles a
    where a.status = 'published' and a.photo->>'url' is not null
      and (a.rank >= 4 or (a.rank = 3 and a.mag = 'now' and cur.at < now() - interval '4 hours' and not coalesce(a.blocks,'{}') @> '{quiet}'))  -- an ordinary story leads only after four hours without a big one
      and (a.mag = 'now' or coalesce(a.blocks,'{}') @> '{home-lead}') and not coalesce(a.blocks,'{}') @> '{home-side}'
      and (a.mag <> 'now' or a.rank = 5 or coalesce(a.blocks,'{}') @> '{now-4}' or not coalesce(a.blocks,'{}') @> '{now-5}')  -- news from abroad leads only when it is huge (rank 5): the top is for what matters in Israel
      and a.created_at > now() - interval '4 hours' and a.created_at <= now()
      and (cur.article_id is null or cur.far or a.created_at > cur.created_at)                    -- only forward
      and not exists (select 1 from public.spot_lead l where l.article_id = a.id)      -- never one that already led
      and not exists (select 1 from public.spot_front f where f.article_id = a.id and f.at > now() - interval '1 hour')
      and (not coalesce(cur.held, false) or (a.mag = 'now' and a.rank = 5))
      and (alarm is null or a.rank = 5 or (a.mag = 'now' and coalesce(a.blocks,'{}') @> '{security}'))
      and (cur.article_id is null or cur.held or cur.far
        or (coalesce(a.blocks,'{}') @> '{security}' and a.mag = 'now' and (a.rank = 5 or not cur.sec or cur.at < now() - interval '45 minutes'))
        or (not cur.sec and (a.rank > cur.rank or cur.at < now() - interval '45 minutes'))
        or cur.at < now() - interval '4 hours')                                        -- security keeps the top, up to four hours without anything new
    order by (coalesce(a.blocks,'{}') @> '{security}' and a.mag = 'now') desc, a.rank desc, (coalesce(a.blocks,'{}') @> '{now-1}') desc, a.created_at desc limit 1;
  if nxt is not null then insert into public.spot_lead values (nxt, now()); end if;
end $f$;
revoke all on function public.spot_lead_tick() from public, anon, authenticated;
-- what is at the top right now: the editor's choices, and the main story when the editor chose none
create or replace view public.spot_top with (security_invoker = true) as
  select slot::int slot, article_id, at from public.spot_front where at > now() - interval '1 hour'
  union all
  select 1, l.article_id, l.at from (select article_id, at from public.spot_lead order by at desc limit 1) l
   where not exists (select 1 from public.spot_front f where f.at > now() - interval '1 hour' and (f.slot = 1 or f.article_id = l.article_id));
grant select on public.spot_top to anon, authenticated;
select cron.schedule('flow-lead', '30 seconds', 'select public.spot_lead_tick()');

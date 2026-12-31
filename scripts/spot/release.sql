-- The magazines are written in a few rounds a day and go up one by one. A finished story is saved with
-- status = 'waiting' and go_at = now() (or a later time, when it must not go up before it).
-- Every 6 minutes, 07:00 to 01:00 in Israel, one of them is published: what is new first, and not twice in a row from one magazine.
-- A waiting story with no go_at is never published here: it waits for the editor.
alter table public.spot_articles add column if not exists go_at timestamptz;

create or replace function public.spot_release() returns text language plpgsql security definer set search_path = '' as $$
declare v_id text; v_prev text;
begin
  if extract(hour from now() at time zone 'Asia/Jerusalem') between 1 and 6 then return null; end if;
  select a.mag into v_prev from public.spot_articles a where a.status = 'published' and a.mag <> 'now' order by a.created_at desc limit 1;
  select a.id into v_id from public.spot_articles a
    where a.status = 'waiting' and a.go_at <= now() and a.photo is not null
    order by (a.mag is not distinct from v_prev), ('when:new' = any (coalesce(a.blocks, '{}'))) desc, a.go_at, a.id
    limit 1 for update skip locked;
  if v_id is null then return null; end if;
  update public.spot_articles a set status = 'published', created_at = now(), ok_at = now() where a.id = v_id;
  return v_id;
end $$;
revoke all on function public.spot_release() from public, anon, authenticated;

select cron.schedule('flow-release', '*/6 * * * *', 'select public.spot_release()');
-- The desk (spot_admin_list) returns go_at and lists the waiting stories by their hour (migration spot_desk_go_time).

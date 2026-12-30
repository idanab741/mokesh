-- Every change of the top stories on the home page, so we can learn what the editor puts there. spot_front holds only the present.
create table if not exists public.spot_front_log (id bigint generated always as identity primary key, slot int, was text, now text, at timestamptz not null default now());
alter table public.spot_front_log enable row level security;
revoke all on public.spot_front_log from anon, authenticated;
create or replace function public.spot_front_note() returns trigger language plpgsql security definer set search_path = '' as $f$ begin
  if tg_op = 'UPDATE' and new.article_id is not distinct from old.article_id then return null; end if;
  insert into public.spot_front_log (slot, was, now) values (
    case when tg_op = 'DELETE' then old.slot else new.slot end, case when tg_op <> 'INSERT' then old.article_id end, case when tg_op <> 'DELETE' then new.article_id end);
  return null; end $f$;
revoke all on function public.spot_front_note() from public, anon, authenticated;
create or replace trigger spot_front_note after insert or update or delete on public.spot_front for each row execute function public.spot_front_note();

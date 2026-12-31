-- A published story keeps the hour it first went up. An update inside it doesn't send it back to the top.
-- Only an all-day live story (its id ends in -live or has -live- in it) may move forward.
create or replace function public.spot_keep_time() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'published' and new.status = 'published' and new.created_at > old.created_at and new.id !~ '-live(-|$)' then
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
create or replace trigger spot_keep_time before update of created_at on public.spot_articles for each row execute function public.spot_keep_time();

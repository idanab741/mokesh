-- What the editor's page (mokesh-vercel/spot/desk.js) asks beyond the list itself.
-- Every function first checks the editor's session (spot_admin_ok) and otherwise returns nothing.
create or replace function public.spot_admin_board(p_s text) returns json language plpgsql security definer set search_path to '' as $f$
declare d0 timestamptz := date_trunc('day', now() at time zone 'Asia/Jerusalem') at time zone 'Asia/Jerusalem';
begin
  if not public.spot_admin_ok(p_s) then return json_build_object('error','enter'); end if;
  return json_build_object(
    'total', (select json_build_object('up', count(*), 'stories', count(*) filter (where rank >= 4), 'reels', count(*) filter (where coalesce(rank,3) < 4), 'today', count(*) filter (where created_at >= d0))
      from public.spot_articles where status = 'published'),
    'mags', coalesce((select json_agg(m) from (
      select a.mag, count(*) filter (where a.status = 'published') as up, count(*) filter (where a.status = 'published' and a.rank >= 4) as stories,
        count(*) filter (where a.status = 'published' and coalesce(a.rank,3) < 4) as reels, count(*) filter (where a.status = 'published' and a.created_at >= d0) as today,
        count(*) filter (where a.status = 'waiting') as wait, max(a.created_at) filter (where a.status = 'published') as last,
        coalesce(sum(c.reads + c.reels) filter (where a.status = 'published'), 0) as views
      from public.spot_articles a left join public.spot_view_counts c on c.article = a.id where a.mag is not null group by a.mag) m), '[]'::json),
    'leads', coalesce((select json_agg(l) from (
      select id, mag, topic, title, photo->>'url' as photo, status, created_at from public.spot_articles
      where 'home-lead' = any (blocks) and (status = 'waiting' or (status = 'published' and created_at > now() - interval '2 days'))
      order by status, created_at desc) l), '[]'::json),
    'top', coalesce((select json_agg(t) from (
      select a.id, a.title, count(distinct w.v) as n from public.spot_views w join public.spot_articles a on a.id = w.article and a.status = 'published'
      where w.at >= d0 group by a.id, a.title order by n desc, a.id limit 5) t), '[]'::json),
    'flash', (select json_build_object('hour', count(*) filter (where at > now() - interval '1 hour'), 'last', max(at)) from public.spot_flash where said is not null and not coalesce(hidden, false)),
    'week', (select json_build_object('ok', count(*) filter (where action in ('up','keep')), 'down', count(*) filter (where action = 'down'),
        'why', (select reason from public.spot_decisions where action = 'down' and reason is not null and at > now() - interval '7 days' group by reason order by count(*) desc, reason limit 1))
      from public.spot_decisions where at > now() - interval '7 days'));
end $f$;

-- Marks a story as one that opens the site, or takes the mark off. Three at a time, and only while it is new.
create or replace function public.spot_admin_lead(p_s text, p_id text, p_on boolean) returns json language plpgsql security definer set search_path to '' as $f$
declare a public.spot_articles;
begin
  if not public.spot_admin_ok(p_s) then return json_build_object('error','enter'); end if;
  perform pg_advisory_xact_lock(771202);
  select * into a from public.spot_articles where id = p_id for update;
  if not found then return json_build_object('error','gone'); end if;
  if p_on then
    if a.photo is null or not (a.status = 'waiting' or (a.status = 'published' and a.created_at > now() - interval '2 days')) then return json_build_object('error','old'); end if;
    if (select count(*) from public.spot_articles b where b.id <> p_id and 'home-lead' = any (b.blocks)
        and (b.status = 'waiting' or (b.status = 'published' and b.created_at > now() - interval '2 days'))) >= 3 then return json_build_object('error','full'); end if;
  end if;
  update public.spot_articles set blocks = array_remove(coalesce(blocks, '{}'), 'home-lead') || case when p_on then array['home-lead'] else '{}'::text[] end where id = p_id;
  return json_build_object('ok', true);
end $f$;

revoke all on function public.spot_admin_board(text), public.spot_admin_lead(text, text, boolean) from public, authenticated;
grant execute on function public.spot_admin_board(text), public.spot_admin_lead(text, text, boolean) to anon, service_role;

-- One story in full, for the desk's own window (the lists hold the last 60 only).
create or replace function public.spot_admin_one(p_s text, p_id text) returns json language plpgsql security definer set search_path to '' as $f$
begin
  if not public.spot_admin_ok(p_s) then return json_build_object('error','enter'); end if;
  return json_build_object('item', (select row_to_json(i) from (
    select a.id, a.mag, a.topic, a.strap, a.title, a.sub, a.photo->>'url' as photo, a.source, a.url, a.status, a.created_at, a.ok_at, a.go_at, a.score, a.score_why, a.blocks, a.rank, a.body, a.parts,
      coalesce(c.reads, 0) as reads, coalesce(c.reels, 0) as reels
    from public.spot_articles a left join public.spot_view_counts c on c.article = a.id where a.id = p_id) i));
end $f$;

-- Moves the hour of a story that is still waiting. p_at is the clock in Israel. Between 01:00 and 07:00 nothing goes up (release.sql).
create or replace function public.spot_admin_time(p_s text, p_id text, p_at timestamp) returns json language plpgsql security definer set search_path to '' as $f$
declare v timestamptz := p_at at time zone 'Asia/Jerusalem';
begin
  if not public.spot_admin_ok(p_s) then return json_build_object('error','enter'); end if;
  if v is null or v < now() - interval '1 minute' or v > now() + interval '60 days' then return json_build_object('error','time'); end if;
  if extract(hour from p_at) between 1 and 6 then return json_build_object('error','night'); end if;
  update public.spot_articles set go_at = v where id = p_id and status = 'waiting';
  if not found then return json_build_object('error','gone'); end if;
  return json_build_object('ok', true);
end $f$;

revoke all on function public.spot_admin_one(text, text), public.spot_admin_time(text, text, timestamp) from public, authenticated;
grant execute on function public.spot_admin_one(text, text), public.spot_admin_time(text, text, timestamp) to anon, service_role;
-- spot_admin_list (kept in the database): 'mag:<id>' returns only that magazine, on air and waiting (migration spot_desk_mag_list_only_its_own).

-- Another picture for a story (the desk's "להחליף תמונה"). The live source is the database:
--   spot_photo_key(url)              one picture under all its addresses (size and crop do not make it another one)
--   spot_admin_photo(p_s, p_id, p_photo)
--     errors: url, credit, license (not needed for Unsplash), alt, text, same, inside (already further down this story),
--             used + title (another story, published or waiting, has it). ok: photo is replaced without "at", so the face
--             finder looks at the new one, and the change is kept in spot_decisions (action 'photo').

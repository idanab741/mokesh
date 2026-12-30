-- Every published photo is looked at once: where is the face. The answer stays in photo.at ("12% 8%", or "" for no face),
-- and the site uses it for every crop. A replaced photo has no "at", so it is looked at again. An editor's own "at" is never touched.
create table if not exists public.spot_focus (article text primary key, url text not null, asked bigint, asked_at timestamptz, tries int not null default 0);
alter table public.spot_focus enable row level security;
revoke all on public.spot_focus from public, anon, authenticated;

create or replace function public.spot_focus_tick() returns text language plpgsql security definer set search_path = '' as $f$
declare f record; r record; v text; n int := 0; m int := 0; begin
  for f in select * from public.spot_focus where asked is not null loop
    select status_code, content into r from net._http_response where id = f.asked;
    if not found then
      if f.asked_at < now() - interval '2 minutes' then update public.spot_focus set asked = null where article = f.article; end if;
      continue;
    end if;
    delete from net._http_response where id = f.asked;
    update public.spot_focus set asked = null where article = f.article;
    if r.status_code is distinct from 200 then continue; end if;
    v := coalesce(substring(r.content from '"at":"(\d{1,3}% \d{1,3}%)"'), '');
    update public.spot_articles set photo = photo || jsonb_build_object('at', v)
      where id = f.article and photo->>'url' = f.url and not photo ? 'at';
    n := n + 1;
  end loop;
  -- newest first, a few at a time, and gently with Wikimedia
  for f in select id, u from (select a.id, a.photo->>'url' u, row_number() over (partition by a.photo->>'url' ~ 'wikimedia' order by coalesce(a.ok_at, a.created_at) desc) k
      from public.spot_articles a left join public.spot_focus x on x.article = a.id
      where a.status = 'published' and a.photo->>'url' is not null and not a.photo ? 'at'
        and a.photo->>'url' ~ '^(/|https://(images\.unsplash\.com|(upload|thumb)\.wikimedia\.org|i\.ytimg\.com)/)'
        and (x.article is null or x.url <> a.photo->>'url' or (x.asked is null and x.tries < 5 and x.asked_at < now() - make_interval(mins => x.tries * x.tries)))
      ) q where k <= case when u ~ 'wikimedia' then 2 else 8 end loop
    insert into public.spot_focus as s (article, url, asked, asked_at, tries)
      values (f.id, f.u, net.http_get(url := 'https://mokesh-psi.vercel.app/api/spot-focus?id=' || f.id || '&v=' || left(md5(f.u), 8), timeout_milliseconds := 25000), now(), 1)
      on conflict (article) do update set asked = excluded.asked, asked_at = now(), tries = case when s.url = excluded.url then s.tries + 1 else 1 end, url = excluded.url;
    m := m + 1;
  end loop;
  return n || ' answered, ' || m || ' asked';
end $f$;
revoke all on function public.spot_focus_tick() from public, anon, authenticated;
select cron.schedule('flow-focus', '30 seconds', 'select public.spot_focus_tick()');

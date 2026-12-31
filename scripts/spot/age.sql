-- Is the story about now, or about long ago? Every story gets age:new or age:past from its own opening, unless the writer marked it (when:new, when:next, when:past).
-- The top of each magazine page opens only with what is new (magazine.js, topSteps). A story that says neither stays without a mark.
-- An editor who sees an old story at the top of a magazine adds when:past to its blocks, and it goes down.
create or replace function public.spot_age(p_text text, p_at timestamptz) returns text language plpgsql immutable set search_path to '' as $f$
declare m text[] := array['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];
  d timestamp := p_at at time zone 'Asia/Jerusalem'; y int := extract(year from d); k int := extract(month from d);
  near text := m[k] || '|' || m[case k when 12 then 1 else k + 1 end] || case when extract(day from d) < 12 then '|' || m[case k when 1 then 12 else k - 1 end] else '' end;
begin
  if p_text ~ ('(' || (y + 1) || '|' || (y + 2) || '|השבוע|אתמול|שלשום|הבוקר|בימים האחרונים|בימים אלה|בשבוע שעבר|בשבועות האחרונים)')
    or p_text ~ ('ב-?(' || near || ')(?! ?,? ?(ה|ב|ב-|שנת )?(1\d\d\d|20[01]\d|202[0-' || (y - 2021) || ']))') then return 'age:new'; end if;
  if p_text ~ ('\m(1[0-9]\d\d|20[01]\d|202[0-' || (y - 2022) || '])\M') and p_text !~ y::text then return 'age:past'; end if;
  return null;
end $f$;
create or replace function public.spot_age_mark() returns trigger language plpgsql set search_path to '' as $f$
declare t text;
begin
  new.blocks := array(select b from unnest(coalesce(new.blocks,'{}')) b where b not like 'age:%');
  if new.mag <> 'now' and not new.blocks && '{when:new,when:next,when:past}'::text[] then
    t := public.spot_age(concat_ws(' ', new.title, new.sub, new.strap, left(regexp_replace(coalesce(new.parts->>'flow', new.body::text, ''), '"(url|credit|alt|tag)":\s*"[^"]*"', '', 'g'), 900)), coalesce(new.created_at, now()));
    if t is not null then new.blocks := new.blocks || t; end if;
  end if;
  return new;
end $f$;
create or replace trigger spot_age_mark before insert or update of title, sub, body, parts, blocks on public.spot_articles for each row execute function public.spot_age_mark();

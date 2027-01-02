-- The alerts block under the flashes: which areas are under a siren, an early warning, or may come out.
-- It reads only the flashes of Israeli newsrooms, and gives back areas and times, never their headlines.
-- An area leaves by itself when nothing was said about it for a while. That never means it is safe, and the block says so.
create or replace function public.spot_sirens(p_now timestamptz default now()) returns jsonb
language sql stable security definer set search_path = '' as $$
  with f as (
    select x.at, x.title || ' ' || coalesce(x.said, '') as txt,
      case when x.title ~ '(ניתן|אפשר|מותר) לצאת|הסתיים האירוע|האירוע הסתיים' then 'clear'
           when x.title ~ 'אזעק(ה|ות)' and x.title !~ 'אזעקות צפויות|צפויות אזעקות' then 'alert'
           else 'soon' end as kind
    from public.spot_flash x
    where x.at between p_now - interval '30 minutes' and p_now and not x.hidden and x.title ~ '[א-ת]'
      and (x.title ~ '(ניתן|אפשר|מותר) לצאת|הסתיים האירוע|האירוע הסתיים' or x.title ~ 'אזעק(ה|ות)' or x.title ~ 'זוהו שיגורים|התרע(ה|ות) מקדימ')
      and x.title !~ 'מד["״]?א|לאחר|אחרי|על האזעק|הנחיות|שווא|תרגיל|אוקראינה|יזומ|נפגע|נחבל'
      and coalesce(x.said, '') !~ 'יזומ|שווא|תרגיל'
  ), r(n, name, re) as (values
    (1, 'רמת הגולן', 'גולן'), (1.5, 'קו העימות', 'קו העימות'), (2, 'הגליל', 'גליל|צפת|טבריה|נהריה|עכו|קריית שמונה|נצרת'), (3, 'חיפה והכרמל', 'חיפה|כרמל|הקריות'), (4, 'העמקים', 'העמקים|יזרעאל'), (4.5, 'בית שאן', 'בית שאן'),
    (5, 'הצפון', 'צפון'), (6, 'השרון', 'שרון|נתניה'), (7, 'עמק חפר', 'חפר'), (7.5, 'מנשה וואדי ערה', 'מנשה|ואדי ערה'), (8, 'השומרון', 'שומרון'), (9, 'תל אביב וגוש דן', 'גוש דן|תל אביב|מרחב דן|רמת גן|בני ברק|חולון'),
    (10, 'ירקון', 'ירקון'), (11, 'המרכז', '(במרכז|למרכז|המרכז|מרכז הארץ)(?! הנגב)'), (12, 'ירושלים', 'ירושלים|אזור הבירה'), (13, 'בית שמש', 'בית שמש'),
    (14, 'השפלה', 'שפלה|שפלת|ראשון לציון|רחובות|רמלה'), (15, 'אשדוד', 'אשדוד'), (16, 'אשקלון', 'אשקלון'), (17, 'לכיש', 'לכיש'), (18, 'יהודה', '(?<!שפלת )יהודה'),
    (19, 'הבקעה', 'בקעה|בקעת הירדן'), (20, 'ים המלח', 'ים המלח'), (21, 'עוטף עזה', 'עוטף'), (22, 'באר שבע', 'באר שבע'), (23, 'הנגב', 'נגב|דימונה'), (24, 'אילת והערבה', 'אילת|הערבה')
  ), hit as (
    select f.at, f.kind, r.n, r.name from f join r on f.txt ~ r.re
    union all
    select f.at, f.kind, 99, 'אזורים ברחבי הארץ' from f where f.kind <> 'clear' and f.txt !~ 'קטאר|סעודי|בחריין|כווית|אמירויות|דובאי|אבו דאבי|בירדן|בעיראק|בטהרן|קפריסין' and not exists (select 1 from r where f.txt ~ r.re)
  ), kept as (                                                -- "the centre" says nothing new when its parts are named in the same flash
    select * from hit h where h.n <> 11 or not exists (select 1 from hit o where o.at = h.at and o.kind = h.kind and o.n in (6, 9, 10, 14))
  ), last as (                                                -- an early warning does not take an area out of a siren that was not called off
    select distinct on (h.n) h.n, h.name, h.at,
      case when h.kind = 'soon' and exists (select 1 from kept a where a.n = h.n and a.kind = 'alert' and not exists (select 1 from kept c where c.n = h.n and c.kind = 'clear' and c.at > a.at)) then 'alert' else h.kind end as kind
    from kept h order by h.n, h.at desc, (h.kind = 'clear'), (h.kind = 'soon')
  ), fresh as (
    select * from last l where l.at > p_now - case when l.n = 99 or l.kind = 'soon' then interval '20 minutes' when l.kind = 'clear' then interval '10 minutes' else interval '30 minutes' end
      and not (l.n = 11 and l.kind <> 'clear' and (select count(distinct k.n) from kept k where k.kind = 'clear' and k.at > l.at and k.n in (6, 9, 10, 14)) >= 2)
  ), live as (
    select * from fresh l where not (l.kind <> 'clear' and exists (select 1 from f where f.kind = 'clear' and f.at > l.at and f.txt ~ 'ברחבי הארץ|בכל הארץ')) and not (l.n = 11 and l.kind = 'soon' and exists (select 1 from fresh o where o.kind = 'alert' and o.n in (6, 9, 10, 14)))
  )
  select case when exists (select 1 from live where kind <> 'clear') then jsonb_build_object(
    'alert', coalesce((select jsonb_agg(name order by n) from live where kind = 'alert'), '[]'),
    'soon',  coalesce((select jsonb_agg(name order by n) from live where kind = 'soon'), '[]'),
    'clear', coalesce((select jsonb_agg(name order by n) from live where kind = 'clear'), '[]'),
    'at', (select max(at) from live),
    'iran', not exists (select 1 from f where txt ~ 'מלבנון|חיזבאללה|מתימן|החות'::text)) end
$$;
revoke all on function public.spot_sirens(timestamptz) from public;
grant execute on function public.spot_sirens(timestamptz) to anon, authenticated;

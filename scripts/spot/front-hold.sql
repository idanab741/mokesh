-- What the editor puts at the top holds for four hours. Then the place is empty again and the site fills it with what is new,
-- so the top never sleeps through a night. The site reads spot_front through this policy; the desk through spot_admin_front.
alter policy "read the front" on public.spot_front using (at > now() - interval '4 hours');
do $do$ declare d text; begin
  d := pg_get_functiondef('public.spot_admin_front(text)'::regprocedure);
  d := replace(d, $q$where a.status in ('published','waiting'))$q$, $q$where a.status in ('published','waiting') and f.at > now() - interval '4 hours')$q$);
  if position('4 hours' in d) = 0 then raise exception 'front'; end if; execute d;
  -- choosing the same story again starts its four hours again; one that ran out no longer trades places
  d := pg_get_functiondef('public.spot_admin_front_set(text,integer,text)'::regprocedure);
  if position('ran out' in d) = 0 then
    d := replace(d, 'if v_from = p_slot then return', 'if v_from = p_slot then update public.spot_front set at = now() where slot = p_slot; return');
    d := replace(d, 'select slot into v_from from', E'delete from public.spot_front where at < now() - interval \'4 hours\';   -- ran out\n  select slot into v_from from');
    if position('ran out' in d) = 0 or position('set at = now()' in d) = 0 then raise exception 'set'; end if; execute d;
  end if;
end $do$;

-- Run inside the migration transaction before COMMIT, then ROLLBACK.
do $$
begin
  if has_function_privilege('authenticated','public.claim_signup_alert(uuid)','EXECUTE')
    or has_function_privilege('anon','public.signup_alert_health()','EXECUTE')
    or has_table_privilege('authenticated','public.signup_alerts','SELECT')
    or has_table_privilege('anon','public.signup_alerts','INSERT')
    then raise exception 'Alert grants too broad'; end if;
  perform movrr_loops_private.queue_verified_riders();
  if exists(select from public.signup_alerts) then raise exception 'Historical replay'; end if;
  -- Move the transaction-only cutoff back to exercise existing verified profiles.
  update movrr_loops_private.signup_alert_start set started_at='2000-01-01';
  perform movrr_loops_private.queue_verified_riders();
  perform movrr_loops_private.queue_verified_riders();
  if not exists(select from public.signup_alerts where rider_user_id is not null)
    then raise exception 'No verified fixture'; end if;
  if exists(select from public.signup_alerts a join auth.users u on u.id=a.rider_user_id
    where u.email_confirmed_at is null or u.deleted_at is not null or u.is_anonymous)
    then raise exception 'Unverified selection'; end if;
  if not exists(select from public.claim_signup_alert() where kind='account' and contact ? 'email')
    then raise exception 'Account claim'; end if;
end $$;
set local role service_role;
set local request.headers='{"x-movrr-signup-alert":"queue"}';
do $$
declare
  item uuid; claimed record; newer record;
begin
  foreach item in array array[gen_random_uuid(),gen_random_uuid(),gen_random_uuid()] loop
    insert into public.waitlist(id,name,email,audience,city,source)
    values(item,'Rollback check',item::text||'@example.invalid',
      (array['rider','brand','partner'])[(select count(*)::integer+1 from public.signup_alerts where signup_id is not null)],
      'Rotterdam','movrr_website');
    select * into strict claimed from public.claim_signup_alert(item);
    if claimed.kind<>'city' or claimed.contact->>'city'<>'Rotterdam' or claimed.attempts<>1
      then raise exception 'City claim'; end if;
    if exists(select from public.claim_signup_alert(item)) then raise exception 'Double claim'; end if;
    update public.signup_alerts set due_at=now() where id=claimed.id;
    select * into strict newer from public.claim_signup_alert(item);
    if newer.id<>claimed.id or newer.lease=claimed.lease then raise exception 'Retry lease'; end if;
    update public.signup_alerts set outcome='delivered' where id=claimed.id and lease=claimed.lease;
    if found then raise exception 'Stale lease'; end if;
    update public.signup_alerts set outcome='review',reason='bounced' where id=newer.id and lease=newer.lease;
    if exists(select from public.claim_signup_alert(item)) then raise exception 'Replayed terminal alert'; end if;
  end loop;
  if not exists(select from public.signup_alert_health() where kind='city' and review=3)
    then raise exception 'Missing alert totals'; end if;
end $$;
reset role;

-- Apply before the website. Only the new server action requests queued delivery.
begin;
set local lock_timeout = '4s';
create table public.signup_alerts (
  id uuid primary key default gen_random_uuid(),
  signup_id uuid unique references public.waitlist(id) on delete cascade,
  rider_user_id uuid unique references auth.users(id) on delete cascade,
  check (num_nonnulls(signup_id,rider_user_id)=1),
  created_at timestamptz not null default now(),
  due_at timestamptz not null default now(),
  first_attempt timestamptz,
  attempts int not null default 0,
  lease uuid,
  provider_id uuid unique,
  outcome text check(outcome in ('delivered','review','skipped')),
  reason text
);
alter table public.signup_alerts enable row level security;
revoke all on public.signup_alerts from public, anon, authenticated, service_role;
grant select,insert,update on public.signup_alerts to service_role;
create index signup_alerts_due on public.signup_alerts(due_at) where outcome is null;

create function public.enqueue_signup_alert() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if current_user='service_role' and new.source='movrr_website'
    and new.audience in ('rider','brand','partner')
    and current_setting('request.headers',true)::jsonb->>'x-movrr-signup-alert'='queue' then
    insert into public.signup_alerts(signup_id) values(new.id);
  end if;
  return new;
end $$;
revoke all on function public.enqueue_signup_alert() from public,anon,authenticated;
create trigger enqueue_signup_alert after insert on public.waitlist
for each row execute function public.enqueue_signup_alert();

-- Reconcile outside authentication. Ignore existing accounts and wait for delayed profiles.
create table movrr_loops_private.signup_alert_start (started_at timestamptz not null);
insert into movrr_loops_private.signup_alert_start values(now());
create function movrr_loops_private.queue_verified_riders() returns void
language sql security invoker set search_path='' as $$
  insert into public.signup_alerts(rider_user_id)
  select u.id from auth.users u
  join public."user" p on p.id=u.id and p.role='rider' and p.status='active'
  join public.rider r on r.user_id=u.id and r.status='active'
  where u.created_at >= (select started_at from movrr_loops_private.signup_alert_start)
    and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
    and (u.banned_until is null or u.banned_until<=now())
    and not exists(select 1 from public.signup_alerts a where a.rider_user_id=u.id)
  order by u.created_at limit 250 on conflict do nothing
$$;
revoke all on function movrr_loops_private.queue_verified_riders() from public,anon,authenticated,service_role;

create function public.claim_signup_alert(target uuid default null)
returns table(id uuid,lease uuid,attempts int,first_attempt timestamptz,provider_id uuid,
  kind text,occurred_at timestamptz,contact jsonb)
language sql security definer set search_path='' as $$
  with picked as (
    select a.id from public.signup_alerts a
    where a.outcome is null and a.due_at<=now() and (target is null or a.signup_id=target)
    order by a.due_at,a.id limit 1 for update skip locked
  ), claimed as (
    update public.signup_alerts a set lease=gen_random_uuid(),due_at=now()+interval '2 minutes',
      first_attempt=coalesce(a.first_attempt,now()),attempts=a.attempts+1
    from picked p where a.id=p.id returning a.*
  )
  select c.id,c.lease,c.attempts,c.first_attempt,c.provider_id,
    case when c.signup_id is null then 'account' else 'city' end,
    coalesce(w.created_at,u.email_confirmed_at,c.created_at),
    case when w.id is not null then jsonb_build_object('name',w.name,'email',w.email,'city',w.city,
      'audience',w.audience,'bikeOwnership',w.bike_ownership,'geo_source',w.geo_source,
      'country_code',w.country_code,'geo_region_code',w.geo_region_code,'geo_city',w.geo_city,
      'timezone',w.timezone,'utm_source',w.utm_source,'utm_medium',w.utm_medium,
      'utm_campaign',w.utm_campaign,'utm_term',w.utm_term,'landing_path',w.landing_path,'referrer',w.referrer)
    when u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
      and (u.banned_until is null or u.banned_until<=now())
      and exists(select 1 from public."user" p join public.rider r on p.id=r.user_id
                 where p.id=u.id and p.status='active' and p.role='rider' and r.status='active')
      then jsonb_build_object('email',u.email) end
  from claimed c left join public.waitlist w on w.id=c.signup_id
  left join auth.users u on u.id=c.rider_user_id
$$;
revoke all on function public.claim_signup_alert(uuid) from public,anon,authenticated;
grant execute on function public.claim_signup_alert(uuid) to service_role;

create function public.signup_alert_health()
returns table(kind text,pending bigint,overdue bigint,delivered bigint,review bigint,latest_issue text)
language sql security invoker set search_path='' as $$
  select case when signup_id is null then 'account' else 'city' end,
    count(*) filter(where outcome is null),
    count(*) filter(where outcome is null and created_at<now()-interval '30 minutes'),
    count(*) filter(where outcome='delivered' and created_at>=now()-interval '7 days'),
    count(*) filter(where outcome='review'),
    (array_agg(reason order by created_at desc) filter(where outcome='review'))[1]
  from public.signup_alerts where outcome is null or outcome='review' or created_at>=now()-interval '7 days'
  group by 1
$$;
revoke all on function public.signup_alert_health() from public,anon,authenticated;
grant execute on function public.signup_alert_health() to service_role;
create function movrr_loops_private.dispatch_alerts() returns text
language plpgsql security invoker set search_path = '' as $$
declare
  credential text;
  code integer;
  processed integer;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('movrr-signup-dispatch', 0)) then
    return 'busy';
  end if;
  if not exists (select 1 from public.signup_alerts
                 where outcome is null and due_at <= now())
     then
    return 'idle';
  end if;

  begin
    select decrypted_secret into strict credential from vault.decrypted_secrets
    where name = 'movrr_loops_cron_secret';
    if length(credential) < 32 or credential ~ '[[:cntrl:]]' then
      raise exception 'Invalid configuration';
    end if;
    perform shop_transport.http_set_curlopt('CURLOPT_CONNECTTIMEOUT_MS','5000');
    perform shop_transport.http_set_curlopt('CURLOPT_TIMEOUT_MS','55000');
    select r.status, case when r.status = 200 then (r.content::jsonb->>'processed')::integer end
      into strict code, processed
      from shop_transport.http(('GET','https://movrr.nl/api/cron/signup-alerts',
        array[('Authorization','Bearer ' || credential)::shop_transport.http_header],
        null,null)::shop_transport.http_request) r;
  exception when others then
    -- Never log headers, network diagnostics or response bodies in cron history.
    raise exception 'Signup alert dispatch failed (%)', sqlstate;
  end;
  if code is distinct from 200 or processed is null or processed not between 0 and 50 then
    raise exception 'Signup alert worker unavailable or invalid response (HTTP %)', code;
  end if;
  return 'processed=' || processed;
end $$;
revoke all on function movrr_loops_private.dispatch_alerts() from public, anon, authenticated, service_role;

-- Separate transactions so the HTTP worker sees committed rows.
select cron.schedule('movrr-verified-riders','*/5 * * * *',
  'select movrr_loops_private.queue_verified_riders()');
select cron.schedule('movrr-signup-dispatch','2-59/5 * * * *',
  'select movrr_loops_private.dispatch_alerts()');
notify pgrst,'reload schema';
commit;

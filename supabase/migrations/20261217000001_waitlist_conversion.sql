-- Conversion is an acquisition fact, separate from Admin approval and consent.
begin;
set local lock_timeout = '4s';
alter table public.waitlist add column rider_registered_at timestamptz;
-- Public signup must not be able to forge a registration or backdate attribution.
create function public.guard_waitlist_registration() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' then
      new.created_at := now();
      new.status := 'pending';
      new.converted_to_user := false;
      new.provisioning_user_id := null;
      new.rider_registered_at := null;
    elsif new.rider_registered_at is distinct from old.rider_registered_at or
          new.converted_to_user is distinct from old.converted_to_user or
          new.provisioning_user_id is distinct from old.provisioning_user_id or
          new.created_at is distinct from old.created_at then
      raise exception 'Registration fields are managed by the server';
    end if;
  end if;
  return new;
end $$;
create trigger guard_waitlist_registration before insert or update on public.waitlist
for each row execute function public.guard_waitlist_registration();
revoke all on function public.guard_waitlist_registration() from public,anon,authenticated;

create table public.rider_conversion_delivery (
  signup_id uuid primary key references public.waitlist(id) on delete cascade,
  attempts integer not null default 0,
  due_at timestamptz not null default now(),
  lease uuid,
  outcome text check (outcome in ('synced','skipped','review'))
);
alter table public.rider_conversion_delivery enable row level security;
revoke all on public.rider_conversion_delivery from public,anon,authenticated;
grant select,update on public.rider_conversion_delivery to service_role;
create index rider_conversion_due on public.rider_conversion_delivery(due_at) where outcome is null;
create index waitlist_unconverted_email on public.waitlist(lower(btrim(email))) where not converted_to_user;

-- Run outside the sign-in transaction. Reconcile delayed profiles and confirmations
-- without ever blocking Auth or calling an external provider from a trigger.
create function public.reconcile_rider_waitlist() returns integer
language sql security invoker set search_path = '' as $$
  with candidates as (
    select w.id, max(u.email_confirmed_at) as confirmed
    from public.waitlist w
    join auth.users u on lower(btrim(u.email))=lower(btrim(w.email))
    join public."user" p on p.id=u.id and p.role='rider' and p.status='active'
    join public.rider r on r.user_id=p.id
    where not w.converted_to_user and w.rider_registered_at is null
      and w.provisioning_user_id is null and w.status <> 'rejected'
      and (w.audience='rider' or (w.audience is null and w.source is null))
      and u.created_at>=w.created_at and u.email_confirmed_at>=w.created_at
      and u.deleted_at is null and not u.is_anonymous
      and (u.banned_until is null or u.banned_until<=now())
      and not exists (select 1 from public.waitlist d where d.id<>w.id and lower(btrim(d.email))=lower(btrim(w.email)))
    group by w.id having count(*)=1 order by w.id limit 500
  ), registered as (
    update public.waitlist w set converted_to_user=true,rider_registered_at=c.confirmed,updated_at=now()
    from candidates c where w.id=c.id and not w.converted_to_user
      and w.status <> 'rejected' and w.provisioning_user_id is null
    returning w.id
  ), queued as (
    insert into public.rider_conversion_delivery(signup_id)
    select id from registered returning 1
  ) select count(*)::integer from queued
$$;
revoke all on function public.reconcile_rider_waitlist() from public,anon,authenticated,service_role;

create function public.claim_rider_conversion()
returns table(signup_id uuid,email text,registered_at timestamptz,lease uuid,attempts integer)
language sql security invoker set search_path = '' as $$
  with picked as (
    select d.signup_id from public.rider_conversion_delivery d
    join public.waitlist w on w.id=d.signup_id
    left join public.city_updates_delivery c on c.signup_id=d.signup_id
    where d.outcome is null and d.due_at<=now() and w.rider_registered_at is not null
      and (c.signup_id is null or c.outcome is not null)
    order by d.due_at,d.signup_id limit 1 for update of d skip locked
  ), claimed as (
    update public.rider_conversion_delivery d set attempts=d.attempts+1,
      due_at=now()+interval '2 minutes',lease=gen_random_uuid()
    from picked p where p.signup_id=d.signup_id
    returning d.signup_id,d.lease,d.attempts
  )
  select c.signup_id,w.email::text,w.rider_registered_at,c.lease,c.attempts
  from claimed c join public.waitlist w on w.id=c.signup_id
$$;
revoke all on function public.claim_rider_conversion() from public,anon,authenticated;
grant execute on function public.claim_rider_conversion() to service_role;

select public.reconcile_rider_waitlist();
select cron.schedule('movrr-rider-waitlist','*/10 * * * *','select public.reconcile_rider_waitlist()');
notify pgrst,'reload schema';
commit;

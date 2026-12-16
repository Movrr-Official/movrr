-- New server-side City Updates registrations only. No historical import.
begin;
create table public.city_updates_delivery (
  signup_id uuid primary key references public.waitlist(id) on delete cascade,
  attempts integer not null default 0,
  due_at timestamptz not null default now(),
  lease uuid,
  outcome text check (outcome in ('created','existing','review'))
);
alter table public.city_updates_delivery enable row level security;
revoke all on public.city_updates_delivery from public, anon, authenticated;
grant select, insert, update on public.city_updates_delivery to service_role;
create index city_updates_due on public.city_updates_delivery(due_at) where outcome is null;

create function public.queue_city_update() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if current_user = 'service_role' and new.source = 'movrr_website'
     and new.audience in ('rider','brand','partner') then
    insert into public.city_updates_delivery(signup_id) values(new.id);
  end if;
  return new;
end $$;
revoke all on function public.queue_city_update() from public, anon, authenticated;
grant execute on function public.queue_city_update() to service_role;
create trigger queue_city_update after insert on public.waitlist
for each row execute function public.queue_city_update();

-- A worker crash leaves a short lease. A stale worker cannot complete a newer lease.
create function public.claim_city_update(target uuid default null)
returns table(signup_id uuid, email text, city text, audience text, lease uuid, attempts integer)
language sql security invoker set search_path = '' as $$
  with picked as (
    select d.signup_id from public.city_updates_delivery d
    where d.outcome is null and d.due_at <= now()
      and (target is null or d.signup_id = target)
    order by d.due_at limit 1 for update skip locked
  ), claimed as (
    update public.city_updates_delivery d
    set attempts = d.attempts + 1, due_at = now() + interval '2 minutes', lease = gen_random_uuid()
    from picked p where p.signup_id = d.signup_id
    returning d.signup_id, d.lease, d.attempts
  )
  select c.signup_id, w.email::text, w.city::text, w.audience::text, c.lease, c.attempts
  from claimed c join public.waitlist w on w.id = c.signup_id
$$;
revoke all on function public.claim_city_update(uuid) from public, anon, authenticated;
grant execute on function public.claim_city_update(uuid) to service_role;
commit;

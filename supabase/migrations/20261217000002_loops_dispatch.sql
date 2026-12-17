-- Provision movrr_loops_cron_secret in Vault from the website CRON_SECRET first.
-- The independent daily Vercel job stays enabled. No contact data leaves in this request.
begin;
create schema movrr_loops_private authorization postgres;
revoke all on schema movrr_loops_private from public, anon, authenticated, service_role;

create function movrr_loops_private.dispatch_due() returns text
language plpgsql security invoker set search_path = '' as $$
declare
  credential text;
  code integer;
  processed integer;
begin
  if not pg_try_advisory_xact_lock(hashtextextended('movrr-loops-dispatch', 0)) then
    return 'busy';
  end if;
  if not exists (select 1 from public.city_updates_delivery
                 where outcome is null and due_at <= now())
     and not exists (select 1 from public.rider_conversion_delivery
                     where outcome is null and due_at <= now()) then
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
      from shop_transport.http(('GET','https://movrr.nl/api/cron/loops',
        array[('Authorization','Bearer ' || credential)::shop_transport.http_header],
        null,null)::shop_transport.http_request) r;
  exception when others then
    -- Never log headers, network diagnostics or response bodies in cron history.
    raise exception 'Loops dispatch failed (%)', sqlstate;
  end;
  if code is distinct from 200 or processed is null or processed not between 0 and 50 then
    raise exception 'Loops worker unavailable or invalid response (HTTP %)', code;
  end if;
  return 'processed=' || processed;
end $$;
revoke all on function movrr_loops_private.dispatch_due() from public, anon, authenticated, service_role;

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets
                 where name = 'movrr_loops_cron_secret' and length(decrypted_secret) >= 32)
     or not exists (select 1 from cron.job where jobname = 'movrr-rider-waitlist'
                     and active and schedule = '*/10 * * * *')
     or exists (select 1 from cron.job where jobname = 'movrr-loops-dispatch') then
    raise exception 'Check Loops credential, reconciliation schedule and existing jobs';
  end if;
end $$;
-- One minute after matching, so registration changes are visible to the website worker.
select cron.schedule('movrr-loops-dispatch','1,11,21,31,41,51 * * * *',
                     'select movrr_loops_private.dispatch_due()');
commit;

# City Updates email subscriptions

The English and Dutch City Updates form registers one audience per email.
Only a City Updates registration can enqueue a new subscription. Verified
rider registrations can tag an existing contact separately. Event registrations
and transactional emails do not opt anyone into marketing.

## Rollout

1. Apply `supabase/migrations/20261216000001_city_updates_loops.sql` before enabling sync.
   The new delivery table references waitlist IDs and holds no copy of contact details.
2. In MOVRR Loops, confirm the private lists MOVRR Riders, MOVRR Brands and MOVRR Partners
   and the string property `city`. Preserve existing list visibility and unsubscribe choices.
   Registration is a contact property and never grants marketing consent.
3. Set the server-only variables shown in `.env.example` for the website in Vercel.
   Match the three distinct list IDs by name. Use the existing Supabase service role
   and a strong random `CRON_SECRET`. Reuse an existing cron secret if already configured.
   Keep the Loops key out of Git and browser bundles. Rotate the initial City Updates
   key before 16 December 2027. Verify the replacement against the Loops lists endpoint
   before retiring the old key.
4. Set `LOOPS_ENABLED=true` only in the intended environment and deploy.
   Keep development and previews disabled when connected to production services.
5. With permission, use a fresh test inbox for each audience. Confirm one waitlist row,
   one matching Loops subscription with the entered city and the normal Resend emails.
   Repeat the signup to confirm that duplicates do not change subscriptions.
   Run the manual import through the cutover time to avoid missing signups.

## Operations

Registration and the delivery job are saved in one database transaction. A server task
attempts delivery immediately after the response. Each signup also processes one due
retry. Supabase checks both queues every ten minutes. The independent Vercel
fallback runs daily at 05:15 UTC. Each worker invocation processes up to 50 jobs and stops claiming new work
after 30 seconds.
Retries use increasing delays capped at one hour. A crashed worker's lease
expires after two minutes. Both schedules use the same atomic claim functions.

Inspect counts in an administrative SQL session.

```sql
select coalesce(outcome, 'pending') as state, count(*), min(due_at) as earliest
from public.city_updates_delivery
group by outcome;
```

- `created` means Loops accepted the contact.
- `existing` means Loops returned a conflict. An earlier attempt may already have succeeded.
  Check the existing membership before following up. Never force a resubscription.
  Direct registered contacts to their preference centre to change audiences.
- `review` means invalid data or ten failed attempts. Investigate the configuration
  and contact status before retrying individual eligible records.
- To pause all processing, disable the flag and redeploy. Existing jobs are retained.
  While disabled the previous signup flow remains active without creating jobs.
  Reconcile signups from that interval before resuming.

## Registered rider segmentation

Create movrrRiderRegistered (boolean) and movrrRiderRegisteredAt (date) in Loops.
Apply 20261217000001_waitlist_conversion.sql once with the database owner.
The initial backfill and ten-minute reconciliation count active riders whose
Auth account was created and confirmed after joining the rider waitlist.
Historical records with no audience or source are from the rider-only list.
Earlier automatic confirmation dates do not prove manual email verification.
Duplicate addresses, rejected entries and manual provisioning are excluded.
The registration time is independent of the approval status. Never use a
conversion as an access grant, consent signal or eligibility for rewards.

For time-sensitive campaigns check the queue first and run the authenticated cron if there is a backlog.
Use the Riders list and exclude movrrRiderRegistered = true for acquisition.
No campaign is sent by this integration.

```sql
select outcome, count(*), min(due_at) from public.rider_conversion_delivery group by outcome;
```

A null outcome is pending. Review failed jobs after correcting the cause.
Skipped contacts were missing or not subscribed. Recheck preferences before
requeuing. Loops updates are upserts, so lookup and update cannot be atomic.
Pause sync during contact removals. Never recreate a removed contact to tag it.
To pause reconciliation unschedule movrr-rider-waitlist in pg_cron. Keep
the stored history and queue intact.

## Ten-minute delivery and recovery

Use the existing private HTTP extension in shop_transport. As the database owner,
provision movrr_loops_cron_secret in Supabase Vault from the website production
CRON_SECRET using a parameterized query. Keep credentials out of SQL files and
cron commands. Apply 20261217000002_loops_dispatch.sql once. Rotate both values
together and verify a successful authenticated response after rotation.

The registration matcher runs at minutes 00, 10, 20, 30, 40 and 50 UTC.
movrr-loops-dispatch checks at 01, 11, 21, 31, 41 and 51. A normal registration
can therefore take about eleven minutes to reach Loops. Idle checks make no HTTP
request. The daily Vercel run drains pending work even if the dispatcher fails.
It does not replace the database matcher or requeue terminal outcomes.

Check for a recent successful run of both jobs and inspect queue age separately.
An idle success confirms scheduling only. A failed dispatch leaves undelivered
jobs available to the next run subject to their leases and retry times.

```sql
select j.jobname, j.active, r.start_time, r.status
from cron.job j left join lateral (
  select start_time, status from cron.job_run_details
  where jobid = j.jobid order by start_time desc limit 1
) r on true
where j.jobname in ('movrr-rider-waitlist', 'movrr-loops-dispatch');
```

To roll back only the faster schedule, run as the database owner. The daily job,
worker, matching process, existing contacts and queued jobs remain intact.

```sql
begin;
select cron.unschedule('movrr-loops-dispatch');
drop function movrr_loops_private.dispatch_due();
drop schema movrr_loops_private;
commit;
```

Retire the dedicated Vault copy after confirming rollback. Keep the Vercel
CRON_SECRET configured for the daily worker.

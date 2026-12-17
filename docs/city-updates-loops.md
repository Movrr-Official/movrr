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
retry. The authenticated daily Vercel cron at 05:15 UTC processes up to 50 due jobs.
Retries use increasing delays capped at one hour. On a quiet site a retry can wait
until the next daily run. Jobs become available again after a two-minute worker lease.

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

The daily website cron processes both queues. For time-sensitive campaigns
check the queue first and run the authenticated cron if there is a backlog.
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

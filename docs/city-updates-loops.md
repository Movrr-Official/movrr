# City Updates email subscriptions

The English and Dutch City Updates form registers one audience per email.
Only new website registrations enter this integration. Account creation, event
registration, transactional emails and historical rows are separate.

## Rollout

1. Apply `supabase/migrations/20261216000001_city_updates_loops.sql` before enabling sync.
   The new delivery table references waitlist IDs and holds no copy of contact details.
2. In MOVRR Loops, confirm the public lists MOVRR Riders, MOVRR Brands and MOVRR Partners
   and the string property `city`. Public lists let contacts manage their own preferences.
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

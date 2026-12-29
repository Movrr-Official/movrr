import "server-only";
import { render } from "@react-email/components";
import { WaitlistNotification, waitlistNotificationText } from "@/emails/waitlist-notification";
import { RiderRegistration } from "@/emails/rider-registration";
import type { GeoData } from "@/lib/geo";
import type { WaitlistInput } from "./schema";
import { database } from "./loops";

type Job = {
  id: string;
  lease: string;
  first_attempt: string;
  attempts: number;
  provider_id: string | null;
  occurred_at: string;
} & (
  | { kind: "city"; contact: (WaitlistInput & GeoData) | null }
  | { kind: "account"; contact: { email: string } | null }
);

export function signupInbox() {
  const inbox = process.env.MOVRR_NOTIFY_EMAIL?.trim().toLowerCase();
  // Never send signup details to an external address or the retired team alias.
  return inbox === "signups@movrr.nl" ? inbox : "hello@movrr.nl";
}

async function message(job: Job) {
  const submittedAt = job.occurred_at;
  if (!job.contact) throw Error("Missing signup");
  if (job.kind === "account") {
    const email = job.contact.email;
    return {
      subject: "New verified rider · MOVRR",
      html: await render(RiderRegistration({ email, submittedAt })),
      text: "New verified MOVRR rider\nEmail: " + email + "\nVerified: " + new Date(submittedAt).toUTCString(),
    };
  }
  const props = { data: job.contact, geo: job.contact, submittedAt };
  return {
    subject: "New City Updates registration · " + job.contact.audience,
    html: await render(WaitlistNotification(props)),
    text: waitlistNotificationText(props),
  };
}

type Update = {
  outcome: "review" | "delivered" | "skipped" | null;
  reason: string | null;
  provider_id?: string;
};

async function attempt(job: Job): Promise<Update> {
  const key = process.env.RESEND_API_KEY;
  if (!job.contact) return { outcome: "skipped", reason: "ineligible" };
  const age = Date.now() - Date.parse(job.first_attempt);
  // Never replay an ambiguous send beyond Resend's 24-hour idempotency window.
  if (!job.provider_id && age >= 23 * 3600000)
    return { outcome: "review", reason: "send_window_expired" };
  const retry = (reason: string): Update => ({
    outcome: job.attempts >= 10 ? "review" : null, reason,
  });
  if (!key) return retry("configuration");
  try {
    const options = {
      headers: { Authorization: "Bearer " + key },
      cache: "no-store" as const, redirect: "error" as const,
      signal: AbortSignal.timeout(6000),
    };
    if (job.provider_id) {
      // Once accepted, only check receipts. Never resend on a delayed receipt.
      const res = await fetch("https://api.resend.com/emails/" + job.provider_id, options);
      if (!res.ok) return retry("receipt_unavailable");
      const receipt = await res.json();
      if (receipt.id !== job.provider_id) return retry("receipt_mismatch");
      const event = receipt.last_event;
      if (["delivered", "opened", "clicked"].includes(event))
        return { outcome: "delivered", reason: null };
      if (["failed", "bounced", "complained", "suppressed", "canceled"].includes(event))
        return { outcome: "review", reason: event };
      return retry("awaiting_delivery");
    }
    const res = await fetch("https://api.resend.com/emails", {
      ...options, method: "POST",
      headers: { ...options.headers, "Content-Type": "application/json",
        "Idempotency-Key": "movrr-signup/" + job.id },
      body: JSON.stringify({ from: "MOVRR <hello@movrr.nl>", to: [signupInbox()], ...await message(job) }),
    });
    if (!res.ok) return retry(res.status === 429 ? "rate_limit" : "send_failed");
    const { id } = await res.json();
    if (!id || typeof id !== "string") return retry("missing_receipt");
    return { outcome: null, reason: "awaiting_delivery", provider_id: id };
  } catch {
    return retry(job.provider_id ? "receipt_unavailable" : "send_failed");
  }
}

export async function deliverSignupAlert(target: string | null = null) {
  const claim = await database("rpc/claim_signup_alert", "POST", { target });
  if (!claim.ok) throw Error("Alert queue unavailable");
  const [job]: Job[] = await claim.json();
  if (!job) return "empty";
  const update = await attempt(job);
  const delay = update.provider_id ? 60 : Math.min(3600, 60 * 2 ** (job.attempts - 1));
  const result = await database(
    "signup_alerts?id=eq." + job.id + "&lease=eq." + job.lease,
    "PATCH", { ...update, lease: null, due_at: new Date(Date.now() + delay * 1000).toISOString() },
  );
  if (!result.ok || (await result.json())[0]?.id !== job.id) throw Error("Lost alert lease");
  if (update.outcome === "review") console.error("[signup-alert] review required", update.reason);
  return update.outcome ?? (update.provider_id ? "accepted" : "retry");
}

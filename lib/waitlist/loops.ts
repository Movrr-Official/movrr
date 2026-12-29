import "server-only";
import { randomUUID } from "node:crypto";
import type { WaitlistInput } from "./schema";

type Job = Pick<WaitlistInput, "email" | "audience" | "city"> & {
  signup_id: string;
  lease: string;
  attempts: number;
};

export async function database(path: string, method: "POST" | "PATCH", body: object) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) throw Error("City Updates database unavailable");
  return fetch(url + "/rest/v1/" + path, {
    method,
    headers: {
      apikey: key,
      ...(path === "waitlist" ? { "x-movrr-signup-alert": "queue" } : {}),
      ...(method === "PATCH" ? { Prefer: "return=representation" } : {}),
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
}

export async function registerForUpdates(row: Record<string, unknown>) {
  const id = randomUUID();
  const response = await database("waitlist", "POST", { ...row, id });
  if (!response.ok) {
    const { code } = await response.json();
    return { error: { code, message: "City Updates insert failed" } };
  }
  return { error: null, id };
}

function mailingList(audience: Job["audience"]) {
  const lists = {
    rider: process.env.LOOPS_RIDER_LIST_ID,
    brand: process.env.LOOPS_BRAND_LIST_ID,
    partner: process.env.LOOPS_PARTNER_LIST_ID,
  };
  const id = lists[audience];
  if (
    !id ||
    new Set(Object.values(lists)).size !== 3 ||
    Object.values(lists).some((v) => !v || v.trim() !== v)
  )
    throw Error("Invalid mailing list configuration");

  return id;
}

async function deliver(job: Job) {
  const key = process.env.LOOPS_API_KEY;
  if (!key) throw Error("Missing Loops configuration");
  const id = mailingList(job.audience);
  // Create only. An update on retry could silently reverse a list unsubscribe.
  const result = await fetch("https://app.loops.so/api/v1/contacts/create", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: job.email,
      city: job.city,
      source: "MOVRR City Updates",
      mailingLists: { [id]: true },
    }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (result.status === 409) return "existing";
  if (result.ok && (await result.json()).success === true) return "created";
  return result.status === 400 || result.status === 422 ? "review" : null;
}

export async function syncCityUpdate(target: string | null = null) {
  const claim = await database("rpc/claim_city_update", "POST", { target });
  if (!claim.ok) throw Error("Claim failed");
  const [job]: Job[] = await claim.json();
  if (!job) return "empty";
  const result = await deliver(job).catch(() => null);
  const outcome = result ?? (job.attempts >= 10 ? "review" : null);
  const retryMs = Math.min(3600, 60 * 2 ** (job.attempts - 1)) * 1000;
  const saved = await database(
    "city_updates_delivery?signup_id=eq." +
      job.signup_id +
      "&lease=eq." +
      job.lease,
    "PATCH",
    {
      outcome,
      lease: null,
      due_at: new Date(Date.now() + retryMs).toISOString(),
    },
  );
  if (!saved.ok) throw Error("Delivery status unavailable");
  const rows = await saved.json();
  if (rows.length !== 1 || rows[0].signup_id !== job.signup_id)
    throw Error("Delivery lease no longer held");
  if (!outcome || outcome === "review")
    console.error("[loops]", outcome ?? "retry scheduled");
  return outcome ?? "retry";
}

type Conversion = Pick<Job, "signup_id" | "lease" | "attempts" | "email"> & {
  registered_at: string;
};

async function updateRiderContact(job: Conversion) {
  const key = process.env.LOOPS_API_KEY;
  const list = mailingList("rider");
  if (!key) throw Error("Missing Loops configuration");
  const email = job.email.trim().toLowerCase();
  const base = "https://app.loops.so/api/v1/contacts/";
  const headers = { Authorization: "Bearer " + key, "Content-Type": "application/json" };
  const lookup = await fetch(base + "find?email=" + encodeURIComponent(email), {
    headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (!lookup.ok) return null;
  const contacts = await lookup.json();
  if (!Array.isArray(contacts)) return null;
  if (!contacts.length) return "skipped";
  const [contact] = contacts;
  if (contacts.length !== 1 || contact?.email?.toLowerCase() !== email || !contact.id)
    return "review";
  // Never supply subscription fields. Only tag an existing, opted-in Rider.
  if (contact.subscribed !== true || contact.mailingLists?.[list] !== true)
    return "skipped";
  const registeredAt = new Date(job.registered_at).toISOString();
  if (contact.movrrRiderRegistered === true &&
      Date.parse(contact.movrrRiderRegisteredAt) === Date.parse(registeredAt)) return "synced";
  const response = await fetch(base + "update", {
    method: "PUT", headers, cache: "no-store", redirect: "error",
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({ email, movrrRiderRegistered: true, movrrRiderRegisteredAt: registeredAt }),
  });
  if (!response.ok) return [400, 422].includes(response.status) ? "review" : null;
  const result = await response.json();
  if (result.success !== true) return null;
  return result.id === contact.id ? "synced" : "review";
}

export async function syncRiderConversion() {
  const claim = await database("rpc/claim_rider_conversion", "POST", {});
  if (!claim.ok) throw Error("Conversion claim failed");
  const [job]: Conversion[] = await claim.json();
  if (!job) return "empty";
  const result = await updateRiderContact(job).catch(() => null);
  const outcome = result ?? (job.attempts >= 10 ? "review" : null);
  const saved = await database(
    "rider_conversion_delivery?signup_id=eq." + job.signup_id + "&lease=eq." + job.lease,
    "PATCH",
    {
      outcome, lease: null,
      due_at: new Date(Date.now() + Math.min(3600, 60 * 2 ** (job.attempts - 1)) * 1000).toISOString(),
    },
  );
  if (!saved.ok) throw Error("Conversion status unavailable");
  const rows = await saved.json();
  if (rows.length !== 1 || rows[0].signup_id !== job.signup_id)
    throw Error("Conversion lease no longer held");
  if (!outcome || outcome === "review") console.error("[loops] conversion", outcome ?? "retry");
  return outcome ?? "retry";
}

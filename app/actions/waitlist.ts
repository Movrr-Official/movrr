"use server";

import { after } from "next/server";
import { deliverSignupAlert, signupInbox } from "@/lib/waitlist/signup-alerts";
import { registerForUpdates, syncCityUpdate } from "@/lib/waitlist/loops";
import { Resend } from "resend";
import { waitlistSchema } from "@/lib/waitlist/schema";
import {
  WaitlistConfirmation,
  waitlistConfirmationText,
} from "@/emails/waitlist-confirmation";
import {
  WaitlistNotification,
  waitlistNotificationText,
} from "@/emails/waitlist-notification";
import type { WaitlistInput } from "@/lib/waitlist/schema";
import { getGeoFromHeaders } from "@/lib/geo";
import { createSupabaseServerClient } from "@/supabase/server";
import { classifyAcquisitionChannel } from "@/lib/attribution";
import { normalizeLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

const FROM = "MOVRR <hello@movrr.nl>";

type ActionResult = { success: true } | { success: false; error: string };

export async function submitWaitlist(
  input: unknown,
  requestedLocale?: Locale,
): Promise<ActionResult> {
  const locale = normalizeLocale(requestedLocale);
  const messages = (await getDictionary(locale)).pages.waitlist.form.errors;
  // Server-side re-validation — never trust client input
  const parsed = waitlistSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: messages.invalid };
  }

  const data: WaitlistInput = parsed.data;

  // Geo enrichment — never throws or blocks signup
  const geo = await getGeoFromHeaders();

  // Persist to database
  let signupId: string | undefined;
  try {
    const row = {
      // User-provided
      name: data.name,
      email: data.email.toLowerCase(),
      city: data.city, // exact user-entered text; never overwritten by geo
      bike_ownership: data.bikeOwnership ?? null,
      audience: data.audience,
      source: "movrr_website",
      // Geo enrichment — server-derived, clearly prefixed to avoid semantic confusion
      country_code: geo.country_code,
      geo_region_code: geo.geo_region_code, // ISO 3166-2 subdivision code, e.g. "NH"
      geo_city: geo.geo_city, // IP-derived city; distinct from user-entered city
      timezone: geo.timezone,
      geo_source: geo.geo_source,
      // UTM attribution
      utm_source: data.utm_source ?? null,
      utm_medium: data.utm_medium ?? null,
      utm_campaign: data.utm_campaign ?? null,
      utm_content: data.utm_content ?? null,
      utm_term: data.utm_term ?? null,
      // Request context
      referrer: data.referrer ?? null,
      landing_path: data.landing_path ?? null,
      acquisition_channel: classifyAcquisitionChannel(
        data.utm_medium,
        data.utm_source,
        data.referrer,
      ),
    };

    const result = process.env.LOOPS_ENABLED === "true"
      ? await registerForUpdates(row)
      : await (await createSupabaseServerClient()).from("waitlist").insert(row);
    if ("id" in result) signupId = result.id;
    const dbError = result.error;
    if (dbError) {
      // 23505 = unique_violation — email already registered
      if (dbError.code === "23505") {
        return { success: false, error: messages.duplicate };
      }
      console.error("[waitlist] db insert failed:", dbError.code);
      return { success: false, error: messages.generic };
    }
  } catch {
    console.error("[waitlist] database unavailable");
    return { success: false, error: messages.generic };
  }

  if (signupId) {
    const id = signupId;
    after(async () => {
      try {
        await deliverSignupAlert(id);
      } catch {
        console.error("[signup-alert] scheduled recovery pending");
      }
    });
    after(async () => {
      try {
        await syncCityUpdate(id);
        // Help drain due retries between scheduled runs.
        await syncCityUpdate();
      } catch {
        console.error("[loops] delivery pending");
      }
    });
  }

  // Send emails — failure is non-blocking; DB write is the source of truth
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const submittedAt = new Date().toISOString();
    const results = await Promise.all([
      resend.emails.send({
        from: FROM,
        to: data.email,
        subject:
          locale === "nl"
            ? "Je bent geregistreerd — MOVRR"
            : "You're registered — MOVRR",
        react: WaitlistConfirmation({ data, locale }),
        text: waitlistConfirmationText({ data, locale }),
      }),
      // When the server registration queue is enabled, the worker owns the alert.
      ...(signupId ? [] : [resend.emails.send({
        from: FROM,
        to: signupInbox(),
        subject: `New registration · ${data.audience} · ${data.city}`,
        react: WaitlistNotification({ data, geo, submittedAt }),
        text: waitlistNotificationText({ data, geo, submittedAt }),
      })]),
    ]);
    for (const result of results) {
      if (result.error) {
        console.error("[waitlist] email delivery failed:", result.error.name);
      }
    }
  } catch {
    console.error("[waitlist] email delivery failed");
  }

  return { success: true };
}

"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarPlus, Link2 } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import { reserve } from "@/lib/events/join";
import type { CityEvent } from "@/lib/events/model";
import { CTAReveal } from "@/components/motion/MarketingMotion";

const responses: Record<Locale, Record<string, string>> = {
  en: {
    joined: "You’re on the list. Save the date below.",
    full: "All places have been taken.",
    limited: "Too many attempts. Try again in an hour.",
    invalid: "Check your name and email address.",
    closed: "Registration is closed.",
    failed: "Couldn’t confirm your place. Try again.",
  },
  nl: {
    joined: "Je staat op de lijst. Zet de datum in je agenda.",
    full: "Alle plekken zijn bezet.",
    limited: "Te veel pogingen. Probeer het over een uur opnieuw.",
    invalid: "Controleer je naam en e-mailadres.",
    closed: "Inschrijving gesloten.",
    failed: "Aanmelden is niet gelukt. Probeer het opnieuw.",
  },
};
function download(e: CityEvent, locale: Locale) {
  const stamp = (date: string) =>
    new Date(date).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const escape = (s: string) =>
    s.replace(/[\\,;]/g, "\\$&").replace(/[\r\n]+/g, " ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MOVRR//Events//EN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "@movrr.nl",
    "DTSTAMP:" + stamp(new Date().toISOString()),
    "DTSTART:" + stamp(e.starts_at),
    "DTEND:" + stamp(e.ends_at),
    "SUMMARY:" + escape(e[`title_${locale}`]),
    "LOCATION:" + escape(e.meeting + ", " + e.city),
    "URL:" + location.origin + location.pathname,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = e.slug + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Booking({
  event: e,
  locale,
  open,
}: {
  event: CityEvent;
  locale: Locale;
  open: boolean;
}) {
  const nl = locale === "nl";
  const [state, submit, pending] = useActionState(reserve, "");
  const [share, setShare] = useState("");
  return (
    <>
      {open &&
        e.remaining > 0 &&
        !["joined", "full", "closed"].includes(state) && (
          <form action={submit} className="space-y-4">
            <input name="id" type="hidden" value={e.id} />
            <input name="website" tabIndex={-1} autoComplete="off" hidden />
            <label className="block text-sm">
              {nl ? "Naam" : "Name"}
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={100}
                className="mt-2 block h-12 w-full rounded-xl bg-movrr-bg-canvas px-4 text-base"
              />
            </label>
            <label className="block text-sm">
              {nl ? "E-mailadres" : "Email"}
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                className="mt-2 block h-12 w-full rounded-xl bg-movrr-bg-canvas px-4 text-base"
              />
            </label>
            <p className="text-sm leading-relaxed">
              {nl
                ? "We gebruiken je gegevens alleen voor dit evenement."
                : "We’ll only use your details for this event."}{" "}
              <Link
                href={withLocalePath(locale, "/privacy")}
                className="underline"
              >
                {nl ? "Privacybeleid" : "Privacy policy"}
              </Link>
            </p>
            <button
              disabled={pending}
              className="group flex h-12 w-full items-center justify-center gap-4 rounded-xl bg-movrr-bg-primary text-sm font-semibold text-movrr-text-inverse disabled:opacity-70"
            >
              <CTAReveal>
                {pending
                  ? nl
                    ? "Bezig…"
                    : "Joining…"
                  : nl
                    ? "Meld je aan"
                    : "Join this event"}
              </CTAReveal>
              <ArrowRight size={16} />
            </button>
          </form>
        )}
      <p role="status" className="mt-5 font-semibold">
        {responses[locale][state]}
      </p>
      <div className="mt-4 flex flex-wrap gap-x-6 text-sm font-semibold">
        {open && (
          <button
            className="inline-flex min-h-11 items-center gap-2"
            onClick={() => download(e, locale)}
          >
            <CalendarPlus size={17} />
            {nl ? "In agenda zetten" : "Add to calendar"}
          </button>
        )}
        <button
          className="inline-flex min-h-11 items-center gap-2"
          onClick={async () => {
            const url = location.origin + location.pathname;
            try {
              await navigator.clipboard.writeText(url);
              setShare(nl ? "Link gekopieerd" : "Link copied");
            } catch {
              setShare(url);
            }
          }}
        >
          <Link2 size={17} />
          {nl ? "Deel" : "Share"}
        </button>
      </div>
      <p role="status" className="text-sm">
        {share}
      </p>
    </>
  );
}

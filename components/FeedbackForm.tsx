"use client";
import { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Smile,
  Frown,
  Meh,
  SmilePlus,
  Annoyed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import { submitFeedback } from "@/app/actions/feedback";
import { categories } from "@/lib/feedback";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";

const option =
  "cursor-pointer rounded-full border border-movrr-text-brand/20 transition-colors hover:border-movrr-text-brand peer-checked:bg-movrr-bg-secondary peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-movrr-text-brand";
const field =
  "mt-2 block w-full rounded-2xl border border-movrr-text-brand/25 bg-white p-4 text-base font-normal placeholder:text-movrr-text-brand/70 focus-visible:outline-2 focus-visible:outline-movrr-text-brand";

function focusConfirmation(element: HTMLDivElement | null) {
  if (!element) return;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: "nearest", behavior: "instant" });
}

export function FeedbackForm({ locale }: { locale: Locale }) {
  const nl = locale === "nl";
  const [state, set] = useState<
    "idle" | "pending" | Awaited<ReturnType<typeof submitFeedback>>
  >("idle");
  const [rating, chooseRating] = useState<number | null>(null);
  const busy = useRef(false);
  const labels = nl
    ? ["Slecht", "Matig", "Neutraal", "Goed", "Uitstekend"]
    : ["Poor", "Fair", "Okay", "Good", "Great"];
  const topics = nl
    ? ["Algemeen", "Een idee", "Een probleem", "Iets anders"]
    : ["General", "Suggest a feature", "Report an issue", "Other"];
  const errors = {
    invalid: nl
      ? "Controleer je bericht en e-mailadres."
      : "Check your message and email address.",
    limited: nl
      ? "Te veel berichten. Probeer het over 15 minuten opnieuw."
      : "Too many messages. Try again in 15 minutes.",
    error: nl
      ? "Versturen lukt nu niet. Probeer het opnieuw."
      : "We couldn’t send your feedback. Please try again.",
  };
  if (state === "ok")
    return (
      <div
        role="status"
        tabIndex={-1}
        ref={focusConfirmation}
        className="scroll-mt-28 scroll-mb-8 rounded-3xl bg-movrr-bg-secondary p-6 text-white sm:p-9 lg:self-center [@media(max-height:400px)]:p-4"
      >
        <Check className="mb-6 size-9 [@media(max-height:400px)]:mb-2 [@media(max-height:400px)]:size-6" />
        <h2 className="text-3xl font-semibold tracking-tight">
          {nl ? "Bedankt voor je feedback." : "Thanks for sharing."}
        </h2>
        <p className="mt-3">
          {nl
            ? "Je bericht is bij het MOVRR-team aangekomen."
            : "Your feedback is with the MOVRR team."}
        </p>
        <Link
          className="mt-8 inline-flex items-center gap-2 underline underline-offset-4 [@media(max-height:400px)]:mt-3"
          href={withLocalePath(locale, "/")}
        >
          {nl ? "Terug naar home" : "Back to home"}
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  return (
    <form
      aria-busy={state === "pending"}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy.current) return;
        const data = new FormData(e.currentTarget);
        busy.current = true;
        set("pending");
        try {
          set(
            await submitFeedback({
              locale,
              category: data.get("category"),
              message: data.get("message"),
              email: String(data.get("email")).trim(),
              website: data.get("website"),
              rating: data.has("rating") ? Number(data.get("rating")) : null,
            }),
          );
        } catch {
          set("error");
        } finally {
          busy.current = false;
        }
      }}
    >
      <fieldset
        disabled={state === "pending"}
        className="min-w-0 space-y-7 font-semibold"
      >
        <input
          hidden
          tabIndex={-1}
          autoComplete="off"
          name="website"
          defaultValue=""
        />
        <fieldset>
          <legend>
            {nl ? "Hoe was je ervaring?" : "How was your experience?"}{" "}
            <span className="text-sm font-normal">
              {nl ? "(optioneel)" : "(optional)"}
            </span>
          </legend>
          <div className="mt-3 flex max-w-sm justify-between gap-1 max-[360px]:text-center">
            {[Frown, Annoyed, Meh, Smile, SmilePlus].map((Icon, i) => (
              <label
                key={i}
                className="flex flex-col items-center gap-1 text-xs font-medium max-[360px]:text-[10px]"
              >
                <input
                  className="peer sr-only"
                  type="radio"
                  name="rating"
                  checked={rating === i + 1}
                  onChange={() => chooseRating(i + 1)}
                  value={i + 1}
                />
                <span
                  className={
                    option + " grid size-11 place-items-center sm:size-13"
                  }
                >
                  <Icon aria-hidden strokeWidth={1.6} />
                </span>
                {labels[i]}
              </label>
            ))}
          </div>
          {rating !== null && (
            <button
              type="button"
              className="mt-2 text-sm font-normal underline underline-offset-4"
              onClick={() => chooseRating(null)}
            >
              {nl ? "Beoordeling wissen" : "Clear rating"}
            </button>
          )}
        </fieldset>
        <fieldset>
          <legend>
            {nl ? "Waar gaat het over?" : "What would you like to share?"}
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((value, i) => (
              <label key={value}>
                <input
                  className="peer sr-only"
                  type="radio"
                  name="category"
                  value={value}
                  defaultChecked={!i}
                />
                <span
                  className={
                    option + " inline-block px-4 py-3 text-sm font-medium"
                  }
                >
                  {topics[i]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          {nl ? "Je bericht" : "Your message"}
          <textarea
            className={field}
            name="message"
            rows={4}
            minLength={3}
            maxLength={3000}
            required
            placeholder={
              nl
                ? "Wat zou je volgende rit beter maken?"
                : "What would make your next ride better?"
            }
          />
        </label>
        <label className="block">
          {nl ? "E-mailadres (optioneel)" : "Email address (optional)"}
          <input
            className={field}
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
          />
          <span className="mt-2 block text-sm font-normal text-movrr-text-brand/85">
            {nl
              ? "Alleen als je een reactie wilt. We schrijven je nergens voor in."
              : "Only if you’d like a reply. We won’t add you to a mailing list."}
          </span>
        </label>
        {state in errors && (
          <p role="alert" className="text-sm text-movrr-error">
            {errors[state as keyof typeof errors]}
          </p>
        )}
        <Button
          type="submit"
          className="group min-h-13 w-full rounded-2xl bg-movrr-bg-secondary font-semibold text-white hover:bg-movrr-bg-primary"
        >
          <CTAReveal>
            {state === "pending"
              ? nl
                ? "Bezig…"
                : "Sending…"
              : nl
                ? "Feedback versturen"
                : "Send feedback"}
          </CTAReveal>
          <ArrowRight className="transition-transform group-hover:translate-x-1" />
        </Button>
        <p className="text-center text-sm">
          {nl
            ? "We bewaren je feedback 12 maanden in onze inbox. Spam verwijderen we na 30 dagen."
            : "We keep feedback in our inbox for 12 months and remove spam after 30 days."}
        </p>
        <Link
          className="block text-center text-sm font-normal underline underline-offset-4"
          href={withLocalePath(locale, "/privacy")}
        >
          {nl ? "Privacybeleid" : "Privacy policy"}
        </Link>
      </fieldset>
    </form>
  );
}

"use client";

import { track } from "@vercel/analytics";
import { usePathname } from "next/navigation";
import { summaryMarks } from "@/components/icons/summaryMarks";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import { getSummaryLinks } from "@/lib/ai-summary";
import { consentService } from "@/lib/consent/service";

export function AISummaryLinks() {
  const { locale } = useCommonCopy();
  const summary = getSummaryLinks(usePathname(), locale);
  if (!summary) return null;

  const label = locale === "nl" ? "Samenvatten met AI" : "Summarise with AI";
  return (
    <div
      role="group"
      aria-label={label}
      className="order-last flex basis-full flex-wrap items-center justify-center gap-x-2 md:order-none md:basis-auto"
    >
      <span className="text-xs text-movrr-text-inverse/75">{label}</span>
      <div className="flex">
        {summary.links.map(({ name, icon, href }) => (
          <a
            key={name}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={name}
            aria-label={
              locale === "nl"
                ? `Vat deze pagina samen met ${name} (nieuw tabblad)`
                : `Summarise this page with ${name} (opens in a new tab)`
            }
            onClick={() => {
              if (
                consentService.getConsent()?.state?.analytics === true &&
                !consentService.shouldReprompt()
              ) {
                track("footer_ai_summary", {
                  provider: name,
                  page: summary.page,
                  locale,
                });
              }
            }}
            className="group flex size-11 items-center justify-center rounded-lg text-movrr-text-inverse/65 transition-colors hover:text-movrr-green-text focus-visible:text-movrr-green-text focus-visible:outline-2 focus-visible:outline-movrr-green-text"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="size-5 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-y-0.5"
            >
              <path d={summaryMarks[icon]} />
            </svg>
          </a>
        ))}
      </div>
    </div>
  );
}

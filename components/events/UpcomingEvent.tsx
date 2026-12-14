import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import { readEvents } from "@/lib/events/server";
import { when } from "@/lib/events/model";
import { CTAReveal } from "@/components/motion/MarketingMotion";

async function NextDate({ locale }: { locale: Locale }) {
  const { items } = await readEvents();
  const event = items.find((item) => item.remaining > 0);
  if (!event) return null;
  return (
    <section className="bg-movrr-bg-soft text-movrr-text-brand">
      <div className="movrr-shell flex flex-wrap items-center justify-between gap-6 py-14">
        <div>
          <h2 className="text-4xl font-semibold tracking-[-.045em] [overflow-wrap:anywhere]">
            {event[`title_${locale}`]}
          </h2>
          <p className="mt-3">
            {event.city} · {when(event, locale)}
          </p>
        </div>
        <Link
          className="group inline-flex min-h-12 items-center gap-4 rounded-xl bg-movrr-bg-primary px-6 text-sm font-semibold text-movrr-text-inverse"
          href={withLocalePath(locale, "/events/" + event.slug)}
        >
          <CTAReveal>
            {locale === "nl" ? "Bekijk evenement" : "View event"}
          </CTAReveal>
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </section>
  );
}
export function UpcomingEvent({ locale }: { locale: Locale }) {
  return (
    <Suspense fallback={null}>
      <NextDate locale={locale} />
    </Suspense>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroHeadline, CTAReveal } from "@/components/motion/MarketingMotion";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import { readEvents } from "@/lib/events/server";
import { Schedule } from "./Schedule";

export async function Events({
  locale,
  copy,
}: {
  locale: Locale;
  copy: { intro: string; action: string };
}) {
  const nl = locale === "nl";
  const { items, failed } = await readEvents();
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="bg-movrr-bg-canvas text-movrr-text-brand"
      >
        <section className="relative isolate bg-movrr-bg-primary text-movrr-text-inverse">
          <div className="absolute inset-x-0 top-0 -z-20 h-[64%] md:h-full">
            <Image
              src="/images/movrr-events.webp"
              fill
              priority
              sizes="(max-width:767px) 1180px, max(100vw, 180svh)"
              quality={90}
              className="object-cover object-[61%_center] md:object-[65%_center]"
              alt=""
            />
          </div>
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,var(--color-movrr-bg-primary)_36%,rgba(6,29,18,.7)_50%,transparent_72%,rgba(0,0,0,.4))] md:bg-[linear-gradient(90deg,rgba(5,25,15,.9),rgba(5,25,15,.58)_37%,transparent_70%),linear-gradient(180deg,rgba(0,0,0,.4),transparent_30%)]" />
          <div className="movrr-shell flex min-h-[clamp(640px,85svh,860px)] flex-col items-start justify-end pt-48 pb-16 md:justify-center md:py-32">
            <HeroHeadline
              first={nl ? "Samen" : "Better"}
              second={nl ? "op pad." : "together."}
              className="text-[clamp(3.75rem,8vw,7.25rem)] leading-[.94] font-semibold tracking-[-.06em]"
            />
            <p className="mt-6 max-w-sm leading-relaxed md:w-[42%]">
              {copy.intro}
            </p>
            <a
              href="#events"
              className="group mt-7 inline-flex h-12 items-center gap-5 rounded-xl bg-movrr-bg-canvas px-6 text-sm font-semibold text-movrr-text-brand"
            >
              <CTAReveal>{copy.action}</CTAReveal>
              <ArrowDown
                size={16}
                className="motion-safe:transition-transform group-hover:translate-y-1"
              />
            </a>
          </div>
        </section>
        <section
          id="events"
          className="movrr-shell scroll-mt-14 py-16 lg:py-24"
        >
          <h2 className="mb-8 text-[clamp(2.5rem,5vw,5rem)] leading-none font-semibold tracking-[-.055em]">
            {nl ? "Op de agenda." : "Coming up."}
          </h2>
          {items.length ? (
            <Schedule items={items} locale={locale} />
          ) : (
            <div className="max-w-xl">
              <p className="mb-6 leading-relaxed">
                {failed
                  ? nl
                    ? "De agenda is tijdelijk niet beschikbaar. Probeer het later opnieuw."
                    : "We couldn’t load the calendar. Please check back soon."
                  : nl
                    ? "Er staan nog geen evenementen gepland. Ontvang een bericht zodra er iets in jouw stad gebeurt."
                    : "No dates on the calendar yet. Get updates from MOVRR in your city."}
              </p>
              <Link
                href={withLocalePath(locale, "/city-updates")}
                className="group inline-flex items-center gap-4 rounded-xl bg-movrr-bg-primary px-6 py-4 text-sm font-semibold text-movrr-text-inverse"
              >
                <CTAReveal>
                  {nl ? "Stadsupdates" : "Get city updates"}
                </CTAReveal>
                <ArrowUpRight size={17} />
              </Link>
            </div>
          )}
        </section>
        <section className="bg-movrr-bg-primary text-movrr-text-inverse">
          <div className="movrr-shell grid items-center gap-9 py-16 md:grid-cols-2 md:py-24">
            <h2 className="max-w-lg text-[clamp(2.5rem,5vw,5rem)] leading-none font-semibold tracking-[-.05em]">
              {nl ? "Bij jou afspreken?" : "Meet at your place?"}
            </h2>
            <div className="max-w-md">
              <p className="mb-6 leading-relaxed">
                {nl
                  ? "Een café, een fietsenwinkel of een favoriete route? Organiseer samen met MOVRR een rit of meetup in jouw buurt."
                  : "Have a café, a bike shop or a favourite route? Bring your neighbourhood together for a ride or meetup with MOVRR."}
              </p>
              <Link
                href={withLocalePath(locale, "/contact")}
                className="group inline-flex items-center gap-3 border-b pb-2 font-semibold"
              >
                <CTAReveal>
                  {nl ? "Organiseer een evenement" : "Host an event"}
                </CTAReveal>
                <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer cta={false} />
    </>
  );
}

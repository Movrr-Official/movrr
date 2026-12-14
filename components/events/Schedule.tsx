"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import { kinds, images, when, type CityEvent } from "@/lib/events/model";

export function Schedule({
  items,
  locale,
}: {
  items: CityEvent[];
  locale: Locale;
}) {
  const [category, setCategory] = useState("all");
  const nl = locale === "nl";
  return (
    <>
      <div className="mb-10 flex flex-wrap gap-2">
        {Object.entries(kinds[locale])
          .filter(([k]) => k === "all" || items.some((e) => e.category === k))
          .map(([k, label]) => (
            <button
              key={k}
              aria-pressed={category === k}
              onClick={() => setCategory(k)}
              className="min-h-11 rounded-full border border-current/20 px-5 text-sm font-medium transition-colors hover:bg-movrr-bg-soft aria-pressed:bg-movrr-bg-primary aria-pressed:text-movrr-text-inverse"
            >
              {label}
            </button>
          ))}
      </div>
      <div aria-live="polite" className="grid gap-x-8 gap-y-14 md:grid-cols-2">
        {items
          .filter((e) => category === "all" || e.category === category)
          .map((e, i) => (
            <Link
              key={e.id}
              href={withLocalePath(locale, "/events/" + e.slug)}
              className={
                i === 0
                  ? "group grid items-center gap-6 border-b border-movrr-border-soft pb-12 md:col-span-2 md:grid-cols-[1.3fr_1fr] lg:gap-16"
                  : "group block"
              }
            >
              <div className="relative aspect-[3/2] overflow-hidden rounded-3xl">
                <Image
                  src={images[e.photo]}
                  fill
                  sizes="(max-width:767px) 100vw, 600px"
                  alt=""
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-[1.035]"
                />
              </div>
              <div className={i ? "pt-6" : ""}>
                <p className="text-xs font-semibold tracking-[.12em] uppercase">
                  {kinds[locale][e.category]} · {e.city}
                </p>
                <h3
                  className={
                    "my-4 leading-[1.02] font-semibold tracking-[-.045em] " +
                    (i ? "text-3xl" : "text-4xl lg:text-6xl")
                  }
                >
                  {e[`title_${locale}`]}
                </h3>
                <time dateTime={e.starts_at}>{when(e, locale)}</time>
                <p className="mt-2 text-sm">
                  {e.remaining
                    ? nl
                      ? "Gratis"
                      : "Free"
                    : nl
                      ? "Vol"
                      : "Fully booked"}
                </p>
                <span className="mt-7 inline-flex items-center gap-4 text-sm font-semibold">
                  <CTAReveal>
                    {nl ? "Bekijk evenement" : "View event"}
                  </CTAReveal>
                  <ArrowRight
                    size={17}
                    className="motion-safe:transition-transform group-hover:translate-x-1"
                  />
                </span>
              </div>
            </Link>
          ))}
      </div>
    </>
  );
}

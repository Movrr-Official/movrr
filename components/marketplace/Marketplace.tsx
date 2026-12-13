import Image from "next/image";
import cafe from "@/public/images/movrr-marketplace-cafe.webp";
import Link from "next/link";
import { cache, Suspense } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroHeadline, CTAReveal } from "@/components/motion/MarketingMotion";
import { StoreBadges } from "@/components/app-showcase/StoreBadges";
import { appShowcaseCopy } from "@/lib/app-showcase/copy";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import { catalogue } from "@/lib/marketplace/catalogue";
import { copy } from "@/lib/marketplace/copy";
import { Catalogue, Spotlight } from "./Catalogue";
import styles from "./marketplace.module.css";

type Props = { locale: Locale };

// Share one shop snapshot within the request, never between visitors.
const readShop = cache(catalogue);

async function ShopCopy({
  locale,
  field,
}: Props & { field: "name" | "intro" | "action" }) {
  const { items } = await readShop();
  const t = copy[locale];
  if (!items.some((item) => item.available) && field === "action")
    return t.previewAction;
  if (!items[0]?.comingSoon) return t[field];
  if (field === "name") return `${t.name} · ${t.soon}`;
  return field === "intro" ? t.previewIntro : t.previewAction;
}

async function Collection({
  locale,
  compact = false,
}: Props & { compact?: boolean }) {
  const { items, failed } = await readShop();
  const comingSoon = items[0]?.comingSoon;
  const t = copy[locale];
  if (!items.length && compact) return null;
  const rewards = compact ? items.slice(0, 3) : items;
  return (
    <div
      id="catalogue"
      className="scroll-mt-16 bg-movrr-bg-canvas text-movrr-text-brand"
    >
      {!compact && items.length > 0 && (
        <Spotlight items={items} locale={locale} />
      )}
      <div className="movrr-shell py-16 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            {compact && (
              <p className="mb-4 text-xs font-semibold tracking-[0.14em] uppercase">
                {comingSoon ? `${t.name} · ${t.soon}` : t.name}
              </p>
            )}
            <h2 className="text-[clamp(2.5rem,5vw,4.75rem)] leading-none font-semibold tracking-[-0.05em]">
              {compact ? t.picks : t.heading}
            </h2>
          </div>
          {compact && (
            <Link
              href={withLocalePath(locale, "/marketplace")}
              className="group inline-flex min-h-11 items-center gap-3 text-sm font-semibold"
            >
              <CTAReveal>{t.view}</CTAReveal>
              <ArrowRight
                size={17}
                className="motion-safe:transition-transform group-hover:translate-x-1"
              />
            </Link>
          )}
        </div>
        <p className="mt-4 text-sm text-movrr-text-brand/85">
          {comingSoon ? t.previewNote : t.availability}
        </p>
        {items.length ? (
          <Catalogue locale={locale} items={rewards} compact={compact} />
        ) : (
          <p role="status" className="mt-6 max-w-lg text-movrr-text-brand/85">
            {failed ? t.error : t.none}
            {failed && (
              <a
                className="ml-2 underline"
                href={withLocalePath(locale, "/marketplace")}
              >
                {t.retry}
              </a>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

export function MarketPreview({ locale }: Props) {
  return (
    <Suspense fallback={null}>
      <Collection locale={locale} compact />
    </Suspense>
  );
}

export function Marketplace({ locale }: Props) {
  const t = copy[locale];
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <section className="relative isolate overflow-hidden bg-movrr-bg-primary text-movrr-text-inverse">
          <div className={styles.media}>
            <Image
              src={cafe}
              alt={t.alt}
              fill
              priority
              quality={90}
              sizes="(max-width:767px) 180vw, 100vw"
              className="object-cover"
            />
          </div>
          <div
            className={`${styles.hero} movrr-shell flex flex-col items-start justify-end md:justify-center`}
          >
            <p className="mb-6 text-xs font-semibold tracking-[0.16em] uppercase">
              <Suspense fallback={t.name}>
                <ShopCopy locale={locale} field="name" />
              </Suspense>
            </p>
            <HeroHeadline
              first={t.first}
              second={t.second}
              className="text-[clamp(2rem,10vw,5.75rem)] leading-[0.98] font-semibold tracking-[-0.055em] md:text-[clamp(2.35rem,4.7vw,5.25rem)]"
            />
            <p
              className={`${styles.intro} mt-6 max-w-md text-base leading-relaxed md:w-[43%]`}
            >
              <Suspense fallback={t.intro}>
                <ShopCopy locale={locale} field="intro" />
              </Suspense>
            </p>
            <a
              href="#catalogue"
              className="group mt-8 inline-flex h-12 items-center gap-4 rounded-xl bg-movrr-bg-canvas px-6 text-sm font-semibold text-movrr-text-brand"
            >
              <CTAReveal>{t.explore}</CTAReveal>
              <ArrowDown
                size={16}
                className="motion-safe:transition-transform group-hover:translate-y-1"
              />
            </a>
          </div>
        </section>
        <Suspense
          fallback={
            <div
              id="catalogue"
              className="movrr-shell min-h-96 py-20"
              aria-busy="true"
            >
              {t.heading}…
            </div>
          }
        >
          <Collection locale={locale} />
        </Suspense>
        <section className="bg-movrr-bg-primary py-20 text-movrr-text-inverse lg:py-32">
          <div className="movrr-shell grid items-end gap-8 md:grid-cols-2">
            <h2 className="max-w-lg text-[clamp(2.75rem,6vw,5.5rem)] leading-[0.98] font-semibold tracking-[-0.055em]">
              {t.cta}
            </h2>
            <div>
              <p className="mb-6 max-w-sm leading-relaxed">
                <Suspense fallback={null}>
                  <ShopCopy locale={locale} field="action" />
                </Suspense>
              </p>
              <StoreBadges copy={appShowcaseCopy[locale].download} />
            </div>
          </div>
        </section>
      </main>
      <Footer cta={false} />
    </>
  );
}

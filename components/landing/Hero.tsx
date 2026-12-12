"use client";

import motionStyles from "@/components/motion/marketing-motion.module.css";
import { getImageProps } from "next/image";
import Link from "next/link";
import { CTAReveal, HeroHeadline } from "@/components/motion/MarketingMotion";
import { ArrowDown, ArrowRight } from "lucide-react";
import type { HomeCopy } from "@/locales/types";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import styles from "./hero.module.css";
import scrollStyles from "@/components/ui/scroll-cue.module.css";

export function Hero({ copy, locale }: { copy: HomeCopy["hero"]; locale: Locale }) {
  const imageOptions = {
    sizes: "100vw",
    quality: 88,
    fetchPriority: "high",
  } as const;
  const { props: wide } = getImageProps({
    ...imageOptions,
    alt: copy.imageAlt,
    src: "/images/movrr-home-cycle-lane.webp",
    width: 1536,
    height: 1024,
  });
  const { props: panorama } = getImageProps({
    ...imageOptions,
    alt: copy.imageAlt,
    src: "/images/movrr-home-cycle-lane-wide.webp",
    width: 2048,
    height: 1024,
  });
  const { props: phone } = getImageProps({
    ...imageOptions,
    alt: copy.imageAlt,
    src: "/images/movrr-home-cycle-lane-phone.webp",
    width: 990,
    height: 990,
  });

  return (
    <section data-home-hero className={`${styles.section} relative isolate overflow-hidden bg-movrr-bg-primary`}>
      <div className={styles.media}>
        <picture>
          <source
            media="(width >= 64rem) and (min-aspect-ratio: 17/10)"
            sizes={panorama.sizes}
            srcSet={panorama.srcSet}
          />
          <source
            media="(width < 40rem) and (height >= 44rem)"
            sizes={phone.sizes}
            srcSet={phone.srcSet}
          />
          <img {...wide} alt={copy.imageAlt} loading="eager" className={styles.photo} />
        </picture>
      </div>

      <div className={`${styles.content} relative z-10 mx-auto max-w-7xl px-6 lg:px-12`}>
        <div className={styles.copyWidth}>
          {/* Headline */}
          <HeroHeadline
            className={`${styles.title} font-semibold leading-[0.96] tracking-[-0.04em] text-movrr-text-inverse`}
            first={copy.titleLine1}
            second={copy.titleLine2}
          />

          {/* Subtitle */}
          <p
            className={`${styles.description} ${motionStyles.description} mt-4 max-w-xl text-base leading-relaxed text-movrr-text-inverse/90 sm:mt-6 lg:text-[1.05rem]`}
          >
            {copy.description}
          </p>

          {/* CTA */}
          <div
            className={`${styles.actions} ${motionStyles.actions} mt-5 sm:mt-7`}
          >
            <div className={`${styles.actionRow} flex flex-wrap gap-2 sm:gap-3`}>
              <Link
                href={withLocalePath(locale, "/app")}
                className="group inline-flex h-12 items-center gap-2 rounded-xl border border-movrr-text-inverse/30 bg-movrr-bg-surface px-3 text-sm font-semibold text-movrr-text-brand transition-colors duration-200 hover:bg-movrr-bg-elevated sm:gap-2.5 sm:px-7"
              >
                <CTAReveal>{copy.riderCta}</CTAReveal>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:rotate-45" />
              </Link>
              <Link
                href={withLocalePath(locale, "/brands")}
                className="inline-flex h-12 items-center rounded-xl border border-movrr-text-inverse/50 bg-transparent px-3 text-sm font-medium text-movrr-text-inverse transition-colors duration-200 hover:bg-movrr-text-inverse/8 sm:px-7"
              >
                <CTAReveal>{copy.brandCta}</CTAReveal>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <a className={`${styles.scrollNudge} ${scrollStyles.cue}`} href="#movement-benefits" aria-label={copy.scrollNudge}>
        <ArrowDown size={18} aria-hidden="true" />
      </a>
    </section>
  );
}

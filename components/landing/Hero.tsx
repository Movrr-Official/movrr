"use client";

import motionStyles from "@/components/motion/marketing-motion.module.css";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { CTAReveal, HeroHeadline } from "@/components/motion/MarketingMotion";
import { ArrowBigDown, ArrowRight } from "lucide-react";
import type { HomeCopy } from "@/locales/types";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import styles from "./hero.module.css";
import scrollStyles from "@/components/ui/scroll-cue.module.css";

export function Hero({ copy, locale }: { copy: HomeCopy["hero"]; locale: Locale }) {
  const arrowMask = useId();
  const [hasScrolled, setHasScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (offset) => setHasScrolled(offset > 48));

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

      <a
        className={`${styles.scrollNudge} ${scrollStyles.cue} ${scrollStyles.light}`}
        href="#movement-benefits"
        aria-label={copy.scrollNudge}
        data-scrolled={hasScrolled}
        inert={hasScrolled}
      >
        <svg width="100%" height="100%" className="absolute" aria-hidden="true">
          <mask id={arrowMask} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <rect width="100%" height="100%" fill="white" />
            <g transform="translate(-12 -12)">
              <ArrowBigDown x="50%" y="50%" size={24} stroke="none" fill="black" />
            </g>
          </mask>
        </svg>
        <span
          aria-hidden="true"
          className={scrollStyles.glass}
          style={{ maskImage: `url(#${arrowMask})` }}
        />
        <ArrowBigDown size={24} strokeWidth={0.8} aria-hidden="true" />
      </a>
    </section>
  );
}

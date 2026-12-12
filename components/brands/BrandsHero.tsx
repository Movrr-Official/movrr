"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { CTAReveal, HeroHeadline } from "@/components/motion/MarketingMotion";
import { ArrowRight } from "lucide-react";
import { usePageCopy } from "@/components/i18n/PageCopyProvider"; import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import type { BrandsCopy } from "@/locales/types"; import { withLocalePath } from "@/lib/i18n/routing";

export function BrandsHero() {
  const copy = usePageCopy<BrandsCopy>().hero; const { locale } = useCommonCopy();
  return (
    <section className="border-b border-movrr-text-inverse/10 bg-movrr-bg-primary pb-0 pt-44 lg:pt-56">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Full-width massive headline */}
        <HeroHeadline
          className="text-[clamp(3.5rem,8.5vw,8.5rem)] font-semibold leading-[0.88] tracking-[-0.04em] text-movrr-text-inverse"
          first={copy.titleLine1}
          second={copy.titleLine2}
          secondClassName="text-movrr-text-inverse/45"
        />

        {/* Description + CTAs — row below headline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
        >
          <p className="max-w-sm text-base leading-relaxed text-movrr-text-inverse/55">
            {copy.description}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={withLocalePath(locale, "/contact")}
              className="group inline-flex h-12 items-center gap-2.5 rounded-xl border border-movrr-text-inverse/30 bg-movrr-bg-glass px-7 text-sm font-semibold text-movrr-text-brand transition-colors duration-200 hover:bg-movrr-bg-elevated"
            >
              <CTAReveal>{copy.primary}</CTAReveal>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:rotate-45" />
            </Link>
            <Link
              href={withLocalePath(locale, "/how-it-works")}
              className="inline-flex h-12 items-center rounded-xl border border-movrr-text-inverse/15 bg-transparent px-7 text-sm font-medium text-movrr-text-inverse/75 transition-colors duration-200 hover:bg-movrr-text-inverse/8 hover:text-movrr-text-inverse"
            >
              <CTAReveal>{copy.secondary}</CTAReveal>
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Full-bleed image — proves the claim */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="relative mt-14 aspect-4/3 w-full overflow-hidden sm:aspect-video lg:aspect-21/9"
      >
        <Image
          src="/images/movrr-brands-hero.webp"
          alt={copy.imageAlt}
          fill
          quality={90}
          sizes="100vw"
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-t from-movrr-bg-backdrop/25 via-transparent to-transparent" />
      </motion.div>
    </section>
  );
}

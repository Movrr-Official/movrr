"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { CTAReveal, HeroHeadline } from "@/components/motion/MarketingMotion";
import { ArrowRight } from "lucide-react";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import type { RewardsCopy } from "@/locales/types";
import { withLocalePath } from "@/lib/i18n/routing";
import { copy as marketplace } from "@/lib/marketplace/copy";


export function RewardsHero() {
  const copy = usePageCopy<RewardsCopy>().hero;
  const { locale } = useCommonCopy();
  const stats = copy.stats;
  return (
    <section className="border-b border-movrr-text-inverse/10 bg-movrr-bg-primary pb-0 pt-44 lg:pt-56">
      {/* Centered headline block */}
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        <div className="mx-auto max-w-3xl text-center">
          <HeroHeadline
            className="text-[clamp(3rem,7vw,6.5rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-movrr-text-inverse"
            first={copy.titleLine1}
            second={copy.titleLine2}
            secondClassName="text-movrr-text-inverse/45"
          />

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.2,
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mx-auto mt-8 max-w-md text-base leading-relaxed text-movrr-text-inverse/55"
          >
            {copy.description}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.3,
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-10 flex flex-wrap justify-center gap-3"
          >
            <Link
              href={withLocalePath(locale, "/app")}
              className="group inline-flex h-12 items-center gap-2.5 rounded-xl border border-movrr-text-inverse/30 bg-movrr-bg-glass px-7 text-sm font-semibold text-movrr-text-brand transition-colors duration-200 hover:bg-movrr-bg-elevated"
            >
              <CTAReveal>{copy.cta}</CTAReveal>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:rotate-45" />
            </Link>
            <Link
              href={withLocalePath(locale, "/marketplace")}
              className="group inline-flex h-12 items-center gap-2.5 rounded-xl border border-movrr-text-inverse/40 px-6 text-sm font-semibold text-movrr-text-inverse hover:bg-movrr-text-inverse/10"
            >
              <CTAReveal>{marketplace[locale].link}</CTAReveal>
              <ArrowRight size={16} className="motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:rotate-45" />
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Stat strip — flush to section bottom, full-width */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mt-20 border-t border-movrr-text-inverse/10"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid grid-cols-1 divide-y divide-movrr-text-inverse/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="py-8 lg:px-10 lg:py-10 lg:first:pl-0 lg:last:pr-0"
              >
                <p className="text-base font-semibold tracking-[-0.01em] text-movrr-text-inverse">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-movrr-text-inverse/30">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

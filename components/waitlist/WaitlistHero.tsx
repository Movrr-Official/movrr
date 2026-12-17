"use client";

import { motion } from "framer-motion";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import type { WaitlistCopy } from "@/locales/types";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";

export function WaitlistHero({
  copy,
  locale,
  appFirst,
}: {
  copy: WaitlistCopy["hero"];
  locale: Locale;
  appFirst: boolean;
}) {
  const base = "group inline-flex min-h-12 items-center justify-center gap-3 rounded-xl px-6 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
  const primary = "bg-movrr-bg-surface font-semibold text-movrr-text-brand hover:bg-movrr-bg-elevated";
  const secondary = "border border-movrr-text-inverse/30 font-medium hover:bg-movrr-text-inverse/8";
  const appAction = (
    <Link href={withLocalePath(locale, "/app")} className={[base, appFirst ? primary : secondary].join(" ")}>
      <CTAReveal>{locale === "nl" ? "Download de app" : "Get the app"}</CTAReveal>
    </Link>
  );
  const updatesAction = (
    <a href="#signup" className={[base, appFirst ? secondary : primary].join(" ")}>
      <CTAReveal>{locale === "nl" ? "Meld je aan voor updates" : "Sign up for updates"}</CTAReveal>
      <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
    </a>
  );
  return (
    <section className="relative isolate flex min-h-[min(48rem,90svh)] items-end overflow-hidden bg-movrr-bg-primary pt-36 text-movrr-text-inverse lg:min-h-[46rem] lg:pt-44">
      <Image
        src="/images/movrr-cyclist-urban-ride.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-center"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-movrr-bg-ink/95 via-movrr-bg-ink/75 to-movrr-bg-ink/30" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-movrr-bg-ink/65 via-transparent to-movrr-bg-ink/20" />

      <div className="movrr-shell">
        <div className="max-w-4xl pb-20 lg:pb-28">
          <motion.h1
            initial={{ opacity: 1, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.15,
              duration: 0.95,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="text-[clamp(3rem,7.2vw,7.5rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-movrr-text-inverse"
          >
            {copy.titleLine1}
            <br />
            <span className="text-movrr-text-inverse/70">
              {copy.titleLine2}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              delay: 0.35,
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-10 max-w-sm text-base leading-relaxed text-movrr-text-inverse/70"
          >
            {copy.description}
          </motion.p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {appFirst ? appAction : updatesAction}
            {appFirst ? updatesAction : appAction}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import type { RidersCopy } from "@/locales/types";
import { withLocalePath } from "@/lib/i18n/routing";

export function RidersHero() {
  const copy = usePageCopy<RidersCopy>().hero;
  const { locale } = useCommonCopy();
  return (
    <section className="overflow-hidden border-b border-movrr-text-inverse/10 bg-movrr-bg-primary">
      {/* Full-viewport grid — text left, image right */}
      <div className="grid min-h-[88vh] grid-cols-1 lg:grid-cols-[1fr_minmax(0,40vw)]">
        {/* Text column */}
        <div className="flex flex-col justify-between px-6 pb-10 pt-36 md:pb-20 md:pt-44 lg:px-12 lg:pb-16 lg:pt-52">
          <div>
            <motion.h1
              initial={{ opacity: 1, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.1,
                duration: 0.8,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-[clamp(3rem,6vw,6.5rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-movrr-text-inverse"
            >
              {copy.titleLine1}
              <br />
              <span className="text-movrr-text-inverse/45">
                {copy.titleLine2}
              </span>
            </motion.h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.25,
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-12 md:mt-16"
          >
            <p className="max-w-sm text-base leading-relaxed text-movrr-text-inverse/55">
              {copy.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={withLocalePath(locale, "/app")}
                className="group inline-flex h-12 items-center gap-2.5 rounded-xl border border-movrr-text-inverse/30 bg-movrr-bg-glass px-7 text-sm font-semibold text-movrr-text-brand transition-colors duration-200 hover:bg-movrr-bg-elevated"
              >
                {copy.primary}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:rotate-45" />
              </Link>
              <Link
                href={withLocalePath(locale, "/rewards")}
                className="inline-flex h-12 items-center rounded-xl border border-movrr-text-inverse/15 bg-transparent px-7 text-sm font-medium text-movrr-text-inverse/75 transition-colors duration-200 hover:bg-movrr-text-inverse/8 hover:text-movrr-text-inverse"
              >
                {copy.secondary}
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Full portrait on phones, full-height image in the desktop split. */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex items-center justify-end px-6 pb-14 md:hidden lg:block lg:p-0"
        >
          <Image
            src="/images/movrr-cyclist-rotterdam.webp"
            alt={copy.imageAlt}
            width={1792}
            height={2400}
            quality={90}
            sizes="(min-width: 1024px) 40vw, (min-width: 768px) 1px, (min-width: 336px) 288px, calc(100vw - 48px)"
            className="h-auto w-full max-w-72 lg:absolute lg:inset-0 lg:h-full lg:max-w-none lg:object-cover lg:object-center"
            priority
          />
          <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-movrr-bg-primary/60 via-transparent to-transparent lg:block" />
          <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-t from-movrr-bg-primary/20 via-transparent to-transparent lg:block" />
        </motion.div>
      </div>
    </section>
  );
}

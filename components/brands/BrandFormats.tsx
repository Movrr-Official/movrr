"use client";

import { motion } from "framer-motion";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { EditorialImage } from "@/components/ui/editorial-image";
import { withLocalePath } from "@/lib/i18n/routing";
import type { BrandsCopy } from "@/locales/types";

const formatPhotos: Partial<Record<string, {
  src: string;
  width: number;
  height: number;
  sizes: string;
  className?: string;
}>> = {
  "01": {
    src: "/images/movrr-destination-ride-editorial.png",
    width: 2496,
    height: 1662,
    sizes: "(min-width: 1376px) 690px, (min-width: 1024px) 54vw, (min-width: 560px) 512px, calc(100vw - 48px)",
    className: "max-w-lg lg:max-w-none",
  },
  "02": {
    src: "/images/movrr-brand-activations-swarm.webp?v=917b31edacbc",
    width: 864,
    height: 1152,
    sizes: "(min-width: 1024px) 448px, (min-width: 640px) 384px, 288px",
    className: "max-w-72 justify-self-end sm:max-w-sm lg:max-w-md",
  },
};

export function BrandFormats() {
  const { formats } = usePageCopy<BrandsCopy>();
  const { locale } = useCommonCopy();
  return (
    <section>
      {formats.map((format, index) => {
        const photo = formatPhotos[format.index];
        return (
          <motion.div
            key={format.index}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{
              delay: index * 0.08,
              duration: 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`border-b px-6 py-16 lg:px-12 lg:py-28 ${
              format.dark
                ? "border-movrr-text-inverse/10 bg-movrr-bg-primary"
                : "border-movrr-border-soft bg-movrr-bg-canvas"
            }`}
          >
            <div className="mx-auto max-w-7xl">

              {/* Accent line */}
              <div className="mb-8 w-12 overflow-hidden lg:mb-12">
                <motion.div
                  className={`h-px w-full ${
                    format.dark ? "bg-movrr-success/35" : "bg-movrr-success/35"
                  }`}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  style={{ transformOrigin: "left" }}
                  transition={{
                    delay: index * 0.08,
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>

              {/* Index + tag */}
              <div className="mb-8 flex items-center gap-4 lg:mb-12">
                <span
                  className={`text-[0.62rem] font-semibold tabular-nums tracking-widest ${
                    format.dark
                      ? "text-movrr-text-inverse/25"
                      : "text-movrr-text-brand/85"
                  }`}
                >
                  {format.index}
                </span>
                <span className={`text-[0.65rem] font-semibold uppercase tracking-[0.14em] ${format.dark ? "text-movrr-success" : "text-movrr-text-brand/85"}`}>
                  {format.tag}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-x-20 lg:gap-y-8">
                <h3
                  className={`text-[clamp(3.2rem,5.6vw,6rem)] font-semibold leading-[0.88] tracking-[-0.04em] lg:col-start-1 lg:row-start-1 lg:self-end ${
                    format.dark ? "text-movrr-text-inverse" : "text-movrr-text-brand"
                  }`}
                >
                  {format.nameTop}
                  <br />
                  <span
                    className={
                      format.dark
                        ? "text-movrr-text-inverse/40"
                        : "text-movrr-text-brand/85"
                    }
                  >
                    {format.nameBottom}
                  </span>
                </h3>
                {photo && (
                  <EditorialImage
                    {...photo}
                    alt={format.imageAlt}
                    className={`${photo.className ?? ""} lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center`}
                  />
                )}

                {/* Description + use cases + CTA */}
                <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
                  <p
                    className={`mb-6 text-base leading-relaxed lg:mb-10 ${
                      format.dark
                        ? "text-movrr-text-inverse/50"
                        : "text-movrr-text-brand/85"
                    }`}
                  >
                    {format.description}
                  </p>

                  <p
                    className={`mb-6 text-[0.65rem] font-semibold uppercase tracking-[0.14em] lg:mb-10 ${
                      format.dark
                        ? "text-movrr-text-inverse/30"
                        : "text-movrr-text-brand/85"
                    }`}
                  >
                    {format.useCases.join(" · ")}
                  </p>

                  <Link
                    href={withLocalePath(locale, "/contact")}
                    className={`group inline-flex items-center gap-2.5 text-sm font-semibold transition-opacity duration-200 hover:opacity-55 ${
                      format.dark ? "text-movrr-text-inverse" : "text-movrr-text-brand"
                    }`}
                  >
                    <CTAReveal>{format.cta}</CTAReveal>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>

            </div>
          </motion.div>
        );
      })}
    </section>
  );
}

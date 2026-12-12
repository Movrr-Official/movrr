"use client";

import { motion } from "framer-motion";
import {
  CompassIcon,
  BroadcastIcon,
  LiveRouteIcon,
} from "@/components/icons/MovrrIcons";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { EditorialImage } from "@/components/ui/editorial-image";
import type { HowItWorksCopy } from "@/locales/types";


export function ForBrands() {
  const copy = usePageCopy<HowItWorksCopy>().brands;
  const steps = copy.steps.map((step, index) => ({
    ...step,
    icon: [CompassIcon, BroadcastIcon, LiveRouteIcon][index],
  }));
  return (
    <section className="border-b border-movrr-text-inverse/10 bg-movrr-bg-primary py-20 lg:py-44">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Section header */}
        <div className="mb-12 grid gap-8 lg:mb-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-6 lg:col-start-2 lg:row-start-1"
          >
            <h2 className="text-[clamp(2rem,3.5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-movrr-text-inverse">
              {copy.titleLine1}
              <br />
              <span className="text-movrr-text-inverse/45">
                {copy.titleLine2}
              </span>
            </h2>
            <p className="max-w-sm text-base leading-relaxed text-movrr-text-inverse/50">
              {copy.description}
            </p>
          </motion.div>
          <EditorialImage
            src="/images/movrr-brands-hero.webp"
            alt={copy.imageAlt}
            width={2752}
            height={1536}
            sizes="(min-width: 1280px) 644px, (min-width: 1024px) 52vw, (min-width: 560px) 512px, calc(100vw - 48px)"
            className="max-w-lg lg:col-start-1 lg:row-start-1 lg:max-w-none"
          />
        </div>

        {/* Horizontal connected timeline */}
        <div className="relative">
          {/* Connecting line — draws in left to right on scroll */}
          <motion.div
            className="absolute left-5 right-5 top-5 hidden h-px origin-left bg-movrr-text-inverse/10 lg:block"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-10">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  delay: index * 0.12,
                  duration: 0.7,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col"
              >
                {/* Node circle — sits on the connecting line */}
                <div className="relative mb-12 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-movrr-text-inverse/20 bg-movrr-bg-primary">
                  <span className="text-[0.6rem] font-semibold tabular-nums tracking-widest text-movrr-text-inverse/50">
                    {step.number}
                  </span>
                </div>

                {/* Icon */}
                <step.icon
                  className="mb-7 h-9 w-9 text-movrr-success-soft/85"
                  strokeWidth={1.25}
                />

                {/* Title */}
                <h3 className="mb-5 text-[clamp(1.5rem,2vw,2rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-movrr-text-inverse">
                  {step.title}
                </h3>

                {/* Description */}
                <p className="text-base leading-relaxed text-movrr-text-inverse/45">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

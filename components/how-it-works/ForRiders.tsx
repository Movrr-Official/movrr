"use client";

import { motion } from "framer-motion";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { EditorialImage } from "@/components/ui/editorial-image";
import type { HowItWorksCopy } from "@/locales/types";


export function ForRiders() {
  const copy = usePageCopy<HowItWorksCopy>().riders;
  const steps = copy.steps;
  return (
    <section className="border-b border-movrr-border-soft bg-movrr-bg-canvas py-20 lg:py-44">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Section intro and Ride Map */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 grid gap-8 border-b border-movrr-border-soft pb-8 lg:mb-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16 lg:pb-14"
        >
          <div className="grid gap-6">
            <h2 className="text-[clamp(2rem,3.5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-movrr-text-brand">
              {copy.titleLine1}
              <br />
              <span className="text-movrr-text-brand/85">
                {copy.titleLine2}
              </span>
            </h2>
            <p className="max-w-xs text-base leading-relaxed text-movrr-text-brand/85">
              {copy.description}
            </p>
          </div>
          <EditorialImage
            src="/images/app/studio-ride.webp"
            alt={copy.imageAlt}
            width={1800}
            height={1199}
            sizes="(min-width: 1280px) 620px, (min-width: 1024px) 50vw, (min-width: 560px) 512px, calc(100vw - 48px)"
            className="max-w-lg lg:max-w-none"
          />
        </motion.div>

        {/* Full-width ghost-number steps */}
        <div className="divide-y divide-movrr-border-soft">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                delay: index * 0.1,
                duration: 0.65,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="grid grid-cols-1 gap-6 py-12 lg:grid-cols-[9rem_1fr_minmax(0,26rem)] lg:items-center lg:gap-12 lg:py-18"
            >
              {/* Ghost number */}
              <span className="text-[clamp(3.5rem,7vw,7rem)] font-semibold leading-none tracking-[-0.04em] text-movrr-text-brand/8">
                {step.number}
              </span>

              {/* Title */}
              <h3 className="text-[clamp(1.75rem,2.5vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-movrr-text-brand">
                {step.title}
              </h3>

              {/* Description */}
              <p className="text-base leading-relaxed text-movrr-text-brand/85">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

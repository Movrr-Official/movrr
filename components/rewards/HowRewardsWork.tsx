"use client";

import { motion } from "framer-motion";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { EditorialImage } from "@/components/ui/editorial-image";
import type { RewardsCopy } from "@/locales/types";


export function HowRewardsWork() {
  const { mechanics: copy, imageAlt } = usePageCopy<RewardsCopy>();
  const mechanics = copy.items;
  return (
    <section className="border-b border-movrr-border-soft bg-movrr-bg-canvas py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Section header */}
        <div className="mb-10 grid gap-8 lg:mb-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-6"
          >
            <h2 className="text-[clamp(2rem,3.5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-movrr-text-brand">
              {copy.titleLine1}
              <br />
              <span className="text-movrr-text-brand/85">
                {copy.titleLine2}
              </span>
            </h2>
            <p className="max-w-sm text-base leading-relaxed text-movrr-text-brand/85">
              {copy.description}
            </p>
          </motion.div>
          <EditorialImage
            src="/images/movrr-rewards-after-the-ride.webp"
            alt={imageAlt}
            width={1536}
            height={1024}
            sizes="(min-width: 1280px) 620px, (min-width: 1024px) 50vw, (min-width: 560px) 512px, calc(100vw - 48px)"
            className="max-w-lg lg:max-w-none"
          />
        </div>

        {/* Full-width mechanics rows */}
        <div className="divide-y divide-movrr-border-soft">
          {mechanics.map((item, index) => (
            <motion.div
              key={item.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                delay: index * 0.1,
                duration: 0.65,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="grid grid-cols-1 gap-6 py-10 lg:grid-cols-[14rem_1fr_minmax(0,26rem)] lg:items-center lg:gap-14 lg:py-18"
            >
              {/* Number column */}
              <div className="flex items-center gap-5">
                <span className="text-[0.62rem] font-semibold tabular-nums tracking-widest text-movrr-text-brand/85">
                  {item.number}
                </span>
                <div className="h-px flex-1 bg-movrr-success/25 lg:hidden" />
              </div>

              {/* Title — large, editorial weight */}
              <h3 className="text-[clamp(1.75rem,3vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-movrr-text-brand">
                {item.title}
              </h3>

              {/* Description */}
              <p className="text-base leading-relaxed text-movrr-text-brand/85">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

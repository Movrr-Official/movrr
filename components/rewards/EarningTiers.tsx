"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import type { RewardsCopy } from "@/locales/types";

export function EarningTiers({
  copy,
  photo,
}: {
  copy: RewardsCopy["tiers"];
  photo?: ReactNode;
}) {
  const tiers = copy.items.map((item, index) => ({
    ...item,
    accentWidth: ["w-8", "w-16", "w-24"][index],
  }));
  return (
    <section className="border-b border-movrr-text-inverse/10 bg-movrr-bg-primary py-32 lg:py-44">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">

        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className={photo
            ? "mb-16 grid items-center gap-8 lg:mb-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-16"
            : "mb-16 lg:mb-20"}
        >
          <h2 className="text-[clamp(2rem,3.5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-movrr-text-inverse">
            {copy.titleLine1}
            <br />
            <span className="text-movrr-text-inverse/45">{copy.titleLine2}</span>
          </h2>
          {photo}
        </motion.div>

        {/* Tier rows */}
        <div className="divide-y divide-movrr-text-inverse/8">
          {tiers.map((tier, index) => (
            <motion.div
              key={tier.number}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                delay: index * 0.12,
                duration: 0.7,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="grid grid-cols-1 gap-6 py-14 lg:grid-cols-[6rem_1fr_minmax(0,24rem)] lg:items-center lg:gap-14 lg:py-18"
            >
              {/* Escalating accent line — draws in on scroll */}
              <div className={`hidden shrink-0 overflow-hidden lg:block ${tier.accentWidth}`}>
                <motion.div
                  className="h-px w-full bg-movrr-success/40"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  style={{ transformOrigin: "left" }}
                  transition={{
                    delay: index * 0.12,
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>

              {/* Tier title */}
              <div>
                <div className="mb-3 flex items-center gap-4">
                  <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-movrr-success-soft/55">
                    {tier.label}
                  </span>
                  <span className="text-[0.62rem] font-semibold tabular-nums tracking-widest text-movrr-text-inverse/20">
                    {tier.number}
                  </span>
                  <div className={`h-px bg-movrr-success/40 lg:hidden ${tier.accentWidth}`} />
                </div>
                <h3 className="text-[clamp(1.75rem,3vw,3.25rem)] font-semibold leading-tight tracking-[-0.03em] text-movrr-text-inverse">
                  {tier.title}
                </h3>
              </div>

              {/* Description + detail */}
              <div className="space-y-4">
                <p className="text-base leading-relaxed text-movrr-text-inverse/50">
                  {tier.description}
                </p>
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-movrr-success-soft/45">
                  {tier.detail}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}

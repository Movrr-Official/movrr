"use client";

import { motion } from "framer-motion";
import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import type { RidersCopy } from "@/locales/types";
import { BoostIcon, GroupRideIcon, RideIcon } from "@/components/icons/MovrrIcons";


export function RidersEarnings() {
  const copy = usePageCopy<RidersCopy>().earnings;
  const earnings = copy.items.map((item, index) => ({
    ...item,
    // Just ride · Carry a brand (boost) · Join a campaign ride — icons escalate with the ladder
    icon: [RideIcon, BoostIcon, GroupRideIcon][index],
    iconSize: ["h-8 w-8", "h-10 w-10", "h-12 w-12"][index],
    headingSize: [
      "text-[clamp(1.75rem,2.5vw,2.5rem)]",
      "text-[clamp(2rem,3vw,3.25rem)]",
      "text-[clamp(2.5rem,3.5vw,4rem)]",
    ][index],
    descSize: index === 0 ? "text-sm" : "text-base",
    py: ["py-12 lg:py-14", "py-14 lg:py-18", "py-16 lg:py-22"][index],
  }));
  return (
    <section className="border-b border-movrr-text-inverse/10 bg-movrr-bg-primary py-32 lg:py-44">
      <div className="mx-auto max-w-7xl px-6 lg:px-12">
        {/* Heading */}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-16 text-[clamp(2rem,3.5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-movrr-text-inverse lg:mb-20"
        >
          {copy.titleLine1}
          <br />
          <span className="text-movrr-text-inverse/45">{copy.titleLine2}</span>
        </motion.h2>

        {/* Escalating ladder rows */}
        <div className="divide-y divide-movrr-text-inverse/8">
          {earnings.map((item, index) => (
            <motion.div
              key={item.number}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                delay: index * 0.12,
                duration: 0.7,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`grid grid-cols-1 gap-6 lg:grid-cols-[auto_1fr_minmax(0,24rem)] lg:items-center lg:gap-14 ${item.py}`}
            >
              {/* Escalating icon — grows with each rung of the ladder */}
              <motion.div
                className="flex w-12 shrink-0 items-center"
                initial={{ opacity: 0, scale: 0.85 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                style={{ transformOrigin: "left center" }}
                transition={{
                  delay: index * 0.12,
                  duration: 0.7,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <item.icon
                  className={`${item.iconSize} text-movrr-success-soft/85`}
                  strokeWidth={1.25}
                />
              </motion.div>

              {/* Title + label */}
              <div>
                <div className="mb-4 flex items-center gap-4">
                  <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-movrr-success-soft/55">
                    {item.label}
                  </span>
                  <span className="text-[0.62rem] font-semibold tabular-nums tracking-widest text-movrr-text-inverse/20">
                    {item.number}
                  </span>
                </div>
                <h3
                  className={`font-semibold leading-tight tracking-[-0.03em] text-movrr-text-inverse ${item.headingSize}`}
                >
                  {item.title}
                </h3>
              </div>

              {/* Description + note */}
              <div className="space-y-4">
                <p
                  className={`leading-relaxed text-movrr-text-inverse/55 ${item.descSize}`}
                >
                  {item.description}
                </p>
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-movrr-success-soft/45">
                  {item.note}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

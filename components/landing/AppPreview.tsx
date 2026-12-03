"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import type { HomeCopy } from "@/locales/types";

export function AppPreview({ copy }: { copy: HomeCopy["appPreview"] }) {
  return (
    <section
      aria-label={copy.imageAlt}
      className="relative min-h-[108vh] overflow-hidden"
    >
      <div className="absolute inset-0">
        <Image
          src="/images/movrr-app-preview-handlebar-v2.webp?v=5805fa560c67"
          alt={copy.imageAlt}
          fill
          quality={95}
          sizes="100vw"
          priority
          className="object-cover object-center"
        />
      </div>

      <div className="absolute inset-x-0 bottom-[9%] z-10 flex justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.5,
            delay: 0.2,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="flex w-[min(600px,90vw)] items-center overflow-hidden rounded-xl bg-movrr-bg-overlay/92 backdrop-blur-md"
        >
          <div className="flex h-20 w-20 shrink-0 items-center justify-center bg-movrr-bg-ink">
            <svg
              aria-hidden="true"
              viewBox="0 0 36 36"
              className="h-9 w-9 text-movrr-success-soft"
              fill="none"
            >
              {/* Tour loop drawn as the MOVRR mark: start/finish point + direction of travel */}
              <g
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <path d="M29.39 9.91L31.41 20.48A5.22 5.22 0 0 1 28.57 26.14L21.21 29.73A8.98 8.98 0 0 1 10.32 27.34L5.68 21.67A5.22 5.22 0 0 1 7.19 13.80L21.17 6.06A5.61 5.61 0 0 1 29.39 9.91Z" />
                <path d="M14.54 13.16L15.71 9.08L11.63 7.91" />
              </g>
              <circle cx="15.76" cy="28.54" r="2.5" fill="currentColor" />
            </svg>
          </div>

          <div className="min-w-0 flex-1 px-5">
            <p className="mb-1.5 text-[13px] font-semibold uppercase leading-none tracking-[0.12em] text-movrr-text-inverse">
              {copy.routeName}
            </p>
            <p className="text-[13px] font-normal tracking-[0.08em] text-movrr-text-inverse/75">
              {copy.routeDetails}
            </p>
          </div>

          <div className="pr-5">
            <ChevronDown
              aria-hidden="true"
              className="h-5 w-5 text-movrr-text-inverse/70"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

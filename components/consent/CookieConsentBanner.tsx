"use client";

import { CTAReveal } from "@/components/motion/MarketingMotion";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { Cookie } from "lucide-react";
import styles from "./cookie-preferences.module.css";
import type { ReactNode, Ref } from "react";

function BannerActions({ children }: { children: ReactNode }) {
  const isPresent = useIsPresent();
  return <div inert={!isPresent}>{children}</div>;
}

interface CookieConsentBannerProps {
  visible: boolean;
  showSettings: boolean;
  reserveHeroSpace: boolean;
  preferencesOpen: boolean;
  surfaceRef: Ref<HTMLDivElement>;
  manageRef: Ref<HTMLButtonElement>;
  settingsRef: Ref<HTMLButtonElement>;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onManage: () => void;
}

export function CookieConsentBanner({
  visible,
  showSettings,
  reserveHeroSpace,
  preferencesOpen,
  surfaceRef,
  manageRef,
  settingsRef,
  onAcceptAll,
  onRejectAll,
  onManage,
}: CookieConsentBannerProps) {
  const { copy } = useCommonCopy();
  const reduceMotion = useReducedMotion();
  if (!visible && !showSettings) return null;

  return (
    <motion.div
      ref={surfaceRef}
      inert={preferencesOpen}
      aria-hidden={preferencesOpen || undefined}
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{
        opacity: preferencesOpen ? 0 : 1,
        y: preferencesOpen && !reduceMotion ? 18 : 0,
      }}
      transition={{
        opacity: { duration: reduceMotion ? 0 : 0.24, delay: preferencesOpen || reduceMotion ? 0 : 0.08 },
        y: preferencesOpen || reduceMotion
          ? { duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }
          : { type: "spring", stiffness: 280, damping: 14, mass: 0.75, delay: 0.18 },
        layout: { duration: 0.48, ease: [0.35, 0, 0.2, 1] },
      }}
      style={{ borderRadius: visible ? 16 : 24 }}
      data-home-cookie-banner={reserveHeroSpace ? "" : undefined}
      className={cn(
        styles.surface,
        "fixed bottom-3 left-3 z-70 overflow-hidden border border-movrr-border-soft bg-movrr-bg-canvas lg:bottom-5 lg:left-5",
        visible
          ? "w-[calc(100%-1.5rem)] max-w-md shadow-lg lg:w-[23rem]"
          : "size-12 shadow-[0_1px_2px_rgb(0_0_0/0.07),0_4px_12px_rgb(0_0_0/0.11)]",
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {visible ? (
          <motion.div
            key="banner"
            role="region"
            aria-label={copy.consent.bannerAria}
            aria-live="polite"
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.16, ease: "easeOut" }}
            className="px-4 py-3.5 sm:px-5 sm:py-[1.125rem]"
          >
            <BannerActions>
              <p className="mb-2 text-sm leading-5 font-semibold tracking-[-0.015em] text-movrr-text-brand">
                {copy.consent.title}
              </p>
              <p className="text-[0.8125rem] leading-[1.45] text-movrr-text-brand/85">
                {copy.consent.body}{" "}
                <button
                  ref={manageRef}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={onManage}
                  className="text-movrr-text-brand underline underline-offset-2 transition-opacity duration-150 hover:opacity-70"
                >
                  {copy.consent.manage}
                </button>
              </p>

              <div className="mt-3 grid grid-cols-[minmax(max-content,1fr)_minmax(max-content,1fr)] gap-2.5">
                <button
                  type="button"
                  onClick={onAcceptAll}
                  className="min-h-11 whitespace-nowrap rounded-xl bg-movrr-bg-primary px-1.5 text-xs font-semibold text-movrr-text-inverse transition-opacity duration-150 hover:opacity-85"
                >
                  <CTAReveal>{copy.consent.acceptAll}</CTAReveal>
                </button>
                <button
                  type="button"
                  onClick={onRejectAll}
                  className="min-h-11 whitespace-nowrap rounded-xl border border-movrr-border-soft px-1.5 text-xs font-semibold text-movrr-text-brand transition-colors duration-150 hover:bg-movrr-bg-soft"
                >
                  <CTAReveal>{copy.consent.reject}</CTAReveal>
                </button>
              </div>
            </BannerActions>
          </motion.div>
        ) : (
          <motion.div
            key="settings"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduceMotion ? { duration: 0 } : { delay: 0.22, duration: 0.2 }}
            className="size-full"
          >
            <button
              ref={settingsRef}
              type="button"
              aria-haspopup="dialog"
              aria-label={copy.consent.manageAria}
              title={copy.consent.manageAria}
              onClick={onManage}
              className="grid size-full place-items-center rounded-full text-movrr-text-brand transition-colors hover:bg-movrr-bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-movrr-text-brand"
            >
              <Cookie size={20} aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

"use client";

import { CTAReveal } from "@/components/motion/MarketingMotion";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";

interface CookieConsentBannerProps {
  visible: boolean;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onManage: () => void;
}

export function CookieConsentBanner({
  visible,
  onAcceptAll,
  onRejectAll,
  onManage,
}: CookieConsentBannerProps) {
  const { copy } = useCommonCopy();
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "/nl";
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="region"
          aria-label={copy.consent.bannerAria}
          aria-live="polite"
          data-home-cookie-banner={isHome ? "" : undefined}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className={
            isHome
              ? "fixed inset-x-3 bottom-3 z-70 mx-auto max-w-md lg:inset-x-auto lg:top-20 lg:right-5 lg:bottom-auto lg:w-72"
              : "fixed bottom-5 left-5 z-70 w-[calc(100vw-2.5rem)] max-w-xs"
          }
        >
          <div className="overflow-hidden rounded-2xl border border-movrr-border-soft bg-movrr-bg-canvas shadow-lg">
            <div className={isHome ? "px-4 py-3" : "px-5 py-5"}>
              {/* Headline */}
              <p className="mb-2 text-[0.82rem] font-semibold tracking-[-0.02em] text-movrr-text-brand">
                {copy.consent.title}
              </p>

              {/* Body */}
              <p className="text-xs leading-relaxed text-movrr-text-brand/75">
                {copy.consent.body}{" "}
                <button
                  onClick={onManage}
                  className="text-movrr-text-brand underline underline-offset-2 transition-opacity duration-150 hover:opacity-70"
                >
                  {copy.consent.manage}
                </button>
              </p>

              <div className={isHome ? "mt-2 grid grid-cols-2 gap-2" : "mt-4"}>
                <button
                  onClick={onAcceptAll}
                  className={`w-full rounded-xl bg-movrr-bg-primary px-2 text-[0.8rem] font-semibold text-movrr-text-inverse transition-opacity duration-150 hover:opacity-85 ${isHome ? "min-h-11" : "py-2.5"}`}
                >
                  <CTAReveal>{copy.consent.acceptAll}</CTAReveal>
                </button>
                <button
                  onClick={onRejectAll}
                  className={`w-full px-2 text-center text-[0.75rem] font-medium text-movrr-text-brand/75 transition-opacity duration-150 hover:text-movrr-text-brand ${isHome ? "min-h-11" : "mt-2.5 py-1"}`}
                >
                  {copy.consent.reject}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { usePathname } from "next/navigation";
import { useConsent } from "@/hooks/useConsent";
import { WelcomePrompt } from "@/components/landing/WelcomePrompt";
import type { AppShowcaseCopy } from "@/lib/app-showcase/copy";
import { CookieConsentBanner } from "./CookieConsentBanner";
import { CookiePreferencesModal } from "./CookiePreferencesModal";
import { Analytics } from "@vercel/analytics/next";

/**
 * CookieConsentManager
 *
 * Drop into the root layout once. Manages the full consent lifecycle:
 * - Shows banner on first visit or after policy version change
 * - Opens preferences modal on "Manage preferences"
 * - Persists consent to localStorage via consentService
 * - Emits `movrr:consentchange` DOM event for non-React consumers (GTM etc.)
 *
 * OneTrust migration path:
 * - Replace `consentService` in lib/consent/service.ts with an OneTrust adapter
 * - Keep IConsentService interface — this component needs no changes
 */
export function CookieConsentManager({ downloadCopy }: { downloadCopy: AppShowcaseCopy["download"] }) {
  const {
    needsConsent,
    record,
    acceptAll,
    rejectAll,
    setConsent,
    openPreferences,
    isPreferencesOpen,
    closePreferences,
  } = useConsent();

  const manageRef = useRef<HTMLButtonElement>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const { scrollY } = useScroll();
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "/nl";
  const analytics = record?.state.analytics ?? false;
  const marketing = record?.state.marketing ?? false;
  const showBanner = needsConsent && !hasScrolled;
  const showSettings = !showBanner && (needsConsent || !!record);

  function rememberSurfaceFocus() {
    const focused = document.activeElement;
    moveFocus.current = !!focused?.matches(":focus-visible") && !!surfaceRef.current?.contains(focused);
  }

  useMotionValueEvent(scrollY, "change", (offset) => {
    const pastBanner = offset > 48;
    if (pastBanner === hasScrolled) return;
    if (needsConsent) rememberSurfaceFocus();
    setHasScrolled(pastBanner);
  });

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (showBanner ? manageRef.current : settingsRef.current)?.focus({ preventScroll: true });
  }, [showBanner, showSettings]);

  function chooseFromBanner(choice: () => void) {
    rememberSurfaceFocus();
    choice();
  }

  function restorePreferencesFocus() {
    (settingsRef.current ?? manageRef.current)?.focus({ preventScroll: true });
  }

  return (
    <>
      <CookieConsentBanner
        visible={showBanner}
        showSettings={showSettings}
        reserveHeroSpace={isHome && needsConsent}
        preferencesOpen={isPreferencesOpen}
        surfaceRef={surfaceRef}
        manageRef={manageRef}
        settingsRef={settingsRef}
        onAcceptAll={() => chooseFromBanner(acceptAll)}
        onRejectAll={() => chooseFromBanner(rejectAll)}
        onManage={openPreferences}
      />

      <CookiePreferencesModal
        open={isPreferencesOpen}
        initialState={{ analytics, marketing }}
        onSave={setConsent}
        onAcceptAll={acceptAll}
        onClose={closePreferences}
        onRestoreFocus={restorePreferencesFocus}
      />
      {isHome && <WelcomePrompt eligible={showSettings && !isPreferencesOpen} downloadCopy={downloadCopy} />}
      {process.env.NODE_ENV === "production" &&
        record?.state.analytics === true && <Analytics />}
    </>
  );
}

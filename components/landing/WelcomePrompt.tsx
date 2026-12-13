"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StoreBadges } from "@/components/app-showcase/StoreBadges";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import transitionStyles from "@/components/motion/marketing-page-transition.module.css";
import type { AppShowcaseCopy } from "@/lib/app-showcase/copy";
import { withLocalePath } from "@/lib/i18n/routing";
import { PAGE_PATHS } from "@/locales/types";

const welcomeKey = "movrr:welcome-shown";
const welcomeDelay = 10_000;
let shownInPage = false;

export function WelcomePrompt({
  eligible,
  downloadCopy,
}: {
  eligible: boolean;
  downloadCopy: AppShowcaseCopy["download"];
}) {
  const { copy, locale } = useCommonCopy();
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const welcome = copy.welcomePrompt;

  useEffect(() => {
    if (!eligible || shownInPage) return;
    try {
      if (sessionStorage.getItem(welcomeKey)) return;
    } catch {
      // Fall back to the in-memory flag if storage is disabled.
    }

    const menu = document.querySelector("[data-marketing-header] button[aria-expanded]");
    const root = document.documentElement;
    let timer: number | undefined;

    function schedule() {
      window.clearTimeout(timer);
      if (shownInPage || document.hidden || menu?.getAttribute("aria-expanded") === "true" ||
          root.classList.contains(transitionStyles.running)) return;
      timer = window.setTimeout(show, welcomeDelay);
    }

    function show() {
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      shownInPage = true;
      try {
        sessionStorage.setItem(welcomeKey, "1");
      } catch {
        // The prompt also works when session storage is disabled.
      }
      setOpen(true);
    }

    const observer = new MutationObserver(schedule);
    if (menu) observer.observe(menu, { attributeFilter: ["aria-expanded"] });
    observer.observe(root, { attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [eligible]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-80 bg-movrr-bg-backdrop/55 backdrop-blur-xs motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:duration-200" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-90 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[31rem] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-movrr-bg-canvas shadow-xl md:max-w-[50rem] md:grid-cols-[42%_1fr] motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:zoom-in-95 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=closed]:zoom-out-95 motion-safe:duration-250"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            titleRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const previous = previousFocus.current;
            const target = previous?.isConnected && previous !== document.body
              ? previous
              : document.getElementById("main-content");
            target?.focus({ preventScroll: true });
          }}
        >
          <div className="relative aspect-[9/5] overflow-hidden bg-movrr-bg-soft md:aspect-auto md:min-h-[27rem]">
            <Image
              src="/images/app/studio-ride.webp"
              alt=""
              fill
              sizes="(min-width: 48rem) 810px, min(37rem, 120vw)"
              className="scale-[1.16] object-cover md:scale-125"
            />
          </div>
          <div className="flex min-w-0 flex-col justify-center px-4 pt-6 pb-5 min-[375px]:px-6 sm:px-8 sm:py-9 lg:px-11">
            <Dialog.Title ref={titleRef} tabIndex={-1} className="text-[clamp(2rem,4vw,2.875rem)] leading-[1.03] font-semibold tracking-[-0.045em] text-movrr-text-brand focus:outline-none">
              {welcome.title}
            </Dialog.Title>
            <Dialog.Description className="mt-3 text-sm leading-relaxed text-movrr-text-brand/85 sm:text-base">
              {welcome.description}
            </Dialog.Description>
            <div className="mt-5 sm:mt-6 [&_a]:whitespace-nowrap">
              <StoreBadges copy={downloadCopy} />
            </div>
            <div className="mt-5 border-t border-movrr-border-soft pt-2 sm:mt-6">
              <Dialog.Close asChild>
                <Link
                  href={`${withLocalePath(locale, PAGE_PATHS.waitlist)}#signup`}
                  onClick={() => setOpen(false)}
                  className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-movrr-text-brand focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-movrr-text-brand"
                >
                  <CTAReveal>{welcome.cityUpdates}</CTAReveal>
                  <ArrowRight size={16} aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5" />
                </Link>
              </Dialog.Close>
            </div>
          </div>
          <Dialog.Close
            type="button"
            aria-label={welcome.close}
            className="absolute top-3 right-3 grid size-10 place-items-center rounded-xl bg-movrr-bg-canvas text-movrr-text-brand transition-colors hover:bg-movrr-bg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-movrr-text-brand sm:size-11"
          >
            <X size={19} aria-hidden="true" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

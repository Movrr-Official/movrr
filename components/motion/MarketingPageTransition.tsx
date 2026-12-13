"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { stripLocalePrefix } from "@/lib/i18n/routing";
import { PAGE_PATHS } from "@/locales/types";
import styles from "./marketing-page-transition.module.css";

const immediatePages: readonly string[] = [
  PAGE_PATHS.waitlist,
  PAGE_PATHS.privacy,
  PAGE_PATHS.terms,
  PAGE_PATHS.cookies,
  PAGE_PATHS.accountDeletion,
];
const marketingPages = new Set<string>(
  Object.values(PAGE_PATHS).filter((path) => !immediatePages.includes(path)),
);

const timing = {
  duration: 550,
  easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
};

function getMarketingDestination(event: MouseEvent) {
  if (
    event.defaultPrevented || event.button !== 0 ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
    !(event.target instanceof Element)
  ) return;

  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;

  const url = new URL(link.href);
  const from = stripLocalePrefix(window.location.pathname);
  const to = stripLocalePrefix(url.pathname);
  if (
    url.origin === window.location.origin && !url.hash && from !== to &&
    marketingPages.has(from) && marketingPages.has(to)
  ) return url;
}

type ActiveTransition = {
  destination: string;
  cancel: () => void;
  release: () => void;
  finishWithoutMotion: () => void;
};

const coverTiming = { duration: 1176, easing: "cubic-bezier(0.14, 0.04, 0.39, 0.97)", fill: "forwards" } as const;
const maxCoveredWait = 6000;
const revealTiming = { duration: 539, easing: "cubic-bezier(0.42, 0, 0.45, 1)", fill: "forwards" } as const;

export function MarketingPageTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const previousPath = useRef(pathname);
  const sweep = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const aperture = useRef<HTMLDivElement>(null);
  const active = useRef<ActiveTransition | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    const desktop = window.matchMedia("(min-width: 64rem)");

    function startCover(url: URL) {
      const curtain = cover.current;
      const light = aperture.current;
      if (!curtain?.animate || !light?.animate) return false;

      let release!: () => void;
      const committed = new Promise<void>((resolve) => { release = resolve; });
      const feathered = desktop.matches && typeof CSS.registerProperty === "function";
      light.toggleAttribute("data-feathered", feathered);
      root.classList.add(styles.running);
      const fadeOut = curtain.animate([{ opacity: 0 }, { opacity: 1 }], coverTiming);
      const animations = [fadeOut];
      let timeout: number | undefined;
      let navigated = false;
      const navigate = () => {
        if (navigated) return;
        navigated = true;
        router.push(url.pathname + url.search);
      };
      const transition: ActiveTransition = {
        destination: url.pathname,
        release,
        cancel: () => {
          window.clearTimeout(timeout);
          release();
          animations.forEach((animation) => animation.cancel());
          if (active.current === transition) {
            active.current = null;
            root.classList.remove(styles.running);
          }
        },
        finishWithoutMotion: () => {
          transition.cancel();
          navigate();
        },
      };
      active.current = transition;

      void (async () => {
        try {
          await fadeOut.finished;
          if (active.current !== transition) return;
          // Start the fade on click and reveal only after the router commits.
          // A stalled request must eventually give control back to the page.
          timeout = window.setTimeout(release, maxCoveredWait);
          navigate();

          const frames = feathered
            ? [
                { "--movrr-aperture-radius": "390%", offset: 0, easing: "ease-in" },
                { "--movrr-aperture-radius": "355%", offset: 0.113, easing: "cubic-bezier(0.76, 0.32, 0.52, 0.68)" },
                { "--movrr-aperture-radius": "78%", offset: 1 },
              ]
            : [
                { transform: "scale(1.65)", offset: 0 },
                { transform: "scale(1.65)", offset: 0.1 },
                { transform: "scale(1.22)", offset: 0.28 },
                { transform: "scale(0)", offset: 1 },
              ];
          const closeLight = light.animate(frames, {
            duration: 735,
            easing: feathered ? "linear" : "cubic-bezier(0.45, 0, 0.55, 1)",
            fill: "forwards",
          });
          animations.push(closeLight);
          await Promise.all([closeLight.finished, committed]);
          if (active.current !== transition) return;

          const fadeIn = curtain.animate([{ opacity: 1 }, { opacity: 0 }], revealTiming);
          animations.push(fadeIn);
          await fadeIn.finished;
        } catch {
          // A new navigation or reduced-motion preference can cancel the cover.
        } finally {
          transition.cancel();
        }
      })();
      return true;
    }

    function onClick(event: MouseEvent) {
      if (preference.matches) return;
      const url = getMarketingDestination(event);
      if (!url) return;

      const current = active.current;
      if (current?.destination === url.pathname) {
        event.preventDefault();
        return;
      }
      current?.cancel();

      if (startCover(url)) event.preventDefault();
    }

    function onMotionChange(event: MediaQueryListEvent) {
      if (!event.matches) return;
      active.current?.finishWithoutMotion();
    }

    document.addEventListener("click", onClick, true);
    preference.addEventListener("change", onMotionChange);
    return () => {
      document.removeEventListener("click", onClick, true);
      preference.removeEventListener("change", onMotionChange);
      active.current?.cancel();
      active.current = null;
      root.classList.remove(styles.running);
    };
  }, [router]);

  useLayoutEffect(() => {
    const from = stripLocalePrefix(previousPath.current);
    const to = stripLocalePrefix(pathname);
    previousPath.current = pathname;

    const current = active.current;
    if (current) {
      if (pathname !== current.destination) current.cancel();
      else current.release();
      return;
    }

    if (from === to || !marketingPages.has(from) || !marketingPages.has(to)) {
      return;
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const main = document.querySelector<HTMLElement>("main#main-content");
    const band = sweep.current;
    if (preference.matches || !main?.animate || !band?.animate) return;

    // Browser history and navigation outside click handling retain an arrival-only effect.
    const fade = main.animate([{ opacity: 0.82 }, { opacity: 1 }], timing);
    const pass = band.animate(
      [
        { transform: "translateX(-58%)", opacity: 0 },
        { opacity: 1, offset: 0.28 },
        { opacity: 0.75, offset: 0.66 },
        { transform: "translateX(58%)", opacity: 0 },
      ],
      timing,
    );

    const cancel = () => {
      fade.cancel();
      pass.cancel();
    };
    const stopForReducedMotion = (event: MediaQueryListEvent) => {
      if (event.matches) cancel();
    };
    preference.addEventListener("change", stopForReducedMotion);
    return () => {
      preference.removeEventListener("change", stopForReducedMotion);
      cancel();
    };
  }, [pathname]);

  return (
    <>
      <div aria-hidden="true" className={styles.overlay}>
        <div ref={sweep} className={styles.band} />
      </div>
      <div aria-hidden="true" ref={cover} className={styles.cover}>
        <div ref={aperture} className={styles.light} />
      </div>
    </>
  );
}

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
  view: ViewTransition;
  destination: string;
  release: () => void;
};

export function MarketingPageTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const previousPath = useRef(pathname);
  const sweep = useRef<HTMLDivElement>(null);
  const active = useRef<ActiveTransition | null>(null);

  useEffect(() => {
    if (!document.startViewTransition) return;
    const root = document.documentElement;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    function onClick(event: MouseEvent) {
      if (preference.matches) return;
      const url = getMarketingDestination(event);
      if (!url) return;

      event.preventDefault();
      const current = active.current;
      if (current?.destination === url.pathname) return;
      current?.view.skipTransition();
      current?.release();

      let release!: () => void;
      const commit = new Promise<void>((resolve) => { release = resolve; });
      root.classList.add(styles.running);
      const view = document.startViewTransition(() => {
        if (active.current?.view !== view) return;
        const timeout = window.setTimeout(() => {
          // A slow route can keep loading normally without freezing the old page.
          view.skipTransition();
          release();
        }, 400);
        router.push(url.pathname + url.search);
        return commit.finally(() => window.clearTimeout(timeout));
      });

      active.current = { view, destination: url.pathname, release };
      const clear = () => {
        if (active.current?.view !== view) return;
        active.current = null;
        root.classList.remove(styles.running);
      };
      void view.ready.catch(() => {});
      void view.finished.then(clear, clear);
    }

    function onMotionChange(event: MediaQueryListEvent) {
      if (!event.matches) return;
      active.current?.view.skipTransition();
      active.current?.release();
    }

    document.addEventListener("click", onClick, true);
    preference.addEventListener("change", onMotionChange);
    return () => {
      document.removeEventListener("click", onClick, true);
      preference.removeEventListener("change", onMotionChange);
      active.current?.view.skipTransition();
      active.current?.release();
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
      if (pathname !== current.destination) current.view.skipTransition();
      current.release();
      return;
    }

    if (from === to || !marketingPages.has(from) || !marketingPages.has(to)) {
      return;
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const main = document.querySelector<HTMLElement>("main#main-content");
    const band = sweep.current;
    if (preference.matches || !main?.animate || !band?.animate) return;

    // History navigation and older browsers retain an arrival-only effect.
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
    <div aria-hidden="true" className={styles.overlay}>
      <div ref={sweep} className={styles.band} />
    </div>
  );
}

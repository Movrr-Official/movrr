"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { whenIdle } from "./footerRideIdle";

/*
 * Lightweight shell for the decorative footer cyclist. It reserves the band
 * height (scene height + 1px divider) and draws the footer divider (the road)
 * straight away. The scene itself is never part of the initial page load:
 *
 * 1. Once the page is idle after load, the scene's code is fetched (no DOM).
 * 2. The scene is built on the visitor's first scroll, or when the footer is
 *    within ~2000px, in small idle-time steps that keep progressing during a
 *    fling (scrolling runs off the main thread, so these don't stutter it).
 * 3. Safety net: if the band is about to appear before the build finished
 *    (e.g. a jump straight to the footer), the rest is built over the next few
 *    frames and each layer fades in rather than popping.
 *
 * Once mounted it stays mounted; the scene pauses itself offscreen.
 */
const loadScene = () => import("./FooterRideScene").then((m) => m.FooterRideScene);
const FooterRideScene = dynamic(loadScene, { ssr: false });

export function FooterRide() {
  const ref = useRef<HTMLDivElement>(null);
  const [build, setBuild] = useState(false);
  const [urgent, setUrgent] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cleanups: (() => void)[] = [];

    // 1. Warm the code in idle time after load.
    cleanups.push(whenIdle(() => void loadScene(), 2000));

    // 2. Begin building on first scroll or when the footer is ~2 screens away.
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      cleanups.push(whenIdle(() => setBuild(true), 150));
    };
    window.addEventListener("scroll", begin, { passive: true, once: true });
    cleanups.push(() => window.removeEventListener("scroll", begin));
    const approaching = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        approaching.disconnect();
        begin();
      },
      { rootMargin: "2000px 0px" },
    );
    approaching.observe(el);

    // 3. About to be visible: finish now instead of waiting for idle time.
    const imminent = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        imminent.disconnect();
        setBuild(true);
        setUrgent(true);
      },
      { rootMargin: "150px 0px" },
    );
    imminent.observe(el);

    return () => {
      approaching.disconnect();
      imminent.disconnect();
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative h-[137px] border-b border-movrr-text-inverse/10 sm:h-[157px] lg:h-[177px]"
    >
      {build && <FooterRideScene urgent={urgent} />}
    </div>
  );
}

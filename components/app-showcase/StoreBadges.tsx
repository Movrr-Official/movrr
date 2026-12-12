import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { AppShowcaseCopy } from "@/lib/app-showcase/copy";
import { CTAReveal } from "@/components/motion/MarketingMotion";
import styles from "./app-showcase.module.css";

const stores = [
  {
    name: "App Store",
    href: "https://apps.apple.com/nl/app/movrr-ride-earn-rewards/id6819029689",
    icon: "/images/store/apple-icon.png",
    key: "apple",
    iconStyle: styles.appleMark,
  },
  {
    name: "Google Play",
    href: "https://play.google.com/store/apps/details?id=nl.movrr.app",
    icon: "/images/store/play-icon.png",
    key: "google",
    iconStyle: styles.googleMark,
  },
] as const;

export function StoreBadges({ copy }: { copy: AppShowcaseCopy["download"] }) {
  return (
    <div className={styles.storeBadges} role="group" aria-label={copy.label}>
      {stores.map((store) => (
        <a
          key={store.key}
          className={styles.storeBadge}
          href={store.href}
          aria-label={copy[store.key]}
        >
          <span className={`${styles.storeMark} ${store.iconStyle}`}>
            <Image src={store.icon} alt="" width={18} height={18} unoptimized />
          </span>
          <CTAReveal>{store.name}</CTAReveal>
          <ArrowUpRight className={styles.storeArrow} size={16} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

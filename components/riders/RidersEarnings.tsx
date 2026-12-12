"use client";

import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { EarningTiers } from "@/components/rewards/EarningTiers";
import { EditorialImage } from "@/components/ui/editorial-image";
import type { RidersCopy } from "@/locales/types";

export function RidersEarnings() {
  const { earnings } = usePageCopy<RidersCopy>();
  const items = earnings.items.map(({ note, ...item }) => ({
    ...item,
    detail: note,
  }));
  return (
    <EarningTiers
      copy={{ ...earnings, items }}
      photo={
        <EditorialImage
          src="/images/movrr-rewards-phone-bike-square.webp"
          alt={earnings.imageAlt}
          width={4096}
          height={4096}
          sizes="(min-width: 1024px) 384px, 256px"
          className="max-w-64 justify-self-end lg:max-w-sm"
        />
      }
    />
  );
}

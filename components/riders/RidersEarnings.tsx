"use client";

import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import { EarningTiers } from "@/components/rewards/EarningTiers";
import type { RidersCopy } from "@/locales/types";

export function RidersEarnings() {
  const { earnings } = usePageCopy<RidersCopy>();
  const items = earnings.items.map(({ note, ...item }) => ({
    ...item,
    detail: note,
  }));
  return <EarningTiers copy={{ ...earnings, items }} />;
}

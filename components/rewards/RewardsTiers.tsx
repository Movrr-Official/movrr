"use client";

import { usePageCopy } from "@/components/i18n/PageCopyProvider";
import type { RewardsCopy } from "@/locales/types";
import { EarningTiers } from "./EarningTiers";

export function RewardsTiers() {
  const { tiers } = usePageCopy<RewardsCopy>();
  return <EarningTiers copy={tiers} />;
}

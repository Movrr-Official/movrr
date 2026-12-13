import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RewardsHero } from "@/components/rewards/RewardsHero";
import { HowRewardsWork } from "@/components/rewards/HowRewardsWork";
import { RewardsTiers } from "@/components/rewards/RewardsTiers";
import { RewardsCTA } from "@/components/rewards/RewardsCTA";
import { PageCopyProvider } from "@/components/i18n/PageCopyProvider";
import type { RewardsCopy } from "@/locales/types";
import type { Locale } from "@/lib/i18n/config";
import { MarketPreview } from "@/components/marketplace/Marketplace";

export function RewardsPage({ copy, locale }: { copy: RewardsCopy; locale: Locale }) {
  return (
    <PageCopyProvider copy={copy}>
      <Navbar />
      <main id="main-content" className="min-h-screen overflow-x-hidden bg-movrr-bg-canvas">
        <RewardsHero />
        <HowRewardsWork />
        <RewardsTiers />
        <MarketPreview locale={locale} />
        <RewardsCTA />
      </main>
      <Footer cta={false} />
    </PageCopyProvider>
  );
}

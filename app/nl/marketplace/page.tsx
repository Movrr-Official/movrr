import { Marketplace } from "@/components/marketplace/Marketplace";
import { getDictionary } from "@/lib/i18n/dictionary";
import { buildPageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata() {
  const dictionary = await getDictionary("nl");
  return buildPageMetadata("nl", dictionary, "marketplace");
}

export default function Page() {
  return <Marketplace locale="nl" />;
}

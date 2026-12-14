import { getDictionary } from "@/lib/i18n/dictionary";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { Events } from "@/components/events/Events";
export async function generateMetadata() {
  return buildPageMetadata("nl", await getDictionary("nl"), "events");
}
export default async function Page() {
  const d = await getDictionary("nl");
  return <Events locale="nl" copy={d.pages.events} />;
}

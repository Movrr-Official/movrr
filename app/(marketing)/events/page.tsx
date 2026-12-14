import { getDictionary } from "@/lib/i18n/dictionary";
import { buildPageMetadata } from "@/lib/i18n/metadata";
import { Events } from "@/components/events/Events";
export async function generateMetadata() {
  return buildPageMetadata("en", await getDictionary("en"), "events");
}
export default async function Page() {
  const d = await getDictionary("en");
  return <Events locale="en" copy={d.pages.events} />;
}

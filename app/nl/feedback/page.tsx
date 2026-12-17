import { FeedbackPage } from "@/components/pages/FeedbackPage";
import { getDictionary } from "@/lib/i18n/dictionary";
import { buildPageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata() {
  return buildPageMetadata("nl", await getDictionary("nl"), "feedback");
}
export default function Page() {
  return <FeedbackPage locale="nl" />;
}

import { FeedbackPage } from "@/components/pages/FeedbackPage";
import { getDictionary } from "@/lib/i18n/dictionary";
import { buildPageMetadata } from "@/lib/i18n/metadata";

export async function generateMetadata() {
  return buildPageMetadata("en", await getDictionary("en"), "feedback");
}
export default function Page() {
  return <FeedbackPage locale="en" />;
}

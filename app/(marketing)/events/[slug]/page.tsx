import { EventDetail, eventMetadata } from "@/components/events/EventDetail";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return eventMetadata("en", (await params).slug);
}
export default async function Page({ params }: Props) {
  return <EventDetail locale="en" slug={(await params).slug} />;
}

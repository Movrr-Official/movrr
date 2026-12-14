import { EventDetail, eventMetadata } from "@/components/events/EventDetail";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return eventMetadata("nl", (await params).slug);
}
export default async function Page({ params }: Props) {
  return <EventDetail locale="nl" slug={(await params).slug} />;
}

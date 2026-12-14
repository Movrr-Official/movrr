import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { images, kinds, when } from "@/lib/events/model";
import { readEvents } from "@/lib/events/server";
import type { Locale } from "@/lib/i18n/config";
import { withLocalePath } from "@/lib/i18n/routing";
import { absoluteUrl, localizedUrl } from "@/lib/seo/site";
import { Booking } from "./Booking";

export async function eventMetadata(
  locale: Locale,
  slug: string,
): Promise<Metadata> {
  const {
    items: [e],
  } = await readEvents(slug);
  if (!e) return { robots: { index: false } };
  const path = "/events/" + slug;
  const title = e[`title_${locale}`];
  const description = e[`description_${locale}`].slice(0, 160);
  return {
    title,
    description,
    alternates: {
      canonical: localizedUrl(locale, path),
      languages: {
        en: localizedUrl("en", path),
        nl: localizedUrl("nl", path),
        "x-default": localizedUrl("en", path),
      },
    },
    openGraph: {
      title,
      description,
      url: localizedUrl(locale, path),
      images: [absoluteUrl(images[e.photo])],
    },
  };
}
export async function EventDetail({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const {
    items: [e],
    failed,
    started: ended,
  } = await readEvents(slug);
  if (failed) throw Error("Event schedule unavailable");
  if (!e) notFound();
  const nl = locale === "nl";
  const title = e[`title_${locale}`];
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="bg-movrr-bg-canvas text-movrr-text-brand"
      >
        <header className="bg-movrr-bg-primary text-movrr-text-inverse">
          <div className="movrr-shell pt-32 pb-12 md:pt-40">
            <Link
              href={withLocalePath(locale, "/events")}
              className="inline-flex items-center gap-3 text-sm"
            >
              <ArrowLeft size={16} />
              {nl ? "Alle evenementen" : "All events"}
            </Link>
            <p className="mt-14 text-xs font-semibold tracking-widest uppercase">
              {kinds[locale][e.category]} · {e.city}
            </p>
            <h1 className="mt-4 max-w-5xl text-[clamp(3rem,7vw,6.5rem)] leading-none font-semibold tracking-[-.055em] [overflow-wrap:anywhere]">
              {title}
            </h1>
            <time className="mt-6 block" dateTime={e.starts_at}>
              {when(e, locale)} · {nl ? "Nederlandse tijd" : "Amsterdam time"}
            </time>
          </div>
        </header>
        <div className="movrr-shell grid items-start gap-10 py-12 md:grid-cols-[1.4fr_1fr] lg:gap-20 lg:py-20">
          <article>
            <Image
              src={images[e.photo]}
              width={1100}
              height={735}
              alt=""
              sizes="(max-width:767px) 100vw, 680px"
              className="h-auto w-full rounded-3xl"
            />
            <p className="mt-9 text-lg leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">
              {e[`description_${locale}`]}
            </p>
          </article>
          <aside className="rounded-3xl bg-movrr-bg-soft p-6 [overflow-wrap:anywhere] lg:p-10">
            <h2 className="text-3xl font-semibold tracking-tight">
              {e.status === "cancelled"
                ? nl
                  ? "Geannuleerd"
                  : "Cancelled"
                : ended
                  ? nl
                    ? "Inschrijving gesloten"
                    : "Registration closed"
                  : !e.remaining
                    ? nl
                      ? "Vol"
                      : "Fully booked"
                    : nl
                      ? "Fiets je mee?"
                      : "Count me in."}
            </h2>
            <dl className="my-7 space-y-4">
              {[
                [nl ? "Verzamelplek" : "Meet at", e.meeting],
                [nl ? "Organisatie" : "Hosted by", e.host],
                [nl ? "Deelname" : "Admission", nl ? "Gratis" : "Free"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <Booking
              locale={locale}
              event={e}
              open={e.status === "published" && !ended}
            />
            <Link
              className="mt-6 block text-sm underline"
              href={withLocalePath(locale, "/contact")}
            >
              {nl
                ? "Vragen of afmelden? Neem contact op"
                : "Questions or cancellations? Contact us"}
            </Link>
          </aside>
        </div>
      </main>
      <Footer cta={false} />
    </>
  );
}

import { z } from "zod";
import type { Locale } from "@/lib/i18n/config";

export const images = {
  group: "/images/app/community-ride-together.webp",
  cafe: "/images/movrr-marketplace-cafe.webp",
  lane: "/images/movrr-home-cycle-lane-wide.webp",
  rotterdam: "/images/movrr-cyclist-rotterdam.webp",
  stop: "/images/movrr-rewards-after-the-ride.webp",
};
export const kinds = {
  en: {
    all: "All events",
    ride: "Community rides",
    meetup: "Meetups",
    workshop: "Workshops",
    partner: "Partner events",
  },
  nl: {
    all: "Alle evenementen",
    ride: "Groepsritten",
    meetup: "Meetups",
    workshop: "Workshops",
    partner: "Partnerevenementen",
  },
};
export const schema = z.object({
  id: z.string().uuid(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  status: z.enum(["published", "cancelled"]),
  category: z.enum(["ride", "meetup", "workshop", "partner"]),
  photo: z.enum(["group", "cafe", "lane", "rotterdam", "stop"]),
  city: z.string(),
  host: z.string(),
  meeting: z.string(),
  title_en: z.string(),
  title_nl: z.string(),
  description_en: z.string(),
  description_nl: z.string(),
  starts_at: z.string().datetime({ offset: true }),
  ends_at: z.string().datetime({ offset: true }),
  remaining: z.number().int().nonnegative(),
});
export type CityEvent = z.infer<typeof schema>;
export function when(e: CityEvent, locale: Locale) {
  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale === "nl" ? "nl-NL" : "en-GB", {
      timeZone: "Europe/Amsterdam",
      ...opts,
    }).format(new Date(iso));
  const date = (iso: string) =>
    fmt(iso, {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const hour = (iso: string) =>
    fmt(iso, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return (
    date(e.starts_at) +
    " · " +
    hour(e.starts_at) +
    " – " +
    (date(e.starts_at) === date(e.ends_at) ? "" : date(e.ends_at) + " · ") +
    hour(e.ends_at)
  );
}

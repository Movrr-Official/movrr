import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n/config";

// Keep the first supported language on ties. A quality of zero excludes it.
export function browserLocale(header: string | null): Locale {
  let best: Locale = DEFAULT_LOCALE;
  let weight = 0;
  for (const entry of header?.split(",") ?? []) {
    const match = entry
      .trim()
      .toLowerCase()
      .match(
        /^([a-z]{2})(?:-[a-z0-9]{1,8})*(?:\s*;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?$/,
      );
    if (!match || !isLocale(match[1])) continue;
    const quality = Number(match[2] ?? 1);
    if (quality > weight) {
      best = match[1];
      weight = quality;
    }
  }
  return best;
}

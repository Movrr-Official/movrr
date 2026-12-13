"use client";

import { LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/config";

export function persistLocale(locale: Locale) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  try {
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; samesite=lax${secure}`;
  } catch {
    // A blocked cookie must not prevent navigation to the selected language.
  }
  try {
    window.localStorage.setItem(LOCALE_COOKIE_NAME, locale);
  } catch {
    // Storage can be blocked independently of cookies.
  }
}

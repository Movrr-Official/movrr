import { NextRequest, NextResponse, userAgent } from "next/server";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE_NAME,
  REQUEST_LOCALE_HEADER,
  REQUEST_PATHNAME_HEADER,
  type Locale,
} from "@/lib/i18n/config";
import { detectPathLocale, withLocalePath } from "@/lib/i18n/routing";
import { browserLocale } from "@/lib/i18n/browser-locale";

function withRequestHeaders(
  request: NextRequest,
  locale: Locale,
  pathname: string,
) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(REQUEST_LOCALE_HEADER, locale);
  requestHeaders.set(REQUEST_PATHNAME_HEADER, pathname);
  return requestHeaders;
}

function isHomeVisit(request: NextRequest) {
  const { headers, method, nextUrl } = request;
  const destination = headers.get("sec-fetch-dest");
  return (
    nextUrl.pathname === "/" &&
    (method === "GET" || method === "HEAD") &&
    (!destination || destination === "document") &&
    !headers.has("rsc") &&
    !headers.has("next-router-prefetch") &&
    !headers.has("next-router-segment-prefetch") &&
    !headers.get("purpose")?.includes("prefetch") &&
    !headers.get("sec-purpose")?.includes("prefetch") &&
    !headers.has("next-action") &&
    !userAgent(request).isBot
  );
}

function isPublicAsset(pathname: string) {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/favicon.ico") ||
    /\.[^/]+$/.test(pathname)
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicAsset(pathname)) return NextResponse.next();

  // Only the entry point negotiates. Shared pages and in-app navigation
  // keep their URL's language, and only the switcher writes a preference.
  if (isHomeVisit(request)) {
    const saved = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
    const preferred = isLocale(saved)
      ? saved
      : browserLocale(request.headers.get("accept-language"));
    if (preferred !== DEFAULT_LOCALE) {
      const target = request.nextUrl.clone();
      target.pathname = withLocalePath(preferred, pathname);
      return NextResponse.redirect(target, {
        status: 307,
        headers: {
          "Cache-Control": "private, no-store",
          Vary: "Accept-Language, Cookie",
        },
      });
    }
  }

  const locale = detectPathLocale(pathname) ?? DEFAULT_LOCALE;
  const response = NextResponse.next({
    request: {
      headers: withRequestHeaders(request, locale, pathname),
    },
  });
  if (pathname === "/") {
    response.headers.append("Vary", "Accept-Language, Cookie");
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

export const config = { matcher: ["/:path*"] };

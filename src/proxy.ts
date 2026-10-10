import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["en", "ar"];

/**
 * - Paths without a language (e.g. "/" or "/p/iphone-18-pro") go to the shopper's
 *   saved language, or English. We never switch language based on location or
 *   browser settings — the site suggests Arabic and the shopper chooses.
 * - /admin pages need a staff session cookie (checked properly on the server too).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return;
    if (!request.cookies.has("roush_admin")) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return;
  }

  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;

  const saved = request.cookies.get("roush_lang")?.value;
  const lang = saved && LOCALES.includes(saved) ? saved : "en";
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API routes, static files and SEO files.
  matcher: ["/((?!_next|api|media|uploads|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)"],
};

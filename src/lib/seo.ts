import type { Metadata } from "next";
import { href, type Locale } from "./i18n";

/** Canonical + hreflang links so Google indexes the English and Arabic versions separately. */
export function alternates(lang: Locale, path = "/"): Metadata["alternates"] {
  return {
    canonical: href(lang, path),
    languages: {
      en: href("en", path),
      ar: href("ar", path),
      "x-default": href("en", path),
    },
  };
}

import localFont from "next/font/local";

/** Brand typeface (matches the Instagram identity): headings and English text. */
export const montserrat = localFont({
  variable: "--font-montserrat",
  display: "swap",
  src: [
    { path: "./montserrat-latin-400-normal.woff2", weight: "400" },
    { path: "./montserrat-latin-500-normal.woff2", weight: "500" },
    { path: "./montserrat-latin-600-normal.woff2", weight: "600" },
    { path: "./montserrat-latin-700-normal.woff2", weight: "700" },
    { path: "./montserrat-latin-800-normal.woff2", weight: "800" },
  ],
});

/** Montserrat has no Arabic letters, so Arabic text uses IBM Plex Sans Arabic. */
export const plexArabic = localFont({
  variable: "--font-plex-arabic",
  display: "swap",
  src: [
    { path: "./ibm-plex-sans-arabic-arabic-400-normal.woff2", weight: "400" },
    { path: "./ibm-plex-sans-arabic-arabic-500-normal.woff2", weight: "500" },
    { path: "./ibm-plex-sans-arabic-arabic-600-normal.woff2", weight: "600" },
    { path: "./ibm-plex-sans-arabic-arabic-700-normal.woff2", weight: "700" },
  ],
});

export const fontVariables = `${montserrat.variable} ${plexArabic.variable}`;

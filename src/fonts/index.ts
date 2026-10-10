import localFont from "next/font/local";

export const spaceGrotesk = localFont({
  variable: "--font-space-grotesk",
  display: "swap",
  src: [
    { path: "./space-grotesk-latin-500-normal.woff2", weight: "500" },
    { path: "./space-grotesk-latin-600-normal.woff2", weight: "600" },
    { path: "./space-grotesk-latin-700-normal.woff2", weight: "700" },
  ],
});

export const dmSans = localFont({
  variable: "--font-dm-sans",
  display: "swap",
  src: [
    { path: "./dm-sans-latin-400-normal.woff2", weight: "400" },
    { path: "./dm-sans-latin-500-normal.woff2", weight: "500" },
    { path: "./dm-sans-latin-600-normal.woff2", weight: "600" },
    { path: "./dm-sans-latin-700-normal.woff2", weight: "700" },
  ],
});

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

export const fontVariables = `${spaceGrotesk.variable} ${dmSans.variable} ${plexArabic.variable}`;

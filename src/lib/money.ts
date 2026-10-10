import type { Locale } from "./i18n";

const fmt = (n: number, decimals: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** 509900 -> "5,099" (whole dirhams) or "5,099.50" when there are fils */
export function aedAmount(fils: number) {
  return fmt(fils / 100, fils % 100 === 0 ? 0 : 2);
}

export function aed(fils: number, lang: Locale = "en") {
  return lang === "ar" ? `${aedAmount(fils)} درهم` : `AED ${aedAmount(fils)}`;
}

/** One of four tabby instalments, always with two decimals */
export function quarter(fils: number) {
  return fmt(fils / 400, 2);
}

/** Admin input "4,999.50" -> 499950 fils; empty -> null */
export function parseAedToFils(input: FormDataEntryValue | null | undefined): number | null {
  if (input == null) return null;
  const clean = String(input).replace(/[^0-9.]/g, "");
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export const filsToInput = (fils: number | null | undefined) => (fils == null ? "" : String(fils / 100));

export const effectivePrice = (p: { priceFils: number | null; salePriceFils: number | null }) =>
  p.salePriceFils ?? p.priceFils;

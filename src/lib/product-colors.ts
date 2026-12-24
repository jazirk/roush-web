/**
 * Product colours: each colour has a name, a swatch and the photos that show it.
 *
 * Photos live in one pool per product (products.images). Each colour lists the
 * photos that belong to it; photos no colour claims are shared by every colour
 * (box contents, size comparison…). Shared by server and client code.
 */
import { z } from "zod";
import { slugify } from "./site";

export type ColorOption = {
  /** Stable internal id; photo tags point at it, so renaming a colour keeps its photos. */
  id: string;
  nameEn: string;
  nameAr: string;
  /** Swatch colour like "#1d3557", or "" to show the name only. */
  hex: string;
  /** Unticked = shown as out of stock, still viewable and enquirable on WhatsApp. */
  available: boolean;
  images: string[];
};

export const colorOptionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  nameEn: z.string().trim().min(1, "Each colour needs an English name.").max(40),
  nameAr: z.string().trim().max(40),
  hex: z.union([z.literal(""), z.string().regex(/^#[0-9a-f]{6}$/i)]),
  available: z.boolean(),
});

/** Readable value for the page link, e.g. "Deep Blue" -> "deep-blue". */
export const colorParam = (c: Pick<ColorOption, "nameEn">) => slugify(c.nameEn) || "colour";

/** Photos for the gallery when a colour is selected: its own photos first, then the shared ones. */
export function photosFor(images: string[], colors: ColorOption[], selected?: ColorOption) {
  const claimed = new Set(colors.flatMap((c) => c.images));
  const shared = images.filter((src) => !claimed.has(src));
  if (!selected) return images;
  const own = images.filter((src) => selected.images.includes(src));
  return own.length || shared.length ? [...own, ...shared] : images;
}

/**
 * Guesses a photo's colour from its file name, so staff can drop in all photos at once:
 * "iphone-18-deep-blue-2.jpg" -> the "Deep Blue" colour. Longest name wins ("Light Blue" before "Blue").
 */
export function matchColorByFileName(fileName: string, colors: Pick<ColorOption, "id" | "nameEn">[]) {
  const name = ` ${slugify(fileName.replace(/\.[a-z0-9]+$/i, "")).replace(/-/g, " ")} `;
  const hit = [...colors]
    .sort((a, b) => b.nameEn.length - a.nameEn.length)
    .find((c) => {
      const words = slugify(c.nameEn).replace(/-/g, " ");
      return words && name.includes(` ${words} `);
    });
  return hit?.id ?? "";
}

/** A colour as the shop shows it: name already picked for the page language, plus its link value. */
export type ShopColor = ColorOption & { name: string; param: string };

export function toShopColors(lang: "en" | "ar", colors: ColorOption[]): ShopColor[] {
  return colors.map((c) => ({ ...c, name: lang === "ar" && c.nameAr ? c.nameAr : c.nameEn, param: colorParam(c) }));
}

"use client";

import Image from "next/image";
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import { DeviceArt } from "@/components/icons";
import { getDict, type Locale } from "@/lib/i18n";
import { photosFor, type ShopColor } from "@/lib/product-colors";

type ColorState = { colors: ShopColor[]; images: string[]; selected?: ShopColor; select: (id: string) => void };
const ColorContext = createContext<ColorState | null>(null);

export const useProductColor = () => useContext(ColorContext);

/**
 * Holds the selected colour for a product page, shared by the gallery and the buy box.
 * The colour is kept in the page link (?color=deep-blue) so a shared link opens on that colour.
 */
export function ProductColorProvider({ colors, images, children }: { colors: ShopColor[]; images: string[]; children: ReactNode }) {
  // The page link is the source of truth for the colour, so back/forward and shared links just work.
  const param = useSyncExternalStore(subscribeToUrl, readColorParam, () => null);
  const fallback = colors.find((c) => c.available) ?? colors[0];
  const selected = colors.find((c) => c.param === param) ?? fallback;

  const select = (id: string) => {
    const c = colors.find((x) => x.id === id);
    if (!c) return;
    const url = new URL(window.location.href);
    url.searchParams.set("color", c.param);
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event(URL_CHANGE));
  };

  return <ColorContext value={{ colors, images, selected, select }}>{children}</ColorContext>;
}

const URL_CHANGE = "roush:urlchange";
const readColorParam = () => new URLSearchParams(window.location.search).get("color");
function subscribeToUrl(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_CHANGE, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_CHANGE, cb);
  };
}

/** Main photo plus thumbnails. Shows the selected colour's photos first, then the shared ones. */
export function ProductGallery({ lang, name, icon }: { lang: Locale; name: string; icon: string }) {
  const d = getDict(lang);
  const ctx = useProductColor();
  const photos = ctx ? photosFor(ctx.images, ctx.colors, ctx.selected) : [];
  const [index, setIndex] = useState(0);
  const [forColor, setForColor] = useState(ctx?.selected?.id);
  // A new colour starts on its own first photo.
  if (forColor !== ctx?.selected?.id) {
    setForColor(ctx?.selected?.id);
    setIndex(0);
  }
  const current = photos[Math.min(index, photos.length - 1)];

  return (
    <div className="flex flex-[1_1_480px] flex-col gap-3">
      <div className="relative flex h-[420px] items-center justify-center overflow-hidden rounded-3xl border border-line bg-white sm:h-[520px]">
        {current ? (
          <Image key={current} src={current} alt={ctx?.selected ? `${name} — ${ctx.selected.name}` : name} fill priority sizes="(max-width: 900px) 100vw, 640px" className="object-contain" />
        ) : (
          <DeviceArt kind={icon} className="h-64 w-64" strokeWidth={1.2} />
        )}
      </div>
      {photos.length > 1 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto" role="list" aria-label={d.photos}>
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              role="listitem"
              aria-label={`${d.showPhoto} ${i + 1}`}
              aria-current={src === current}
              onClick={() => setIndex(i)}
              className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-white sm:h-24 sm:w-24 ${src === current ? "border-ink" : "border-line"}`}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Colour choices: a small photo when the colour has one, otherwise a swatch dot. Out-of-stock colours stay selectable. */
export function ColorPicker({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const ctx = useProductColor();
  if (!ctx || ctx.colors.length === 0) return null;
  const { colors, selected, select } = ctx;
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-bold">
        {d.colour}: <span className="font-medium">{selected?.name}</span>
        {selected && !selected.available && <span className="ms-2 font-medium text-[#c2410c]">· {d.outOfStockShort}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const on = c.id === selected?.id;
          const thumb = c.images[0];
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              aria-label={c.available ? c.name : `${c.name} — ${d.outOfStockShort}`}
              title={c.name}
              onClick={() => select(c.id)}
              className={`relative flex items-center justify-center overflow-hidden border-2 bg-white ${thumb ? "h-16 w-16 rounded-xl" : c.hex ? "h-11 w-11 rounded-full" : "h-11 rounded-xl px-4 text-sm font-semibold"} ${on ? "border-ink" : "border-line-2"} ${c.available ? "" : "opacity-55"}`}
            >
              {thumb ? (
                <Image src={thumb} alt="" fill sizes="64px" className="object-contain p-1" />
              ) : c.hex ? (
                <span className="h-8 w-8 rounded-full border border-black/10" style={{ background: c.hex }} />
              ) : (
                c.name
              )}
              {!c.available && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top_right,transparent_calc(50%-1px),#8a877f_50%,transparent_calc(50%+1px))]" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

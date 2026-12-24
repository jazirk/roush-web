"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { getDict, href, isExternalLink, type Locale } from "@/lib/i18n";
import { BagIcon, SearchIcon } from "@/components/icons";
import { useCart, type CartItem } from "./cart";
import { ColorPicker, useProductColor } from "./product-view";
import { waLink } from "@/lib/settings";

const LANG_COOKIE = "roush_lang";
const rememberLang = (lang: Locale) => {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
};

function swapLangPath(pathname: string, to: Locale) {
  const rest = pathname.replace(/^\/(en|ar)(?=\/|$)/, "");
  return `/${to}${rest}`;
}

function LangSwitchLink({ lang, path }: { lang: Locale; path?: string }) {
  const d = getDict(lang);
  const to: Locale = lang === "ar" ? "en" : "ar";
  return (
    <Link
      href={path ? swapLangPath(path, to) : `/${to}`}
      onClick={() => rememberLang(to)}
      aria-label={d.langSwitchLabel}
      lang={to}
      className="inline-flex h-11 min-w-16 items-center justify-center rounded-xl border-[1.5px] border-ink bg-white px-3.5 text-[15px] font-bold [font-family:var(--font-plex-arabic),var(--font-montserrat)]"
    >
      {d.langSwitch}
    </Link>
  );
}

function LangSwitchCurrent({ lang }: { lang: Locale }) {
  return <LangSwitchLink lang={lang} path={usePathname()} />;
}

/** EN / عربي button. Keeps the shopper on the same page in the other language. */
export function LangSwitch({ lang }: { lang: Locale }) {
  return (
    <Suspense fallback={<LangSwitchLink lang={lang} />}>
      <LangSwitchCurrent lang={lang} />
    </Suspense>
  );
}

function prefersArabicNow() {
  try {
    const chosen = document.cookie.includes(`${LANG_COOKIE}=`);
    const dismissed = localStorage.getItem("roush-ar-suggest") === "dismissed";
    const prefersArabic = (navigator.languages || [navigator.language]).some((l) => l?.toLowerCase().startsWith("ar"));
    return prefersArabic && !chosen && !dismissed;
  } catch {
    return false;
  }
}
const noopSubscribe = () => () => {};

/** Suggests Arabic to visitors whose browser is set to Arabic. Never redirects. */
/**
 * Top bar messages. Wide screens show them all in a row; phones show one at a time,
 * changing every few seconds with a short fade (no fade when the visitor prefers reduced motion).
 */
export function TopBarMessages({ messages }: { messages: string[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = messages.length;
  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 3500);
    return () => clearInterval(t);
  }, [n, paused]);
  return (
    <>
      <div className="hidden flex-wrap gap-x-5 gap-y-1.5 md:flex">
        {messages.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      {/* Phones: all messages share one grid cell so the bar keeps the height of the longest one. */}
      <div
        className="grid min-w-0 flex-1 md:hidden"
        aria-live="off"
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        {messages.map((t, k) => (
          <span
            key={t}
            aria-hidden={k !== i % n}
            className={`[grid-area:1/1] transition-opacity duration-500 motion-reduce:transition-none ${k === i % n ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {t}
          </span>
        ))}
      </div>
    </>
  );
}

export function ArabicSuggestBar({ lang }: { lang: Locale }) {
  const pathname = usePathname();
  const wants = useSyncExternalStore(noopSubscribe, prefersArabicNow, () => false);
  const [hidden, setHidden] = useState(false);
  if (lang !== "en" || !wants || hidden) return null;
  const d = getDict("en");
  return (
    <div dir="rtl" lang="ar" className="border-b border-[#f3d9c8] bg-[#fff3ea] [font-family:var(--font-plex-arabic)]">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-center gap-3.5 px-6 py-2 text-[15px]">
        <span>{d.suggest}</span>
        <Link
          href={swapLangPath(pathname, "ar")}
          onClick={() => rememberLang("ar")}
          className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 text-sm font-bold text-white"
        >
          {d.suggestYes}
        </Link>
        <button
          lang="en"
          dir="ltr"
          onClick={() => {
            try {
              localStorage.setItem("roush-ar-suggest", "dismissed");
            } catch {}
            rememberLang("en");
            setHidden(true);
          }}
          className="h-9 rounded-[10px] border border-[#e2c9b6] px-3 text-sm [font-family:var(--font-montserrat)]"
        >
          {d.suggestNo}
        </button>
      </div>
    </div>
  );
}

export function SearchBox({ lang, initial = "", className = "" }: { lang: Locale; initial?: string; className?: string }) {
  const router = useRouter();
  const d = getDict(lang);
  const [q, setQ] = useState(initial);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (term) router.push(`${href(lang, "/search")}?q=${encodeURIComponent(term)}`);
  };
  return (
    <form role="search" onSubmit={submit} className={`relative flex-[1_1_320px] ${className}`}>
      <label className="flex h-[46px] items-center gap-2.5 rounded-xl border border-line bg-ground px-3.5">
        <SearchIcon size={18} className="shrink-0 text-muted" />
        <span className="sr-only">{d.searchLabel}</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={d.search}
          className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none"
        />
      </label>
    </form>
  );
}

export function CartButton({ lang }: { lang: Locale }) {
  const { count, ready } = useCart();
  const d = getDict(lang);
  return (
    <Link href={href(lang, "/cart")} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white">
      <BagIcon />
      {d.cart}
      <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-ink">
        {ready ? count : 0}
      </span>
    </Link>
  );
}

export function CartToast({ lang }: { lang: Locale }) {
  const { toast, showToast } = useCart();
  const d = getDict(lang);
  if (!toast) return null;
  return (
    <div role="status" className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-2xl bg-ink py-2.5 ps-4.5 pe-2.5 text-[15px] text-white shadow-2xl">
      <span>{toast}</span>
      <Link href={href(lang, "/cart")} onClick={() => showToast(null)} className="inline-flex h-10 items-center rounded-[10px] bg-accent px-3.5 text-sm font-bold text-ink">
        {d.viewCart}
      </Link>
    </div>
  );
}

type AddProps = {
  lang: Locale;
  item: Omit<CartItem, "qty">;
  variant?: "outline" | "solid";
  className?: string;
};

export function AddToCartButton({ lang, item, variant = "outline", className = "" }: AddProps) {
  const { add, showToast } = useCart();
  const d = getDict(lang);
  const styles =
    variant === "solid" ? "bg-ink text-white" : "border-[1.5px] border-ink bg-white text-ink";
  return (
    <button
      type="button"
      onClick={() => {
        add(item);
        showToast(d.added);
      }}
      className={`h-11 rounded-xl text-sm font-bold ${styles} ${className}`}
    >
      {d.addToCart}
    </button>
  );
}

/** Colour / storage pickers plus Add to cart and Buy now for fixed-price products. */
export function ProductBuyBox({
  lang,
  base,
  storage,
  priced,
  wa,
}: {
  lang: Locale;
  base: Omit<CartItem, "qty" | "variant">;
  storage: string[];
  priced: boolean;
  /** WhatsApp number, product name (page language) and the product's address, for the enquiry message. */
  wa: { number: string; name: string; url: string; tel: string };
}) {
  const d = getDict(lang);
  const router = useRouter();
  const { add, showToast } = useCart();
  const colorCtx = useProductColor();
  const color = colorCtx?.selected;
  const [size, setSize] = useState(storage[0] ?? "");
  // The cart and the order message use the English colour name, so staff always read the same words.
  const variant = [size, color?.nameEn].filter(Boolean).join(" · ") || undefined;
  const item = { ...base, variant, image: color?.images[0] ?? base.image };
  const canBuy = priced && (color ? color.available : true);

  // Exact model in the WhatsApp message, with a link that opens on the same colour.
  const link = color ? `${wa.url}?color=${color.param}` : wa.url;
  const options = [size, color?.name].filter(Boolean).join(lang === "ar" ? "، " : ", ");
  const waHref = waLink(wa.number, d.waProduct(wa.name, options, link));

  const pills = (opts: string[], value: string, set: (v: string) => void, label: string) =>
    opts.length > 0 && (
      <fieldset>
        <legend className="mb-2.5 text-sm font-bold">
          {label}: <span className="font-medium">{value}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {opts.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={o === value}
              onClick={() => set(o)}
              className={`h-11 rounded-xl border-2 bg-white px-4 text-sm font-semibold ${o === value ? "border-ink" : "border-line-2"}`}
            >
              {o}
            </button>
          ))}
        </div>
      </fieldset>
    );

  return (
    <div className="flex flex-col gap-5">
      <ColorPicker lang={lang} />
      {pills(storage, size, setSize, d.storageLabel)}
      {canBuy ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                add(item);
                showToast(d.added);
              }}
              className="h-14 flex-[1_1_180px] rounded-2xl bg-ink text-base font-bold text-white"
            >
              {d.addToCart}
            </button>
            <button
              type="button"
              onClick={() => {
                add(item);
                router.push(href(lang, "/cart"));
              }}
              className="h-14 flex-[1_1_180px] rounded-2xl bg-accent text-base font-bold text-ink"
            >
              {d.buyNow}
            </button>
          </div>
          <a href={waHref} target="_blank" rel="noopener" className="flex h-12 items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-semibold">
            {d.questions}
          </a>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {priced && <p className="rounded-xl bg-sand px-3.5 py-3 text-sm text-muted-2">{d.colourUnavailable}</p>}
          <div className="flex flex-wrap gap-2.5">
            <a href={waHref} target="_blank" rel="noopener" className="flex h-14 flex-[1_1_220px] items-center justify-center rounded-2xl bg-wa px-4 text-center text-base font-bold text-white">
              {priced ? d.askColour : d.getPrice}
            </a>
            <a href={`tel:${wa.tel}`} className="flex h-14 flex-[1_1_160px] items-center justify-center rounded-2xl border-[1.5px] border-ink text-base font-bold">
              {d.callStore}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

type Slide = {
  id: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  /** Already resolved for the current language (see storeLink). */
  link: string;
  cta2: string;
  link2: string;
  imageDesktop: string | null;
  imageMobile: string | null;
};

export function HeroSlider({ lang, slides }: { lang: Locale; slides: Slide[] }) {
  const d = getDict(lang);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n, paused]);
  if (!n) return null;
  const s = slides[i % n];
  const rtl = lang === "ar";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={s.title}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative flex min-h-[680px] flex-[2_1_560px] flex-col overflow-hidden rounded-3xl bg-ink px-6 pt-8 pb-6 text-white sm:min-h-[480px] sm:px-12 sm:pt-12"
    >
      {s.imageDesktop && (
        <Image
          src={s.imageDesktop}
          alt=""
          fill
          priority={i === 0}
          sizes="(max-width: 720px) 1px, 900px"
          className="hidden object-cover object-right sm:block"
        />
      )}
      {s.imageDesktop && (
        // Darkens the text side, so the heading stays readable whatever photo is uploaded or however the card is cropped.
        <div aria-hidden className="absolute inset-0 hidden bg-linear-to-r from-ink from-25% via-ink/75 via-45% to-transparent to-70% sm:block rtl:bg-linear-to-l" />
      )}
      {(s.imageMobile || s.imageDesktop) && (
        // On phones the photo fills the lower part of the card, below the text.
        <div className="absolute inset-x-0 top-[44%] bottom-0 sm:hidden">
          <Image
            src={(s.imageMobile || s.imageDesktop)!}
            alt=""
            fill
            priority={i === 0}
            sizes="(max-width: 720px) 100vw, 1px"
            className="object-cover object-bottom"
          />
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-ink to-transparent" />
        </div>
      )}
      <div className={`relative flex flex-1 ${rtl ? "sm:justify-end" : ""}`}>
        <div className="flex max-w-[380px] flex-col gap-3.5 sm:gap-4">
          <span className="text-[13px] font-bold tracking-[0.14em] text-accent">{s.eyebrow}</span>
          <h1 className="font-display text-[40px] leading-none font-bold tracking-tight sm:text-[60px]">{s.title}</h1>
          <p className="text-base leading-relaxed text-[#cfcfc9] sm:text-lg">{s.subtitle}</p>
          {(s.cta || s.cta2) && (
            <div className="mt-1 flex flex-wrap gap-2.5 sm:mt-2 sm:gap-3">
              {s.cta && (
                <SlideLink to={s.link} className="inline-flex h-12 items-center rounded-2xl bg-accent px-5 text-[15px] font-bold text-ink sm:h-[52px] sm:px-6 sm:text-base">
                  {s.cta}
                </SlideLink>
              )}
              {s.cta2 && (
                <SlideLink to={s.link2} className="inline-flex h-12 items-center rounded-2xl border-[1.5px] border-[#6b6b66] bg-ink/40 px-4 text-[15px] font-semibold sm:h-[52px] sm:px-5 sm:text-base">
                  {s.cta2}
                </SlideLink>
              )}
            </div>
          )}
        </div>
      </div>
      {n > 1 && (
        <div className="relative mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {slides.map((sl, k) => (
              <button
                key={sl.id}
                type="button"
                aria-label={`${d.showBanner} ${k + 1}: ${sl.title}`}
                aria-current={k === i}
                onClick={() => setI(k)}
                className={`h-2 rounded-full transition-all ${k === i ? "w-7 bg-accent" : "w-2 bg-[#4a4b50]"}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" aria-label={d.prevBanner} onClick={() => setI((i - 1 + n) % n)} className="h-11 w-11 rounded-full border-[1.5px] border-white/25 bg-ink/70 text-lg text-white backdrop-blur-sm transition-colors hover:bg-ink">
              {rtl ? "›" : "‹"}
            </button>
            <button type="button" aria-label={d.nextBanner} onClick={() => setI((i + 1) % n)} className="h-11 w-11 rounded-full border-[1.5px] border-white/25 bg-ink/70 text-lg text-white backdrop-blur-sm transition-colors hover:bg-ink">
              {rtl ? "‹" : "›"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Store pages use client-side navigation; links to other websites open in a new tab. */
function SlideLink({ to, className, children }: { to: string; className: string; children: ReactNode }) {
  if (isExternalLink(to)) {
    return (
      <a href={to} target="_blank" rel="noopener" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={to} className={className}>
      {children}
    </Link>
  );
}

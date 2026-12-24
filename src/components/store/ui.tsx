import Image from "next/image";
import Link from "next/link";
import { getSettings, type CardProduct } from "@/lib/catalog";
import { getDict, href, pick, type Locale } from "@/lib/i18n";
import { aed, effectivePrice, quarter } from "@/lib/money";
import { waLink, enquiryWhatsapp } from "@/lib/settings";
import { DeviceArt } from "@/components/icons";
import { AddToCartButton } from "./client";

export function ProductMedia({
  image,
  icon,
  alt,
  sizes,
  className = "",
  artClass = "h-28 w-28",
}: {
  image: string | null;
  icon: string;
  alt: string;
  sizes: string;
  className?: string;
  artClass?: string;
}) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-tile ${className}`}>
      {image ? <Image src={image} alt={alt} fill sizes={sizes} className="object-cover" /> : <DeviceArt kind={icon} className={artClass} />}
    </div>
  );
}

export async function PriceLines({ p, lang, size = "card" }: { p: Pick<CardProduct, "priceFils" | "salePriceFils" | "priceOnEnquiry">; lang: Locale; size?: "card" | "page" }) {
  const d = getDict(lang);
  const { payments } = await getSettings();
  const price = effectivePrice(p);
  if (p.priceOnEnquiry || price == null) {
    return (
      <div>
        <div className={size === "page" ? "text-[34px] font-bold" : "mt-1 text-lg font-bold"}>{d.priceOnEnquiry}</div>
        {size === "card" && <div className="text-[13px] text-muted">{d.askBestPrice}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className={size === "page" ? "flex items-baseline gap-3 text-[34px] font-bold" : "mt-1 flex items-baseline gap-2 text-lg font-bold"}>
        <span>{aed(price, lang)}</span>
        {p.salePriceFils != null && p.priceFils != null && p.salePriceFils < p.priceFils && (
          <s className={`font-medium text-muted ${size === "page" ? "text-xl" : "text-sm"}`}>{aed(p.priceFils, lang)}</s>
        )}
      </div>
      {size === "card" && payments.tabby && <div className="text-[13px] text-muted">{d.orTabby(quarter(price))}</div>}
    </div>
  );
}

export async function ProductCard({ p, lang }: { p: CardProduct; lang: Locale }) {
  const d = getDict(lang);
  const whatsapp = enquiryWhatsapp(await getSettings());
  const name = pick(lang, p.nameEn, p.nameAr);
  const badge = pick(lang, p.badgeEn, p.badgeAr);
  const price = effectivePrice(p);
  const priced = !p.priceOnEnquiry && price != null;
  const url = href(lang, `/p/${p.slug}`);
  return (
    <article className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-3.5">
      <Link href={url} aria-label={name} className="relative block">
        <ProductMedia image={p.image} icon={p.icon} alt={name} sizes="(max-width: 640px) 50vw, 260px" className="h-[200px] rounded-2xl" />
        {badge && <span className="absolute start-2.5 top-2.5 rounded-lg bg-accent px-2.5 py-1 text-xs font-bold text-ink">{badge}</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 px-1">
        {p.brandName && <span className="text-xs font-semibold tracking-[0.06em] text-muted uppercase">{p.brandName}</span>}
        <Link href={url} className="text-base font-bold">
          {name}
        </Link>
        <PriceLines p={p} lang={lang} />
      </div>
      {priced ? (
        <AddToCartButton lang={lang} item={{ slug: p.slug, nameEn: p.nameEn, nameAr: p.nameAr, priceFils: price!, image: p.image, icon: p.icon }} />
      ) : (
        <a
          href={waLink(whatsapp, lang === "ar" ? `مرحباً روش، ما أفضل سعر لـ ${name}؟` : `Hi Roush, what is your best price for the ${name}?`)}
          target="_blank"
          rel="noopener"
          className="flex h-11 items-center justify-center rounded-xl bg-wa text-sm font-bold text-white"
        >
          {d.enquire}
        </a>
      )}
    </article>
  );
}

export function ProductGrid({ items, lang, min = 220 }: { items: CardProduct[]; lang: Locale; min?: number }) {
  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}px, 100%), 1fr))` }}>
      {items.map((p) => (
        <ProductCard key={p.id} p={p} lang={lang} />
      ))}
    </div>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1280px] px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function SectionTitle({ children, as: Tag = "h2" }: { children: React.ReactNode; as?: "h1" | "h2" }) {
  return <Tag className="font-display text-[28px] font-bold tracking-tight sm:text-[32px]">{children}</Tag>;
}

export async function EmptyState({ lang, askAbout }: { lang: Locale; askAbout?: string }) {
  const d = getDict(lang);
  const whatsapp = enquiryWhatsapp(await getSettings());
  const message = askAbout ? d.askStock(askAbout) : undefined;
  return (
    <div className="rounded-[20px] border border-dashed border-[#bdbdb5] bg-white p-12 text-center text-muted-2">
      <div className="font-display text-[22px] font-bold text-ink">{d.noProductsTitle}</div>
      <p className="mt-2 mb-4 text-[15px]">{d.noProductsSub}</p>
      <a href={waLink(whatsapp, message)} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 font-semibold text-white">
        {d.askWa}
      </a>
    </div>
  );
}

export function Breadcrumbs({ lang, items }: { lang: Locale; items: { label: string; path?: string }[] }) {
  const d = getDict(lang);
  const all = [{ label: d.home, path: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {all.map((c, i) => (
        <span key={i} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden="true">/</span>}
          {c.path && i < all.length - 1 ? (
            <Link href={href(lang, c.path)} className="underline">
              {c.label}
            </Link>
          ) : (
            <span className="text-ink">{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

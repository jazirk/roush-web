import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllSlugs, getProduct, getProducts, getSettings } from "@/lib/catalog";
import { getDict, isLocale, pick, type Locale } from "@/lib/i18n";
import { effectivePrice, quarter } from "@/lib/money";
import { alternates } from "@/lib/seo";
import { freeDeliveryLabel, telOf, waLink } from "@/lib/settings";
import { site } from "@/lib/site";
import { DeviceArt } from "@/components/icons";
import { ProductBuyBox } from "@/components/store/client";
import { ProductSkeleton } from "@/components/store/skeletons";
import { Breadcrumbs, Container, PriceLines, ProductGrid } from "@/components/store/ui";

export async function generateStaticParams() {
  const { products } = await getAllSlugs();
  return products.map((p) => ({ slug: p.slug }));
}

async function load(params: PageProps<"/[lang]/p/[slug]">["params"]) {
  const { lang: raw, slug } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  return { lang, slug, data: await getProduct(slug) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/p/[slug]">): Promise<Metadata> {
  const { lang, slug, data } = await load(params);
  if (!data) return {};
  const p = data.product;
  const name = pick(lang, p.nameEn, p.nameAr);
  const title = lang === "en" && p.seoTitle ? p.seoTitle : lang === "ar" ? `${name} — السعر في الإمارات` : `${name} — Price in UAE`;
  const description =
    lang === "en" && p.seoDescription
      ? p.seoDescription
      : pick(lang, p.descriptionEn, p.descriptionAr) ||
        (lang === "ar"
          ? `اشترِ ${name} من روش. قسّط مع تابي، توصيل مجاني فوق 100 درهم، واستلام في رأس الخيمة وأم القيوين.`
          : `Buy ${name} at Roush. Pay in 4 with tabby, free UAE delivery over AED 100, click & collect in RAK and UAQ.`);
  return {
    title,
    description,
    alternates: alternates(lang, `/p/${slug}`),
    openGraph: { title, description, images: p.images[0] ? [p.images[0]] : undefined },
  };
}

async function ProductPageContent({ params }: PageProps<"/[lang]/p/[slug]">) {
  const { lang, slug, data } = await load(params);
  if (!data) notFound();
  const d = getDict(lang);
  const p = data.product;
  const name = pick(lang, p.nameEn, p.nameAr);
  const price = effectivePrice(p);
  const priced = !p.priceOnEnquiry && price != null;
  const description = pick(lang, p.descriptionEn, p.descriptionAr);
  const totalStock = data.stock.reduce((n, s) => n + s.qty, 0);
  const settings = await getSettings();
  const wa = waLink(settings.whatsapp, lang === "ar" ? `مرحباً روش، ما أفضل سعر لـ ${name}؟` : `Hi Roush, what is your best price for the ${name}?`);
  const related = (await getProducts({ category: data.categorySlug ?? undefined, limit: 5 })).filter((r) => r.slug !== slug).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nameEn,
    sku: p.slug,
    brand: data.brandName ? { "@type": "Brand", name: data.brandName } : undefined,
    image: p.images.map((src) => (src.startsWith("http") ? src : `${site.url}${src}`)),
    description: p.descriptionEn || undefined,
    offers: priced
      ? {
          "@type": "Offer",
          priceCurrency: "AED",
          price: (price! / 100).toFixed(2),
          availability: totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: `${site.url}/${lang}/p/${slug}`,
          seller: { "@type": "Organization", name: site.name },
        }
      : undefined,
  };

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="pt-6">
        <Breadcrumbs
          lang={lang}
          items={[
            ...(data.categorySlug ? [{ label: pick(lang, data.categoryNameEn ?? "", data.categoryNameAr), path: `/c/${data.categorySlug}` }] : []),
            { label: name },
          ]}
        />
        <div className="mt-5 flex flex-wrap items-start gap-8">
          {/* Gallery */}
          <div className="flex flex-[1_1_480px] flex-col gap-3">
            <div className="relative flex h-[420px] items-center justify-center overflow-hidden rounded-3xl border border-line bg-white sm:h-[520px]">
              {p.images[0] ? (
                <Image src={p.images[0]} alt={name} fill priority sizes="(max-width: 900px) 100vw, 640px" className="object-cover" />
              ) : (
                <DeviceArt kind={data.icon} className="h-64 w-64" strokeWidth={1.2} />
              )}
            </div>
            {p.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {p.images.slice(1, 5).map((src) => (
                  <div key={src} className="relative h-24 overflow-hidden rounded-2xl bg-tile">
                    <Image src={src} alt="" fill sizes="160px" className="object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-[1_1_420px] flex-col gap-5">
            <div>
              {data.brandName && <span className="text-[13px] font-bold tracking-[0.1em] text-muted uppercase">{data.brandName}</span>}
              <h1 className="mt-1.5 font-display text-[36px] leading-[1.05] font-bold tracking-tight sm:text-[44px]">{name}</h1>
              <div className="mt-2 text-sm text-muted">{d.genuine}</div>
            </div>

            <div>
              <PriceLines p={p} lang={lang} size="page" />
              {priced && (settings.payments.tabby || settings.payments.tamara) && (
                <div className="mt-2.5 flex flex-col gap-2">
                  {settings.payments.tabby && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm">
                      <span className="rounded-md bg-[#3bffc1] px-2 py-0.5 text-xs font-extrabold text-ink">tabby</span>
                      <span>{d.tabbyLong(quarter(price!))}</span>
                    </div>
                  )}
                  {settings.payments.tamara && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm">
                      <span className="rounded-md bg-[#f3d9c8] px-2 py-0.5 text-xs font-extrabold text-ink">tamara</span>
                      <span>{d.tamaraLine}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <ProductBuyBox
              lang={lang}
              priced={priced}
              colors={p.colors}
              storage={p.storage}
              waHref={wa}
              base={{ slug: p.slug, nameEn: p.nameEn, nameAr: p.nameAr, priceFils: price ?? 0, image: p.images[0] ?? null, icon: data.icon }}
            />

            <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
              <div className="text-sm font-bold">{d.availability}</div>
              {data.stock.map((s) => (
                <div key={s.branchId} className="flex items-center gap-2.5 text-sm">
                  <span className={`h-2.5 w-2.5 rounded-full ${s.qty === 0 ? "bg-[#c2410c]" : s.qty <= 3 ? "bg-[#c26a00]" : "bg-wa"}`} />
                  <span className="flex-1">
                    {pick(lang, s.nameEn, s.nameAr)}, {pick(lang, s.emirateEn, s.emirateAr)}
                  </span>
                  <span className="font-semibold">{s.qty === 0 ? d.outOfStock : s.qty <= 3 ? d.onlyLeft(s.qty) : d.inStock}</span>
                </div>
              ))}
              <div className="border-t border-tile pt-2.5 text-sm text-muted-2">{d.deliveryNote(freeDeliveryLabel(settings))}</div>
            </div>

            {!priced && (
              <div className="flex flex-wrap gap-2.5">
                <a href={wa} target="_blank" rel="noopener" className="flex h-14 flex-[1_1_220px] items-center justify-center rounded-2xl bg-wa text-base font-bold text-white">
                  {d.getPrice}
                </a>
                <a href={`tel:${telOf(settings.phone)}`} className="flex h-14 flex-[1_1_160px] items-center justify-center rounded-2xl border-[1.5px] border-ink text-base font-bold">
                  {d.callStore}
                </a>
              </div>
            )}

            <div className="rounded-2xl bg-sand p-4">
              <div className="text-[15px] font-bold">{d.tradeBox.title}</div>
              <div className="mt-1 text-sm leading-relaxed text-muted-2">{d.tradeBox.sub}</div>
            </div>

            {description && <p className="text-[15px] leading-relaxed whitespace-pre-line text-muted-2">{description}</p>}
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4.5 font-display text-[28px] font-bold">{d.related}</h2>
            <ProductGrid items={related} lang={lang} />
          </section>
        )}
      </Container>
    </main>
  );
}

export default function ProductPage(props: PageProps<"/[lang]/p/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductPageContent {...props} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getBrands } from "@/lib/catalog";
import { getDict, href, isLocale, type Locale } from "@/lib/i18n";
import { alternates } from "@/lib/seo";
import { Breadcrumbs, Container, SectionTitle } from "@/components/store/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/brands">): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  return { title: getDict(lang).shopByBrand, alternates: alternates(lang, "/brands") };
}

export default async function BrandsPage({ params }: PageProps<"/[lang]/brands">) {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const d = getDict(lang);
  const brands = await getBrands();
  return (
    <main>
      <Container className="pt-6">
        <Breadcrumbs lang={lang} items={[{ label: d.brands }]} />
        <div className="mt-3 mb-5">
          <SectionTitle as="h1">{d.shopByBrand}</SectionTitle>
        </div>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(160px,100%),1fr))]">
          {brands.map((b) => (
            <Link key={b.id} href={href(lang, `/b/${b.slug}`)} className="relative flex h-32 flex-col items-center justify-center gap-1 rounded-[18px] border border-line bg-white p-5 hover:border-ink">
              {b.logoUrl ? (
                <Image src={b.logoUrl} alt={b.name} fill sizes="180px" className="object-contain p-7" />
              ) : (
                <span className="font-display text-[22px] font-bold text-muted-2 [font-family:var(--font-space-grotesk)]" dir="ltr">
                  {b.name}
                </span>
              )}
              <span className="relative text-xs text-muted">{b.count ? d.products(b.count) : d.comingSoon}</span>
            </Link>
          ))}
        </div>
      </Container>
    </main>
  );
}

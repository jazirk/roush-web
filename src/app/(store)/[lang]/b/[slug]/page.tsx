import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllSlugs, getBrands, getCategories } from "@/lib/catalog";
import { getDict, href, isLocale, pick, type Locale } from "@/lib/i18n";
import { alternates } from "@/lib/seo";
import { GridSkeleton, Listing } from "@/components/store/listing";
import { Breadcrumbs, Container, SectionTitle } from "@/components/store/ui";

export async function generateStaticParams() {
  const { brands } = await getAllSlugs();
  return brands.map((b) => ({ slug: b.slug }));
}

async function load(params: PageProps<"/[lang]/b/[slug]">["params"]) {
  const { lang: raw, slug } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const brand = (await getBrands()).find((b) => b.slug === slug);
  return { lang, slug, brand };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/b/[slug]">): Promise<Metadata> {
  const { lang, slug, brand } = await load(params);
  if (!brand) return {};
  return {
    title: lang === "ar" ? `متجر ${brand.name} في رأس الخيمة وأم القيوين` : `${brand.name} store in RAK & Umm Al Quwain`,
    description:
      lang === "ar"
        ? `منتجات ${brand.name} الأصلية من روش مع التقسيط والتوصيل المجاني والاستلام من الفرع.`
        : `Genuine ${brand.name} phones and accessories at Roush, with instalments, free delivery and click & collect.`,
    alternates: alternates(lang, `/b/${slug}`),
  };
}

async function BrandPageContent({ params, searchParams }: PageProps<"/[lang]/b/[slug]">) {
  const { lang, slug, brand } = await load(params);
  if (!brand) notFound();
  const d = getDict(lang);
  const cats = await getCategories();

  return (
    <main>
      <Container className="pt-6">
        <Breadcrumbs lang={lang} items={[{ label: d.brands, path: "/brands" }, { label: brand.name }]} />
        <div className="mt-3">
          <SectionTitle as="h1">{brand.name}</SectionTitle>
        </div>
        <Suspense fallback={<GridSkeleton />}>
          <Listing
            lang={lang}
            basePath={href(lang, `/b/${slug}`)}
            base={{ brand: slug }}
            chipKey="category"
            chipLabel={d.shopByCategory}
            chips={cats.map((c) => ({ label: pick(lang, c.nameEn, c.nameAr), value: c.slug }))}
            searchParams={searchParams}
          />
        </Suspense>
      </Container>
    </main>
  );
}

export default function BrandPage(props: PageProps<"/[lang]/b/[slug]">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <BrandPageContent {...props} />
    </Suspense>
  );
}

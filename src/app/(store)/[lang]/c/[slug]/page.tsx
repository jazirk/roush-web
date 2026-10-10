import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllSlugs, getBrands, getCategories } from "@/lib/catalog";
import { getDict, href, isLocale, pick, type Locale } from "@/lib/i18n";
import { alternates } from "@/lib/seo";
import { GridSkeleton, Listing } from "@/components/store/listing";
import { Breadcrumbs, Container, SectionTitle } from "@/components/store/ui";

export async function generateStaticParams() {
  const { categories } = await getAllSlugs();
  return categories.map((c) => ({ slug: c.slug }));
}

async function load(params: PageProps<"/[lang]/c/[slug]">["params"]) {
  const { lang: raw, slug } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const cat = (await getCategories()).find((c) => c.slug === slug);
  return { lang, slug, cat };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/c/[slug]">): Promise<Metadata> {
  const { lang, slug, cat } = await load(params);
  if (!cat) return {};
  const name = pick(lang, cat.nameEn, cat.nameAr);
  return {
    title: lang === "ar" ? `${name} في رأس الخيمة وأم القيوين` : `${name} in Ras Al Khaimah & Umm Al Quwain`,
    description:
      lang === "ar"
        ? `تسوّق ${name} من روش. قسّط مع تابي أو تمارا، توصيل مجاني فوق 100 درهم، واستلام من الفرع.`
        : `Shop ${name.toLowerCase()} at Roush. Pay in 4 with tabby or tamara, free UAE delivery over AED 100, click & collect in RAK and UAQ.`,
    alternates: alternates(lang, `/c/${slug}`),
  };
}

async function CategoryPageContent({ params, searchParams }: PageProps<"/[lang]/c/[slug]">) {
  const { lang, slug, cat } = await load(params);
  if (!cat) notFound();
  const d = getDict(lang);
  const name = pick(lang, cat.nameEn, cat.nameAr);
  const brands = await getBrands();

  return (
    <main>
      <Container className="pt-6">
        <Breadcrumbs lang={lang} items={[{ label: name }]} />
        <div className="mt-3">
          <SectionTitle as="h1">{name}</SectionTitle>
        </div>
        <Suspense fallback={<GridSkeleton />}>
          <Listing
            lang={lang}
            basePath={href(lang, `/c/${slug}`)}
            base={{ category: slug }}
            chipKey="brand"
            chipLabel={d.brand}
            chips={brands.filter((b) => b.count > 0).map((b) => ({ label: b.name, value: b.slug }))}
            searchParams={searchParams}
          />
        </Suspense>
      </Container>
    </main>
  );
}

export default function CategoryPage(props: PageProps<"/[lang]/c/[slug]">) {
  return (
    <Suspense fallback={<GridSkeleton />}>
      <CategoryPageContent {...props} />
    </Suspense>
  );
}

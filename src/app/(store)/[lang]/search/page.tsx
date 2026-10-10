import type { Metadata } from "next";
import { Suspense } from "react";
import { getProducts } from "@/lib/catalog";
import { getDict, isLocale, type Locale } from "@/lib/i18n";
import { GridSkeleton } from "@/components/store/listing";
import { Container, EmptyState, ProductGrid, SectionTitle } from "@/components/store/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  return { title: getDict(lang).searchTitle, robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  return (
    <main>
      <Container className="pt-6">
        <SectionTitle as="h1">{getDict(lang).searchTitle}</SectionTitle>
        <Suspense fallback={<GridSkeleton />}>
          <Results lang={lang} searchParams={searchParams} />
        </Suspense>
      </Container>
    </main>
  );
}

async function Results({ lang, searchParams }: { lang: Locale; searchParams: PageProps<"/[lang]/search">["searchParams"] }) {
  const d = getDict(lang);
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 80) ?? "";
  const items = q ? await getProducts({ q }) : [];
  return (
    <div className="mt-4 flex flex-col gap-5">
      {q && <p className="text-sm text-muted">{d.results(items.length, q)}</p>}
      {items.length ? <ProductGrid items={items} lang={lang} /> : <EmptyState lang={lang} />}
    </div>
  );
}

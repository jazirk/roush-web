import type { Metadata } from "next";
import { getBranches, getSettings } from "@/lib/catalog";
import { getDict, isLocale, type Locale } from "@/lib/i18n";
import { alternates } from "@/lib/seo";
import { telOf } from "@/lib/settings";
import { site } from "@/lib/site";
import { BranchCards } from "@/components/store/branches";
import { Breadcrumbs, Container, SectionTitle } from "@/components/store/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/stores">): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  return {
    title: lang === "ar" ? "فروع روش — رأس الخيمة وأم القيوين" : "Roush stores — Ras Al Khaimah & Umm Al Quwain",
    alternates: alternates(lang, "/stores"),
  };
}

export default async function StoresPage({ params }: PageProps<"/[lang]/stores">) {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const d = getDict(lang);
  const [branches, settings] = await Promise.all([getBranches(), getSettings()]);

  // Local business data for each branch, so Google can show it for "near me" searches.
  const jsonLd = branches.map((b) => ({
    "@context": "https://schema.org",
    "@type": "MobilePhoneStore",
    name: `${site.name} — ${b.nameEn}`,
    telephone: b.phone || telOf(settings.phone),
    url: `${site.url}/${lang}/stores`,
    address: { "@type": "PostalAddress", streetAddress: b.addressEn, addressRegion: b.emirateEn, addressCountry: "AE" },
    openingHours: b.hoursEn || undefined,
  }));

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Container className="pt-6">
        <Breadcrumbs lang={lang} items={[{ label: d.ourStores }]} />
        <div className="mt-3">
          <SectionTitle as="h1">{d.visitStore}</SectionTitle>
        </div>
        <BranchCards lang={lang} branches={branches} />
      </Container>
    </main>
  );
}

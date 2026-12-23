import type { Metadata } from "next";
import { getBranches, getSettings } from "@/lib/catalog";
import { getDict, isLocale, type Locale } from "@/lib/i18n";
import { CartView } from "@/components/store/cart-view";
import { Container, SectionTitle } from "@/components/store/ui";

export async function generateMetadata({ params }: PageProps<"/[lang]/cart">): Promise<Metadata> {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  return { title: getDict(lang).yourCart, robots: { index: false } };
}

export default async function CartPage({ params }: PageProps<"/[lang]/cart">) {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const { whatsapp, freeDeliveryFils, payments } = await getSettings();
  const branches = (await getBranches()).map(({ id, nameEn, nameAr, emirateEn, emirateAr, whatsapp, clickCollect }) => ({
    id,
    nameEn,
    nameAr,
    emirateEn,
    emirateAr,
    whatsapp,
    clickCollect,
  }));
  return (
    <main>
      <Container className="pt-6">
        <SectionTitle as="h1">{getDict(lang).yourCart}</SectionTitle>
        <CartView lang={lang} branches={branches} settings={{ whatsapp, freeDeliveryFils, payments }} />
      </Container>
    </main>
  );
}

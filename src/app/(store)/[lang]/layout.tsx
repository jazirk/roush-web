import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../../globals.css";
import { fontVariables } from "@/fonts";
import { dirOf, getDict, isLocale, locales } from "@/lib/i18n";
import { alternates } from "@/lib/seo";
import { site } from "@/lib/site";
import { CartProvider } from "@/components/store/cart";
import { CartToast } from "@/components/store/client";
import { StoreFooter, StoreHeader, WhatsAppFloat } from "@/components/store/chrome";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDict(lang);
  return {
    metadataBase: new URL(site.url),
    title: { default: d.meta.title, template: `%s | ${lang === "ar" ? "روش" : "Roush"}` },
    description: d.meta.description,
    alternates: alternates(lang),
    openGraph: { siteName: site.name, locale: lang === "ar" ? "ar_AE" : "en_AE", type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#111214" };

export default async function StoreLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={lang} dir={dirOf(lang)} className={fontVariables}>
      <body className="min-h-screen antialiased">
        <CartProvider>
          <StoreHeader lang={lang} />
          {children}
          <StoreFooter lang={lang} />
          <WhatsAppFloat lang={lang} />
          <CartToast lang={lang} />
        </CartProvider>
      </body>
    </html>
  );
}

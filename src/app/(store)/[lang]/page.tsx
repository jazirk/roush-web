import Image from "next/image";
import Link from "next/link";
import { getBanners, getBranches, getBrands, getCategories, getProducts, getSettings } from "@/lib/catalog";
import { getDict, href, isLocale, pick, storeLink, type Locale } from "@/lib/i18n";
import { waLink } from "@/lib/settings";
import { DeviceArt, PathIcon, SERVICE_ICONS, TRUST_ICONS } from "@/components/icons";
import { HeroSlider } from "@/components/store/client";
import { Container, ProductGrid, SectionTitle } from "@/components/store/ui";
import { BranchCards } from "@/components/store/branches";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  const lang: Locale = isLocale(raw) ? raw : "en";
  const d = getDict(lang);
  const [banners, cats, brands, trending, branches, settings] = await Promise.all([
    getBanners(),
    getCategories(),
    getBrands(),
    getProducts({ featured: true, limit: 10 }),
    getBranches(),
    getSettings(),
  ]);

  const slides = banners.hero.map((b) => ({
    id: b.id,
    eyebrow: pick(lang, b.eyebrowEn, b.eyebrowAr),
    title: pick(lang, b.titleEn, b.titleAr),
    subtitle: pick(lang, b.subtitleEn, b.subtitleAr),
    cta: pick(lang, b.ctaEn, b.ctaAr),
    link: storeLink(lang, b.link),
    cta2: pick(lang, b.cta2En, b.cta2Ar),
    link2: storeLink(lang, b.link2),
    imageDesktop: b.imageDesktop,
    imageMobile: b.imageMobile,
  }));

  return (
    <main>
      {/* Hero + side offers */}
      <Container className="flex flex-wrap gap-5 pt-6">
        <HeroSlider lang={lang} slides={slides} />
        {banners.side.length > 0 && (
          <div className="flex flex-[1_1_320px] flex-col gap-5">
            {banners.side.map((b) => {
              const theme =
                b.theme === "accent"
                  ? "bg-ink text-white ring-1 ring-inset ring-accent/45 bg-[radial-gradient(120%_90%_at_100%_0%,rgba(197,161,91,0.28),transparent_60%)]"
                  : b.theme === "dark"
                    ? "bg-ink text-white"
                    : "bg-sand text-ink";
              const gold = b.theme === "accent";
              return (
                <Link key={b.id} href={storeLink(lang, b.link)} className={`relative flex flex-[1_0_auto] flex-col gap-2 overflow-hidden rounded-3xl p-7 sm:p-8 ${theme}`}>
                  {b.imageDesktop && <Image src={b.imageDesktop} alt="" fill sizes="420px" className="object-cover opacity-90" />}
                  <span className={`relative text-[13px] font-bold tracking-[0.12em] ${gold ? "text-accent" : "opacity-80"}`}>{pick(lang, b.eyebrowEn, b.eyebrowAr)}</span>
                  <h2 className={`relative font-display text-[30px] leading-[1.05] font-bold ${gold ? "text-accent" : ""}`}>{pick(lang, b.titleEn, b.titleAr)}</h2>
                  <p className="relative mb-3 text-base opacity-90">{pick(lang, b.subtitleEn, b.subtitleAr)}</p>
                  {(b.ctaEn || b.ctaAr) && (
                    <span className={`relative mt-auto inline-flex h-11 shrink-0 self-start items-center rounded-xl px-4.5 text-sm font-semibold ${b.theme === "light" ? "bg-ink text-white" : "bg-accent text-ink"}`}>
                      {pick(lang, b.ctaEn, b.ctaAr)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </Container>

      {/* Trust strip (Admin → Store settings) */}
      {settings.trust.length > 0 && (
      <Container className="pt-5">
        <ul className="grid rounded-[20px] border border-line bg-white [grid-template-columns:repeat(auto-fit,minmax(230px,1fr))]">
          {settings.trust.map((t, i) => (
            <li key={i} className="flex items-start gap-3.5 px-6 py-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ground">
                <PathIcon d={TRUST_ICONS[t.icon]} size={22} />
              </span>
              <span>
                <span className="block text-[15px] font-bold">{pick(lang, t.titleEn, t.titleAr)}</span>
                {(t.subEn || t.subAr) && <span className="mt-0.5 block text-sm text-muted">{pick(lang, t.subEn, t.subAr)}</span>}
              </span>
            </li>
          ))}
        </ul>
      </Container>
      )}

      {/* Categories */}
      <Container className="pt-14">
        <SectionTitle>{d.shopByCategory}</SectionTitle>
        <div className="mt-5 grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(160px,100%),1fr))]">
          {cats.map((c) => (
            <Link key={c.id} href={href(lang, `/c/${c.slug}`)} className="flex flex-col items-start gap-4.5 rounded-[20px] border border-line bg-white px-4.5 py-6 hover:border-ink">
              <DeviceArt kind={c.icon} className="h-14 w-14" strokeWidth={2} />
              <span>
                <span className="block text-base font-bold">{pick(lang, c.nameEn, c.nameAr)}</span>
                <span className="mt-0.5 block text-[13px] text-muted">{c.count ? d.products(c.count) : d.comingSoon}</span>
              </span>
            </Link>
          ))}
        </div>
      </Container>

      {/* Brands */}
      {brands.length > 0 && (
        <Container className="pt-14">
          <SectionTitle>{d.shopByBrand}</SectionTitle>
          {/* Phones: one swipeable row that runs to the screen edge (the cut-off tile shows there's more). Wider screens: a grid. */}
          <div className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-5 sm:grid sm:snap-none sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0 sm:[grid-template-columns:repeat(auto-fill,minmax(140px,1fr))]">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={href(lang, `/b/${b.slug}`)}
                aria-label={b.name}
                className="relative flex h-16 w-[118px] shrink-0 snap-start items-center justify-center rounded-2xl border border-line bg-white px-3 hover:border-ink sm:h-28 sm:w-auto sm:rounded-[18px] sm:p-5"
              >
                {b.logoUrl ? (
                  <Image src={b.logoUrl} alt={b.name} fill sizes="(max-width: 640px) 120px, 160px" className="object-contain p-3.5 sm:p-6" />
                ) : (
                  <span className="font-display text-[17px] font-bold text-muted-2 [font-family:var(--font-montserrat)] sm:text-[22px]" dir="ltr">
                    {b.name}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </Container>
      )}

      {/* Trending */}
      {trending.length > 0 && (
        <Container className="pt-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <SectionTitle>{d.trending}</SectionTitle>
            <Link href={href(lang, "/c/smartphones")} className="flex h-11 items-center text-[15px] font-semibold underline">
              {d.seeAllPhones}
            </Link>
          </div>
          <ProductGrid items={trending} lang={lang} />
        </Container>
      )}

      {/* Services */}
      <Container className="pt-14">
        <section id="services" className="scroll-mt-40 rounded-[28px] bg-ink p-6 text-white sm:p-12">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[13px] font-bold tracking-[0.14em] text-accent">{d.moreThanStore}</span>
              <h2 className="mt-2 font-display text-[32px] leading-[1.05] font-bold sm:text-[40px]">{d.servicesTitle}</h2>
            </div>
            <a href={waLink(settings.whatsapp)} target="_blank" rel="noopener" className="inline-flex h-12 items-center rounded-2xl bg-accent px-5 text-[15px] font-bold text-ink">
              {d.chatWa}
            </a>
          </div>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(210px,1fr))]">
            {d.services.map((s, i) => (
              <div key={s.title} className="flex flex-col gap-2.5 rounded-[18px] border border-[#2e2f33] bg-ink-2 p-5.5">
                <PathIcon d={SERVICE_ICONS[i]} size={28} className="text-accent" />
                <div className="text-[17px] font-bold">{s.title}</div>
                <div className="flex-1 text-sm leading-relaxed text-[#bdbdb7]">{s.sub}</div>
                <a href={waLink(settings.whatsapp, s.title)} target="_blank" rel="noopener" className="text-sm font-semibold">
                  {s.cta} {lang === "ar" ? "←" : "→"}
                </a>
              </div>
            ))}
          </div>
        </section>
      </Container>

      {/* Stores */}
      <Container className="pt-14">
        <SectionTitle>{d.visitStore}</SectionTitle>
        <BranchCards lang={lang} branches={branches} />
      </Container>

      {/* WhatsApp deals */}
      <Container className="pt-14">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-sand p-9">
          <div className="flex-[1_1_360px]">
            <h2 className="font-display text-[28px] font-bold">{d.dealsTitle}</h2>
            <p className="mt-2 text-base text-muted-2">{d.dealsSub}</p>
          </div>
          <a
            href={waLink(settings.whatsapp, lang === "ar" ? "أرغب في تلقي عروض روش عبر واتساب" : "Please add me to Roush deal drops")}
            target="_blank"
            rel="noopener"
            className="inline-flex h-[50px] items-center rounded-2xl bg-ink px-5.5 text-[15px] font-bold text-white"
          >
            {d.dealsCta}
          </a>
        </div>
      </Container>
    </main>
  );
}

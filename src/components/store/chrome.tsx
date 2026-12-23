import Link from "next/link";
import { Suspense } from "react";
import { getBanners, getBranches, getCategories, getSettings } from "@/lib/catalog";
import { getDict, href, pick, type Locale } from "@/lib/i18n";
import { telOf, waLink } from "@/lib/settings";
import { PinIcon, WhatsAppIcon } from "@/components/icons";
import { ArabicSuggestBar, CartButton, LangSwitch, SearchBox } from "./client";
import { Container } from "./ui";

export async function StoreHeader({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const [cats, banners, settings] = await Promise.all([getCategories(), getBanners(), getSettings()]);
  const announcement = banners.announcement[0];
  // A live announcement goes first, then the messages from Store settings (3 at most, no repeats).
  const bar = [
    ...new Set([...(announcement ? [pick(lang, announcement.titleEn, announcement.titleAr)] : []), ...settings.topBar.map((m) => pick(lang, m.en, m.ar))]),
  ].slice(0, 3);

  return (
    <>
      <Suspense fallback={null}>
        <ArabicSuggestBar lang={lang} />
      </Suspense>
      <div className="bg-ink text-[13px] text-[#e8e8e3]">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5">
          <div className="flex flex-wrap gap-x-5 gap-y-1.5">
            {bar.map((t, i) => (
              <span key={t} className={i > 0 ? "hidden md:inline" : ""}>
                {t}
              </span>
            ))}
          </div>
          <a href={waLink(settings.whatsapp)} target="_blank" rel="noopener" className="hidden font-semibold text-accent sm:inline">
            {d.waUs} · <span dir="ltr">{settings.phone}</span>
          </a>
        </Container>
      </div>
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <Container className="flex flex-wrap items-center gap-x-7 gap-y-3 py-3">
          <Link href={href(lang)} aria-label="Roush — home" className="flex items-baseline gap-1.5" dir="ltr">
            <span className="font-display text-[27px] font-extrabold tracking-[0.04em] [font-family:var(--font-montserrat)]">ROUSH</span>
            <span className="inline-block h-2 w-2 rounded-full bg-accent" />
          </Link>
          <SearchBox lang={lang} className="order-last basis-full sm:order-none sm:basis-auto" />
          <nav aria-label="Account" className="ms-auto flex items-center gap-1.5 sm:ms-0">
            <Link href={href(lang, "/stores")} className="hidden h-11 items-center gap-2 px-3 text-sm sm:inline-flex">
              <PinIcon />
              {d.stores}
            </Link>
            <CartButton lang={lang} />
            <LangSwitch lang={lang} />
          </nav>
        </Container>
        <Container className="no-scrollbar flex gap-1 overflow-x-auto pb-2.5">
          {cats.map((c) => (
            <Link key={c.id} href={href(lang, `/c/${c.slug}`)} className="inline-flex h-[38px] shrink-0 items-center rounded-[10px] px-3.5 text-sm font-medium hover:bg-sand">
              {pick(lang, c.nameEn, c.nameAr)}
            </Link>
          ))}
          <Link href={href(lang, "/brands")} className="inline-flex h-[38px] shrink-0 items-center rounded-[10px] px-3.5 text-sm font-medium hover:bg-sand">
            {d.brands}
          </Link>
          <Link href={`${href(lang)}#services`} className="inline-flex h-[38px] shrink-0 items-center rounded-[10px] px-3.5 text-sm font-medium hover:bg-sand">
            {d.repairServices}
          </Link>
          <Link href={`${href(lang)}#services`} className="inline-flex h-[38px] shrink-0 items-center rounded-[10px] border-[1.5px] border-ink px-3.5 text-sm font-semibold">
            {d.tradeIn}
          </Link>
        </Container>
      </header>
    </>
  );
}

export async function StoreFooter({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const [cats, branches, settings] = await Promise.all([getCategories(), getBranches(), getSettings()]);
  const { payments } = settings;
  const payLogos = [payments.tabby && "tabby", payments.tamara && "tamara", payments.card && "Visa", payments.card && "Mastercard", payments.cod && d.cod].filter(
    (t): t is string => Boolean(t),
  );
  return (
    <footer className="mt-16 bg-ink text-[#cfcfc9]">
      <Container className="grid gap-7 pt-12 pb-7 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        <div>
          <div className="font-display text-[26px] font-extrabold tracking-[0.04em] text-white [font-family:var(--font-montserrat)]" dir="ltr">
            ROUSH
          </div>
          <p className="mt-2.5 text-sm leading-relaxed">{d.footerTag}</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <div className="font-bold text-white">{d.footShop}</div>
          {cats.slice(0, 5).map((c) => (
            <Link key={c.id} href={href(lang, `/c/${c.slug}`)} className="hover:text-white">
              {pick(lang, c.nameEn, c.nameAr)}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <div className="font-bold text-white">{d.ourStores}</div>
          {branches.map((b) => (
            <Link key={b.id} href={href(lang, "/stores")} className="hover:text-white">
              {pick(lang, b.nameEn, b.nameAr)}, {pick(lang, b.emirateEn, b.emirateAr)}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <div className="font-bold text-white">{d.footContact}</div>
          <a href={`tel:${telOf(settings.phone)}`} dir="ltr" className="self-start hover:text-white">
            {settings.phone}
          </a>
          {settings.email && (
            <a href={`mailto:${settings.email}`} className="hover:text-white">
              {settings.email}
            </a>
          )}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {payLogos.map((t) => (
              <span key={t} className="rounded-md bg-[#2a2b2f] px-2 py-1 text-xs text-white">
                {t}
              </span>
            ))}
          </div>
        </div>
      </Container>
      <Container className="border-t border-[#2a2b2f] pt-4 pb-7 text-[13px]">{d.rights}</Container>
    </footer>
  );
}

export async function WhatsAppFloat({ lang }: { lang: Locale }) {
  const { whatsapp } = await getSettings();
  return (
    <a
      href={waLink(whatsapp)}
      target="_blank"
      rel="noopener"
      aria-label={getDict(lang).chatWa}
      className="fixed end-5 bottom-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-wa text-white shadow-xl"
    >
      <WhatsAppIcon size={26} />
    </a>
  );
}

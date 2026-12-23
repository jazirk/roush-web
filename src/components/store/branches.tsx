import { getBranches, getSettings } from "@/lib/catalog";
import { getDict, pick, type Locale } from "@/lib/i18n";
import { waLink } from "@/lib/settings";

export async function BranchCards({ lang, branches }: { lang: Locale; branches: Awaited<ReturnType<typeof getBranches>> }) {
  const d = getDict(lang);
  const { whatsapp } = await getSettings();
  return (
    <div className="mt-5 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
      {branches.map((b) => {
        const hours = pick(lang, b.hoursEn, b.hoursAr);
        return (
          <div key={b.id} className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-white p-6.5">
            <span className="text-xs font-bold tracking-[0.1em] text-muted uppercase">{pick(lang, b.emirateEn, b.emirateAr)}</span>
            <div className="font-display text-[22px] font-bold">{pick(lang, b.nameEn, b.nameAr)}</div>
            <div className="text-[15px] leading-relaxed text-muted-2">{pick(lang, b.addressEn, b.addressAr)}</div>
            <div className="text-sm text-muted">{hours ? `${d.openHours}: ${hours}` : d.hoursTbc}</div>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              {b.mapsUrl && (
                <a href={b.mapsUrl} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white">
                  {d.directions}
                </a>
              )}
              <a href={waLink(b.whatsapp || whatsapp)} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-xl border-[1.5px] border-ink px-4 text-sm font-semibold">
                {d.waStore}
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
}

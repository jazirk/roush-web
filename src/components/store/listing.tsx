import Link from "next/link";
import { getProducts, type ProductQuery } from "@/lib/catalog";
import { getDict, type Locale } from "@/lib/i18n";
import { EmptyState, ProductGrid } from "./ui";

type Sort = NonNullable<ProductQuery["sort"]>;
const SORTS: Sort[] = ["featured", "price-asc", "price-desc", "newest"];

type Chip = { label: string; value: string };

/**
 * Filterable product list used by category and brand pages. Filters are plain
 * links (?f=…&sort=…), so they work without JavaScript and every filtered view
 * has its own shareable URL.
 */
export async function Listing({
  lang,
  basePath,
  base,
  chipKey,
  chipLabel,
  chips,
  searchParams,
  askAbout,
}: {
  lang: Locale;
  basePath: string;
  base: ProductQuery;
  chipKey: "brand" | "category";
  chipLabel: string;
  chips: Chip[];
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  /** When nothing is listed, the WhatsApp button asks about this (e.g. the category name). */
  askAbout?: string;
}) {
  const d = getDict(lang);
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const active = one(sp.f) ?? "";
  const sortRaw = one(sp.sort) as Sort | undefined;
  const sort: Sort = sortRaw && SORTS.includes(sortRaw) ? sortRaw : "featured";

  const items = await getProducts({ ...base, ...(active ? { [chipKey]: active } : {}), sort });

  const link = (f: string, s: Sort) => {
    const qs = new URLSearchParams();
    if (f) qs.set("f", f);
    if (s !== "featured") qs.set("sort", s);
    const q = qs.toString();
    return `${basePath}${q ? `?${q}` : ""}`;
  };

  return (
    <div className="mt-5 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {chips.length > 1 && (
          <div role="group" aria-label={chipLabel} className="flex flex-wrap gap-2">
            {[{ label: d.all, value: "" }, ...chips].map((c) => {
              const on = c.value === active;
              return (
                <Link
                  key={c.value || "all"}
                  href={link(c.value, sort)}
                  aria-current={on ? "page" : undefined}
                  className={`inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] font-semibold ${on ? "border-ink bg-ink text-white" : "border-line-2 bg-white"}`}
                >
                  {c.label}
                </Link>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">{d.sort}:</span>
          {SORTS.map((s) => (
            <Link key={s} href={link(active, s)} aria-current={s === sort ? "page" : undefined} className={`rounded-lg px-2.5 py-1.5 ${s === sort ? "bg-sand font-semibold" : ""}`}>
              {d.sortOptions[s]}
            </Link>
          ))}
        </div>
      </div>
      <p className="text-sm text-muted">{d.products(items.length)}</p>
      {items.length ? <ProductGrid items={items} lang={lang} min={230} /> : <EmptyState lang={lang} askAbout={askAbout} />}
    </div>
  );
}

export function GridSkeleton() {
  return (
    <div className="mt-5 grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr))]" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-[360px] animate-pulse rounded-[20px] bg-white" />
      ))}
    </div>
  );
}

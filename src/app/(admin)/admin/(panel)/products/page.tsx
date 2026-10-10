import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { adminLookups, adminProducts } from "@/lib/admin-data";
import { requireStaff } from "@/lib/auth";
import { aed, effectivePrice } from "@/lib/money";
import { DeviceArt } from "@/components/icons";
import { ActionButton } from "@/components/admin/forms";
import { LoadingPanel, Notice, PageHeader, Pill } from "@/components/admin/ui";
import { setProductStatus } from "../../actions";
import { StockCell } from "./stock-cell";

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const [rows, { branches }] = await Promise.all([adminProducts(q), adminLookups()]);
  const isManager = me.role !== "branch";
  const activeBranches = branches.filter((b) => b.active);

  return (
    <>
      <PageHeader
        crumb="Roush admin / Products"
        title="Products"
        actions={
          isManager && (
            <Link href="/admin/products/new" className="inline-flex h-11 items-center rounded-xl bg-ink px-4 text-sm font-bold text-white">
              + Add product
            </Link>
          )
        }
      />
      {typeof sp.saved === "string" && <Notice>“{sp.saved}” saved and updated on the store.</Notice>}
      <div className="rounded-[18px] border border-line bg-white p-5">
        <form className="mb-3 flex flex-wrap gap-2.5">
          <label className="sr-only" htmlFor="q">
            Search products
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Search products" className="h-11 flex-[1_1_260px] rounded-xl border border-line-2 px-3.5 text-sm" />
          <button className="h-11 rounded-xl border border-line-2 px-4 text-sm font-semibold">Search</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="text-start text-xs font-bold tracking-[0.06em] text-muted uppercase">
                <th className="py-2.5 text-start" colSpan={2}>
                  Product
                </th>
                <th className="py-2.5 text-start">Category</th>
                <th className="py-2.5 text-start">Price</th>
                {activeBranches.map((b) => (
                  <th key={b.id} className="py-2.5 text-start">
                    {b.nameEn}
                  </th>
                ))}
                <th className="py-2.5 text-start">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const price = effectivePrice(p);
                return (
                  <tr key={p.id} className="border-t border-tile">
                    <td className="w-14 py-2.5">
                      <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-[10px] bg-tile">
                        {p.image ? <Image src={p.image} alt="" fill sizes="44px" className="object-cover" /> : <DeviceArt kind={p.icon ?? "accessory"} className="h-7 w-7" strokeWidth={2.6} />}
                      </div>
                    </td>
                    <td className="py-2.5 pe-3">
                      <div className="font-bold">{p.nameEn}</div>
                      <div className="text-xs text-muted">{p.brand ?? "—"}</div>
                    </td>
                    <td className="py-2.5">{p.category ?? "—"}</td>
                    <td className="py-2.5 font-semibold">{p.priceOnEnquiry ? "On enquiry" : price != null ? aed(price) : "—"}</td>
                    {activeBranches.map((b) => (
                      <td key={b.id} className="py-2.5">
                        <StockCell productId={p.id} branchId={b.id} qty={p.stock[b.id] ?? 0} editable={isManager || me.branchId === b.id} />
                      </td>
                    ))}
                    <td className="py-2.5">
                      {isManager ? (
                        <ActionButton action={setProductStatus.bind(null, p.id, p.status === "active" ? "draft" : "active")} label={`Set ${p.nameEn} ${p.status === "active" ? "to draft" : "live"}`}>
                          <Pill tone={p.status === "active" ? "ok" : "neutral"}>{p.status === "active" ? "Active" : "Draft"}</Pill>
                        </ActionButton>
                      ) : (
                        <Pill tone={p.status === "active" ? "ok" : "neutral"}>{p.status === "active" ? "Active" : "Draft"}</Pill>
                      )}
                    </td>
                    <td className="py-2.5 text-end">
                      <div className="flex justify-end gap-2">
                        <Link href={`/en/p/${p.slug}`} target="_blank" className="inline-flex h-8 items-center rounded-lg border border-line-2 px-2.5 text-[13px] font-semibold">
                          View
                        </Link>
                        {isManager && (
                          <Link href={`/admin/products/${p.id}`} className="inline-flex h-8 items-center rounded-lg border border-line-2 px-2.5 text-[13px] font-semibold">
                            Edit
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="py-8 text-center text-sm text-muted">No products match “{q}”.</p>}
        </div>
      </div>
    </>
  );
}

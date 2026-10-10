import Link from "next/link";
import { Suspense } from "react";
import { adminCounts, lowStock } from "@/lib/admin-data";
import { requireStaff } from "@/lib/auth";
import { Card, LoadingPanel, Notice, PageHeader, Pill } from "@/components/admin/ui";

export default function DashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const me = await requireStaff();
  const [counts, low, sp] = await Promise.all([adminCounts(), lowStock(), searchParams]);
  const isManager = me.role !== "branch";

  const kpis = [
    { label: "Products live", value: counts.active, sub: `${counts.draft} in draft`, href: "/admin/products" },
    { label: "Price on enquiry", value: counts.enquiry, sub: "Sold through WhatsApp", href: "/admin/products" },
    { label: "Hero slides live", value: counts.banners, sub: "On the homepage", href: "/admin/banners" },
    { label: "Branches", value: counts.branches, sub: `${counts.brands} brands · ${counts.categories} categories`, href: "/admin/branches" },
  ];

  return (
    <>
      <PageHeader
        crumb="Roush admin"
        title={`Hello, ${me.name}`}
        actions={
          isManager && (
            <Link href="/admin/products/new" className="inline-flex h-11 items-center rounded-xl bg-ink px-4 text-sm font-bold text-white">
              + Add product
            </Link>
          )
        }
      />
      {sp.denied && <Notice tone="bad">Your account doesn&apos;t have access to that page. Ask the owner if you need it.</Notice>}
      <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="rounded-[18px] border border-line bg-white px-5 py-4.5 hover:border-ink">
            <div className="text-[13px] font-semibold text-muted">{k.label}</div>
            <div className="mt-1.5 font-display text-3xl font-bold">{k.value}</div>
            <div className="mt-1 text-[13px] text-muted">{k.sub}</div>
          </Link>
        ))}
      </div>

      <div className="mt-4.5 flex flex-wrap items-start gap-4.5">
        <Card title="Low stock" className="flex-[2_1_420px]" aside={<Link href="/admin/products" className="text-sm font-semibold underline">All products</Link>}>
          {low.length === 0 ? (
            <p className="text-sm text-muted">Everything has more than 3 in stock at every branch.</p>
          ) : (
            <ul>
              {low.map((l) => (
                <li key={`${l.productId}-${l.branch}`} className="flex items-center justify-between gap-3 border-t border-tile py-2.5 text-sm first:border-0">
                  <Link href={`/admin/products/${l.productId}`} className="font-semibold">
                    {l.name}
                  </Link>
                  <span className="flex items-center gap-2 text-muted">
                    {l.branch} <Pill tone={l.qty === 0 ? "bad" : "warn"}>{l.qty === 0 ? "Out" : `${l.qty} left`}</Pill>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Quick actions" className="flex-[1_1_280px]">
          <div className="flex flex-col gap-2">
            {(isManager
              ? [
                  ["/admin/products/new", "Add a product"],
                  ["/admin/banners/new", "Add a hero slide"],
                  ["/admin/categories", "Edit menu & brands"],
                  ["/admin/branches", "Add or edit a branch"],
                ]
              : [["/admin/products", "Update stock"]]
            ).map(([h, l]) => (
              <Link key={h} href={h} className="flex h-11 items-center rounded-xl border border-line-2 px-3.5 text-sm font-semibold hover:border-ink">
                {l}
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Coming in the next release" className="mt-4.5">
        <p className="text-sm text-muted-2">
          Online orders, tabby / tamara / card payments, WhatsApp orders with payment links, and the repairs & trade-ins board. Until then, cart orders arrive on the store WhatsApp.
        </p>
      </Card>
    </>
  );
}

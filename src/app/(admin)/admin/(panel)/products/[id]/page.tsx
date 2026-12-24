import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adminProduct } from "@/lib/admin-data";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { filsToInput } from "@/lib/money";
import { ActionButton } from "@/components/admin/forms";
import { LoadingPanel, PageHeader } from "@/components/admin/ui";
import { deleteProduct } from "../../../actions";
import { ProductEditor } from "../product-editor";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/products/[id]">["params"] }) {
  await requireStaff(MANAGERS);
  const { id } = await params;
  const p = await adminProduct(Number(id));
  if (!p) notFound();
  return (
    <>
      <PageHeader
        crumb="Roush admin / Products"
        title={p.nameEn}
        actions={
          <ActionButton
            action={deleteProduct.bind(null, p.id)}
            confirm={`Delete “${p.nameEn}” permanently? This can't be undone.`}
            className="h-11 rounded-xl border border-[#e5b8a3] px-4 text-sm font-semibold text-[#9a3412]"
          >
            Delete product
          </ActionButton>
        }
      />
      <ProductEditor
        initial={{
          id: p.id,
          nameEn: p.nameEn,
          nameAr: p.nameAr,
          slug: p.slug,
          brandId: p.brandId,
          categoryId: p.categoryId,
          descriptionEn: p.descriptionEn,
          descriptionAr: p.descriptionAr,
          price: filsToInput(p.priceFils),
          salePrice: filsToInput(p.salePriceFils),
          priceOnEnquiry: p.priceOnEnquiry,
          colorOptions: p.colorOptions,
          storage: p.storage.join(", "),
          images: p.images,
          badgeEn: p.badgeEn,
          badgeAr: p.badgeAr,
          featured: p.featured,
          status: p.status,
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          stock: p.stock,
        }}
      />
    </>
  );
}

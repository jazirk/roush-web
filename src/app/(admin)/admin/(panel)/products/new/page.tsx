import type { Metadata } from "next";
import { Suspense } from "react";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { LoadingPanel, PageHeader } from "@/components/admin/ui";
import { emptyProduct, ProductEditor } from "../product-editor";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader crumb="Roush admin / Products" title="Add product" />
      <Suspense fallback={<LoadingPanel />}>
        <Guarded />
      </Suspense>
    </>
  );
}

async function Guarded() {
  await requireStaff(MANAGERS);
  return <ProductEditor initial={emptyProduct} />;
}

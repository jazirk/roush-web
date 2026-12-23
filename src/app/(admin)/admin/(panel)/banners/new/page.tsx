import type { Metadata } from "next";
import { Suspense } from "react";
import { adminLinkTargets } from "@/lib/admin-data";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { LoadingPanel, PageHeader } from "@/components/admin/ui";
import { BannerForm } from "../banner-form";

export const metadata: Metadata = { title: "Add banner" };

export default function NewBannerPage() {
  return (
    <>
      <PageHeader crumb="Roush admin / Homepage & banners" title="Add banner" />
      <Suspense fallback={<LoadingPanel />}>
        <Guarded />
      </Suspense>
    </>
  );
}

async function Guarded() {
  await requireStaff(MANAGERS);
  return <BannerForm targets={await adminLinkTargets()} />;
}

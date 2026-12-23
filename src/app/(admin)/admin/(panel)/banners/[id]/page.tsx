import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adminBanner, adminLinkTargets } from "@/lib/admin-data";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { LoadingPanel, PageHeader } from "@/components/admin/ui";
import { BannerForm } from "../banner-form";

export const metadata: Metadata = { title: "Edit banner" };

export default function EditBannerPage({ params }: PageProps<"/admin/banners/[id]">) {
  return (
    <>
      <PageHeader crumb="Roush admin / Homepage & banners" title="Edit banner" />
      <Suspense fallback={<LoadingPanel />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/banners/[id]">["params"] }) {
  await requireStaff(MANAGERS);
  const [banner, targets] = await Promise.all([adminBanner(Number((await params).id)), adminLinkTargets()]);
  if (!banner) notFound();
  return <BannerForm banner={banner} targets={targets} />;
}

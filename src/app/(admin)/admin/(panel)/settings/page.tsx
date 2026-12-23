import type { Metadata } from "next";
import { Suspense } from "react";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { readSettings } from "@/lib/settings";
import { LoadingPanel, PageHeader } from "@/components/admin/ui";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Store settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader crumb="Roush admin / Store settings" title="Store settings" />
      <Suspense fallback={<LoadingPanel />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const me = await requireStaff(MANAGERS);
  // Read straight from the database (not the store cache) so staff always see the saved values.
  const db = await getDb();
  const [[row], announcements] = await Promise.all([
    db.select({ data: schema.storeSettings.data }).from(schema.storeSettings).limit(1),
    // Announcement banners also appear in the top bar, so they're checked against these settings too.
    db
      .select({ id: schema.banners.id, titleEn: schema.banners.titleEn, titleAr: schema.banners.titleAr })
      .from(schema.banners)
      .where(and(eq(schema.banners.slot, "announcement"), eq(schema.banners.active, true))),
  ]);
  return <SettingsForm initial={readSettings(row?.data)} canEditContact={me.role === "owner"} announcements={announcements} />;
}

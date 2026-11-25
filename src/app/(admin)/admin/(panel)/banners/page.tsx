import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { adminBanners } from "@/lib/admin-data";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { ActionButton } from "@/components/admin/forms";
import { Card, LoadingPanel, Notice, PageHeader, Pill } from "@/components/admin/ui";
import { deleteBanner, moveBanner, toggleBanner } from "../../actions";

export const metadata: Metadata = { title: "Homepage & banners" };

const SLOTS = [
  { slot: "hero", title: "Hero slider", hint: "Rotates every 5 seconds. Add a 16:9 desktop image and a 4:5 phone image for each slide." },
  { slot: "side", title: "Side cards", hint: "The two cards beside the slider." },
  { slot: "announcement", title: "Announcement bar", hint: "The first live message replaces the first line of the top bar." },
] as const;

const btn = "h-9 min-w-9 rounded-[10px] border border-line-2 bg-white px-2.5 text-sm";

export default function BannersPage({ searchParams }: PageProps<"/admin/banners">) {
  return (
    <>
      <PageHeader
        crumb="Roush admin / Homepage & banners"
        title="Homepage & banners"
        actions={
          <Link href="/admin/banners/new" className="inline-flex h-11 items-center rounded-xl bg-ink px-4 text-sm font-bold text-white">
            + Add banner
          </Link>
        }
      />
      <Suspense fallback={<LoadingPanel />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/banners">["searchParams"] }) {
  await requireStaff(MANAGERS);
  const [all, sp] = await Promise.all([adminBanners(), searchParams]);
  const now = new Date();

  return (
    <div className="flex flex-col gap-5">
      {sp.saved && <Notice>Banner saved and updated on the homepage.</Notice>}
      {SLOTS.map(({ slot, title, hint }) => {
        const rows = all.filter((b) => b.slot === slot);
        return (
          <Card key={slot} title={`${title} · ${rows.filter((b) => b.active).length} live`} aside={<span className="text-xs text-muted">{hint}</span>}>
            {rows.length === 0 && <p className="text-sm text-muted">Nothing here yet.</p>}
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
              {rows.map((b) => {
                const scheduled = (b.startsAt && b.startsAt > now) || (b.endsAt && b.endsAt < now);
                const bg = b.theme === "accent" ? "bg-ink text-accent ring-1 ring-inset ring-accent/45" : b.theme === "light" ? "bg-sand text-ink" : "bg-ink text-white";
                return (
                  <div key={b.id} className="flex flex-col gap-3 rounded-2xl border border-line p-3.5">
                    <div className={`relative min-h-[120px] overflow-hidden rounded-xl p-4 ${bg}`}>
                      {b.imageDesktop && <Image src={b.imageDesktop} alt="" fill sizes="340px" className="object-cover object-right" />}
                      <div className="relative max-w-[60%]">
                        <div className="text-[11px] font-bold tracking-[0.1em] opacity-80">{b.eyebrowEn}</div>
                        <div className="font-display text-lg leading-tight font-bold">{b.titleEn}</div>
                        <div className="mt-1 line-clamp-2 text-xs opacity-90">{b.subtitleEn}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <ActionButton action={toggleBanner.bind(null, b.id, !b.active)} label={b.active ? "Switch off" : "Switch on"}>
                        <Pill tone={b.active ? (scheduled ? "warn" : "ok") : "neutral"}>{b.active ? (scheduled ? "Scheduled" : "Live") : "Off"}</Pill>
                      </ActionButton>
                      <span className="flex-1 truncate text-xs text-muted">→ {b.link || "no link"}</span>
                      <ActionButton action={moveBanner.bind(null, b.id, -1)} label="Move earlier" className={btn}>
                        ↑
                      </ActionButton>
                      <ActionButton action={moveBanner.bind(null, b.id, 1)} label="Move later" className={btn}>
                        ↓
                      </ActionButton>
                      <Link href={`/admin/banners/${b.id}`} className={`${btn} inline-flex items-center font-semibold`}>
                        Edit
                      </Link>
                      <ActionButton action={deleteBanner.bind(null, b.id)} confirm={`Delete the “${b.titleEn}” banner?`} label="Delete" className={`${btn} text-[#9a3412]`}>
                        ✕
                      </ActionButton>
                    </div>
                    {slot === "hero" && (
                      <div className="flex gap-2 text-xs">
                        <Pill tone={b.imageDesktop ? "ok" : "neutral"}>{b.imageDesktop ? "Desktop image ✓" : "Desktop image · 16:9"}</Pill>
                        <Pill tone={b.imageMobile ? "ok" : "neutral"}>{b.imageMobile ? "Mobile image ✓" : "Mobile image · 4:5"}</Pill>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import type { Branch } from "@/db/schema";
import { adminLookups } from "@/lib/admin-data";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { ActionButton, ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Grid, inputCls, LoadingPanel, PageHeader, Pill } from "@/components/admin/ui";
import { moveBranch, saveBranch, toggleBranch } from "../../actions";

export const metadata: Metadata = { title: "Branches" };

const EMIRATES = ["Ras Al Khaimah", "Umm Al Quwain", "Ajman", "Sharjah", "Dubai", "Abu Dhabi", "Fujairah"];
const btn = "h-9 min-w-9 rounded-[10px] border border-line-2 bg-white px-2.5 text-sm";

function BranchFields({ b }: { b?: Branch }) {
  return (
    <div className="flex flex-col gap-3">
      {b && <input type="hidden" name="id" value={b.id} />}
      <Grid>
        <Field label="Branch name (EN)">
          <input name="nameEn" required defaultValue={b?.nameEn} placeholder="e.g. Al Nakheel" className={inputCls} />
        </Field>
        <Field label="Branch name (AR)">
          <input name="nameAr" dir="rtl" defaultValue={b?.nameAr} className={inputCls} />
        </Field>
      </Grid>
      <Grid>
        <Field label="Emirate (EN)">
          <select name="emirateEn" defaultValue={b?.emirateEn ?? "Ras Al Khaimah"} className={inputCls}>
            {EMIRATES.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </Field>
        <Field label="Emirate (AR)">
          <input name="emirateAr" dir="rtl" defaultValue={b?.emirateAr} placeholder="رأس الخيمة" className={inputCls} />
        </Field>
      </Grid>
      <Field label="Full address (EN)">
        <input name="addressEn" defaultValue={b?.addressEn} placeholder="Street, area, emirate" className={inputCls} />
      </Field>
      <Field label="Full address (AR)">
        <input name="addressAr" dir="rtl" defaultValue={b?.addressAr} className={inputCls} />
      </Field>
      <Grid>
        <Field label="Opening hours (EN)">
          <input name="hoursEn" defaultValue={b?.hoursEn} placeholder="Sat–Thu 10am–11pm, Fri 4pm–11pm" className={inputCls} />
        </Field>
        <Field label="Opening hours (AR)">
          <input name="hoursAr" dir="rtl" defaultValue={b?.hoursAr} className={inputCls} />
        </Field>
      </Grid>
      <Grid>
        <Field label="Phone">
          <input name="phone" dir="ltr" defaultValue={b?.phone} placeholder="+971 50 868 3643" className={inputCls} />
        </Field>
        <Field label="WhatsApp number" hint="With country code. Click & collect orders go here.">
          <input name="whatsapp" dir="ltr" defaultValue={b?.whatsapp} placeholder="971508683643" className={inputCls} />
        </Field>
      </Grid>
      <Field label="Google Maps link (optional)" hint="Paste the share link from Google Maps for an exact pin.">
        <input name="mapsUrl" dir="ltr" defaultValue={b?.mapsUrl} className={inputCls} />
      </Field>
      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="clickCollect" defaultChecked={b?.clickCollect ?? true} /> Offer click & collect here
      </label>
    </div>
  );
}

export default function BranchesPage() {
  return (
    <>
      <PageHeader crumb="Roush admin / Branches" title="Branches" />
      <Suspense fallback={<LoadingPanel />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireStaff(MANAGERS);
  const { branches } = await adminLookups();
  return (
    <div className="flex flex-wrap items-start gap-4.5">
      <div className="flex flex-[2_1_520px] flex-col gap-4">
        {branches.map((b) => (
          <Card
            key={b.id}
            title={`${b.nameEn}, ${b.emirateEn}`}
            aside={
              <div className="flex flex-wrap items-center gap-2">
                <ActionButton action={toggleBranch.bind(null, b.id, "active", !b.active)} label={b.active ? "Hide branch" : "Show branch"}>
                  <Pill tone={b.active ? "ok" : "neutral"}>{b.active ? "Open" : "Hidden"}</Pill>
                </ActionButton>
                <ActionButton action={toggleBranch.bind(null, b.id, "clickCollect", !b.clickCollect)} label="Toggle click and collect">
                  <Pill tone={b.clickCollect ? "ok" : "neutral"}>Click & collect: {b.clickCollect ? "on" : "off"}</Pill>
                </ActionButton>
                <ActionButton action={moveBranch.bind(null, b.id, -1)} label="Move up" className={btn}>
                  ↑
                </ActionButton>
                <ActionButton action={moveBranch.bind(null, b.id, 1)} label="Move down" className={btn}>
                  ↓
                </ActionButton>
              </div>
            }
          >
            <p className="text-sm text-muted-2">{b.addressEn}</p>
            <p className="mt-1 text-sm text-muted">{b.hoursEn ? `Hours: ${b.hoursEn}` : "Opening hours not set yet — they show as “coming soon” on the store."}</p>
            <details className="mt-3">
              <summary className="cursor-pointer text-[13px] font-semibold text-muted">Edit details</summary>
              <ActionForm action={saveBranch} className="mt-3 flex flex-col gap-3">
                <BranchFields b={b} />
                <SubmitButton className="self-start">Save branch</SubmitButton>
              </ActionForm>
            </details>
          </Card>
        ))}
      </div>
      <Card title="Add a branch" className="flex-[1_1_320px]">
        <ActionForm action={saveBranch} resetOnSuccess className="flex flex-col gap-3">
          <BranchFields />
          <SubmitButton>Add branch</SubmitButton>
          <p className="text-xs text-muted">New branches appear on the store, in click & collect and in stock tracking straight away.</p>
        </ActionForm>
      </Card>
    </div>
  );
}

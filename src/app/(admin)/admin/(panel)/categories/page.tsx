import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { adminCategoryAndBrandCounts, adminLookups } from "@/lib/admin-data";
import { MANAGERS, requireStaff } from "@/lib/auth";
import { DeviceArt } from "@/components/icons";
import { ActionButton, ActionForm, IconPicker, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Grid, inputCls, LoadingPanel, PageHeader, Pill } from "@/components/admin/ui";
import { deleteBrand, deleteCategory, moveBrand, moveCategory, saveBrand, saveCategory, toggleBrand, toggleCategory } from "../../actions";

export const metadata: Metadata = { title: "Categories & brands" };

const btn = "h-9 min-w-9 rounded-[10px] border border-line-2 bg-white px-2.5 text-sm";

export default function CategoriesPage() {
  return (
    <>
      <PageHeader crumb="Roush admin / Categories & brands" title="Categories & brands" />
      <Suspense fallback={<LoadingPanel />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireStaff(MANAGERS);
  const [{ categories, brands }, counts] = await Promise.all([adminLookups(), adminCategoryAndBrandCounts()]);
  const n = (x: number) => `${x} ${x === 1 ? "product" : "products"}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start gap-4.5">
        <Card title="Categories" className="flex-[2_1_480px]" aside={<span className="text-xs text-muted">The order here is the store menu order.</span>}>
          <ul>
            {categories.map((c, i) => (
              <li key={c.id} className="border-t border-tile py-2.5 first:border-0">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="w-6 font-bold text-muted">{i + 1}</span>
                  <DeviceArt kind={c.icon} className="h-7 w-7" strokeWidth={2.4} />
                  <span className="flex-[1_1_140px] font-bold">
                    {c.nameEn} <span className="font-normal text-muted">· {c.nameAr || "—"}</span>
                  </span>
                  <span className="min-w-20 text-muted">{n(counts.byCat[c.id] ?? 0)}</span>
                  <ActionButton action={toggleCategory.bind(null, c.id, !c.inMenu)} label={`${c.inMenu ? "Hide" : "Show"} ${c.nameEn}`}>
                    <Pill tone={c.inMenu ? "ok" : "neutral"}>{c.inMenu ? "In menu" : "Hidden"}</Pill>
                  </ActionButton>
                  <ActionButton action={moveCategory.bind(null, c.id, -1)} label={`Move ${c.nameEn} up`} className={btn}>
                    ↑
                  </ActionButton>
                  <ActionButton action={moveCategory.bind(null, c.id, 1)} label={`Move ${c.nameEn} down`} className={btn}>
                    ↓
                  </ActionButton>
                </div>
                <details className="mt-2 ms-9">
                  <summary className="cursor-pointer text-[13px] font-semibold text-muted">Edit</summary>
                  <ActionForm action={saveCategory} className="mt-3 flex flex-col gap-3">
                    <input type="hidden" name="id" value={c.id} />
                    <Grid>
                      <Field label="Name (English)">
                        <input name="nameEn" defaultValue={c.nameEn} className={inputCls} />
                      </Field>
                      <Field label="Name (Arabic)">
                        <input name="nameAr" dir="rtl" defaultValue={c.nameAr} className={inputCls} />
                      </Field>
                    </Grid>
                    <IconPicker name="icon" defaultValue={c.icon} />
                    <fieldset className="flex flex-col gap-3 rounded-xl border border-line p-3.5">
                      <legend className="px-1 text-[13px] font-bold">Page text & Google</legend>
                      <p className="text-[13px] text-muted">
                        Use the words customers type into Google, e.g. “used iPhone” or “آيفون مستعمل”. Leave empty to use the defaults.
                      </p>
                      <Grid>
                        <Field label="Intro under the heading (English)" hint="One or two sentences.">
                          <textarea name="introEn" rows={3} defaultValue={c.introEn} className={`${inputCls} h-auto py-2.5`} />
                        </Field>
                        <Field label="Intro under the heading (Arabic)">
                          <textarea name="introAr" dir="rtl" rows={3} defaultValue={c.introAr} className={`${inputCls} h-auto py-2.5`} />
                        </Field>
                      </Grid>
                      <Grid>
                        <Field label="Google title (English)" hint="About 60 characters. “| Roush” is added.">
                          <input name="seoTitleEn" maxLength={120} defaultValue={c.seoTitleEn} placeholder={`${c.nameEn} in Ras Al Khaimah & Umm Al Quwain`} className={inputCls} />
                        </Field>
                        <Field label="Google title (Arabic)">
                          <input name="seoTitleAr" dir="rtl" maxLength={120} defaultValue={c.seoTitleAr} className={inputCls} />
                        </Field>
                      </Grid>
                      <Grid>
                        <Field label="Google description (English)" hint="About 155 characters.">
                          <textarea name="seoDescriptionEn" rows={2} maxLength={320} defaultValue={c.seoDescriptionEn} className={`${inputCls} h-auto py-2.5`} />
                        </Field>
                        <Field label="Google description (Arabic)">
                          <textarea name="seoDescriptionAr" dir="rtl" rows={2} maxLength={320} defaultValue={c.seoDescriptionAr} className={`${inputCls} h-auto py-2.5`} />
                        </Field>
                      </Grid>
                    </fieldset>
                    <div className="flex flex-wrap gap-2">
                      <SubmitButton>Save</SubmitButton>
                      <ActionButton
                        action={deleteCategory.bind(null, c.id)}
                        confirm={`Delete the “${c.nameEn}” category? Its products stay, without a category.`}
                        className="h-11 rounded-xl border border-[#e5b8a3] px-4 text-sm font-semibold text-[#9a3412]"
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="New category" className="flex-[1_1_280px]">
          <ActionForm action={saveCategory} resetOnSuccess className="flex flex-col gap-3">
            <Field label="Name (English)">
              <input name="nameEn" placeholder="e.g. Power banks" className={inputCls} />
            </Field>
            <Field label="Name (Arabic)">
              <input name="nameAr" dir="rtl" placeholder="باور بانك" className={inputCls} />
            </Field>
            <IconPicker name="icon" defaultValue="accessory" />
            <SubmitButton>Add category</SubmitButton>
          </ActionForm>
        </Card>
      </div>

      <div className="flex flex-wrap items-start gap-4.5">
        <Card title="Brands" className="flex-[2_1_480px]" aside={<span className="text-xs text-muted">Shown in “Shop by brand”, in this order.</span>}>
          <ul>
            {brands.map((b, i) => (
              <li key={b.id} className="border-t border-tile py-2.5 first:border-0">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="w-6 font-bold text-muted">{i + 1}</span>
                  <span className="relative flex h-9 w-16 items-center justify-center rounded-lg border border-line bg-white">
                    {b.logoUrl ? <Image src={b.logoUrl} alt="" fill sizes="64px" className="object-contain p-1.5" /> : <span className="text-[10px] text-muted">No logo</span>}
                  </span>
                  <span className="flex-[1_1_120px] font-display text-base font-bold">{b.name}</span>
                  <span className="min-w-20 text-muted">{n(counts.byBrand[b.id] ?? 0)}</span>
                  <ActionButton action={toggleBrand.bind(null, b.id, !b.show)} label={`${b.show ? "Hide" : "Show"} ${b.name}`}>
                    <Pill tone={b.show ? "ok" : "neutral"}>{b.show ? "Shown" : "Hidden"}</Pill>
                  </ActionButton>
                  <ActionButton action={moveBrand.bind(null, b.id, -1)} label={`Move ${b.name} up`} className={btn}>
                    ↑
                  </ActionButton>
                  <ActionButton action={moveBrand.bind(null, b.id, 1)} label={`Move ${b.name} down`} className={btn}>
                    ↓
                  </ActionButton>
                </div>
                <details className="mt-2 ms-9">
                  <summary className="cursor-pointer text-[13px] font-semibold text-muted">Edit</summary>
                  <ActionForm action={saveBrand} className="mt-3 flex flex-col gap-3">
                    <input type="hidden" name="id" value={b.id} />
                    <Field label="Brand name">
                      <input name="name" defaultValue={b.name} className={inputCls} />
                    </Field>
                    <Field label="Logo" hint="Use the official logo file from the brand's media kit or your distributor (SVG or PNG).">
                      <input type="file" name="logo" accept="image/svg+xml,image/png,image/webp" className="text-sm" />
                    </Field>
                    {b.logoUrl && (
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="removeLogo" /> Remove current logo
                      </label>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <SubmitButton>Save</SubmitButton>
                      <ActionButton
                        action={deleteBrand.bind(null, b.id)}
                        confirm={`Delete the “${b.name}” brand? Its products stay, without a brand.`}
                        className="h-11 rounded-xl border border-[#e5b8a3] px-4 text-sm font-semibold text-[#9a3412]"
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="New brand" className="flex-[1_1_280px]">
          <ActionForm action={saveBrand} resetOnSuccess className="flex flex-col gap-3">
            <Field label="Brand name">
              <input name="name" placeholder="e.g. Xiaomi" className={inputCls} />
            </Field>
            <Field label="Logo (optional)" hint="SVG or PNG from the brand's media kit.">
              <input type="file" name="logo" accept="image/svg+xml,image/png,image/webp" className="text-sm" />
            </Field>
            <SubmitButton>Add brand</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}

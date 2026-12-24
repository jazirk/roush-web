"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, Suspense, useActionState, useContext, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/(admin)/admin/actions";
import { DeviceArt, DEVICE_KINDS } from "@/components/icons";
import { quarter } from "@/lib/money";
import { slugify } from "@/lib/site";
import { matchColorByFileName, type ColorOption } from "@/lib/product-colors";
import { Field, Grid, inputCls, Notice } from "./ui";

const PendingContext = createContext<boolean | null>(null);

export function SubmitButton({ children, className = "", tone = "dark" }: { children: ReactNode; className?: string; tone?: "dark" | "accent" }) {
  const status = useFormStatus();
  const ctx = useContext(PendingContext);
  const pending = ctx ?? status.pending;
  const colors = tone === "accent" ? "bg-accent text-ink" : "bg-ink text-white";
  return (
    <button type="submit" disabled={pending} className={`h-11 rounded-xl px-5 text-[15px] font-bold disabled:opacity-60 ${colors} ${className}`}>
      {pending ? "Saving…" : children}
    </button>
  );
}

type FormAction = (state: ActionState, fd: FormData) => Promise<ActionState>;

/**
 * Runs a Server Action from a form submit without React's automatic form reset,
 * so staff keep what they typed when there's a validation error.
 */
export function useManualAction(action: FormAction) {
  const [state, dispatch, pending] = useActionState(action, undefined);
  const [, start] = useTransition();
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(() => dispatch(fd));
  };
  return { state, onSubmit, pending };
}

/** A form wired to a Server Action that shows its success or error message. */
export function ActionForm({ action, children, className = "", resetOnSuccess = false }: { action: FormAction; children: ReactNode; className?: string; resetOnSuccess?: boolean }) {
  const { state, onSubmit, pending } = useManualAction(action);
  const [key, setKey] = useState(0);
  const [lastOk, setLastOk] = useState<string | undefined>();
  if (resetOnSuccess && state?.ok && state.ok !== lastOk) {
    setLastOk(state.ok);
    setKey((k) => k + 1);
  }
  return (
    <PendingContext value={pending}>
      <form key={key} onSubmit={onSubmit} className={className}>
        {state?.error && <Notice tone="bad">{state.error}</Notice>}
        {state?.ok && <Notice>{state.ok}</Notice>}
        {children}
      </form>
    </PendingContext>
  );
}

/** Small button that runs a Server Action (toggle, reorder, delete). */
export function ActionButton({
  action,
  children,
  confirm,
  className = "",
  label,
}: {
  action: () => Promise<unknown>;
  children: ReactNode;
  confirm?: string;
  className?: string;
  label?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={label}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          await action();
        });
      }}
      className={`disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" },
  { href: "/admin/products", label: "Products", icon: "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10" },
  { href: "/admin/categories", label: "Categories & brands", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/admin/banners", label: "Homepage & banners", icon: "M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6" },
  { href: "/admin/branches", label: "Branches", icon: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" },
  { href: "/admin/settings", label: "Store settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" },
  { href: "/admin/staff", label: "Staff & account", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" },
];

function NavLinks({ path }: { path: string }) {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {NAV.map((n) => {
        const on = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-semibold ${on ? "bg-[#2a2b2f] text-white" : "text-[#cfcfc9] hover:text-white"}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={n.icon} />
            </svg>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

function CurrentNav() {
  return <NavLinks path={usePathname()} />;
}

export function AdminNav() {
  return (
    <Suspense fallback={<NavLinks path="" />}>
      <CurrentNav />
    </Suspense>
  );
}

type Option = { id: number; label: string };

export type ProductFormValues = {
  id?: number;
  nameEn: string;
  nameAr: string;
  slug: string;
  brandId: number | null;
  categoryId: number | null;
  descriptionEn: string;
  descriptionAr: string;
  price: string;
  salePrice: string;
  priceOnEnquiry: boolean;
  colorOptions: ColorOption[];
  storage: string;
  images: string[];
  badgeEn: string;
  badgeAr: string;
  featured: boolean;
  status: "active" | "draft";
  seoTitle: string;
  seoDescription: string;
  stock: Record<number, number>;
};

export function ProductForm({
  action,
  initial,
  brands,
  categories,
  branches,
  siteUrl,
}: {
  action: FormAction;
  initial: ProductFormValues;
  brands: Option[];
  categories: (Option & { slug: string })[];
  branches: Option[];
  siteUrl: string;
}) {
  const { state, onSubmit, pending } = useManualAction(action);
  const [v, setV] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [kept, setKept] = useState(initial.images);
  // Colours (without photos) and which colour each photo belongs to ("" = all colours).
  const [colorRows, setColorRows] = useState<ColorRow[]>(() => initial.colorOptions.map(({ images: _images, ...c }) => c));
  const [keptTags, setKeptTags] = useState<Record<string, string>>(() =>
    Object.fromEntries(initial.colorOptions.flatMap((c) => c.images.map((src) => [src, c.id]))),
  );
  // New photos picked in the file input; a null tag means "guess from the file name".
  const [newFiles, setNewFiles] = useState<{ file: File; name: string; preview: string }[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  // The file input can only hold one selection, so keep the chosen files here and write them back into it.
  // Each pick or drop adds to the list; the ✕ on a new photo removes just that one.
  const syncFiles = (next: { file: File; name: string; preview: string }[]) => {
    const dt = new DataTransfer();
    next.forEach((f) => dt.items.add(f.file));
    if (fileInput.current) fileInput.current.files = dt.files;
    setNewFiles(next);
  };
  const addFiles = (files: File[]) => {
    const images = files.filter((f) => /^image\/(jpeg|png|webp|avif)$/.test(f.type));
    syncFiles([...newFiles, ...images.map((f) => ({ file: f, name: f.name, preview: URL.createObjectURL(f) }))]);
    setNewTags((t) => [...t, ...images.map(() => null)]);
  };
  const removeNew = (i: number) => {
    URL.revokeObjectURL(newFiles[i].preview);
    syncFiles(newFiles.filter((_, j) => j !== i));
    setNewTags((t) => t.filter((_, j) => j !== i));
  };
  const [newTags, setNewTags] = useState<(string | null)[]>([]);
  const newTagAt = (i: number) => newTags[i] ?? matchColorByFileName(newFiles[i]?.name ?? "", colorRows);
  const setColor = (i: number, patch: Partial<ColorRow>) => setColorRows((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const removeColor = (id: string) => {
    setColorRows((rows) => rows.filter((r) => r.id !== id));
    setKeptTags((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v !== id)));
    setNewTags((t) => t.map((v) => (v === id ? "" : v)));
  };
  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => setV((p) => ({ ...p, [k]: val }));

  const slug = slugTouched ? v.slug : slugify(v.nameEn);
  const priceNum = Number(String(v.salePrice || v.price).replace(/[^0-9.]/g, "")) || 0;
  const cat = categories.find((c) => c.id === v.categoryId);
  const seoTitle = v.seoTitle || `${v.nameEn || "Product name"} — Price in UAE | Roush`;
  const seoDesc =
    v.seoDescription ||
    v.descriptionEn.slice(0, 155) ||
    `Buy ${v.nameEn || "this product"} at Roush. Pay in 4 with tabby, free UAE delivery over AED 100, click & collect in RAK and UAQ.`;
  const variants = useMemo(() => {
    const c = colorRows.map((r) => r.nameEn.trim()).filter(Boolean);
    const s = v.storage.split(",").map((x) => x.trim()).filter(Boolean);
    return c.length && s.length ? c.flatMap((cc) => s.map((ss) => `${ss} · ${cc}`)) : [...s, ...c];
  }, [colorRows, v.storage]);
  const photoCount = kept.length + newFiles.length;

  return (
    <PendingContext value={pending}>
    <form onSubmit={onSubmit} className="flex flex-wrap items-start gap-4.5">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <input type="hidden" name="slug" value={slug} />
      {kept.map((src) => (
        <input key={src} type="hidden" name="keepImage" value={src} />
      ))}
      <input type="hidden" name="colorsJson" value={JSON.stringify(colorRows)} />
      {kept.map((src) => (
        <input key={`t${src}`} type="hidden" name={`tag:k:${src}`} value={keptTags[src] ?? ""} />
      ))}
      {newFiles.map((_, i) => (
        <input key={`n${i}`} type="hidden" name={`tag:n:${i}`} value={newTagAt(i)} />
      ))}

      <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
        {state?.error && <Notice tone="bad">{state.error}</Notice>}
        <section className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-5">
          <h2 className="text-base font-bold">Basic info</h2>
          <Grid>
            <Field label="Product name (English)">
              <input name="nameEn" required value={v.nameEn} onChange={(e) => set("nameEn", e.target.value)} placeholder="e.g. Samsung Galaxy S26 Ultra" className={inputCls} />
            </Field>
            <Field label="Product name (Arabic)" hint="Leave empty to show the English name.">
              <input name="nameAr" dir="rtl" value={v.nameAr} onChange={(e) => set("nameAr", e.target.value)} className={inputCls} />
            </Field>
          </Grid>
          <Grid>
            <Field label="Brand">
              <select name="brandId" value={v.brandId ?? ""} onChange={(e) => set("brandId", Number(e.target.value) || null)} className={inputCls}>
                <option value="">—</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Category">
              <select name="categoryId" value={v.categoryId ?? ""} onChange={(e) => set("categoryId", Number(e.target.value) || null)} className={inputCls}>
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
          </Grid>
          <Field label="Description (English)">
            <textarea name="descriptionEn" rows={4} value={v.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} placeholder="What makes it great, what's in the box, warranty…" className={`${inputCls} h-auto py-3`} />
          </Field>
          <Field label="Description (Arabic)">
            <textarea name="descriptionAr" dir="rtl" rows={3} value={v.descriptionAr} onChange={(e) => set("descriptionAr", e.target.value)} className={`${inputCls} h-auto py-3`} />
          </Field>
        </section>

        <section className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-bold">Photos</h2>
            <span className="text-xs text-muted">{photoCount} of 16 · the first photo is the main one</span>
          </div>
          {colorRows.length > 0 && (
            <p className="text-[13px] text-muted-2">
              Choose a colour under each photo. Photos marked “All colours” show for every colour (box contents, size…). Tip: name files after the colour (e.g.{" "}
              <code className="rounded bg-sand px-1">deep-blue.jpg</code>) and they are matched automatically.
            </p>
          )}
          {photoCount > 0 && (
            <div className="flex flex-wrap gap-3">
              {kept.map((src, i) => (
                <PhotoTile
                  key={src}
                  src={src}
                  main={i === 0}
                  colors={colorRows}
                  tag={keptTags[src] ?? ""}
                  onTag={(id) => setKeptTags((t) => ({ ...t, [src]: id }))}
                  onRemove={() => setKept(kept.filter((k) => k !== src))}
                />
              ))}
              {newFiles.map((f, i) => (
                <PhotoTile
                  key={f.preview}
                  src={f.preview}
                  local
                  main={kept.length === 0 && i === 0}
                  colors={colorRows}
                  tag={newTagAt(i)}
                  onTag={(id) => setNewTags((t) => Object.assign([...t], { [i]: id }))}
                  onRemove={() => removeNew(i)}
                />
              ))}
            </div>
          )}
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles([...e.dataTransfer.files]);
            }}
            className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-[#cfcfc8] p-6 text-center text-sm text-muted-2 hover:border-ink"
          >
            <span className="font-bold text-ink">{photoCount ? "+ Add more photos" : "+ Add photos"}</span>
            <span>Click to choose, or drag photos here. JPG, PNG or WebP, up to 8 MB each.</span>
            {newFiles.length > 0 && <span className="mt-1 font-semibold text-accent-ink">{newFiles.length} new — click “Save changes” to upload</span>}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              className="sr-only"
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])];
                e.target.value = "";
                addFiles(picked);
              }}
            />
          </label>
          {/* Holds every new photo for the upload (the picker above is cleared after each pick). */}
          <input ref={fileInput} type="file" name="images" multiple hidden />
          {photoCount > 16 && <Notice tone="bad">Only the first 16 photos are kept. Remove some, or choose fewer new ones.</Notice>}
        </section>

        <section className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-5">
          <h2 className="text-base font-bold">Pricing</h2>
          <Grid min={180}>
            <Field label="Price (AED)">
              <input name="price" inputMode="decimal" value={v.price} onChange={(e) => set("price", e.target.value)} placeholder="0" className={inputCls} />
            </Field>
            <Field label="Sale price (optional)">
              <input name="salePrice" inputMode="decimal" value={v.salePrice} onChange={(e) => set("salePrice", e.target.value)} placeholder="—" className={inputCls} />
            </Field>
          </Grid>
          <label className="flex items-start gap-2.5 rounded-xl border border-line-2 px-3.5 py-3 text-sm">
            <input type="checkbox" name="priceOnEnquiry" checked={v.priceOnEnquiry} onChange={(e) => set("priceOnEnquiry", e.target.checked)} className="mt-1" />
            <span>
              <span className="block font-bold">Price on enquiry</span>
              <span className="mt-0.5 block text-muted">Hide the price on the store and show “Enquire on WhatsApp” instead. The price you enter stays internal.</span>
            </span>
          </label>
          <div className="rounded-xl bg-ground px-3.5 py-2.5 text-sm text-muted-2">
            {v.priceOnEnquiry
              ? "Shoppers will see: Price on enquiry · Enquire on WhatsApp"
              : priceNum
                ? `Shoppers will see: AED ${priceNum.toLocaleString("en-US")} or 4 × AED ${quarter(Math.round(priceNum * 100))} with tabby`
                : "Enter a price to preview the tabby instalment line."}
          </div>
        </section>

        <section className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-5">
          <h2 className="text-base font-bold">Colours &amp; storage</h2>
          <div className="flex flex-col gap-2.5">
            <div className="text-[13px] font-semibold">Colours</div>
            {colorRows.length === 0 && <p className="text-[13px] text-muted">No colours. Add them if customers choose a colour (photos for each colour are set under Photos).</p>}
            {colorRows.map((c, i) => (
              <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2.5">
                <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-full border border-line-2" title="Swatch colour">
                  <span className="absolute inset-0" style={{ background: c.hex || "repeating-linear-gradient(45deg,#eee 0 4px,#fff 4px 8px)" }} />
                  <input type="color" value={c.hex || "#cccccc"} onChange={(e) => setColor(i, { hex: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`Swatch colour for ${c.nameEn || "colour"}`} />
                </label>
                <input value={c.nameEn} onChange={(e) => setColor(i, { nameEn: e.target.value })} placeholder="Name (EN), e.g. Deep Blue" aria-label="Colour name (English)" className={`${inputCls} h-10 min-w-[150px] flex-1`} />
                <input value={c.nameAr} onChange={(e) => setColor(i, { nameAr: e.target.value })} dir="rtl" placeholder="الاسم (عربي)" aria-label="Colour name (Arabic)" className={`${inputCls} h-10 min-w-[120px] flex-1`} />
                <label className="flex items-center gap-1.5 text-[13px] whitespace-nowrap">
                  <input type="checkbox" checked={c.available} onChange={(e) => setColor(i, { available: e.target.checked })} /> In stock
                </label>
                <button type="button" onClick={() => removeColor(c.id)} aria-label={`Remove ${c.nameEn || "colour"}`} className="h-10 w-10 rounded-lg text-muted hover:bg-sand">
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setColorRows((rows) => [...rows, { id: `c-${Date.now().toString(36)}`, nameEn: "", nameAr: "", hex: "", available: true }])}
              className="self-start rounded-xl border border-line-2 bg-white px-3.5 py-2 text-sm font-semibold"
            >
              + Add colour
            </button>
          </div>
          <Field label="Storage (comma separated)">
            <input name="storage" value={v.storage} onChange={(e) => set("storage", e.target.value)} placeholder="256GB, 512GB" className={inputCls} />
          </Field>
          {variants.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {variants.map((x) => (
                <span key={x} className="rounded-lg bg-sand px-2.5 py-1 text-[13px] font-semibold">
                  {x}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-5">
          <h2 className="text-base font-bold">Stock by branch</h2>
          <Grid min={180}>
            {branches.map((b) => (
              <Field key={b.id} label={b.label}>
                <input
                  name={`stock_${b.id}`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={v.stock[b.id] ?? 0}
                  onChange={(e) => set("stock", { ...v.stock, [b.id]: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
            ))}
          </Grid>
        </section>
      </div>

      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
        <section className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-5">
          <h2 className="text-base font-bold">Visibility</h2>
          <Field label="Status">
            <select name="status" value={v.status} onChange={(e) => set("status", e.target.value as "active" | "draft")} className={inputCls}>
              <option value="active">Active — live on the store</option>
              <option value="draft">Draft — hidden</option>
            </select>
          </Field>
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="featured" checked={v.featured} onChange={(e) => set("featured", e.target.checked)} />
            Show in homepage “Trending”
          </label>
          <Grid min={120}>
            <Field label="Badge (EN)">
              <input name="badgeEn" value={v.badgeEn} onChange={(e) => set("badgeEn", e.target.value)} placeholder="New" className={inputCls} />
            </Field>
            <Field label="Badge (AR)">
              <input name="badgeAr" dir="rtl" value={v.badgeAr} onChange={(e) => set("badgeAr", e.target.value)} placeholder="جديد" className={inputCls} />
            </Field>
          </Grid>
        </section>

        <section className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-5">
          <h2 className="text-base font-bold">Google listing</h2>
          <Field label="Web address" hint="Created from the name. Changing it later breaks old links.">
            <div className="flex items-center gap-1 text-sm text-muted">
              <span>/p/</span>
              <input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
                className={`${inputCls} h-10`}
              />
            </div>
          </Field>
          <Field label="SEO title (optional)">
            <input name="seoTitle" value={v.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={seoTitle} className={inputCls} />
          </Field>
          <Field label="Meta description (optional)">
            <textarea name="seoDescription" rows={3} value={v.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} placeholder={seoDesc} className={`${inputCls} h-auto py-2.5`} />
          </Field>
          <div className="rounded-xl border border-line p-3.5 font-[Arial,sans-serif]">
            <div className="text-xs text-muted-2">
              {siteUrl.replace(/^https?:\/\//, "")} › {cat?.slug ?? "p"} › {slug || "new-product"}
            </div>
            <div className="mt-1 text-lg leading-tight text-[#1a0dab]">{seoTitle}</div>
            <div className="mt-1 text-[13px] leading-snug text-muted-2">{seoDesc}</div>
          </div>
        </section>

        <SubmitButton tone="accent" className="h-[54px]">{v.id ? "Save changes" : "Save product"}</SubmitButton>
        <Link href="/admin/products" className="flex h-11 items-center justify-center rounded-xl border border-line-2 bg-white text-[15px] font-semibold">
          Cancel
        </Link>
      </div>
    </form>
    </PendingContext>
  );
}

type ColorRow = Omit<ColorOption, "images">;

function PhotoTile({
  src,
  local = false,
  main,
  colors,
  tag,
  onTag,
  onRemove,
}: {
  src: string;
  local?: boolean;
  main: boolean;
  colors: ColorRow[];
  tag: string;
  onTag: (id: string) => void;
  onRemove?: () => void;
}) {
  const color = colors.find((c) => c.id === tag);
  return (
    <div className="flex w-36 flex-col gap-1.5">
      <div className="relative h-36 w-36 overflow-hidden rounded-xl border border-line bg-tile">
        {/* Local previews are blob: URLs, which next/image can't load. */}
        {local ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <Image src={src} alt="" fill sizes="144px" className="object-cover" />
        )}
        {main && <span className="absolute start-1.5 top-1.5 rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold text-white">Main</span>}
        {local && <span className="absolute start-1.5 bottom-1.5 rounded-md bg-accent px-1.5 py-0.5 text-[11px] font-bold text-ink">New</span>}
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label="Remove photo" className="absolute end-1.5 top-1.5 h-7 w-7 rounded-full bg-white/90 text-sm font-bold">
            ✕
          </button>
        )}
      </div>
      {colors.length > 0 && (
        <label className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-line-2" style={{ background: color?.hex || "transparent" }} aria-hidden />
          <select value={tag} onChange={(e) => onTag(e.target.value)} aria-label="Photo colour" className="h-8 w-full min-w-0 rounded-lg border border-line-2 bg-white px-1.5 text-xs">
            <option value="">All colours</option>
            {colors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn || "(unnamed)"}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

export function IconPicker({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-semibold">Icon</legend>
      <input type="hidden" name={name} value={v} />
      <div className="flex flex-wrap gap-1.5">
        {DEVICE_KINDS.map((k) => (
          <button key={k} type="button" aria-label={k} aria-pressed={v === k} onClick={() => setV(k)} className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 ${v === k ? "border-ink" : "border-line"}`}>
            <DeviceArt kind={k} className="h-7 w-7" strokeWidth={2.4} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

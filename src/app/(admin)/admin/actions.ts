"use server";

import { and, asc, eq, ne, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { createSession, destroySession, hashPassword, MANAGERS, requireStaff, verifyLogin } from "@/lib/auth";
import { parseAedToFils } from "@/lib/money";
import { normalizeStoreLink, slugify } from "@/lib/site";
import { readSettings, settingsSchema } from "@/lib/settings";
import { colorOptionSchema } from "@/lib/product-colors";
import { uploadAll, uploadImage, UploadError } from "@/lib/storage";

export type ActionState = { ok?: string; error?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const int = (fd: FormData, k: string) => {
  const n = Number(fd.get(k));
  return Number.isFinite(n) ? Math.trunc(n) : 0;
};
const list = (fd: FormData, k: string) =>
  str(fd, k)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const dateOrNull = (fd: FormData, k: string) => {
  // Times are entered in UAE time (UTC+4, no daylight saving).
  const v = str(fd, k);
  return v ? new Date(`${v.length === 16 ? `${v}:00` : v}+04:00`) : null;
};

const MAX_PRODUCT_PHOTOS = 16;

/** Every change to store data refreshes the cached storefront pages. */
const refreshStore = () => updateTag("catalog");

function fail(err: unknown): ActionState {
  if (err instanceof UploadError) return { error: err.message };
  const msg = err instanceof Error ? err.message : String(err);
  if (/unique|duplicate/i.test(msg)) return { error: "That web address (slug) is already used. Change the name or slug." };
  console.error(err);
  return { error: "Something went wrong saving this. Please try again." };
}

// ───────────────────────────── Auth ─────────────────────────────

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const staff = await verifyLogin(email, password);
  if (!staff) return { error: "That email and password don't match." };
  await createSession(staff.id);
  const next = str(fd, "next");
  redirect(next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

// ───────────────────────────── Products ─────────────────────────────

const productSchema = z.object({
  nameEn: z.string().min(2, "Add a product name."),
  slug: z.string().min(2),
});

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireStaff(MANAGERS);
  const db = await getDb();
  const id = int(fd, "id") || null;
  const nameEn = str(fd, "nameEn");
  const slug = slugify(str(fd, "slug") || nameEn);
  const parsed = productSchema.safeParse({ nameEn, slug });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const priceOnEnquiry = bool(fd, "priceOnEnquiry");
  const priceFils = parseAedToFils(fd.get("price"));
  const salePriceFils = parseAedToFils(fd.get("salePrice"));
  if (!priceOnEnquiry && priceFils == null) return { error: "Add a price in AED, or tick “Price on enquiry”." };
  if (salePriceFils != null && priceFils != null && salePriceFils >= priceFils) return { error: "The sale price must be lower than the normal price." };

  // Colours arrive as JSON from the colour list; each photo's colour arrives as a tag.
  let colorRows: z.infer<typeof colorOptionSchema>[] = [];
  try {
    const raw = JSON.parse(str(fd, "colorsJson") || "[]");
    const parsedColors = z.array(colorOptionSchema).max(12, "Up to 12 colours per product.").safeParse(raw);
    if (!parsedColors.success) return { error: parsedColors.error.issues[0].message };
    colorRows = parsedColors.data;
  } catch {
    return { error: "The colour list couldn't be read. Reload the page and try again." };
  }
  const colorNames = colorRows.map((c) => c.nameEn.toLowerCase());
  if (new Set(colorNames).size !== colorNames.length) return { error: "Two colours have the same name. Give each colour a different name." };

  try {
    const kept = fd.getAll("keepImage").map(String).filter(Boolean);
    const newFiles = fd.getAll("images");
    const uploaded = await uploadAll(newFiles, "products");
    const images = [...kept, ...uploaded].slice(0, MAX_PRODUCT_PHOTOS);
    // Tag keys: "k:<url>" for photos already saved, "n:<n>" for the n-th new upload (empty files skipped).
    const tagOf = new Map<string, string>();
    kept.forEach((src) => tagOf.set(src, str(fd, `tag:k:${src}`)));
    let n = 0;
    newFiles.forEach((f, i) => {
      if (f instanceof File && f.size > 0) tagOf.set(uploaded[n++], str(fd, `tag:n:${i}`));
    });
    const colorOptions = colorRows.map((c) => ({ ...c, images: images.filter((src) => tagOf.get(src) === c.id) }));
    const values = {
      slug,
      nameEn,
      nameAr: str(fd, "nameAr"),
      brandId: int(fd, "brandId") || null,
      categoryId: int(fd, "categoryId") || null,
      descriptionEn: str(fd, "descriptionEn"),
      descriptionAr: str(fd, "descriptionAr"),
      priceFils,
      salePriceFils,
      priceOnEnquiry,
      colors: colorOptions.map((c) => c.nameEn),
      colorOptions,
      storage: list(fd, "storage"),
      images,
      badgeEn: str(fd, "badgeEn"),
      badgeAr: str(fd, "badgeAr"),
      featured: bool(fd, "featured"),
      status: (fd.get("status") === "draft" ? "draft" : "active") as "draft" | "active",
      seoTitle: str(fd, "seoTitle"),
      seoDescription: str(fd, "seoDescription"),
      updatedAt: new Date(),
    };

    let productId = id;
    if (id) {
      await db.update(schema.products).set(values).where(eq(schema.products.id, id));
    } else {
      const [row] = await db.insert(schema.products).values(values).returning({ id: schema.products.id });
      productId = row.id;
    }

    // Stock per branch: fields named stock_<branchId>
    const branches = await db.select({ id: schema.branches.id }).from(schema.branches);
    for (const b of branches) {
      const key = `stock_${b.id}`;
      if (!fd.has(key)) continue;
      const qty = Math.max(0, int(fd, key));
      await db
        .insert(schema.productStock)
        .values({ productId: productId!, branchId: b.id, qty })
        .onConflictDoUpdate({ target: [schema.productStock.productId, schema.productStock.branchId], set: { qty } });
    }
    refreshStore();
    void me;
  } catch (err) {
    return fail(err);
  }
  redirect(`/admin/products?saved=${encodeURIComponent(nameEn)}`);
}

export async function setProductStatus(id: number, status: "active" | "draft") {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.update(schema.products).set({ status, updatedAt: new Date() }).where(eq(schema.products.id, id));
  refreshStore();
}

export async function deleteProduct(id: number) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.delete(schema.products).where(eq(schema.products.id, id));
  refreshStore();
  redirect("/admin/products");
}

/** Branch staff can only change stock, and only for their own branch. */
export async function updateStock(productId: number, branchId: number, qty: number) {
  const me = await requireStaff();
  if (me.role === "branch" && me.branchId !== branchId) throw new Error("You can only update stock for your own branch.");
  const db = await getDb();
  const value = Math.max(0, Math.trunc(qty) || 0);
  await db
    .insert(schema.productStock)
    .values({ productId, branchId, qty: value })
    .onConflictDoUpdate({ target: [schema.productStock.productId, schema.productStock.branchId], set: { qty: value } });
  refreshStore();
}

// ───────────────────── Ordering helper (categories, brands, banners, branches) ─────────────────────

type Sortable = typeof schema.categories | typeof schema.brands | typeof schema.branches | typeof schema.banners;

async function move(table: Sortable, id: number, dir: -1 | 1, scope?: ReturnType<typeof eq>) {
  const db = await getDb();
  const rows = await db
    .select({ id: table.id })
    .from(table)
    .where(scope)
    .orderBy(asc(table.sort), asc(table.id));
  const i = rows.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j], rows[i]];
  for (let k = 0; k < rows.length; k++) {
    await db.update(table).set({ sort: k + 1 }).where(eq(table.id, rows[k].id));
  }
  refreshStore();
}

async function nextSort(table: Sortable) {
  const db = await getDb();
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${table.sort}), 0)::int` }).from(table);
  return max + 1;
}

// ───────────────────────────── Categories ─────────────────────────────

export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(MANAGERS);
  const db = await getDb();
  const id = int(fd, "id") || null;
  const nameEn = str(fd, "nameEn");
  if (nameEn.length < 2) return { error: "Add a category name." };
  const values = {
    nameEn,
    nameAr: str(fd, "nameAr"),
    icon: str(fd, "icon") || "accessory",
    slug: slugify(str(fd, "slug") || nameEn),
    // The "New category" form has no page text fields; only the edit form sends them.
    ...(fd.has("introEn")
      ? {
          introEn: str(fd, "introEn").slice(0, 1000),
          introAr: str(fd, "introAr").slice(0, 1000),
          seoTitleEn: str(fd, "seoTitleEn").slice(0, 120),
          seoTitleAr: str(fd, "seoTitleAr").slice(0, 120),
          seoDescriptionEn: str(fd, "seoDescriptionEn").slice(0, 320),
          seoDescriptionAr: str(fd, "seoDescriptionAr").slice(0, 320),
        }
      : {}),
  };
  try {
    if (id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, id));
    else await db.insert(schema.categories).values({ ...values, sort: await nextSort(schema.categories) });
    refreshStore();
    return { ok: id ? "Category updated." : `“${nameEn}” added to the menu.` };
  } catch (err) {
    return fail(err);
  }
}

export async function moveCategory(id: number, dir: -1 | 1) {
  await requireStaff(MANAGERS);
  await move(schema.categories, id, dir);
}

export async function toggleCategory(id: number, inMenu: boolean) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.update(schema.categories).set({ inMenu }).where(eq(schema.categories.id, id));
  refreshStore();
}

export async function deleteCategory(id: number) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.delete(schema.categories).where(eq(schema.categories.id, id));
  refreshStore();
}

// ───────────────────────────── Brands ─────────────────────────────

export async function saveBrand(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(MANAGERS);
  const db = await getDb();
  const id = int(fd, "id") || null;
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Add a brand name." };
  try {
    const logo = fd.get("logo");
    const logoUrl = logo instanceof File && logo.size > 0 ? await uploadImage(logo, "brands") : undefined;
    const values = { name, slug: slugify(str(fd, "slug") || name), ...(logoUrl ? { logoUrl } : {}), ...(bool(fd, "removeLogo") ? { logoUrl: null } : {}) };
    if (id) await db.update(schema.brands).set(values).where(eq(schema.brands.id, id));
    else await db.insert(schema.brands).values({ ...values, sort: await nextSort(schema.brands) });
    refreshStore();
    return { ok: id ? "Brand updated." : `“${name}” added to Shop by brand.` };
  } catch (err) {
    return fail(err);
  }
}

export async function moveBrand(id: number, dir: -1 | 1) {
  await requireStaff(MANAGERS);
  await move(schema.brands, id, dir);
}

export async function toggleBrand(id: number, show: boolean) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.update(schema.brands).set({ show }).where(eq(schema.brands.id, id));
  refreshStore();
}

export async function deleteBrand(id: number) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.delete(schema.brands).where(eq(schema.brands.id, id));
  refreshStore();
}

// ───────────────────────────── Banners ─────────────────────────────

export async function saveBanner(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(MANAGERS);
  const db = await getDb();
  const id = int(fd, "id") || null;
  const titleEn = str(fd, "titleEn");
  if (!titleEn) return { error: "Add a headline." };
  const slot = (["hero", "side", "announcement"].includes(str(fd, "slot")) ? str(fd, "slot") : "hero") as "hero" | "side" | "announcement";
  const theme = (["dark", "light", "accent"].includes(str(fd, "theme")) ? str(fd, "theme") : "dark") as "dark" | "light" | "accent";

  // Buttons: empty text = no button. Arabic falls back to English on the store.
  let ctaEn = str(fd, "ctaEn");
  let ctaAr = str(fd, "ctaAr");
  let link = normalizeStoreLink(str(fd, "link"));
  // The second button only exists on hero slides.
  let cta2En = slot === "hero" ? str(fd, "cta2En") : "";
  let cta2Ar = slot === "hero" ? str(fd, "cta2Ar") : "";
  let link2 = slot === "hero" ? normalizeStoreLink(str(fd, "link2")) : "";
  if (!ctaEn && ctaAr) return { error: "Add the English text for the main button (Arabic is optional)." };
  if (!cta2En && cta2Ar) return { error: "Add the English text for the second button (Arabic is optional)." };
  if (cta2En && !link2) return { error: "Add where the second button goes, or clear its text to hide it." };
  if (slot === "hero" && ctaEn && !link) return { error: "Add where the main button goes, or clear its text to hide it." };
  // A lone outline button looks unfinished: if only the second one is filled in, make it the main one.
  if (cta2En && !ctaEn) {
    [ctaEn, ctaAr, link, cta2En, cta2Ar, link2] = [cta2En, cta2Ar, link2, "", "", ""];
  }
  try {
    const desk = fd.get("imageDesktop");
    const mob = fd.get("imageMobile");
    const imageDesktop = desk instanceof File && desk.size > 0 ? await uploadImage(desk, "banners") : undefined;
    const imageMobile = mob instanceof File && mob.size > 0 ? await uploadImage(mob, "banners") : undefined;
    const values = {
      slot,
      theme,
      titleEn,
      titleAr: str(fd, "titleAr"),
      eyebrowEn: str(fd, "eyebrowEn"),
      eyebrowAr: str(fd, "eyebrowAr"),
      subtitleEn: str(fd, "subtitleEn"),
      subtitleAr: str(fd, "subtitleAr"),
      ctaEn,
      ctaAr,
      link,
      cta2En,
      cta2Ar,
      link2,
      active: bool(fd, "active"),
      startsAt: dateOrNull(fd, "startsAt"),
      endsAt: dateOrNull(fd, "endsAt"),
      ...(imageDesktop ? { imageDesktop } : {}),
      ...(imageMobile ? { imageMobile } : {}),
      ...(bool(fd, "removeImages") ? { imageDesktop: null, imageMobile: null } : {}),
    };
    if (id) await db.update(schema.banners).set(values).where(eq(schema.banners.id, id));
    else await db.insert(schema.banners).values({ ...values, sort: await nextSort(schema.banners) });
    refreshStore();
  } catch (err) {
    return fail(err);
  }
  redirect("/admin/banners?saved=1");
}

export async function moveBanner(id: number, dir: -1 | 1) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  const [b] = await db.select({ slot: schema.banners.slot }).from(schema.banners).where(eq(schema.banners.id, id));
  if (b) await move(schema.banners, id, dir, eq(schema.banners.slot, b.slot));
}

export async function toggleBanner(id: number, active: boolean) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.update(schema.banners).set({ active }).where(eq(schema.banners.id, id));
  refreshStore();
}

export async function deleteBanner(id: number) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.delete(schema.banners).where(eq(schema.banners.id, id));
  refreshStore();
}

// ───────────────────────────── Branches ─────────────────────────────

export async function saveBranch(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(MANAGERS);
  const db = await getDb();
  const id = int(fd, "id") || null;
  const nameEn = str(fd, "nameEn");
  const emirateEn = str(fd, "emirateEn");
  if (!nameEn || !emirateEn) return { error: "Add the branch name and emirate." };
  const wa = str(fd, "whatsapp").replace(/[^0-9]/g, "");
  const values = {
    nameEn,
    nameAr: str(fd, "nameAr"),
    emirateEn,
    emirateAr: str(fd, "emirateAr"),
    addressEn: str(fd, "addressEn") || `${nameEn}, ${emirateEn}`,
    addressAr: str(fd, "addressAr"),
    hoursEn: str(fd, "hoursEn"),
    hoursAr: str(fd, "hoursAr"),
    phone: str(fd, "phone"),
    whatsapp: wa,
    mapsUrl:
      str(fd, "mapsUrl") ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Roush Mobile Phones ${nameEn} ${emirateEn}`)}`,
    clickCollect: bool(fd, "clickCollect"),
    slug: slugify(`${nameEn}-${emirateEn}`),
  };
  try {
    if (id) await db.update(schema.branches).set(values).where(eq(schema.branches.id, id));
    else await db.insert(schema.branches).values({ ...values, sort: await nextSort(schema.branches) });
    refreshStore();
    return { ok: id ? "Branch updated." : `${nameEn} added — it now shows on the store, in click & collect and in stock tracking.` };
  } catch (err) {
    return fail(err);
  }
}

export async function toggleBranch(id: number, field: "active" | "clickCollect", value: boolean) {
  await requireStaff(MANAGERS);
  const db = await getDb();
  await db.update(schema.branches).set({ [field]: value }).where(eq(schema.branches.id, id));
  refreshStore();
}

export async function moveBranch(id: number, dir: -1 | 1) {
  await requireStaff(MANAGERS);
  await move(schema.branches, id, dir);
}

// ───────────────────────────── Staff (owner only) ─────────────────────────────

export async function saveStaff(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireStaff(["owner"]);
  const db = await getDb();
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name");
  const role = (["owner", "manager", "branch"].includes(str(fd, "role")) ? str(fd, "role") : "manager") as "owner" | "manager" | "branch";
  const pass = String(fd.get("password") ?? "");
  if (!z.email().safeParse(email).success) return { error: "Enter a valid email." };
  if (!name) return { error: "Add their name." };
  if (pass.length < 10) return { error: "Use a password of at least 10 characters." };
  const branchId = role === "branch" ? int(fd, "branchId") || null : null;
  if (role === "branch" && !branchId) return { error: "Choose the branch for branch staff." };
  try {
    await db.insert(schema.staff).values({ email, name, role, branchId, passwordHash: await hashPassword(pass) });
    return { ok: `${name} can now sign in with ${email}.` };
  } catch (err) {
    if (/unique|duplicate/i.test(String(err))) return { error: "Someone already uses that email." };
    return fail(err);
  }
}

export async function deleteStaff(id: number) {
  const me = await requireStaff(["owner"]);
  if (id === me.id) throw new Error("You can't remove your own account.");
  const db = await getDb();
  const [{ owners }] = await db
    .select({ owners: sql<number>`count(*)::int` })
    .from(schema.staff)
    .where(and(eq(schema.staff.role, "owner"), ne(schema.staff.id, id)));
  if (owners < 1) throw new Error("Keep at least one owner account.");
  await db.delete(schema.staff).where(eq(schema.staff.id, id));
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireStaff();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next.length < 10) return { error: "Use a new password of at least 10 characters." };
  if (!(await verifyLogin(me.email, current))) return { error: "Your current password isn't right." };
  const db = await getDb();
  await db.update(schema.staff).set({ passwordHash: await hashPassword(next) }).where(eq(schema.staff.id, me.id));
  return { ok: "Password changed." };
}

// ───────────────────────────── Store settings ─────────────────────────────

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireStaff(MANAGERS);
  const db = await getDb();
  const [row] = await db.select({ data: schema.storeSettings.data }).from(schema.storeSettings).limit(1);
  const current = readSettings(row?.data);

  const offerFree = bool(fd, "freeDelivery");
  const freeDeliveryFils = offerFree ? parseAedToFils(fd.get("freeDeliveryAed")) : null;
  if (offerFree && freeDeliveryFils == null) return { error: "Add the order amount for free delivery (use 0 for always free), or untick free delivery." };

  const next = {
    // Contact details decide where orders and enquiries go, so only owners can change them.
    phone: me.role === "owner" ? str(fd, "phone") : current.phone,
    whatsapp: me.role === "owner" ? str(fd, "whatsapp").replace(/\D/g, "") : current.whatsapp,
    enquiryWhatsapp: me.role === "owner" ? str(fd, "enquiryWhatsapp").replace(/\D/g, "") : current.enquiryWhatsapp,
    email: me.role === "owner" ? str(fd, "email") : current.email,
    freeDeliveryFils,
    // Empty rows are dropped, so staff hide an item by clearing its text.
    topBar: [0, 1, 2]
      .map((i) => ({ en: str(fd, `topBar.${i}.en`), ar: str(fd, `topBar.${i}.ar`) }))
      .filter((m) => m.en || m.ar),
    trust: [0, 1, 2, 3]
      .map((i) => ({
        icon: str(fd, `trust.${i}.icon`),
        titleEn: str(fd, `trust.${i}.titleEn`),
        titleAr: str(fd, `trust.${i}.titleAr`),
        subEn: str(fd, `trust.${i}.subEn`),
        subAr: str(fd, `trust.${i}.subAr`),
      }))
      .filter((t) => t.titleEn || t.titleAr),
    payments: { tabby: bool(fd, "pay.tabby"), tamara: bool(fd, "pay.tamara"), card: bool(fd, "pay.card"), cod: bool(fd, "pay.cod") },
  };

  if (next.topBar.some((m) => !m.en)) return { error: "Each top bar message needs English text (Arabic is optional)." };
  if (next.trust.some((t) => !t.titleEn)) return { error: "Each trust strip item needs an English title (Arabic is optional)." };
  if (!Object.values(next.payments).some(Boolean)) return { error: "Keep at least one payment option switched on." };

  const parsed = settingsSchema.safeParse(next);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await db
      .insert(schema.storeSettings)
      .values({ id: 1, data: parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({ target: schema.storeSettings.id, set: { data: parsed.data, updatedAt: new Date() } });
    refreshStore();
  } catch (err) {
    return fail(err);
  }
  return { ok: "Settings saved. The store is updated." };
}

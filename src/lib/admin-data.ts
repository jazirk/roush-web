import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** Uncached reads for the admin panel — staff always see the latest data. */

const { products, brands, categories, branches, productStock, banners, staff } = schema;

export async function adminProducts(q?: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      nameEn: products.nameEn,
      nameAr: products.nameAr,
      brand: brands.name,
      category: categories.nameEn,
      icon: categories.icon,
      priceFils: products.priceFils,
      salePriceFils: products.salePriceFils,
      priceOnEnquiry: products.priceOnEnquiry,
      status: products.status,
      featured: products.featured,
      image: sql<string | null>`${products.images}->>0`,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(desc(products.updatedAt));
  const stock = await db.select().from(productStock);
  const term = q?.trim().toLowerCase();
  return rows
    .filter((r) => !term || `${r.nameEn} ${r.nameAr} ${r.brand ?? ""} ${r.category ?? ""}`.toLowerCase().includes(term))
    .map((r) => ({ ...r, stock: Object.fromEntries(stock.filter((s) => s.productId === r.id).map((s) => [s.branchId, s.qty])) as Record<number, number> }));
}

export async function adminProduct(id: number) {
  const db = await getDb();
  const [p] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!p) return null;
  const stock = await db.select().from(productStock).where(eq(productStock.productId, id));
  return { ...p, stock: Object.fromEntries(stock.map((s) => [s.branchId, s.qty])) as Record<number, number> };
}

export async function adminLookups() {
  const db = await getDb();
  const [cats, brandRows, branchRows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sort), asc(categories.id)),
    db.select().from(brands).orderBy(asc(brands.sort), asc(brands.id)),
    db.select().from(branches).orderBy(asc(branches.sort), asc(branches.id)),
  ]);
  return { categories: cats, brands: brandRows, branches: branchRows };
}

export async function adminCounts() {
  const db = await getDb();
  const [row] = await db
    .select({
      active: sql<number>`(select count(*) from ${products} where ${products.status} = 'active')::int`,
      draft: sql<number>`(select count(*) from ${products} where ${products.status} = 'draft')::int`,
      enquiry: sql<number>`(select count(*) from ${products} where ${products.priceOnEnquiry} = true and ${products.status} = 'active')::int`,
      categories: sql<number>`(select count(*) from ${categories})::int`,
      brands: sql<number>`(select count(*) from ${brands} where ${brands.show} = true)::int`,
      branches: sql<number>`(select count(*) from ${branches} where ${branches.active} = true)::int`,
      banners: sql<number>`(select count(*) from ${banners} where ${banners.active} = true and ${banners.slot} = 'hero')::int`,
    })
    .from(sql`(select 1) as one`);
  return row;
}

export async function lowStock(limit = 8) {
  const db = await getDb();
  return db
    .select({ productId: products.id, name: products.nameEn, branch: branches.nameEn, qty: productStock.qty })
    .from(productStock)
    .innerJoin(products, eq(productStock.productId, products.id))
    .innerJoin(branches, eq(productStock.branchId, branches.id))
    .where(sql`${productStock.qty} <= 3 and ${products.status} = 'active' and ${branches.active} = true`)
    .orderBy(asc(productStock.qty))
    .limit(limit);
}

export async function adminBanners() {
  const db = await getDb();
  return db.select().from(banners).orderBy(asc(banners.slot), asc(banners.sort), asc(banners.id));
}

export async function adminBanner(id: number) {
  const db = await getDb();
  const [b] = await db.select().from(banners).where(eq(banners.id, id)).limit(1);
  return b ?? null;
}

export async function adminCategoryAndBrandCounts() {
  const db = await getDb();
  const rows = await db.select({ categoryId: products.categoryId, brandId: products.brandId }).from(products);
  const byCat: Record<number, number> = {};
  const byBrand: Record<number, number> = {};
  for (const r of rows) {
    if (r.categoryId) byCat[r.categoryId] = (byCat[r.categoryId] ?? 0) + 1;
    if (r.brandId) byBrand[r.brandId] = (byBrand[r.brandId] ?? 0) + 1;
  }
  return { byCat, byBrand };
}

export async function adminStaff() {
  const db = await getDb();
  return db
    .select({ id: staff.id, name: staff.name, email: staff.email, role: staff.role, branch: branches.nameEn, createdAt: staff.createdAt })
    .from(staff)
    .leftJoin(branches, eq(staff.branchId, branches.id))
    .orderBy(asc(staff.id));
}

export type LinkTarget = { value: string; label: string };

/** Suggestions for banner "Goes to" fields, so staff can pick a page instead of typing a URL. */
export async function adminLinkTargets(): Promise<LinkTarget[]> {
  const db = await getDb();
  const [cats, brandRows, productRows] = await Promise.all([
    db.select({ slug: categories.slug, name: categories.nameEn }).from(categories).orderBy(asc(categories.sort), asc(categories.id)),
    db.select({ slug: brands.slug, name: brands.name }).from(brands).orderBy(asc(brands.sort), asc(brands.id)),
    db
      .select({ slug: products.slug, name: products.nameEn })
      .from(products)
      .where(eq(products.status, "active"))
      .orderBy(desc(products.featured), asc(products.nameEn)),
  ]);
  return [
    { value: "/", label: "Homepage" },
    { value: "/#services", label: "Homepage → Services (repairs & trade-in)" },
    { value: "/stores", label: "Our stores" },
    { value: "/brands", label: "All brands" },
    ...cats.map((c) => ({ value: `/c/${c.slug}`, label: `Category: ${c.name}` })),
    ...brandRows.map((b) => ({ value: `/b/${b.slug}`, label: `Brand: ${b.name}` })),
    ...productRows.map((p) => ({ value: `/p/${p.slug}`, label: `Product: ${p.name}` })),
  ];
}

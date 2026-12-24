/**
 * Read-only catalogue queries for the storefront.
 *
 * Everything here is cached with `use cache` and tagged "catalog", so pages are
 * prerendered and served instantly. Admin actions call updateTag("catalog")
 * after any change, so edits appear on the store straight away.
 */
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, schema } from "@/db";
import { readSettings } from "@/lib/settings";

const { products, brands, categories, branches, banners, productStock } = schema;

export type CardProduct = {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
  brandName: string | null;
  brandSlug: string | null;
  categorySlug: string | null;
  categoryNameEn: string | null;
  categoryNameAr: string | null;
  icon: string;
  priceFils: number | null;
  salePriceFils: number | null;
  priceOnEnquiry: boolean;
  image: string | null;
  badgeEn: string;
  badgeAr: string;
  featured: boolean;
  totalStock: number;
};

const cardColumns = {
  id: products.id,
  slug: products.slug,
  nameEn: products.nameEn,
  nameAr: products.nameAr,
  brandName: brands.name,
  brandSlug: brands.slug,
  categorySlug: categories.slug,
  categoryNameEn: categories.nameEn,
  categoryNameAr: categories.nameAr,
  icon: sql<string>`coalesce(${categories.icon}, 'accessory')`,
  priceFils: products.priceFils,
  salePriceFils: products.salePriceFils,
  priceOnEnquiry: products.priceOnEnquiry,
  image: sql<string | null>`${products.images}->>0`,
  badgeEn: products.badgeEn,
  badgeAr: products.badgeAr,
  featured: products.featured,
  totalStock: sql<number>`coalesce((select sum(${productStock.qty}) from ${productStock} where ${productStock.productId} = ${products.id}), 0)::int`,
};

export type ProductQuery = {
  category?: string;
  brand?: string;
  featured?: boolean;
  q?: string;
  sort?: "featured" | "price-asc" | "price-desc" | "newest";
  limit?: number;
};

export async function getProducts(query: ProductQuery = {}): Promise<CardProduct[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  const db = await getDb();
  const where = [eq(products.status, "active")];
  if (query.category) where.push(eq(categories.slug, query.category));
  if (query.brand) where.push(eq(brands.slug, query.brand));
  if (query.featured) where.push(eq(products.featured, true));
  if (query.q) {
    const term = `%${query.q.trim()}%`;
    where.push(or(ilike(products.nameEn, term), ilike(products.nameAr, term), ilike(brands.name, term), ilike(categories.nameEn, term))!);
  }

  const price = sql`coalesce(${products.salePriceFils}, ${products.priceFils})`;
  const order =
    query.sort === "price-asc"
      ? [asc(products.priceOnEnquiry), sql`${price} asc nulls last`]
      : query.sort === "price-desc"
        ? [asc(products.priceOnEnquiry), sql`${price} desc nulls last`]
        : query.sort === "newest"
          ? [desc(products.createdAt)]
          : [desc(products.featured), asc(products.id)];

  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...where))
    .orderBy(...order)
    .limit(query.limit ?? 200);
  return rows;
}

export async function getProduct(slug: string) {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  const db = await getDb();
  const [row] = await db
    .select({
      product: products,
      brandName: brands.name,
      brandSlug: brands.slug,
      categorySlug: categories.slug,
      categoryNameEn: categories.nameEn,
      categoryNameAr: categories.nameAr,
      icon: categories.icon,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.status, "active")))
    .limit(1);
  if (!row) return null;

  const stock = await db
    .select({
      branchId: branches.id,
      nameEn: branches.nameEn,
      nameAr: branches.nameAr,
      emirateEn: branches.emirateEn,
      emirateAr: branches.emirateAr,
      qty: sql<number>`coalesce(${productStock.qty}, 0)::int`,
    })
    .from(branches)
    .leftJoin(productStock, and(eq(productStock.branchId, branches.id), eq(productStock.productId, row.product.id)))
    .where(eq(branches.active, true))
    .orderBy(asc(branches.sort));

  return { ...row, icon: row.icon ?? "accessory", stock };
}

export async function getCategories() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const db = await getDb();
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      nameEn: categories.nameEn,
      nameAr: categories.nameAr,
      icon: categories.icon,
      introEn: categories.introEn,
      introAr: categories.introAr,
      seoTitleEn: categories.seoTitleEn,
      seoTitleAr: categories.seoTitleAr,
      seoDescriptionEn: categories.seoDescriptionEn,
      seoDescriptionAr: categories.seoDescriptionAr,
      count: sql<number>`(select count(*) from products p where p.category_id = "categories"."id" and p.status = 'active')::int`,
    })
    .from(categories)
    .where(eq(categories.inMenu, true))
    .orderBy(asc(categories.sort), asc(categories.id));
}

export async function getBrands() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const db = await getDb();
  return db
    .select({
      id: brands.id,
      slug: brands.slug,
      name: brands.name,
      logoUrl: brands.logoUrl,
      count: sql<number>`(select count(*) from products p where p.brand_id = "brands"."id" and p.status = 'active')::int`,
    })
    .from(brands)
    .where(eq(brands.show, true))
    .orderBy(asc(brands.sort), asc(brands.id));
}

export async function getBranches() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const db = await getDb();
  return db.select().from(branches).where(eq(branches.active, true)).orderBy(asc(branches.sort), asc(branches.id));
}

export async function getBanners() {
  "use cache";
  cacheTag("catalog");
  // Scheduled banners switch on/off within a few minutes of their start/end time.
  cacheLife("minutes");
  const db = await getDb();
  const now = new Date();
  const rows = await db.select().from(banners).where(eq(banners.active, true)).orderBy(asc(banners.sort), asc(banners.id));
  const live = rows.filter((b) => (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt >= now));
  return {
    hero: live.filter((b) => b.slot === "hero"),
    side: live.filter((b) => b.slot === "side"),
    announcement: live.filter((b) => b.slot === "announcement"),
  };
}

export async function getAllSlugs() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const db = await getDb();
  const [p, c, b] = await Promise.all([
    db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.status, "active")),
    db.select({ slug: categories.slug }).from(categories),
    db.select({ slug: brands.slug }).from(brands),
  ]);
  return { products: p, categories: c, brands: b };
}

/** Store-wide settings (contact, delivery, top bar, trust strip, payments). Defaults fill any gaps. */
export async function getSettings() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const db = await getDb();
  const [row] = await db.select({ data: schema.storeSettings.data }).from(schema.storeSettings).limit(1);
  return readSettings(row?.data);
}

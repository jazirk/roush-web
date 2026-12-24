import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { ColorOption } from "@/lib/product-colors";

export const staffRole = pgEnum("staff_role", ["owner", "manager", "branch"]);
export const productStatus = pgEnum("product_status", ["active", "draft"]);
export const bannerSlot = pgEnum("banner_slot", ["hero", "side", "announcement"]);
export const bannerTheme = pgEnum("banner_theme", ["dark", "light", "accent"]);

export const branches = pgTable("branches", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull().default(""),
  emirateEn: text("emirate_en").notNull(),
  emirateAr: text("emirate_ar").notNull().default(""),
  addressEn: text("address_en").notNull(),
  addressAr: text("address_ar").notNull().default(""),
  hoursEn: text("hours_en").notNull().default(""),
  hoursAr: text("hours_ar").notNull().default(""),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  mapsUrl: text("maps_url").notNull().default(""),
  clickCollect: boolean("click_collect").notNull().default(true),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull().default(""),
  /** Outline icon used until a category image is added: see DEVICE_PATHS in components/icons.tsx */
  icon: text("icon").notNull().default("accessory"),
  inMenu: boolean("in_menu").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  /** Short text under the page heading. Write it the way customers search (e.g. "used iPhone"): it helps Google. */
  introEn: text("intro_en").notNull().default(""),
  introAr: text("intro_ar").notNull().default(""),
  /** Search result title and description. Empty = a sensible default from the category name. */
  seoTitleEn: text("seo_title_en").notNull().default(""),
  seoTitleAr: text("seo_title_ar").notNull().default(""),
  seoDescriptionEn: text("seo_description_en").notNull().default(""),
  seoDescriptionAr: text("seo_description_ar").notNull().default(""),
});

export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  show: boolean("show").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameAr: text("name_ar").notNull().default(""),
    brandId: integer("brand_id").references(() => brands.id, { onDelete: "set null" }),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    descriptionEn: text("description_en").notNull().default(""),
    descriptionAr: text("description_ar").notNull().default(""),
    /** Prices are stored in fils (1 AED = 100 fils) to avoid rounding errors. */
    priceFils: integer("price_fils"),
    salePriceFils: integer("sale_price_fils"),
    priceOnEnquiry: boolean("price_on_enquiry").notNull().default(false),
    /** Colour names only, kept in sync with colorOptions for older code and exports. */
    colors: jsonb("colors").$type<string[]>().notNull().default([]),
    /** Colours with swatch, stock flag and their photos (see lib/product-colors.ts). */
    colorOptions: jsonb("color_options").$type<ColorOption[]>().notNull().default([]),
    storage: jsonb("storage").$type<string[]>().notNull().default([]),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    badgeEn: text("badge_en").notNull().default(""),
    badgeAr: text("badge_ar").notNull().default(""),
    featured: boolean("featured").notNull().default(false),
    status: productStatus("status").notNull().default("active"),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("products_slug_idx").on(t.slug)],
);

export const productStock = pgTable(
  "product_stock",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    branchId: integer("branch_id")
      .notNull()
      .references(() => branches.id, { onDelete: "cascade" }),
    qty: integer("qty").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.productId, t.branchId] })],
);

export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  slot: bannerSlot("slot").notNull(),
  theme: bannerTheme("theme").notNull().default("dark"),
  eyebrowEn: text("eyebrow_en").notNull().default(""),
  eyebrowAr: text("eyebrow_ar").notNull().default(""),
  titleEn: text("title_en").notNull(),
  titleAr: text("title_ar").notNull().default(""),
  subtitleEn: text("subtitle_en").notNull().default(""),
  subtitleAr: text("subtitle_ar").notNull().default(""),
  ctaEn: text("cta_en").notNull().default(""),
  ctaAr: text("cta_ar").notNull().default(""),
  /** Path inside the store, without the language prefix, e.g. /p/iphone-18-pro */
  link: text("link").notNull().default(""),
  /** Optional second (outline) button on hero slides. Empty text = no button. */
  cta2En: text("cta2_en").notNull().default(""),
  cta2Ar: text("cta2_ar").notNull().default(""),
  link2: text("link2").notNull().default(""),
  imageDesktop: text("image_desktop"),
  imageMobile: text("image_mobile"),
  active: boolean("active").notNull().default(true),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  sort: integer("sort").notNull().default(0),
});

export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: staffRole("role").notNull().default("manager"),
  branchId: integer("branch_id").references(() => branches.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One row (id = 1) holding store-wide settings as JSON. See lib/settings.ts for the fields. */
export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Branch = typeof branches.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Banner = typeof banners.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type StaffRole = (typeof staffRole.enumValues)[number];

import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

type SeedDb = PostgresJsDatabase<typeof schema>;

const aed = (n: number) => Math.round(n * 100);

/** Demo colours with swatches (no colour photos yet). */
const IPHONE_18_COLORS = [
  { id: "burgundy", nameEn: "Burgundy", nameAr: "عنابي", hex: "#5b1f2b", available: true, images: [] },
  { id: "glacier", nameEn: "Glacier", nameAr: "أزرق جليدي", hex: "#a9c4d8", available: true, images: [] },
  { id: "silver", nameEn: "Silver", nameAr: "فضي", hex: "#dcdcd8", available: true, images: [] },
  { id: "black", nameEn: "Black", nameAr: "أسود", hex: "#1c1c1e", available: false, images: [] },
];

/**
 * Fills an empty database with Roush's starting catalogue: two branches,
 * categories, brands, the products from the redesign mock, homepage banners
 * and one owner account (from ADMIN_EMAIL / ADMIN_PASSWORD).
 */
export async function seedDatabase(db: SeedDb, opts: { onlyIfEmpty?: boolean } = {}) {
  if (opts.onlyIfEmpty) {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.staff);
    if (count > 0) return false;
  }

  const branchRows = await db
    .insert(schema.branches)
    .values([
      {
        slug: "al-dhait-rak",
        nameEn: "Al Dhait",
        nameAr: "الظيت",
        emirateEn: "Ras Al Khaimah",
        emirateAr: "رأس الخيمة",
        addressEn: "Al Dhait, Ras Al Khaimah, United Arab Emirates",
        addressAr: "الظيت، رأس الخيمة، الإمارات العربية المتحدة",
        phone: "+971508683643",
        whatsapp: "971508683643",
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Roush+Mobile+Phones+Al+Dhait+Ras+Al+Khaimah",
        sort: 1,
      },
      {
        slug: "al-salamah-uaq",
        nameEn: "Al Salamah",
        nameAr: "السلمة",
        emirateEn: "Umm Al Quwain",
        emirateAr: "أم القيوين",
        addressEn: "2nd December Street, Al Salamah 1, Umm Al Quwain, United Arab Emirates",
        addressAr: "شارع 2 ديسمبر، السلمة 1، أم القيوين، الإمارات العربية المتحدة",
        phone: "+971508683643",
        whatsapp: "971508683643",
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Roush+Mobile+Phones+Al+Salamah+Umm+Al+Quwain",
        sort: 2,
      },
    ])
    .returning();
  const [rak, uaq] = branchRows;

  const cats = await db
    .insert(schema.categories)
    .values([
      { slug: "smartphones", nameEn: "Smartphones", nameAr: "الهواتف الذكية", icon: "phone", sort: 1 },
      { slug: "accessories", nameEn: "Accessories", nameAr: "الإكسسوارات", icon: "accessory", sort: 2 },
      { slug: "tablets", nameEn: "Tablets", nameAr: "الأجهزة اللوحية", icon: "tablet", sort: 3 },
      { slug: "watches", nameEn: "Smartwatches", nameAr: "الساعات الذكية", icon: "watch", sort: 4 },
      { slug: "audio", nameEn: "Audio", nameAr: "الصوتيات", icon: "speaker", sort: 5 },
      { slug: "headphones", nameEn: "Headphones", nameAr: "سماعات الرأس", icon: "headphones", sort: 6 },
      { slug: "wireless-earphones", nameEn: "Wireless earphones", nameAr: "سماعات لاسلكية", icon: "audio", sort: 7 },
      {
        slug: "preowned-devices", nameEn: "Preowned devices", nameAr: "أجهزة مستعملة", icon: "preowned", sort: 8,
        introEn: "Looking for a used iPhone or a preowned Samsung? Roush sells second-hand phones, tablets and smartwatches at our branches in Ras Al Khaimah and Umm Al Quwain. Stock changes every day, so message us on WhatsApp to see what's available today, or bring your old phone in for a trade-in.", introAr: "تبحث عن آيفون مستعمل أو سامسونج مستعمل؟ يبيع روش الهواتف والأجهزة اللوحية والساعات الذكية المستعملة في فروعنا في رأس الخيمة وأم القيوين. يتغيّر المخزون يومياً، لذا راسلنا على واتساب لمعرفة المتوفر اليوم، أو أحضر هاتفك القديم لاستبداله.", seoTitleEn: "Used iPhones & Preowned Phones in RAK and UAQ", seoTitleAr: "آيفون مستعمل وهواتف مستعملة في رأس الخيمة وأم القيوين", seoDescriptionEn: "Buy a used iPhone, Samsung Galaxy or other preowned phone at Roush in Ras Al Khaimah and Umm Al Quwain. Ask on WhatsApp what's in stock today, or trade in your old phone.", seoDescriptionAr: "اشترِ آيفون مستعمل أو سامسونج جالكسي أو هاتفاً مستعملاً آخر من روش في رأس الخيمة وأم القيوين. اسألنا على واتساب عن المتوفر اليوم أو استبدل هاتفك القديم.",
      },
      { slug: "gaming", nameEn: "Gaming", nameAr: "الألعاب", icon: "gaming", sort: 9 },
      { slug: "camping-essentials", nameEn: "Camping essentials", nameAr: "مستلزمات التخييم", icon: "camping", sort: 10 },
    ])
    .returning();
  const cat = Object.fromEntries(cats.map((c) => [c.slug, c.id]));

  const brandNames = ["Apple", "Samsung", "Huawei", "Oppo", "Honor", "Motorola", "Realme", "Sony"];
  const brandRows = await db
    .insert(schema.brands)
    .values(brandNames.map((name, i) => ({ slug: name.toLowerCase(), name, sort: i + 1 })))
    .returning();
  const brand = Object.fromEntries(brandRows.map((b) => [b.slug, b.id]));

  const productRows = await db
    .insert(schema.products)
    .values([
      {
        slug: "iphone-18-pro",
        nameEn: "iPhone 18 Pro",
        nameAr: "iPhone 18 Pro",
        brandId: brand.apple,
        categoryId: cat.smartphones,
        priceFils: aed(5099),
        priceOnEnquiry: true,
        colors: IPHONE_18_COLORS.map((c) => c.nameEn),
        colorOptions: IPHONE_18_COLORS,
        storage: ["256GB", "512GB", "1TB", "2TB"],
        images: ["/media/iphone18-hero-mobile.webp"],
        badgeEn: "New",
        badgeAr: "جديد",
        featured: true,
        descriptionEn: "The latest iPhone, in stock at Roush. Message us for today's best price and your trade-in value.",
        descriptionAr: "أحدث آيفون، متوفر الآن في روش. راسلنا لمعرفة أفضل سعر اليوم وقيمة استبدال جهازك.",
      },
      {
        slug: "iphone-18-pro-max",
        nameEn: "iPhone 18 Pro Max",
        nameAr: "iPhone 18 Pro Max",
        brandId: brand.apple,
        categoryId: cat.smartphones,
        priceFils: aed(5499),
        priceOnEnquiry: true,
        colors: IPHONE_18_COLORS.map((c) => c.nameEn),
        colorOptions: IPHONE_18_COLORS,
        storage: ["256GB", "512GB", "1TB", "2TB"],
        badgeEn: "New",
        badgeAr: "جديد",
        featured: true,
      },
      {
        slug: "oppo-a6-pro-5g",
        nameEn: "Oppo A6 Pro 5G",
        nameAr: "Oppo A6 Pro 5G",
        brandId: brand.oppo,
        categoryId: cat.smartphones,
        priceFils: aed(1099),
        featured: true,
      },
      {
        slug: "huawei-watch-gt6",
        nameEn: "Huawei Watch GT6",
        nameAr: "Huawei Watch GT6",
        brandId: brand.huawei,
        categoryId: cat.watches,
        priceFils: aed(799),
        badgeEn: "New",
        badgeAr: "جديد",
        featured: true,
      },
      {
        slug: "huawei-matepad-11-5",
        nameEn: 'Huawei MatePad 11.5"',
        nameAr: 'Huawei MatePad 11.5"',
        brandId: brand.huawei,
        categoryId: cat.tablets,
        priceFils: aed(1399),
        featured: true,
      },
      {
        slug: "apple-airpods",
        nameEn: "Apple AirPods",
        nameAr: "Apple AirPods",
        brandId: brand.apple,
        categoryId: cat["wireless-earphones"],
        priceFils: aed(599),
        featured: true,
      },
      {
        slug: "dualsense-wireless-controller",
        nameEn: "DualSense Wireless Controller",
        nameAr: "ذراع التحكم اللاسلكي DualSense",
        brandId: brand.sony,
        categoryId: cat.gaming,
        priceOnEnquiry: true,
      },
    ])
    .returning();

  // Demo stock levels — staff replace these from the admin panel.
  const stock: Record<string, [number, number]> = {
    "iphone-18-pro": [12, 2],
    "iphone-18-pro-max": [6, 3],
    "oppo-a6-pro-5g": [8, 6],
    "huawei-watch-gt6": [3, 5],
    "huawei-matepad-11-5": [4, 0],
    "apple-airpods": [20, 11],
    "dualsense-wireless-controller": [5, 4],
  };
  await db.insert(schema.productStock).values(
    productRows.flatMap((p) => {
      const [a, b] = stock[p.slug] ?? [0, 0];
      return [
        { productId: p.id, branchId: rak.id, qty: a },
        { productId: p.id, branchId: uaq.id, qty: b },
      ];
    }),
  );

  await db.insert(schema.banners).values([
    {
      slot: "hero",
      theme: "dark",
      eyebrowEn: "NEW ARRIVAL",
      eyebrowAr: "وصل حديثاً",
      titleEn: "iPhone 18 Pro",
      titleAr: "iPhone 18 Pro",
      subtitleEn: "In stock now at Roush. Message us for today's best price and trade-in offer.",
      subtitleAr: "متوفر الآن في روش. راسلنا لمعرفة أفضل سعر اليوم وعرض الاستبدال.",
      ctaEn: "Shop iPhone 18 Pro",
      ctaAr: "تسوّق iPhone 18 Pro",
      link: "/p/iphone-18-pro",
      cta2En: "Trade in & save",
      cta2Ar: "استبدل ووفّر",
      link2: "/#services",
      imageDesktop: "/media/iphone18-hero-desktop.webp",
      imageMobile: "/media/iphone18-hero-mobile.webp",
      sort: 1,
    },
    {
      slot: "hero",
      theme: "dark",
      eyebrowEn: "JUST LANDED",
      eyebrowAr: "وصل للتو",
      titleEn: "Apple AirPods",
      titleAr: "Apple AirPods",
      subtitleEn: "From AED 599 — or 4 interest-free payments with tabby. Free delivery across the UAE.",
      subtitleAr: "ابتداءً من 599 درهم — أو 4 دفعات بدون فوائد مع تابي. توصيل مجاني داخل الإمارات.",
      ctaEn: "Shop AirPods",
      ctaAr: "تسوّق AirPods",
      link: "/p/apple-airpods",
      sort: 2,
    },
    {
      slot: "hero",
      theme: "dark",
      eyebrowEn: "GAMING",
      eyebrowAr: "الألعاب",
      titleEn: "New DualSense controllers",
      titleAr: "أذرع تحكم DualSense الجديدة",
      subtitleEn: "Now in store at all our branches. Ask us on WhatsApp for colours and price.",
      subtitleAr: "متوفرة الآن في جميع فروعنا. اسألنا عبر واتساب عن الألوان والسعر.",
      ctaEn: "Shop gaming",
      ctaAr: "تسوّق الألعاب",
      link: "/c/gaming",
      sort: 3,
    },
    {
      slot: "side",
      theme: "light",
      eyebrowEn: "WATCHES",
      eyebrowAr: "الساعات",
      titleEn: "Huawei Watch GT6",
      titleAr: "Huawei Watch GT6",
      subtitleEn: "AED 799",
      subtitleAr: "799 درهم",
      ctaEn: "Shop now",
      ctaAr: "تسوّق الآن",
      link: "/p/huawei-watch-gt6",
      sort: 1,
    },
    {
      slot: "side",
      theme: "accent",
      eyebrowEn: "REPAIR IN STORE",
      eyebrowAr: "صيانة في الفرع",
      titleEn: "Cracked screen? Weak battery?",
      titleAr: "شاشة مكسورة؟ بطارية ضعيفة؟",
      subtitleEn: "Repairs, software fixes and data recovery at your nearest Roush.",
      subtitleAr: "صيانة وإصلاح البرامج واستعادة البيانات في أقرب فرع لروش.",
      ctaEn: "Book a repair",
      ctaAr: "احجز موعد صيانة",
      link: "/#services",
      sort: 2,
    },
    {
      slot: "announcement",
      theme: "dark",
      titleEn: "Free delivery on orders over AED 100",
      titleAr: "توصيل مجاني للطلبات فوق 100 درهم",
      sort: 1,
    },
  ]);

  const email = (process.env.ADMIN_EMAIL || "owner@roush.ae").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "roush-admin-2026";
  await db.insert(schema.staff).values({
    email,
    name: "Owner",
    role: "owner",
    passwordHash: await bcrypt.hash(password, 10),
  });

  return true;
}

/**
 * Store-wide settings, edited in Admin → Store settings.
 *
 * Stored as one JSON row (table `store_settings`), validated here. Anything
 * missing from the stored row falls back to DEFAULT_SETTINGS, so new settings
 * can be added in code without a database migration.
 *
 * This file is shared by server and client code: no database access here
 * (see getSettings in lib/catalog.ts).
 */
import { z } from "zod";
import { aedAmount } from "./money";

export const TRUST_ICON_KEYS = ["delivery", "card", "cash", "support", "shield", "store"] as const;
export type TrustIcon = (typeof TRUST_ICON_KEYS)[number];

export const PAYMENT_KEYS = ["tabby", "tamara", "card", "cod"] as const;
export type PaymentKey = (typeof PAYMENT_KEYS)[number];

const text = z.string().trim().max(160);

export const settingsSchema = z.object({
  /** Shown on the site, e.g. "+971 50 868 3643". */
  phone: z.string().trim().min(6, "Add the store phone number.").max(30),
  /** Digits only with country code, e.g. 971508683643. Orders and enquiries go here. */
  whatsapp: z
    .string()
    .trim()
    .regex(/^\d{9,15}$/, "WhatsApp number: digits only with the country code, e.g. 971508683643."),
  /** Digits only with country code. Product enquiries (prices, colours, stock) go here; empty = the WhatsApp number above. */
  enquiryWhatsapp: z.union([
    z.literal(""),
    z.string().trim().regex(/^\d{9,15}$/, "Enquiry WhatsApp number: digits only with the country code, e.g. 971508684118."),
  ]),
  email: z.union([z.literal(""), z.email("Check the email address.")]),
  /** Orders at or over this amount get free delivery. null = no free-delivery offer. */
  freeDeliveryFils: z.number().int().min(0).nullable(),
  topBar: z.array(z.object({ en: text, ar: text })).max(3),
  trust: z
    .array(z.object({ icon: z.enum(TRUST_ICON_KEYS), titleEn: text, titleAr: text, subEn: text, subAr: text }))
    .max(4),
  payments: z.object({ tabby: z.boolean(), tamara: z.boolean(), card: z.boolean(), cod: z.boolean() }),
});

export type StoreSettings = z.infer<typeof settingsSchema>;

/** Today's values, so the site looks the same until someone changes a setting. */
export const DEFAULT_SETTINGS: StoreSettings = {
  phone: "+971 50 868 3643",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "971508683643",
  enquiryWhatsapp: "",
  email: "info@roush.ae",
  freeDeliveryFils: 10000,
  topBar: [
    { en: "Free delivery on orders over AED 100", ar: "توصيل مجاني للطلبات فوق 100 درهم" },
    { en: "Pay in 4 with tabby or tamara", ar: "قسّط على 4 دفعات مع تابي أو تمارا" },
    { en: "Cash on delivery available", ar: "الدفع عند الاستلام متاح" },
  ],
  trust: [
    { icon: "delivery", titleEn: "Free UAE delivery", titleAr: "توصيل مجاني داخل الإمارات", subEn: "On every order over AED 100", subAr: "لكل طلب فوق 100 درهم" },
    { icon: "card", titleEn: "Pay in 4, interest-free", titleAr: "قسّط على 4 دفعات بدون فوائد", subEn: "With tabby or tamara", subAr: "مع تابي أو تمارا" },
    { icon: "cash", titleEn: "Cash on delivery", titleAr: "الدفع عند الاستلام", subEn: "Or pay by card", subAr: "أو ادفع بالبطاقة" },
    { icon: "support", titleEn: "Real people, 24/7", titleAr: "فريق حقيقي على مدار الساعة", subEn: "Call or WhatsApp us any time", subAr: "اتصل أو راسلنا على واتساب في أي وقت" },
  ],
  payments: { tabby: true, tamara: true, card: true, cod: true },
};

/** Stored data → settings. Each field that is missing or invalid falls back to its default. */
/** Where product enquiries go: the enquiry number when set, otherwise the main WhatsApp number. */
export const enquiryWhatsapp = (s: Pick<StoreSettings, "whatsapp" | "enquiryWhatsapp">) => s.enquiryWhatsapp || s.whatsapp;

export function readSettings(stored: unknown): StoreSettings {
  const raw = stored && typeof stored === "object" ? (stored as Record<string, unknown>) : {};
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof StoreSettings)[]) {
    if (!(key in raw)) continue;
    const parsed = settingsSchema.shape[key].safeParse(raw[key]);
    if (parsed.success) out[key] = parsed.data;
  }
  return out as StoreSettings;
}

/** "+971 50 868 3643" -> "+971508683643" for tel: links. */
export const telOf = (phone: string) => phone.replace(/[^\d+]/g, "");

export function waLink(number: string, message?: string) {
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

/** Free-delivery amount for messages: "100", "0" (always free) or null (no offer). */
export const freeDeliveryLabel = (s: Pick<StoreSettings, "freeDeliveryFils">) =>
  s.freeDeliveryFils == null ? null : s.freeDeliveryFils === 0 ? "0" : aedAmount(s.freeDeliveryFils);

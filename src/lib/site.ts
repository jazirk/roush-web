export const site = {
  name: "Roush Mobile Phones",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  phone: "+971 50 868 3643",
  phoneTel: "+971508683643",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "971508683643",
  email: "info@roush.ae",
};

export function waLink(text?: string, number = site.whatsapp) {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/["'”“]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

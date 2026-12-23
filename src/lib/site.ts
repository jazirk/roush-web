/** Deployment-level details. Contact numbers and store promises live in Admin → Store settings (lib/settings.ts). */
export const site = {
  name: "Roush Mobile Phones",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
};

/**
 * Cleans up a link typed or pasted into the admin, so staff don't need to know the URL rules:
 * "https://roush.ae/en/p/iphone" -> "/p/iphone", "c/watches" -> "/c/watches", "#services" -> "/#services".
 * Links to other websites (https://…, incl. wa.me) are kept as they are.
 */
export function normalizeStoreLink(input: string) {
  let v = input.trim();
  if (!v) return "";
  const own = v.match(/^https?:\/\/(?:www\.)?(?:roush\.ae|localhost(?::\d+)?)(\/.*)?$/i);
  if (own) v = own[1] || "/";
  else if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith("#")) v = `/${v}`;
  if (!v.startsWith("/")) v = `/${v}`;
  v = v.replace(/^\/(en|ar)(?=\/|#|$)/, "") || "/";
  if (v.startsWith("#")) v = `/${v}`;
  return v;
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

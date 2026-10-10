import type { MetadataRoute } from "next";
import { getAllSlugs } from "@/lib/catalog";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories, brands } = await getAllSlugs();
  const entry = (path: string, priority: number, lastModified?: Date): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}/en${path}`,
    lastModified,
    priority,
    alternates: { languages: { en: `${site.url}/en${path}`, ar: `${site.url}/ar${path}` } },
  });
  return [
    entry("", 1),
    entry("/stores", 0.8),
    entry("/brands", 0.6),
    ...categories.map((c) => entry(`/c/${c.slug}`, 0.8)),
    ...brands.map((b) => entry(`/b/${b.slug}`, 0.6)),
    ...products.map((p) => entry(`/p/${p.slug}`, 0.9, p.updatedAt)),
  ];
}

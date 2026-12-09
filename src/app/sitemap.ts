import { categories } from "@/lib/categories";
import { liveTools, toolsIn } from "@/lib/tools";
import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL ?? "https://kitforgee.netlify.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/tools/`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/about/`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/privacy/`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
  for (const c of categories) {
    if (toolsIn(c.id).length === 0) continue;
    pages.push({ url: `${SITE}/${c.id}/`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const t of liveTools) {
    pages.push({ url: `${SITE}/tools/${t.slug}/`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  }
  return pages;
}

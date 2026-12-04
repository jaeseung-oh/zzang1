import type { MetadataRoute } from "next";
import { columnHref, columnsPath, getColumns } from "@/lib/columns/catalog";

export const dynamic = "force-static";

const publicPaths = [
  "/prison-education/",
  "/verify-document/",
  "/",
  "/about/",
  "/courses/",
  "/reviews/",
  "/courses/dui-prevention/",
  "/courses/violence-prevention/",
  "/courses/gambling-relapse-prevention/",
  "/courses/sexual-offense-prevention/",
  "/courses/drug-addiction-relapse-prevention/",
  "/guides/reflection-letter/",
  "/guides/prevention-plan/",
  "/terms/",
  "/privacy-policy/",
  "/refund-policy/",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date("2026-06-22T00:00:00.000Z");
  const entries: MetadataRoute.Sitemap = publicPaths.map((path, index) => ({
    url: new URL(path, "https://resetedu.kr").toString(),
    lastModified,
    changeFrequency: index < 4 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : index < 4 ? 0.8 : 0.6,
  }));
  entries.push({ url: new URL(columnsPath, "https://resetedu.kr").href });
  for (const column of await getColumns()) {
    entries.push({ url: new URL(columnHref(column.slug), "https://resetedu.kr").href, lastModified: column.updatedAt });
  }
  return entries;
}

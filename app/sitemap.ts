import type { MetadataRoute } from "next";
import { columnHref, getColumns } from "@/lib/columns/catalog";

import { platformCourseCategories } from "@/lib/course/platform-courses";
import { siteOrigin } from "@/lib/seo/public-pages";

export const dynamic = "force-static";

const publicPaths = [
  "/prison-education/",
  "/verify-document/",
  "/education-certificates/",
  "/",
  "/about/",
  "/courses/",
  "/reviews/",
  "/columns/",
  "/family-education/",
  "/guides/reflection-letter/",
  "/guides/prevention-plan/",
  "/terms/",
  "/privacy-policy/",
  "/refund-policy/",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const coursePaths = platformCourseCategories.map(({ slug }) => `/courses/${slug}/`);
  return [
    ...[...publicPaths, ...coursePaths].map((path) => ({ url: siteOrigin + path })),
    ...(await getColumns()).map((column) => ({
      url: siteOrigin + columnHref(column.slug),
      lastModified: column.updatedAt,
    })),
  ];
}

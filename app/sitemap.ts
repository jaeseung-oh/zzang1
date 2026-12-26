import type { MetadataRoute } from "next";
import { columnHref, getColumns } from "@/lib/columns/catalog";

import { platformCourseCategories } from "@/lib/course/platform-courses";
import { siteOrigin } from "@/lib/seo/public-pages";

export const dynamic = "force-static";

// Only pages with a real, known content change get a date. Update it when the home page content changes.
const homeModified = "2026-12-26";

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
    ...[...publicPaths, ...coursePaths].map((path) => ({ url: siteOrigin + path, ...(path === "/" ? { lastModified: homeModified } : {}) })),
    ...(await getColumns()).map((column) => ({
      url: siteOrigin + columnHref(column.slug),
      lastModified: column.updatedAt,
    })),
  ];
}

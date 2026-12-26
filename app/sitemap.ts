import type { MetadataRoute } from "next";
import { columnHref, getColumns } from "@/lib/columns/catalog";

import { platformCourseCategories } from "@/lib/course/platform-courses";
import { siteOrigin } from "@/lib/seo/public-pages";

export const dynamic = "force-static";

// Only pages with a real, known content change get a date: the home, course list and course pages
// were rewritten on this day. Update it when their content changes.
const redesigned = "2026-12-26";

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
    ...[...publicPaths, ...coursePaths].map((path) => ({ url: siteOrigin + path, ...(path === "/" || path.startsWith("/courses/") ? { lastModified: redesigned } : {}) })),
    ...(await getColumns()).map((column) => ({
      url: siteOrigin + columnHref(column.slug),
      lastModified: column.updatedAt,
    })),
  ];
}

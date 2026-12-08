import { cache } from "react";
import { duiRelapsePreventionPlanColumn } from "./dui-relapse-prevention-plan";
import { initialColumn } from "./initial";
import { certificateIssuanceColumn, drugRelapsePreventionPlanColumn, familyApplicationForInmatesColumn, gamblingCognitiveDistortionsColumn, inmateSentencingMaterialsColumn, legalComplianceEducationColumn, sentencingMaterialsGuideColumn, whatIsRecidivismPreventionEducationColumn } from "./library";

export type ColumnReference = { title: string; publisher: string; url: string };
export type ColumnCourseLink = { slug: string; description: string; cta: string };
export type Column = Omit<typeof initialColumn, "status"> & {
  status: "draft" | "private" | "published";
  subtitle?: string;
  category?: string;
  toc?: boolean;
  tags?: string[];
  relatedCourses?: ColumnCourseLink[];
  relatedColumns?: string[];
  references?: ColumnReference[];
};

// Columns committed with the site. A stored row with the same slug takes precedence.
export const builtInColumns: Column[] = [
  { ...initialColumn, status: "published" },
  duiRelapsePreventionPlanColumn as Column,
  whatIsRecidivismPreventionEducationColumn as Column,
  sentencingMaterialsGuideColumn as Column,
  gamblingCognitiveDistortionsColumn as Column,
  drugRelapsePreventionPlanColumn as Column,
  inmateSentencingMaterialsColumn as Column,
  certificateIssuanceColumn as Column,
  familyApplicationForInmatesColumn as Column,
  legalComplianceEducationColumn as Column,
];

export const columnsPath = "/columns/";
export const columnHref = (slug: string) => columnsPath + slug + "/";
export const formatColumnDate = (date: string) => date.slice(0, 10).replaceAll("-", ".") + ".";

export const getColumns = cache(async (): Promise<Column[]> => {
  const endpoint = process.env.COLUMN_BUILD_API_URL;
  const rows: Column[] = endpoint
    ? await fetch(endpoint, { signal: AbortSignal.timeout(12000) }).then(async (response) => {
      if (!response.ok) throw new Error("공개 칼럼을 불러오지 못했습니다.");
      const data = await response.json();
      if (!Array.isArray(data.columns)) throw new Error("공개 칼럼 형식이 올바르지 않습니다.");
      return [...data.columns, ...builtInColumns.filter((column) => !data.columns.some((row: Column) => row.slug === column.slug))];
    })
    : builtInColumns;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
  return rows.filter((column) => column.status === "published" && column.publishedAt <= today)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
});

export async function getFeaturedColumn() {
  const columns = await getColumns();
  return columns.filter((column) => column.featured).sort((a, b) => a.featuredOrder - b.featuredOrder)[0] ?? columns[0];
}

export async function getRelatedColumns(column: Column, limit = 3) {
  const others = (await getColumns()).filter((entry) => entry.slug !== column.slug);
  const chosen = (column.relatedColumns || []).map((slug) => others.find((entry) => entry.slug === slug)).filter((entry): entry is Column => Boolean(entry));
  const sameCategory = others.filter((entry) => !chosen.includes(entry) && column.category && entry.category === column.category);
  const sharedTag = others.filter((entry) => !chosen.includes(entry) && !sameCategory.includes(entry) && entry.tags?.some((tag) => column.tags?.includes(tag)));
  return [...chosen, ...sameCategory, ...sharedTag].slice(0, limit);
}

// General guides that apply to every course: what the education is, how
// sentencing materials are prepared, and how certificates are submitted.
export const generalGuideColumnSlugs = [
  "what-is-recidivism-prevention-education",
  "sentencing-materials-guide",
  "certificate-issuance-and-submission",
] as const;

// Course pages link back to the columns that name them as a related course
// first; remaining slots fall back to the general guides, never to "latest".
export async function getColumnsForCourse(courseSlug: string, limit = 3) {
  const columns = await getColumns();
  const isGuide = (column: Column) => (generalGuideColumnSlugs as readonly string[]).includes(column.slug);
  const position = (column: Column) => column.relatedCourses?.findIndex((course) => course.slug === courseSlug) ?? -1;
  // Topic-specific columns before general guides, then columns that list this
  // course first; Array.sort is stable, so ties keep the newest-first order.
  const topical = columns
    .filter((column) => position(column) >= 0)
    .sort((a, b) => Number(isGuide(a)) - Number(isGuide(b)) || position(a) - position(b));
  const guides = generalGuideColumnSlugs
    .map((slug) => columns.find((column) => column.slug === slug))
    .filter((column): column is Column => Boolean(column) && !topical.includes(column as Column));
  return [...topical, ...guides].slice(0, limit);
}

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

// Course pages link back to the columns that name them as a related course.
export async function getColumnsForCourse(courseSlug: string, limit = 3) {
  return (await getColumns())
    .filter((column) => column.relatedCourses?.some((course) => course.slug === courseSlug))
    .slice(0, limit);
}

import { cache } from "react";
import { initialColumn } from "./initial";

export type Column = Omit<typeof initialColumn, "status"> & {
  status: "draft" | "private" | "published";
};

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
      return data.columns;
    })
    : [{ ...initialColumn, status: "published" }];
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
  return rows.filter((column) => column.status === "published" && column.publishedAt <= today)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug));
});

export async function getFeaturedColumn() {
  const columns = await getColumns();
  return columns.filter((column) => column.featured).sort((a, b) => a.featuredOrder - b.featuredOrder)[0] ?? columns[0];
}

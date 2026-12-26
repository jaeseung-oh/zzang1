import { getColumns, type Column } from "./catalog";

// Columns shown in the home page band, top to bottom. Reorder, replace or relabel
// them here only. Title and cover always come from the column itself.
export const homeColumnPicks: readonly { slug: string; label: string }[] = [
  { slug: "dui-relapse-prevention-plan", label: "작성 가이드" },
  { slug: "sentencing-materials-guide", label: "양형자료" },
  { slug: "certificate-issuance-and-submission", label: "수료증" },
];

export type HomeColumn = { column: Column; label: string };

// A pick that is private, deleted or not yet published is skipped, and the empty
// slots are filled with the newest published columns (getColumns is newest first).
export async function getHomeColumns(): Promise<HomeColumn[]> {
  const columns = await getColumns();
  const picked = homeColumnPicks.flatMap(({ slug, label }) => {
    const column = columns.find((entry) => entry.slug === slug);
    return column ? [{ column, label }] : [];
  });
  const newest = columns
    .filter((column) => !picked.some((entry) => entry.column.slug === column.slug))
    .map((column) => ({ column, label: column.category || "칼럼" }));
  return [...picked, ...newest].slice(0, homeColumnPicks.length);
}

// 320x180 copies made by scripts/build-column-thumbs.mjs. Covers stored elsewhere are used as they are.
export const columnThumb = (cover: string) => cover.replace(/^\/images\/columns\/([^/]+\.webp)$/, "/images/columns/thumbs/$1");

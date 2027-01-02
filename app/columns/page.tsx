import type { Metadata } from "next";
import { shareImage } from "@/lib/seo/share-image";
import { columnFeedPath } from "@/lib/seo/public-pages";
import { ColumnListing } from "@/app/components/columns/column-listing";
import { columnsPath, getColumns } from "@/lib/columns/catalog";

const description = "재범방지교육, 진지한 반성, 재범방지 실천 및 양형자료 준비에 관한 전문적인 정보를 제공합니다.";
const title = "전문가 칼럼 | 리셋재범방지교육센터";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: columnsPath, types: { "application/rss+xml": columnFeedPath } },
  openGraph: { title, description, url: columnsPath, siteName: "리셋 재범방지교육센터", locale: "ko_KR", type: "website", images: [shareImage] },
};

export default async function ColumnsPage() {
  const columns = await getColumns();
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-12 sm:px-8 md:py-16">
      <h1 className="text-3xl font-bold text-[#173968] md:text-4xl">전문가 칼럼</h1>
      <p className="mb-8 mt-3 break-keep text-base leading-7 text-slate-600">{description}</p>
      {columns.map((column) => <ColumnListing key={column.slug} column={column} />)}
      {!columns.length && <p className="border-t border-slate-200 py-6 text-slate-600">등록된 칼럼이 없습니다.</p>}
    </main>
  );
}

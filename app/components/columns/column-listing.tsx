import Link from "next/link";
import { columnHref, columnsPath, formatColumnDate, getFeaturedColumn, type Column } from "@/lib/columns/catalog";
import { ColumnLink } from "./column-events";

export function ColumnListing({ column, home = false }: { column: Column; home?: boolean }) {
  const href = columnHref(column.slug);
  const event = home ? "column_click" : undefined;
  const Heading = home ? "h3" : "h2";
  return (
    <article className="column-listing grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center md:gap-10">
      <ColumnLink href={href} event={event} slug={column.slug} className="block overflow-hidden">
        <img src={column.cover} alt={column.coverAlt} width={960} height={640} loading="lazy" className="aspect-[16/10] w-full object-cover md:aspect-[3/2]" />
      </ColumnLink>
      <div>
        {column.category && <p className="mb-2 text-sm font-bold text-[#2457C5]">{column.category}</p>}
        <Heading className="column-listing-title break-keep font-bold leading-snug text-[#173968]">
          <ColumnLink href={href} event={event} slug={column.slug}>{column.title}</ColumnLink>
        </Heading>
        <p className="mt-3 line-clamp-4 max-w-[36rem] break-keep text-base leading-7 text-slate-600">{column.summary}</p>
        <p className="mt-4 flex flex-wrap gap-x-3 text-sm text-slate-600">
          <span>{column.author}</span><time dateTime={column.publishedAt}>{formatColumnDate(column.publishedAt)}</time>
        </p>
        <ColumnLink href={href} event={event} slug={column.slug} className="mt-5 inline-flex min-h-11 items-center font-semibold text-[#2457C5] hover:underline">칼럼 자세히 보기 →</ColumnLink>
      </div>
    </article>
  );
}

export async function HomeColumns() {
  const column = await getFeaturedColumn();
  if (!column) return null;
  return (
    <div role="region" className="home-columns bg-white px-5 py-12 text-slate-900 sm:px-6 md:py-16" aria-label="전문가 칼럼">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="home-columns-heading font-bold text-[#173968]">전문가 칼럼</h2>
            <p className="mt-2 break-keep text-base leading-7 text-slate-600">재범방지교육과 양형자료, 제대로 준비하기 위한 전문가의 이야기.</p>
          </div>
          <Link href={columnsPath} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#2457C5] hover:underline">전체 칼럼 보기</Link>
        </div>
        <ColumnListing column={column} home />
      </div>
    </div>
  );
}

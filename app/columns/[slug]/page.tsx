import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ColumnLink, ColumnReadEvents } from "@/app/components/columns/column-events";
import { columnHref, columnsPath, formatColumnDate, getColumns } from "@/lib/columns/catalog";

const site = "https://resetedu.kr";
const publisher = { "@type": "Organization", name: "리셋재범방지교육센터", url: site };
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getColumns()).map(({ slug }) => ({ slug }));
}

async function getColumn(params: Props["params"]) {
  const { slug } = await params;
  return (await getColumns()).find((column) => column.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const column = await getColumn(params);
  if (!column) notFound();
  const url = columnHref(column.slug);
  return {
    title: column.seoTitle,
    description: column.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article", url, title: column.seoTitle, description: column.description,
      images: [{ url: column.cover, alt: column.coverAlt }],
      publishedTime: column.publishedAt, modifiedTime: column.updatedAt, authors: [column.author],
    },
    twitter: { card: "summary_large_image", title: column.seoTitle, description: column.description, images: [column.cover] },
  };
}

function ColumnBody({ body }: { body: string }) {
  return body.split(/\n\s*\n/).map((block, index) => {
    const image = block.match(/^!\[([^\]]+)\]\((\/images\/[\w/.-]+)\)$/);
    if (image) return <figure key={index} className="my-9"><img src={image[2]} alt={image[1]} width={960} height={640} loading="lazy" className="mx-auto block h-auto max-h-[460px] w-full object-cover" /></figure>;
    if (block.startsWith("## ")) return <h2 key={index} className="mb-4 mt-10 break-keep text-xl font-bold leading-snug text-[#173968] md:text-2xl">{block.slice(3)}</h2>;
    if (block.startsWith("- ")) return <ul key={index} className="mb-5 list-disc space-y-2 pl-6">{block.split("\n").map((line) => <li key={line}>{line.slice(2)}</li>)}</ul>;
    return (
      <p key={index} className="mb-5">
        {block.split(/(\*{3}[^*]+\*{3}|\*{2}[^*]+\*{2})/).map((part, partIndex) => {
          if (partIndex % 2 === 0) return part;
          if (part.startsWith("***")) {
            return <strong key={partIndex} className="column-emphasis column-emphasis-key">{part.slice(3, -3)}</strong>;
          }
          return <strong key={partIndex} className="column-emphasis">{part.slice(2, -2)}</strong>;
        })}
      </p>
    );
  });
}

export default async function ColumnPage({ params }: Props) {
  const column = await getColumn(params);
  if (!column) notFound();
  const url = site + columnHref(column.slug);
  const schema = [
    { "@context": "https://schema.org", "@type": "Article", headline: column.title, description: column.description,
      datePublished: column.publishedAt, dateModified: column.updatedAt, image: site + column.cover,
      mainEntityOfPage: url, author: { "@type": "Organization", name: column.author }, publisher },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: site + "/" },
      { "@type": "ListItem", position: 2, name: "전문가 칼럼", item: site + columnsPath },
      { "@type": "ListItem", position: 3, name: column.title, item: url },
    ] },
  ];
  return (
    <main className="mx-auto max-w-[910px] px-5 pb-16 pt-9 sm:px-8 md:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <ColumnReadEvents slug={column.slug} />
      <nav aria-label="현재 위치" className="mb-5 flex gap-2 text-sm text-slate-600"><Link href="/">홈</Link><span aria-hidden="true">›</span><Link href={columnsPath}>전문가 칼럼</Link></nav>
      <article>
        <header className="mb-6 border-b border-slate-200 pb-6">
          <h1 className="break-keep text-[28px] font-bold leading-snug tracking-tight text-[#173968] md:text-[38px]">{column.title}</h1>
          <p className="mt-4 flex flex-wrap gap-x-3 text-sm text-slate-600"><span>{column.author}</span><time dateTime={column.publishedAt}>{formatColumnDate(column.publishedAt)}</time></p>
        </header>
        <img src={column.cover} alt={column.coverAlt} width={960} height={640} fetchPriority="high" className="mb-8 aspect-[3/2] w-full object-cover sm:aspect-[2/1]" />
        <div id="column-body" className="break-keep text-base leading-[1.9] text-slate-700 md:text-[17px]"><ColumnBody body={column.body} /></div>
        {column.slug === "importance-of-recidivism-prevention-education" && (
          <section className="mt-8 border-t border-slate-200 pt-5 text-sm leading-7 text-slate-600">
            <h2 className="font-bold text-[#173968]">공식 출처</h2>
            <p>대법원 양형위원회 양형기준의 ‘진지한 반성’ 정의를 참고했습니다.</p>
            <ul className="list-disc pl-5">
              <li><a className="underline" href="https://sc.scourt.go.kr/sc/krsc/criterion/criterion_03/sex_01.jsp">성범죄 양형기준</a></li>
              <li><a className="underline" href="https://sc.scourt.go.kr/sc/krsc/criterion/criterion_41/execution_disturbance_02.jsp">공무집행방해범죄 집행유예 기준</a></li>
            </ul>
          </section>
        )}
      </article>
      <section className="mt-10 border-y border-slate-200 bg-[#F7F9FC] px-5 py-7 sm:px-7">
        <h2 className="break-keep text-xl font-bold leading-snug text-[#173968]">수료증 한 장을 넘어, 진심 어린 반성과 변화의 과정을 담는 교육.</h2>
        <p className="mt-3 break-keep leading-7 text-slate-700">사건유형에 맞는 전문 재범방지교육을 통해 자신의 행동을 돌아보고, 재범방지를 위한 구체적인 변화의 과정을 준비해 보시기 바랍니다.</p>
        <ColumnLink href="/courses/" event="column_education_click" slug={column.slug} className="mt-5 inline-flex min-h-11 items-center rounded-md bg-[#2457C5] px-4 text-sm font-bold !text-white">내 사건에 맞는 교육과정 확인하기</ColumnLink>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-[#173968]">
          <Link href="/education-documents/" className="underline">교육 이수 후 발급자료 안내</Link>
          <Link href={columnsPath} className="underline">칼럼 목록으로 돌아가기</Link>
        </div>
      </section>
    </main>
  );
}

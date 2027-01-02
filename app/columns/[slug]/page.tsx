import type { Metadata } from "next";
import { shareImage } from "@/lib/seo/share-image";
import { getColumnSeo } from "@/lib/seo/column-seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ColumnLink, ColumnReadEvents } from "@/app/components/columns/column-events";
import { ColumnFigure } from "@/app/components/columns/column-figures";
import { columnHref, columnsPath, formatColumnDate, getColumns, getRelatedColumns, type Column } from "@/lib/columns/catalog";
import { getPlatformCourseBySlug } from "@/lib/course/platform-courses";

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
  const seo = getColumnSeo(column);
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article", url, title: seo.title, description: seo.description,
      images: [shareImage], locale: "ko_KR", siteName: "리셋재범방지교육센터",
      publishedTime: column.publishedAt, modifiedTime: column.updatedAt, authors: [column.author],
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [shareImage] },
  };
}

const sectionId = (heading: string, index: number) => "section-" + (heading.match(/^(\d{1,2})\./)?.[1] || String(index + 1).padStart(2, "0"));

function Inline({ text }: { text: string }) {
  return text.split(/(\*{3}[^*]+\*{3}|\*{2}[^*]+\*{2}|\[[^\]]+\]\((?:\/[\w/.-]*|https:\/\/[^)\s]+)\))/).map((part, index) => {
    if (index % 2 === 0) return part;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return link[2].startsWith("/") ? <Link key={index} href={link[2]} className="font-semibold text-[#2457C5] underline">{link[1]}</Link> : <a key={index} href={link[2]} className="underline" target="_blank" rel="noopener noreferrer">{link[1]}</a>;
    if (part.startsWith("***")) return <strong key={index} className="column-emphasis column-emphasis-key">{part.slice(3, -3)}</strong>;
    return <strong key={index} className="column-emphasis">{part.slice(2, -2)}</strong>;
  });
}

function ColumnTable({ block }: { block: string }) {
  const rows = block.split("\n").filter((line) => !/^\|[\s|:-]+\|$/.test(line)).map((line) => line.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
  const [head, ...body] = rows;
  // A short label column (순서, 과정명) shrinks to its content so long text has room.
  // Other two-column tables split evenly; wider tables size columns by content.
  // Tables with four or more columns keep a readable width on phones and scroll sideways.
  const firstMax = Math.max(...rows.map((row) => (row[0] || "").length));
  const restMax = Math.max(...rows.flatMap((row) => row.slice(1).map((cell) => cell.length)));
  const labelFirst = firstMax <= 10 && restMax > 20;
  const wide = head.length >= 4;
  const widthClass = (cellIndex: number) =>
    labelFirst && cellIndex === 0 ? "w-[1%] whitespace-nowrap" : head.length === 2 && !labelFirst ? "w-1/2" : "";
  return (
    <div className="column-table my-7 overflow-x-auto">
      {wide && <p className="mb-2 text-[13px] text-slate-500 md:hidden">표를 옆으로 밀면 전체 내용을 볼 수 있습니다.</p>}
      <table className={`${wide ? "min-w-[640px] md:min-w-0" : ""} w-full border-collapse text-left text-[15px] leading-7 md:text-base`}>
        <thead><tr>{head.map((cell, cellIndex) => <th key={cell} scope="col" className={`${widthClass(cellIndex)} break-keep border-b-2 border-[#173968] bg-[#F3F6FB] px-3 py-3 align-top font-bold text-[#173968] md:px-4`}>{cell}</th>)}</tr></thead>
        <tbody>{body.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex} className={`${widthClass(cellIndex)} break-keep border-b border-slate-200 px-3 py-3 align-top text-slate-800 md:px-4`}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Blocks({ text, slug, inDocument = false, startIndex = 0 }: { text: string; slug: string; inDocument?: boolean; startIndex?: number }) {
  let sectionIndex = startIndex;
  return text.split(/\n\s*\n/).map((raw, index) => {
    const block = raw.trim();
    const image = block.match(/^!\[([^\]]+)\]\((\/images\/[\w/.-]+)\)$/);
    if (image) return <figure key={index} className="my-9"><img src={image[2]} alt={image[1]} width={960} height={640} loading="lazy" className="mx-auto block h-auto max-h-[460px] w-full object-cover" /></figure>;
    const figure = block.match(/^\[\[figure:([\w-]+)\]\]$/);
    if (figure) return <ColumnFigure key={index} name={figure[1]} />;
    if (block === "[[sign]]") return (
      <div key={index} className="mt-10 space-y-3 text-right text-[16px] text-slate-800">
        <p>작성일:<span className="inline-block w-48 border-b border-slate-400 md:w-56">&nbsp;</span></p>
        <p>작성자:<span className="inline-block w-48 border-b border-slate-400 md:w-56">&nbsp;</span> (서명)</p>
      </div>
    );
    if (block.startsWith("[[button:")) return (
      <div key={index} className="my-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {block.split("\n").map((line) => line.match(/^\[\[button:(\/[\w/-]+)\|([^\]]+)\]\]$/)).filter((match) => match).map((match) => (
          <ColumnLink key={match![1]} href={match![1]} event="column_education_click" slug={slug} className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-[#173968] px-5 text-[16px] font-bold text-[#173968] hover:bg-[#F3F6FB]">{match![2]} →</ColumnLink>
        ))}
      </div>
    );
    const source = block.match(/^\[\[source:([^|]+)\|(https:\/\/[^\]]+)\]\]$/);
    if (source) return <p key={index} className="mb-5 break-keep text-[15px] leading-7 text-slate-600"><a href={source[2]} className="underline" target="_blank" rel="noopener noreferrer">{source[1]}</a></p>;
    if (block.startsWith("## ")) {
      const heading = block.slice(3);
      const id = sectionId(heading, sectionIndex++);
      return <h2 key={index} id={id} className="mb-4 mt-12 scroll-mt-24 break-keep text-xl font-bold leading-snug text-[#173968] md:text-2xl">{heading}</h2>;
    }
    if (block.startsWith("### ")) {
      return inDocument
        ? <h3 key={index} className="mb-8 text-center text-xl font-bold tracking-wide text-slate-900 md:text-2xl">{block.slice(4)}</h3>
        : <h3 key={index} className="mb-3 mt-8 break-keep text-lg font-bold leading-snug text-[#173968] md:text-xl">{block.slice(4)}</h3>;
    }
    if (inDocument && /^\*\*[^*]+\*\*$/.test(block)) return <h4 key={index} className="mb-2 mt-7 break-keep text-[17px] font-bold text-slate-900">{block.slice(2, -2)}</h4>;
    if (block.startsWith("> ")) return <blockquote key={index} className="my-6 border-l-4 border-[#173968] pl-5 text-[17px] font-semibold leading-9 text-[#173968]">{block.split("\n").map((line) => <p key={line}>{line.replace(/^>\s?/, "")}</p>)}</blockquote>;
    if (block.startsWith("|")) return <ColumnTable key={index} block={block} />;
    if (block.startsWith("- ")) return <ul key={index} className="mb-5 list-disc space-y-2 pl-6">{block.split("\n").map((line) => <li key={line}><Inline text={line.slice(2)} /></li>)}</ul>;
    if (block.startsWith("※ ")) return <p key={index} className="mb-5 break-keep text-[15px] leading-7 text-slate-600"><Inline text={block} /></p>;
    return <p key={index} className="mb-5"><Inline text={block} /></p>;
  });
}

function ColumnBody({ body, slug, toc = false }: { body: string; slug: string; toc?: boolean }) {
  const first = toc ? body.search(/^## /m) : -1;
  const intro = first > 0 ? body.slice(0, first) : "";
  const parts = body.slice(Math.max(first, 0)).split(/^:::document\n([\s\S]*?)\n:::$/m);
  let sections = 0;
  return (
    <>
      {intro && <Blocks text={intro} slug={slug} />}
      {intro && <TableOfContents body={body} />}
      {parts.map((part, index) => {
        if (index % 2 === 1) return (
          <section key={index} aria-label="작성 예시" className="column-document my-8 border border-slate-300 bg-[#FFFDF8] px-5 py-9 text-slate-800 sm:px-10 md:px-14 md:py-12">
            <Blocks text={part} slug={slug} inDocument />
          </section>
        );
        const start = sections;
        sections += (part.match(/^## /gm) || []).length;
        return <Blocks key={index} text={part} slug={slug} startIndex={start} />;
      })}
    </>
  );
}

function TableOfContents({ body }: { body: string }) {
  const headings = body.split(/\n\s*\n/).map((block) => block.trim()).filter((block) => block.startsWith("## ")).map((block) => block.slice(3));
  if (headings.length < 3) return null;
  return (
    <nav aria-label="목차" className="column-toc my-8 border-y border-slate-200 py-5">
      <p className="mb-3 text-[15px] font-bold text-[#173968]">목차</p>
      <ol className="space-y-2 text-[15px] leading-6 md:text-base">
        {headings.map((heading, index) => <li key={heading}><a href={"#" + sectionId(heading, index)} className="text-slate-700 hover:text-[#2457C5] hover:underline">{heading}</a></li>)}
      </ol>
    </nav>
  );
}

const courseIcons: Record<string, string> = {
  "dui-prevention": "/images/resetedu-course-20260721-dui.jpg",
  "hangover-driving-prevention": "/images/%EC%88%99%EC%B7%A8%EC%9A%B4%EC%A0%84icon.png",
};

function RelatedCourses({ column }: { column: Column }) {
  const courses = (column.relatedCourses || []).map((link) => ({ link, course: getPlatformCourseBySlug(link.slug) })).filter(({ course }) => course);
  if (!courses.length) return null;
  return (
    <section aria-labelledby="related-courses" className="mt-14 border-t-2 border-[#173968] pt-7">
      <h2 id="related-courses" className="text-xl font-bold text-[#173968] md:text-2xl">관련 교육과정 안내</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {courses.map(({ link, course }) => (
          <article key={link.slug} className="flex flex-col border border-slate-200 bg-white p-5 md:p-6">
            <div className="flex items-center gap-4">
              {courseIcons[link.slug] && <img src={courseIcons[link.slug]} alt="" aria-hidden="true" width={56} height={56} loading="lazy" className="h-14 w-14 shrink-0 rounded-full object-cover" />}
              <h3 className="break-keep text-lg font-bold text-[#173968]">{course!.title}</h3>
            </div>
            <p className="mt-4 flex-1 break-keep text-[16px] leading-7 text-slate-700">{link.description}</p>
            <ColumnLink href={"/courses/" + link.slug + "/"} event="column_education_click" slug={column.slug} className="mt-5 inline-flex min-h-12 items-center justify-center rounded-md bg-[#173968] px-5 text-[16px] font-bold !text-white hover:bg-[#10294d]">{link.cta}</ColumnLink>
          </article>
        ))}
      </div>
    </section>
  );
}

function References({ column }: { column: Column }) {
  if (!column.references?.length) return null;
  return (
    <section aria-labelledby="column-references" className="mt-12 border-t border-slate-200 pt-6">
      <h2 id="column-references" className="text-lg font-bold text-[#173968]">참고자료 및 출처</h2>
      <ul className="mt-3 space-y-2 text-[15px] leading-7 text-slate-700">
        {column.references.map((reference) => (
          <li key={reference.url} className="break-keep">
            <a href={reference.url} className="underline" target="_blank" rel="noopener noreferrer">{reference.title}</a>
            <span className="text-slate-600"> · {reference.publisher}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function RelatedColumns({ column }: { column: Column }) {
  const related = await getRelatedColumns(column);
  if (!related.length) return null;
  return (
    <section aria-labelledby="related-columns" className="mt-12 border-t border-slate-200 pt-6">
      <h2 id="related-columns" className="text-lg font-bold text-[#173968]">관련 전문가 칼럼</h2>
      <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
        {related.map((entry) => (
          <li key={entry.slug}>
            <ColumnLink href={columnHref(entry.slug)} event="column_click" slug={entry.slug} className="flex min-h-14 flex-col justify-center gap-1 py-4 hover:text-[#2457C5]">
              {entry.category && <span className="text-sm font-semibold text-[#2457C5]">{entry.category}</span>}
              <span className="break-keep text-[17px] font-bold leading-snug text-[#173968]">{entry.title}</span>
            </ColumnLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ColumnPage({ params }: Props) {
  const column = await getColumn(params);
  if (!column) notFound();
  const url = site + columnHref(column.slug);
  const guide = Boolean(column.relatedCourses?.length);
  const schema = [
    { "@context": "https://schema.org", "@type": "Article", headline: column.title, description: column.description,
      datePublished: column.publishedAt, dateModified: column.updatedAt, image: site + column.cover,
      mainEntityOfPage: url, author: { "@type": "Organization", name: column.author, url: site }, publisher,
      ...(guide ? { inLanguage: "ko-KR", ...(column.tags?.length ? { keywords: column.tags.join(", ") } : {}), ...(column.category ? { articleSection: column.category } : {}) } : {}) },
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
          {column.category && <p className="mb-3 text-[15px] font-bold text-[#2457C5]">{column.category}</p>}
          <h1 className="break-keep text-[28px] font-bold leading-snug tracking-tight text-[#173968] md:text-[38px]">{column.title}</h1>
          {column.subtitle && <p className="mt-3 break-keep text-lg leading-8 text-slate-700 md:text-xl">{column.subtitle}</p>}
          <p className="mt-4 flex flex-wrap gap-x-3 text-sm text-slate-600"><span>{column.author}</span><time dateTime={column.publishedAt}>{formatColumnDate(column.publishedAt)}</time></p>
        </header>
        {guide
          ? <img src={column.cover} alt={column.coverAlt} width={1600} height={900} fetchPriority="high" className="mb-8 aspect-video w-full object-cover" />
          : <img src={column.cover} alt={column.coverAlt} width={960} height={640} fetchPriority="high" className="mb-8 aspect-[3/2] w-full object-cover sm:aspect-[2/1]" />}
        <div id="column-body" className={guide ? "break-keep text-base leading-[1.85] text-slate-800 md:text-[17px]" : "break-keep text-base leading-[1.9] text-slate-700 md:text-[17px]"}><ColumnBody body={column.body} slug={column.slug} toc={column.toc} /></div>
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
      {guide ? (
        <>
          <RelatedCourses column={column} />
          <References column={column} />
          <RelatedColumns column={column} />
          <div className="mt-10 text-center">
            <Link href={columnsPath} className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-slate-300 px-6 text-[16px] font-bold text-[#173968] hover:border-[#173968]">← 전문가 칼럼 목록으로 돌아가기</Link>
          </div>
        </>
      ) : (
        <section className="mt-10 border-y border-slate-200 bg-[#F7F9FC] px-5 py-7 sm:px-7">
          <h2 className="break-keep text-xl font-bold leading-snug text-[#173968]">수료증 한 장을 넘어, 진심 어린 반성과 변화의 과정을 담는 교육.</h2>
          <p className="mt-3 break-keep leading-7 text-slate-700">사건유형에 맞는 전문 재범방지교육을 통해 자신의 행동을 돌아보고, 재범방지를 위한 구체적인 변화의 과정을 준비해 보시기 바랍니다.</p>
          <ColumnLink href="/courses/" event="column_education_click" slug={column.slug} className="mt-5 inline-flex min-h-11 items-center rounded-md bg-[#2457C5] px-4 text-sm font-bold !text-white">내 사건에 맞는 교육과정 확인하기</ColumnLink>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-[#173968]">
            <Link href="/education-documents/" className="underline">교육 이수 후 발급자료 안내</Link>
            <Link href={columnsPath} className="underline">칼럼 목록으로 돌아가기</Link>
          </div>
        </section>
      )}
    </main>
  );
}

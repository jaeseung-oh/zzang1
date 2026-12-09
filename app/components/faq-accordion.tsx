import Link from "next/link";
import type { FaqItem } from "@/lib/faq/faq-content";
import { COLUMNS_LINKED, isColumnHref } from "@/lib/columns/visibility";

// Native <details>/<summary> accordion: every question and answer is in the
// server-rendered HTML (readable by search engines and without JavaScript),
// the browser handles open/close, and keyboard users get it for free.
// Questions past `primaryCount` sit inside a "더 보기" <details>, which is
// also in the HTML.

function FaqEntry({ item: entry, headingLevel }: { item: FaqItem; headingLevel: "h3" | "h4" }) {
  const Heading = headingLevel;
  const item = COLUMNS_LINKED ? entry : { ...entry, links: entry.links?.filter((link) => !isColumnHref(link.href)) };
  return (
    <details className="group rounded-xl border border-[#D9E1EB] bg-white open:border-[#9FB4D1] open:shadow-[0_6px_20px_rgba(16,42,67,.06)]">
      <summary className="flex min-h-14 cursor-pointer list-none items-start gap-3 px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="mt-0.5 shrink-0 text-[15px] font-black text-[#2457C5]">Q</span>
        <Heading className="flex-1 break-keep text-[15px] font-black leading-6 text-[#102A43] sm:text-base">{item.question}</Heading>
        <span aria-hidden="true" className="mt-0.5 shrink-0 text-[#52657A] transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="grid gap-2.5 border-t border-[#E2E8F0] px-4 pb-5 pt-4 text-sm leading-7 text-[#334155] sm:px-5 sm:text-[15px]">
        {item.answer.map((paragraph) => (
          <p key={paragraph} className="break-keep">{paragraph}</p>
        ))}
        {item.links?.length ? (
          <ul className="mt-1 flex flex-wrap gap-2" aria-label="관련 안내">
            {item.links.map((link) => (
              <li key={link.href + link.label}>
                <Link href={link.href} className="inline-flex min-h-9 items-center rounded-lg border border-[#BFD1EA] bg-[#F5F8FC] px-3 text-[13px] font-bold text-[#173968] underline-offset-4 hover:underline">
                  {link.label} →
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </details>
  );
}

export default function FaqAccordion({
  items,
  primaryCount,
  moreLabel = "질문 더 보기",
  headingLevel = "h3",
}: {
  items: readonly FaqItem[];
  primaryCount?: number;
  moreLabel?: string;
  headingLevel?: "h3" | "h4";
}) {
  const visible = primaryCount ? items.slice(0, primaryCount) : items;
  const more = primaryCount ? items.slice(primaryCount) : [];
  return (
    <div className="grid gap-2.5">
      {visible.map((item) => <FaqEntry key={item.question} item={item} headingLevel={headingLevel} />)}
      {more.length ? (
        <details className="group/more">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-[#173968] bg-white px-4 text-sm font-black text-[#173968] [&::-webkit-details-marker]:hidden">
            <span className="group-open/more:hidden">{moreLabel} ({more.length})</span>
            <span className="hidden group-open/more:inline">질문 접기</span>
            <span aria-hidden="true" className="transition-transform group-open/more:rotate-180">▾</span>
          </summary>
          <div className="mt-2.5 grid gap-2.5">
            {more.map((item) => <FaqEntry key={item.question} item={item} headingLevel={headingLevel} />)}
          </div>
        </details>
      ) : null}
    </div>
  );
}

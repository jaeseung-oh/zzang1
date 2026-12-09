"use client";

import { useRef, useState } from "react";

export type CourseDocumentItem = {
  title: string;
  description: string;
};

export type CourseDocumentGroup = {
  id: "basic" | "advanced" | "counseling";
  tabLabel: string;
  title: string;
  note: string;
  footer: string;
  items: CourseDocumentItem[];
};

function DocumentCard({ item }: { item: CourseDocumentItem }) {
  const reflectionLead = "재범방지를 위해 실제로 어떤 노력을 실천하고 있는지 기록하는 자료";
  const reflectionParts = item.title === "재범방지 실천·성찰 일일기록지"
    ? item.description.split(reflectionLead)
    : null;
  return (
    <article className="rounded-xl border border-[#E2E8F0] bg-white p-4 [line-break:strict] [overflow-wrap:break-word] [word-break:keep-all] md:p-[18px]">
      <h4 className="text-[16px] font-bold leading-[1.4] text-[#102A43]">
        {item.title}
      </h4>
      <p className="mt-1.5 text-[14px] font-normal leading-[1.6] text-[#475569] md:text-[15px]">
        {reflectionParts ? <>{reflectionParts[0]}<strong className="font-bold text-[#334155]">{reflectionLead}</strong>{reflectionParts[1]}</> : item.description}
      </p>
    </article>
  );
}

export default function CourseDocumentGallery({
  groups,
}: {
  groups: CourseDocumentGroup[];
}) {
  const [activeId, setActiveId] = useState<CourseDocumentGroup["id"]>("basic");
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const active = groups.find((group) => group.id === activeId) || groups[0];

  function selectGroup(id: CourseDocumentGroup["id"]) {
    setActiveId(id);
    setCurrentIndex(0);
    requestAnimationFrame(() =>
      scrollerRef.current?.scrollTo({ left: 0, behavior: "smooth" }),
    );
  }

  function syncIndex() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const cards = Array.from(
      scroller.querySelectorAll<HTMLElement>("[data-document-card]"),
    );
    if (!cards.length) return;
    const nearest = cards.reduce(
      (best, card, index) =>
        Math.abs(card.offsetLeft - scroller.scrollLeft) <
        Math.abs(cards[best].offsetLeft - scroller.scrollLeft)
          ? index
          : best,
      0,
    );
    setCurrentIndex(nearest);
  }

  return (
    <>
      <div className="md:hidden">
        <div
          className="grid grid-cols-3 gap-1.5"
          role="tablist"
          aria-label="제공서류 과정 선택"
        >
          {groups.map((group) => {
            const selected = group.id === active.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`documents-${group.id}`}
                onClick={() => selectGroup(group.id)}
                className={`min-h-12 rounded-xl px-1.5 py-2 text-[13px] font-bold leading-[1.3] ${selected ? "bg-[#164E7A] text-white" : "bg-[#F1F5F9] text-[#475569]"}`}
              >
                {group.tabLabel}
              </button>
            );
          })}
        </div>
        <div id={`documents-${active.id}`} role="tabpanel" className="mt-4">
          <p className="break-keep text-[14px] font-semibold leading-6 text-[#24547A]">
            {active.note}
          </p>
          <div
            ref={scrollerRef}
            onScroll={syncIndex}
            className="-mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto scroll-smooth px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {active.items.map((item) => (
              <div
                key={item.title}
                data-document-card
                className="w-[84%] shrink-0 snap-start"
              >
                <DocumentCard item={item} />
              </div>
            ))}
          </div>
          <div
            className="mt-2 flex items-center justify-center gap-3"
            aria-live="polite"
          >
            <span className="text-[13px] font-semibold text-[#64748B]">
              {currentIndex + 1} / {active.items.length}
            </span>
            <div className="flex gap-1.5" aria-hidden="true">
              {active.items.map((item, index) => (
                <span
                  key={item.title}
                  className={`h-1.5 rounded-full transition-all ${index === currentIndex ? "w-5 bg-[#164E7A]" : "w-1.5 bg-[#CBD5E1]"}`}
                />
              ))}
            </div>
          </div>
          <p className="mt-3 break-keep text-[13px] leading-[1.6] text-[#64748B]">
            {active.footer}
          </p>
        </div>
      </div>

      <div className="hidden gap-10 md:grid">
        {groups.map((group) => (
          <section key={group.id}>
            <div className="border-b border-slate-200 pb-4">
              <h3 className="text-[19px] font-bold text-[#102A43]">
                {group.title}
              </h3>
              <p className="mt-2 text-sm font-semibold text-[#24547A]">
                {group.note}
              </p>
            </div>
            <div className="mt-4 grid items-start gap-3 lg:grid-cols-2">
              {group.items.map((item) => (
                <DocumentCard key={item.title} item={item} />
              ))}
            </div>
            <p className="mt-3 break-keep text-[13px] leading-6 text-[#64748B]">
              {group.footer}
            </p>
          </section>
        ))}
      </div>
    </>
  );
}

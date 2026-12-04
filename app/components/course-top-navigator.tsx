"use client";

import Link from "next/link";
import { useRef } from "react";
import { formatApplicationKrw } from "@/lib/course/application-products";

type CourseLink = {
  slug: string;
  title: string;
};

type ProductLink = {
  id: string;
  title: string;
  price: number;
  tier: "basic" | "advanced" | "counseling";
};

export default function CourseTopNavigator({
  courses,
  currentSlug,
  products,
}: {
  courses: CourseLink[];
  currentSlug: string;
  products: ProductLink[];
}) {
  const courseMenuRef = useRef<HTMLDetailsElement>(null);

  function closeCurrentCourseMenu() {
    if (courseMenuRef.current) courseMenuRef.current.open = false;
  }

  function moveToProduct(productId: string) {
    const target = document.getElementById(`course-product-${productId}`);
    if (!target) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
      inline: "nearest",
    });
    target.focus({ preventScroll: true });
  }

  return (
    <nav className="mb-7 grid gap-3 lg:hidden" aria-label="교육과정 및 상품 선택">
      <details
        ref={courseMenuRef}
        className="group overflow-hidden rounded-xl border border-[#C9D8E8] bg-white shadow-[0_5px_18px_rgba(15,23,42,.04)]"
      >
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-black text-[#102A43] marker:content-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#2563EB]/20">
          <span>교육과정 변경</span>
          <span className="flex shrink-0 items-center gap-2 text-xs text-[#475569] sm:text-sm">
            전체 {courses.length}개 과정
            <span className="transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
          </span>
        </summary>
        <div className="max-h-[22rem] overflow-y-auto border-t border-[#E2E8F0] p-2 sm:grid sm:grid-cols-2" role="list">
          {courses.map((item) => {
            const isCurrent = item.slug === currentSlug;
            const className = `flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-bold leading-5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 sm:text-sm ${isCurrent ? "bg-[#EAF0F7] text-[#173968]" : "text-[#334155] hover:bg-[#F5F8FC]"}`;
            return isCurrent ? (
              <button
                key={item.slug}
                type="button"
                className={className}
                onClick={closeCurrentCourseMenu}
                aria-current="page"
                role="listitem"
              >
                <span>{item.title}</span>
                <span className="shrink-0 text-[11px] text-[#176B68]">현재 과정</span>
              </button>
            ) : (
              <Link
                key={item.slug}
                href={`/courses/${item.slug}/`}
                className={className}
                role="listitem"
              >
                {item.title}
              </Link>
            );
          })}
        </div>
      </details>

      <div className="grid grid-cols-3 gap-1.5 sm:gap-2" aria-label="상품카드로 이동">
        {products.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => moveToProduct(product.id)}
            className={`flex min-h-[74px] min-w-0 flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/25 sm:min-h-[78px] sm:px-3 ${product.tier === "counseling" ? "border-[#B8924F] bg-[#10213F] text-white shadow-[0_6px_18px_rgba(16,33,63,.14)]" : product.tier === "advanced" ? "border-[#B9CCE0] bg-[#EAF0F7] text-[#173968]" : "border-[#D7E0EA] bg-white text-[#334155]"}`}
            aria-label={`${product.title} ${formatApplicationKrw(product.price)} 상품카드로 이동`}
          >
            <span className={`break-keep text-[11px] font-black leading-4 sm:text-sm ${product.tier === "counseling" ? "text-[#F6D892]" : ""}`}>
              {product.tier === "basic" ? "기본과정" : product.tier === "advanced" ? "심화과정" : "심리상담 종합과정"}
            </span>
            <span className="mt-1 whitespace-nowrap text-[13px] font-black leading-5 sm:text-base">
              {formatApplicationKrw(product.price)}
            </span>
            <span className={`mt-0.5 hidden text-[10px] font-bold sm:block ${product.tier === "counseling" ? "text-[#E9DDBD]" : "text-[#64748B]"}`}>
              해당 상품 보기 ↓
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}

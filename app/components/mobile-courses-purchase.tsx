"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  productTierCardClass,
  productTierDescriptionClass,
  productTierPriceClass,
  productTierTitleClass,
  selectedTierClass,
  type ProductTier,
} from "./product-tier-styles";

export type MobileCourseProduct = {
  id: string;
  title: string;
  price: number;
  planId?: string;
  includes: string[];
  href: string;
};

export type MobileCourseOption = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  summary?: string;
  products: MobileCourseProduct[];
};

const priorityIds = [
  "dui",
  "sexual-offense-prevention",
  "digital-sexual-crime-prevention",
  "violence-prevention",
  "fraud-prevention",
  "prostitution-prevention",
  "voice-phishing-prevention",
  "gambling-relapse-prevention",
];

export function CourseIcon({ id }: { id: string }) {
  const paths: Record<string, ReactNode> = {
    dui: (
      <>
        <path d="M5 15l1.5-5h11l1.5 5M6 15h12v4H6z" />
        <circle cx="8" cy="18" r="1" />
        <circle cx="16" cy="18" r="1" />
      </>
    ),
    "sexual-offense-prevention": (
      <>
        <path d="M12 3 19 6v5c0 4.4-2.8 7.8-7 10-4.2-2.2-7-5.6-7-10V6z" />
        <path d="m9 12 2 2 4-5" />
      </>
    ),
    "digital-sexual-crime-prevention": (
      <>
        <path d="M3 8h4l2-3h6l2 3h4v12H3z" />
        <circle cx="12" cy="13" r="3" />
        <path d="m4 3 16 19" />
      </>
    ),
    "violence-prevention": (
      <>
        <path d="M7 12V7a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5c0 4-2.5 7-7 7-4 0-7-2.5-7-6v-2a1.5 1.5 0 0 1 2-1z" />
      </>
    ),
    "fraud-prevention": (
      <>
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" />
        <path d="m9 9 1.5 1.5L13 8" />
      </>
    ),
    "prostitution-prevention": (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3 20c.5-4 2.5-6 6-6s5.5 2 6 6M14 15c3-.5 5 1 6 4" />
      </>
    ),
    "voice-phishing-prevention": (
      <>
        <path d="M7 3h3l1.5 4-2 1.5a15 15 0 0 0 6 6l1.5-2 4 1.5v3c0 2-1.5 4-4 4C9 20 4 15 3 7c0-2.5 2-4 4-4z" />
      </>
    ),
    "gambling-relapse-prevention": (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <circle cx="8" cy="8" r=".7" />
        <circle cx="16" cy="8" r=".7" />
        <circle cx="12" cy="12" r=".7" />
        <circle cx="8" cy="16" r=".7" />
        <circle cx="16" cy="16" r=".7" />
      </>
    ),
    "drug-rehab-prevention": (
      <>
        <path d="M6 18a4.2 4.2 0 0 1 0-6l6-6a4.2 4.2 0 0 1 6 6l-6 6a4.2 4.2 0 0 1-6 0Z" />
        <path d="m9 9 6 6" />
      </>
    ),
    "digital-crime": (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4m-2-13-2 2 2 2m4-4 2 2-2 2" />
      </>
    ),
    "unlicensed-driving-prevention": (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8" cy="10" r="1.5" />
        <path d="M5.5 15h5m3-5h4m-3 3 5 5m0-5-5 5" />
      </>
    ),
    "hangover-driving-prevention": (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    "reckless-retaliatory-driving-prevention": (
      <>
        <path d="M4 15a8 8 0 0 1 16 0" />
        <path d="m12 15 4-5M7 18h10" />
      </>
    ),
    "defamation-insult-prevention": (
      <>
        <path d="M4 4h16v13H9l-5 4z" />
        <path d="M12 8v4M12 15h.01" />
      </>
    ),
    "legal-compliance-awareness": (
      <>
        <path d="M12 3v18M5 7h14M5 7l-3 6h6zM19 7l-3 6h6zM8 21h8" />
      </>
    ),
    "obstruction-public-duty-prevention": (
      <>
        <path d="M6 18h12M4 21h16M7 15v-4a5 5 0 0 1 10 0v4zM12 2v2M3 6l2 2m16-2-2 2" />
      </>
    ),
    "gambling-venue-prevention": (
      <>
        <path d="M3 10h18l-2-5H5zM5 10v10h14V10M9 15l3-3 3 3-3 3z" />
      </>
    ),
    "corporate-crime-prevention": (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V4h8v3M3 12a21 21 0 0 0 18 0m-9 1v3" />
      </>
    ),
    "property-crime-prevention": (
      <>
        <rect x="4" y="4" width="16" height="15" rx="2" />
        <path d="M7 19v2m10-2v2M8 11h1m6-3v6" />
        <circle cx="12" cy="11" r="3" />
      </>
    ),
    "school-violence-prevention": (
      <>
        <path d="m3 8 9-5 9 5-9 5zM6 10v6c3 3 9 3 12 0v-6m3-2v7" />
      </>
    ),
    "domestic-violence-prevention": (
      <>
        <path d="m3 11 9-8 9 8M5 10v10h14V10" />
        <path d="m12 17-3-3a1.5 1.5 0 0 1 3-1 1.5 1.5 0 0 1 3 1z" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6 fill-none stroke-current"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[id] ?? <path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zm0 0v15" />}
    </svg>
  );
}

function productKind(product: MobileCourseProduct) {
  if (product.planId === "family-counseling") return "family";
  if (product.planId === "counseling" || product.id.includes("counseling"))
    return "counseling";
  if (
    product.planId === "advanced" ||
    product.planId === "premium" ||
    product.id.endsWith("advanced") ||
    product.id.endsWith("premium")
  )
    return "advanced";
  return "basic";
}

function matchesPlan(product: MobileCourseProduct, plan: string | null) {
  return plan === "basic"
    ? productKind(product) === "basic"
    : plan === "advanced"
      ? productKind(product) === "advanced"
      : plan === "counseling"
        ? productKind(product) === "counseling"
        : false;
}

function productPresentation(product: MobileCourseProduct) {
  const kind = productKind(product);
  if (kind === "family")
    return {
      title: "가족참여 종합과정",
      summary: "심리상담 종합 전체 + 가족교육 및 실천자료",
    };
  if (kind === "counseling")
    return {
      title: "심리상담 종합과정",
      summary: "심화 전체 + 개별 상담 + 상담의견서·기관탄원서",
    };
  if (kind === "advanced")
    return {
      title: "심화이수과정",
      summary: "기본 전체 + 추가 교육 및 이수자료",
    };
  return { title: "기본 수료과정", summary: "교육 수료증 + 기본 실천자료" };
}

function won(value: number) {
  return value.toLocaleString("ko-KR") + "원";
}

export default function MobileCoursesPurchase({
  courses,
}: {
  courses: MobileCourseOption[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );
  const [preferredPlan, setPreferredPlan] = useState<string | null>(null);
  const selectionHeadingRef = useRef<HTMLHeadingElement>(null);

  const orderedCourses = useMemo(
    () =>
      [...courses].sort((a, b) => {
        const aIndex = priorityIds.indexOf(a.id);
        const bIndex = priorityIds.indexOf(b.id);
        return (aIndex < 0 ? 99 : aIndex) - (bIndex < 0 ? 99 : bIndex);
      }),
    [courses],
  );
  const selectedCourse =
    courses.find((course) => course.id === selectedCategoryId) || null;
  const selectedProduct =
    selectedCourse?.products.find(
      (product) => product.id === selectedProductId,
    ) || null;

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const category = params.get("category");
      const plan = params.get("plan");
      const validPlan = ["basic", "advanced", "counseling"].includes(plan || "")
        ? plan
        : null;
      const course = courses.find((item) => item.id === category) || null;
      if (course) {
        window.location.replace(`/courses/${course.slug}/`);
        return;
      }
      setPreferredPlan(validPlan);
      setSelectedCategoryId(null);
      setSelectedProductId(null);
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [courses]);

  function focusSelection() {
    window.requestAnimationFrame(() => {
      selectionHeadingRef.current?.focus({ preventScroll: true });
      selectionHeadingRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function chooseCourse(courseId: string) {
    const course = courses.find((item) => item.id === courseId);
    setSelectedCategoryId(courseId);
    setSelectedProductId(
      course?.products.find((product) => matchesPlan(product, preferredPlan))
        ?.id || null,
    );
    const planQuery = preferredPlan
      ? `&plan=${encodeURIComponent(preferredPlan)}`
      : "";
    window.history.pushState(
      {},
      "",
      `/courses/?category=${encodeURIComponent(courseId)}${planQuery}`,
    );
    focusSelection();
  }

  function showCourseGrid() {
    setSelectedCategoryId(null);
    setSelectedProductId(null);
    window.history.pushState(
      {},
      "",
      preferredPlan
        ? `/courses/?plan=${encodeURIComponent(preferredPlan)}`
        : "/courses/",
    );
    window.requestAnimationFrame(() =>
      window.scrollTo({ top: 0, behavior: "smooth" }),
    );
  }

  if (!selectedCourse) {
    const visibleCourses = expanded
      ? orderedCourses
      : orderedCourses.slice(0, 8);
    return (
      <section
        className="min-h-screen bg-[#F5F7FA] px-4 pb-10 pt-6 md:hidden"
        aria-labelledby="mobile-courses-title"
      >
        <div className="mx-auto max-w-[430px]">
          <p className="text-xs font-black text-[#23476C]">
            온라인 재범방지교육
          </p>
          {/* h2: this list is hidden on first load (course-premium.css); the course finder holds the page h1. */}
          <h2
            id="mobile-courses-title"
            className="mt-1.5 text-[25px] font-black leading-tight tracking-[-0.025em] text-[#16243A]"
          >
            교육과정 선택
          </h2>
          <p className="mt-2 text-sm leading-[1.5] text-[#627188]">
            해당하는 사건유형을 선택해 주세요.
          </p>
          <div
            className="mt-5 grid grid-cols-2 gap-2.5"
            role="list"
            aria-label="사건유형 선택"
          >
            {visibleCourses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}/`}
                className="flex h-[88px] min-w-0 flex-col items-center justify-center gap-2 rounded-[14px] border border-[#DFE5EC] bg-white px-2 text-center text-[#23476C] transition active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#23476C]/15"
                role="listitem"
              >
                <CourseIcon id={course.id} />
                <span className="line-clamp-2 break-keep text-[13px] font-bold leading-[1.35] text-[#16243A]">
                  {course.shortTitle}
                </span>
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-[#C8D4E0] bg-white px-4 text-sm font-bold text-[#23476C]"
          >
            {expanded ? "교육과정 접기" : "전체 교육과정 더 보기"}
          </button>
          <details className="mt-5 rounded-xl border border-[#DFE5EC] bg-white px-4 py-3">
            <summary className="cursor-pointer text-sm font-bold text-[#23476C]">
              교육과정 이용안내
            </summary>
            <p className="mt-3 break-keep text-xs leading-5 text-[#627188]">
              사건유형과 필요한 교육 범위를 선택한 뒤 회원가입·결제하고
              온라인으로 수강합니다. 수료 후 과정에 포함된 자료를 확인할 수
              있습니다.
            </p>
          </details>
        </div>
      </section>
    );
  }

  return (
    <section
      className="min-h-screen bg-[#F5F7FA] px-4 pb-[calc(104px+env(safe-area-inset-bottom))] pt-5 md:hidden"
      aria-labelledby="selected-mobile-course-title"
    >
      <div className="mx-auto max-w-[430px]">
        <button
          type="button"
          onClick={showCourseGrid}
          className="flex min-h-11 items-center text-sm font-bold text-[#23476C]"
        >
          ← 교육유형 변경
        </button>
        <h1
          ref={selectionHeadingRef}
          tabIndex={-1}
          id="selected-mobile-course-title"
          className="scroll-mt-24 break-keep text-[24px] font-black leading-[1.3] tracking-[-0.025em] text-[#16243A] outline-none"
        >
          {selectedCourse.title}
        </h1>
        <p className="mt-5 text-lg font-black text-[#16243A]">
          필요한 과정을 선택하세요
        </p>
        <div
          className="mt-3 grid gap-2.5"
          role="radiogroup"
          aria-label={`${selectedCourse.shortTitle} 상품 선택`}
        >
          {selectedCourse.products.map((product) => {
            const checked = selectedProductId === product.id;
            const presentation = productPresentation(product);
            const productType = productKind(product);
            const tier: ProductTier =
              productType === "counseling" || productType === "family"
                ? "counseling"
                : productType;
            return (
              <button
                key={product.id}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setSelectedProductId(product.id)}
                className={`grid min-h-[88px] w-full grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] p-[14px] text-left transition focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 ${productTierCardClass[tier]} ${selectedTierClass(checked)}`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white ${checked ? "border-[#2563EB]" : tier === "counseling" ? "border-[#D4B174]" : "border-[#B9C6D6]"}`}
                >
                  {checked ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <strong
                    className={`block break-keep text-[15px] leading-5 ${productTierTitleClass[tier]}`}
                  >
                    {presentation.title}
                  </strong>
                  <span
                    className={`mt-1 block break-keep text-[12px] leading-[1.45] ${productTierDescriptionClass[tier]}`}
                  >
                    {presentation.summary}
                  </span>
                </span>
                <strong
                  className={`whitespace-nowrap text-[17px] ${productTierPriceClass[tier]}`}
                >
                  {won(product.price)}
                </strong>
              </button>
            );
          })}
        </div>

        {selectedProduct ? (
          <details className="mt-4 rounded-[14px] border border-[#C8D4E0] bg-white p-4">
            <summary className="cursor-pointer break-keep text-sm font-black text-[#23476C]">
              선택한 과정의 제공내용 자세히 보기
            </summary>
            <div className="mt-4 border-t border-[#DFE5EC] pt-4">
              <h2 className="text-sm font-black text-[#16243A]">
                {productPresentation(selectedProduct).title} 전체 구성
              </h2>
              <ul className="mt-2.5 grid gap-2 text-[13px] leading-5 text-[#526071]">
                {selectedProduct.includes.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="font-black text-[#23476C]">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              {productKind(selectedProduct) === "counseling" ||
              productKind(selectedProduct) === "family" ? (
                <p className="mt-3 rounded-lg bg-[#FFF8E8] p-3 text-xs font-semibold leading-5 text-[#6F5528]">
                  상담의견서와 기관탄원서는 실제 상담 완료 및 담당자의 내용 검토
                  후 작성·발급됩니다.
                </p>
              ) : null}
            </div>
          </details>
        ) : (
          <p className="mt-4 rounded-xl border border-[#DFE5EC] bg-white px-4 py-3 text-center text-sm font-semibold text-[#627188]">
            과정을 선택하면 제공내용과 신청 버튼을 확인할 수 있습니다.
          </p>
        )}

        <Link
          href={`/courses/${selectedCourse.slug}/`}
          className="mt-4 flex min-h-11 items-center justify-center text-sm font-bold text-[#23476C] underline underline-offset-4"
        >
          {selectedCourse.shortTitle} 교육 상세보기
        </Link>
      </div>

      {selectedProduct ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0B172A] px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 text-white shadow-[0_-12px_30px_rgba(11,23,42,0.2)]">
          <div className="mx-auto grid max-w-[430px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-300">
                {productPresentation(selectedProduct).title}
              </p>
              <p className="mt-0.5 text-lg font-black text-white">
                {won(selectedProduct.price)}
              </p>
            </div>
            <Link
              href={selectedProduct.href}
              className="flex min-h-14 items-center justify-center rounded-xl bg-[#D4B174] px-5 text-sm font-black !text-[#0B172A]"
            >
              선택한 과정 신청하기
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}

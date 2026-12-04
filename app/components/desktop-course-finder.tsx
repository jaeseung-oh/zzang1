"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CourseIcon,
  type MobileCourseOption,
  type MobileCourseProduct,
} from "./mobile-courses-purchase";
import {
  productTierButtonClass,
  productTierCardClass,
  productTierDescriptionClass,
  productTierPriceClass,
  productTierTitleClass,
  type ProductTier,
} from "./product-tier-styles";

function kind(product: MobileCourseProduct) {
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

function presentation(product: MobileCourseProduct) {
  const productKind = kind(product);
  if (productKind === "family")
    return ["가족참여 종합과정", "심리상담 종합과정과 가족교육·실천자료"];
  if (productKind === "counseling")
    return ["심리상담 종합과정", "심화이수과정 전체와 전문상담·맞춤형 문서"];
  if (productKind === "advanced")
    return ["심화이수과정", "기본 수료과정 전체와 추가 교육·이수자료"];
  return ["기본 수료과정", "온라인 재범방지교육과 기본 수료자료"];
}

function won(price: number) {
  return price.toLocaleString("ko-KR") + "원";
}

function representativeItems(product: MobileCourseProduct) {
  const productKind = kind(product);
  if (productKind === "family")
    return ["심리상담 종합과정 전체", "가족교육", "가족 실천자료"];
  if (productKind === "counseling")
    return ["심화이수과정 전체", "서면 또는 유선상담", "상담의견서·기관탄원서"];
  if (productKind === "advanced")
    return [
      "기본 수료과정 전체",
      "인지행동기반 교육 및 이수자료",
      "준법의식 교육 및 추가 학습자료",
    ];
  return ["해당 교육 수료증", "재발방지계획서", "실천계획서·서약서"];
}

function ProductCard({
  product,
  expanded,
  preferred,
  onToggle,
}: {
  product: MobileCourseProduct;
  expanded: boolean;
  preferred: boolean;
  onToggle: () => void;
}) {
  const [title, summary] = presentation(product);
  const productKind = kind(product);
  const family = productKind === "family";
  const tier: ProductTier =
    productKind === "counseling" || family ? "counseling" : productKind;
  return (
    <article
      className={`flex h-full flex-col rounded-2xl p-5 ${productTierCardClass[tier]} ${family ? "md:col-span-2 xl:col-span-3 xl:grid xl:grid-cols-[1fr_1.25fr_210px] xl:items-center xl:gap-6" : ""} ${preferred ? "ring-[3px] ring-[#2563EB] ring-offset-2 ring-offset-[#F5F7FA]" : ""}`}
    >
      <div>
        {preferred ? (
          <p
            className={`text-xs font-black tracking-[.1em] ${tier === "counseling" ? "text-[#D4B174]" : "text-[#2563EB]"}`}
          >
            요청한 교육수준
          </p>
        ) : null}
        <h3
          className={`mt-2 text-[19px] font-black ${productTierTitleClass[tier]}`}
        >
          {title}
        </h3>
        <p
          className={`mt-3 text-[30px] font-black tracking-[-.03em] ${productTierPriceClass[tier]}`}
        >
          {won(product.price)}
        </p>
        <p
          className={`mt-3 break-keep text-sm font-semibold leading-6 ${productTierDescriptionClass[tier]}`}
        >
          {summary}
        </p>
      </div>
      <ul
        className={`${family ? "mt-4 xl:mt-0" : "mt-5"} grid gap-2.5 text-sm font-semibold leading-5 ${productTierDescriptionClass[tier]}`}
      >
        {representativeItems(product).map((item) => (
          <li key={item} className="flex gap-2">
            <span
              className={`font-black ${tier === "counseling" ? "text-[#D4B174]" : "text-[#23476C]"}`}
            >
              ✓
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <div className={family ? "mt-5 xl:mt-0" : "mt-auto pt-6"}>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggle}
          className={`flex min-h-11 w-full items-center justify-center rounded-[10px] border px-3 text-sm font-black ${tier === "counseling" ? "border-[#D4B174]/60 bg-transparent text-[#111827]" : "border-[#C8D4E0] bg-white text-[#23476C]"}`}
        >
          {expanded ? "제공자료 접기" : "제공자료 자세히 보기"}
        </button>
        <Link
          href={product.href}
          className={`mt-2.5 flex min-h-[50px] w-full items-center justify-center rounded-[10px] px-4 text-sm font-black transition ${productTierButtonClass[tier]}`}
        >
          이 과정 신청하기
        </Link>
      </div>
      {expanded ? (
        <div
          className={`mt-5 border-t pt-4 xl:col-span-3 ${tier === "counseling" ? "border-white/15" : "border-[#DFE5EC]"}`}
          aria-live="polite"
        >
          <h4 className={`text-sm font-black ${productTierTitleClass[tier]}`}>
            {title} 전체 제공내용
          </h4>
          <ul
            className={`mt-3 grid gap-x-6 gap-y-2 text-sm leading-6 sm:grid-cols-2 ${productTierDescriptionClass[tier]}`}
          >
            {product.includes.map((item) => (
              <li key={item} className="flex gap-2">
                <span
                  className={`font-black ${tier === "counseling" ? "text-[#D4B174]" : "text-[#23476C]"}`}
                >
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {productKind === "counseling" || family ? (
            <p className="mt-4 rounded-xl border border-[#D4B174]/35 bg-white/5 p-3 text-xs font-semibold leading-5 text-[#E2C48B]">
              상담의견서와 기관탄원서는 실제 상담 완료 및 담당자의 내용 검토 후
              작성·발급됩니다.
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export default function DesktopCourseFinder({
  courses,
  premiumContent,
}: {
  courses: MobileCourseOption[];
  premiumContent: ReactNode;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(
    null,
  );
  const [searchKeyword, setSearchKeyword] = useState("");
  const [preferredPlan, setPreferredPlan] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const selected = courses.find((course) => course.id === selectedId) || null;
  const filtered = useMemo(
    () =>
      courses.filter((course) =>
        `${course.shortTitle} ${course.title}`
          .toLowerCase()
          .includes(searchKeyword.trim().toLowerCase()),
      ),
    [courses, searchKeyword],
  );

  useEffect(() => {
    const sync = () => {
      const params = new URLSearchParams(window.location.search);
      const category = params.get("category");
      const plan = params.get("plan");
      const linkedCourse = courses.find((course) => course.id === category);
      if (linkedCourse) {
        window.location.replace(`/courses/${linkedCourse.slug}/`);
        return;
      }
      setPreferredPlan(
        ["basic", "advanced", "counseling"].includes(plan || "") ? plan : null,
      );
      setSelectedId(null);
      setExpandedProductId(null);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [courses]);

  function selectCourse(id: string) {
    setSelectedId(id);
    setExpandedProductId(null);
    const planQuery = preferredPlan
      ? `&plan=${encodeURIComponent(preferredPlan)}`
      : "";
    window.history.pushState(
      {},
      "",
      `/courses/?category=${encodeURIComponent(id)}${planQuery}`,
    );
    window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function clearSelection() {
    setSelectedId(null);
    setExpandedProductId(null);
    window.history.pushState(
      {},
      "",
      preferredPlan
        ? `/courses/?plan=${encodeURIComponent(preferredPlan)}`
        : "/courses/",
    );
  }

  return (
    <div className="course-catalog-shell">
      <section className="bg-[#0B172A] px-6 py-11 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-black tracking-[.16em] text-[#D4B174]">
            RESET EDUCATION
          </p>
          <h1 className="mt-3 text-[34px] font-black leading-tight">
            나에게 맞는 재범방지교육을 선택하세요
          </h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-7 text-slate-300">
            사건유형을 선택하고 기본·심화·심리상담 종합과정의 제공내용과 가격을
            비교할 수 있습니다.
          </p>
        </div>
      </section>
      <section className="course-catalog-section px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
        <div id="course-catalog" className="course-catalog-layout mx-auto max-w-7xl">
          <aside
            className="hidden self-start rounded-2xl border border-[#DFE5EC] bg-white p-4 lg:block"
            aria-label="교육유형 선택"
          >
            <h2 className="text-lg font-black">교육유형 선택</h2>
            <label className="mt-4 block">
              <span className="sr-only">교육명 검색</span>
              <input
                type="search"
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                placeholder="교육명 검색"
                className="min-h-11 w-full rounded-xl border border-[#C8D4E0] bg-[#F8FAFC] px-3 text-sm outline-none focus:border-[#23476C] focus:ring-4 focus:ring-[#23476C]/10"
              />
            </label>
            <div className="mt-3 max-h-[570px] space-y-1 overflow-y-auto pr-1">
              {filtered.map((course) => {
                const active = selectedId === course.id;
                return (
                  <Link
                    key={course.id}
                    href={`/courses/${course.slug}/`}
                    title={course.summary}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-r-xl border-l-[3px] px-3 py-2 text-left text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-[#23476C]/20 ${active ? "border-[#23476C] bg-[#EBF1F7] text-[#23476C]" : "border-transparent text-[#405065] hover:bg-[#F5F7FA]"}`}
                  >
                    <CourseIcon id={course.id} />
                    <span className="break-keep">{course.shortTitle}</span>
                  </Link>
                );
              })}
              {!filtered.length ? (
                <p className="px-2 py-6 text-center text-sm text-[#627188]">
                  검색 결과가 없습니다.
                </p>
              ) : null}
            </div>
          </aside>
          <div className="min-w-0">
            {!selected ? (
              <>
                <div className="course-catalog-mobile lg:hidden">
                  <h2 className="text-2xl font-black">교육유형 선택</h2>
                  <p className="mt-2 text-sm text-[#627188]">
                    해당하는 사건유형을 선택해 주세요.
                  </p>
                  <input
                    type="search"
                    value={searchKeyword}
                    onChange={(event) => setSearchKeyword(event.target.value)}
                    placeholder="교육명 검색"
                    aria-label="교육명 검색"
                    className="mt-5 min-h-11 w-full rounded-xl border border-[#C8D4E0] bg-white px-4 text-sm outline-none focus:border-[#23476C]"
                  />
                  <div className="course-catalog-mobile-grid mt-4 grid gap-2 sm:grid-cols-3">
                    {filtered.map((course) => (
                      <Link
                        key={course.id}
                        href={`/courses/${course.slug}/`}
                        title={course.summary}
                        className="flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#DFE5EC] bg-white p-3 text-center text-[#23476C]"
                      >
                        <CourseIcon id={course.id} />
                        <span className="break-keep text-sm font-bold text-[#16243A]">
                          {course.shortTitle}
                        </span>
                      </Link>
                    ))}
                  </div>
                  {!filtered.length && <p className="mt-4 text-sm text-[#627188]">검색 결과가 없습니다.</p>}
                </div>
                {premiumContent}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="mb-4 flex min-h-11 items-center text-sm font-black text-[#23476C] lg:hidden"
                >
                  ← 교육유형 변경
                </button>
                <div className="flex flex-col gap-4 rounded-2xl border border-[#DFE5EC] bg-white p-6 xl:flex-row xl:items-start xl:justify-between">
                  <div>
                    <h2
                      ref={headingRef}
                      tabIndex={-1}
                      className="scroll-mt-28 break-keep text-[28px] font-black leading-tight outline-none"
                    >
                      {selected.title}
                    </h2>
                    <p className="mt-3 max-w-3xl break-keep text-sm leading-6 text-[#627188]">
                      {selected.summary}
                    </p>
                  </div>
                  <Link
                    href={`/courses/${selected.slug}/`}
                    className="flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-[#C8D4E0] px-4 text-sm font-black text-[#23476C]"
                  >
                    교육내용 자세히 보기
                  </Link>
                </div>
                <div className="mt-5 grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {selected.products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      preferred={kind(product) === preferredPlan}
                      expanded={expandedProductId === product.id}
                      onToggle={() =>
                        setExpandedProductId((current) =>
                          current === product.id ? null : product.id,
                        )
                      }
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
      <section className="border-t border-[#DFE5EC] bg-white px-6 py-9 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav
            className="flex flex-wrap gap-x-4 gap-y-2"
            aria-label="교육과정 상세페이지"
          >
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}/`}
                className="text-xs font-semibold text-[#627188] underline underline-offset-4 hover:text-[#23476C]"
              >
                {course.title}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}

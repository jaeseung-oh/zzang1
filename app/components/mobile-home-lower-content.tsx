"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

type Plan = "basic" | "advanced" | "counseling";
type DocumentItem = {
  title: string;
  label?: string;
  imageSrc?: string;
  privateNotice?: string;
  tier?: "basic" | "prevention" | "advanced" | "counseling";
};

export default function MobileHomeLowerContent({
  documents,
  supportEmailHref,
  children,
  columns,
}: {
  documents: readonly DocumentItem[];
  supportEmailHref: string;
  children?: ReactNode;
  columns?: ReactNode;
}) {
  const [tab, setTab] = useState<Plan>("basic");
  const [selectedImage, setSelectedImage] = useState<DocumentItem | null>(null);

  useEffect(() => {
    const syncPlan = (event: Event) => {
      const plan = (event as CustomEvent<string>).detail;
      if (plan === "basic" || plan === "advanced" || plan === "counseling")
        setTab(plan);
    };
    window.addEventListener("reset-plan-change", syncPlan);
    return () => window.removeEventListener("reset-plan-change", syncPlan);
  }, []);

  useEffect(() => {
    if (!selectedImage) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedImage(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedImage]);

  const visibleDocuments = useMemo(
    () =>
      documents.filter((item) =>
        tab === "basic"
          ? item.tier === "basic" || item.tier === "prevention"
          : item.tier === tab,
      ),
    [documents, tab],
  );
  const tabCopy =
    tab === "basic"
      ? ["기본 수료과정 제공자료", "교육 수료증과 직접 작성하는 기본 양형자료"]
      : tab === "advanced"
        ? ["심화이수과정 추가자료", "기본 수료과정 전체 포함 + 추가자료 5종"]
        : [
            "심리상담 종합과정 추가자료",
            "심화이수과정 전체 포함 + 추가자료 3종",
          ];
  const planHref = `/courses/?plan=${encodeURIComponent(tab)}`;

  return (
    <>
      <section
        id="mobile-documents"
        className="scroll-mt-20 bg-[#F5F7FA] px-4 py-8 md:hidden"
      >
        <div className="mx-auto max-w-[430px]">
          <div className="mb-7 border-l-4 border-[#173968] bg-white px-4 py-4">
            <h2 className="text-[22px] font-black leading-[1.35] text-[#102A43]">양형자료는 <span className="text-[#173968]">개수보다 내용</span>이 중요합니다.</h2>
            <p className="mt-2 break-keep text-sm leading-6 text-[#475569]">사건유형별 특성과 재범방지 실천요소를 검토해 자료 하나하나의 구성과 내용을 세심하게 준비합니다.</p>
          </div>
          <h2 className="text-[22px] font-black leading-tight text-[#16243A]">
            실제 제공자료를 확인하세요
          </h2>
          <p className="mt-2 text-[13px] text-[#627188]">
            과정별 제공자료와 문서 예시를 확인하세요.
          </p>
          <div
            className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#E8EEF5] p-1"
            role="tablist"
            aria-label="과정별 제공자료"
          >
            {(
              [
                ["basic", "기본"],
                ["advanced", "심화"],
                ["counseling", "심리상담 종합"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={`min-h-[42px] rounded-[9px] px-2 text-[13px] font-black ${tab === value ? "bg-[#23476C] text-white shadow-sm" : "text-[#45556C]"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-4">
            <h3 className="text-[15px] font-black text-[#16243A]">
              {tabCopy[0]}
            </h3>
            <p className="mt-1 text-xs text-[#627188]">{tabCopy[1]}</p>
          </div>
          <div
            className="-mx-4 mt-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ scrollSnapType: "x proximity" }}
          >
            <div className="flex w-max gap-2.5">
              {visibleDocuments.map((item) => (
                <article
                  key={item.title}
                  className="w-[158px] shrink-0 overflow-hidden rounded-xl border border-[#DFE5EC] bg-white"
                  style={{ scrollSnapAlign: "start" }}
                >
                  {item.imageSrc ? (
                    <button
                      type="button"
                      onClick={() => setSelectedImage(item)}
                      className="flex h-[176px] w-full items-center justify-center overflow-hidden bg-[#F0F3F7] p-2 focus:outline-none focus:ring-4 focus:ring-inset focus:ring-[#23476C]/20"
                      aria-label={`${item.title} 크게 보기`}
                    >
                      <span className="flex h-[154px] w-[109px] shrink-0 items-center justify-center overflow-hidden border border-[#D8E0E8] bg-white p-1.5 shadow-sm">
                        <img
                          src={item.imageSrc}
                          alt={`${item.title} 예시`}
                          loading="lazy"
                          className="block max-h-full w-auto max-w-full object-contain"
                          style={{ maxHeight: "100%", width: "auto" }}
                        />
                      </span>
                    </button>
                  ) : (
                    <div className="flex h-[176px] flex-col items-center justify-center bg-[#F0F3F7] p-4 text-center text-[#627188]">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-8 w-8 fill-none stroke-[#23476C]"
                        strokeWidth="1.8"
                        aria-hidden="true"
                      >
                        <rect x="5" y="10" width="14" height="11" rx="2" />
                        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                      </svg>
                      <span className="mt-3 text-xs font-black">
                        이미지 비공개
                      </span>
                    </div>
                  )}
                  <div className="min-h-[62px] p-3">
                    <h4 className="break-keep text-[12px] font-bold leading-[1.45] text-[#16243A]">
                      {item.title}
                    </h4>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <p className="mt-1 text-center text-[11px] text-[#627188]">
            좌우로 넘겨 자료를 확인하세요.
          </p>
          {tab === "counseling" ? (
            <p className="mt-3 rounded-xl bg-[#FFF8E8] p-3 text-xs font-semibold leading-5 text-[#6F5528]">
              상담의견서와 기관탄원서는 실제 상담내용과 확인 가능한 사실을
              바탕으로 담당자 검토 후 작성·발급됩니다.
            </p>
          ) : null}
          <Link
            href={planHref}
            className="mx-auto mt-4 flex min-h-11 w-fit items-center px-3 text-sm font-black text-[#23476C] underline underline-offset-4"
          >
            선택한 교육과정 신청하기 →
          </Link>
        </div>
      </section>

      {children}
      {columns}

      <section className="bg-white px-4 py-8 md:hidden">
        <div className="mx-auto max-w-[430px]">
          <a
            href={supportEmailHref}
            className="flex min-h-[86px] items-center gap-3 rounded-[14px] border border-[#D5DFE9] bg-[#E8EEF5] p-4"
          >
            <span className="min-w-0">
              <strong className="block text-sm font-black text-[#16243A]">
                기관·기업·법무법인 제휴 문의
              </strong>
              <span className="mt-1 block text-xs text-[#627188]">
                단체교육 및 교육서비스 협업을 안내합니다.
              </span>
            </span>
            <span
              className="ml-auto shrink-0 text-xl font-black text-[#23476C]"
              aria-hidden="true"
            >
              ↗
            </span>
          </a>
        </div>
      </section>

      {selectedImage?.imageSrc ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B172A]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedImage.title} 확대 보기`}
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="flex max-h-full w-full max-w-[430px] flex-col overflow-hidden rounded-2xl bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DFE5EC] px-4 py-3">
              <h3 className="text-sm font-black text-[#16243A]">
                {selectedImage.title}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DFE5EC] text-xl font-black"
                aria-label="확대 보기 닫기"
              >
                ×
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#F0F3F7] p-3">
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="mx-auto flex max-h-[78vh] max-w-full cursor-zoom-out items-center justify-center overflow-hidden"
                aria-label={`${selectedImage.title} 확대 보기 닫기`}
              >
                <img
                  src={selectedImage.imageSrc}
                  alt={`${selectedImage.title} 확대 예시`}
                  className="block max-h-[72vh] h-auto w-auto max-w-full object-contain"
                  style={{ maxHeight: "72vh", width: "auto" }}
                />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

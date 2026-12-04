"use client";

import Link from "next/link";
import { useState } from "react";
import { productTierCardClass, productTierDescriptionClass, productTierPriceClass, productTierTitleClass, selectedTierClass } from "./product-tier-styles";

export type HomePlanOption = {
  title: string;
  price: string;
  items: readonly string[];
  variant: "basic" | "advanced" | "counseling";
};

function compactCopy(variant: HomePlanOption["variant"]) {
  if (variant === "advanced") return "기본 전체 + 추가 교육·이수자료";
  if (variant === "counseling") return "종합과정 단독 · 재범방지 일일기록 제공";
  return "수료증 + 기본 실천자료";
}

function summaryItems(variant: HomePlanOption["variant"]) {
  if (variant === "advanced") return ["기본 수료과정 전체", "인지행동기반 재발방지교육", "인지행동기반 재발방지교육 이수증", "준법의식교육", "준법의식교육 수료증", "반성문 참고자료", "교육소감문", "이수 상세내역서"];
  if (variant === "counseling") return ["심화이수과정 전체", "사건유형별 재범방지 실천·성찰 일일기록지", "서면 또는 유선 심리상담 중 한 가지 방식", "개별 맞춤형 상담의견서 발급", "기관탄원서 발급"];
  return ["온라인 재범방지교육", "교육 수료증", "재발방지계획서", "실천계획서", "재범방지서약서"];
}

function importantNotice(variant: HomePlanOption["variant"]) {
  if (variant === "counseling") return "매일의 실천·성찰을 기록하고 PDF로 출력할 수 있습니다. 상담문서는 상담 완료 및 검토 후 발급됩니다.";
  if (variant === "advanced") return "교육과 각 이수증을 즉시 확인·출력하거나 PDF로 저장할 수 있습니다.";
  return "수료증 등 양형자료를 즉시 확인·출력하거나 PDF로 저장할 수 있으며 계획서·서약서는 본인의 사실에 근거해 작성하는 교육자료입니다.";
}

export default function MobileHomePlanSelector({ plans }: { plans: HomePlanOption[] }) {
  const [selectedVariant, setSelectedVariant] = useState<HomePlanOption["variant"] | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const selected = plans.find((plan) => plan.variant === selectedVariant) || null;
  const href = selected ? `/courses/?plan=${encodeURIComponent(selected.variant)}` : "/courses/";

  function selectPlan(variant: HomePlanOption["variant"]) {
    setSelectedVariant(variant);
    setDetailsOpen(false);
    window.dispatchEvent(new CustomEvent("reset-plan-change", { detail: variant }));
  }

  return (
    <section id="mobile-plan-comparison" className="scroll-mt-20 bg-[#F5F7FA] px-4 py-9" aria-labelledby="mobile-plan-title">
      <div className="mx-auto max-w-[430px]">
        <h2 id="mobile-plan-title" className="text-[22px] font-black leading-tight tracking-[-.02em] text-[#16243A]">필요한 교육과정을 선택하세요</h2>
        <p className="mt-2 text-[13px] leading-5 text-[#627188]">제공내용을 비교하고 원하는 과정을 선택하세요.</p>

        <div className="mt-[18px] grid gap-2" role="radiogroup" aria-label="교육과정 선택">
          {plans.map((plan) => {
            const checked = selectedVariant === plan.variant;
            const tier = plan.variant;
            return (
              <button key={plan.variant} type="button" role="radio" aria-checked={checked} onClick={() => selectPlan(plan.variant)} className={`grid min-h-[76px] w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-3 text-left transition focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 ${productTierCardClass[tier]} ${selectedTierClass(checked)}`}>
                <span className={`flex h-[19px] w-[19px] items-center justify-center rounded-full border-2 bg-white ${checked ? "border-[#2563EB]" : tier === "counseling" ? "border-[#D4B174]" : "border-[#AAB6C5]"}`} aria-hidden="true">{checked ? <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> : null}</span>
                <span className="min-w-0"><strong className={`block break-keep text-[14px] leading-5 ${productTierTitleClass[tier]}`}>{plan.title}</strong><span className={`mt-0.5 block break-keep text-[12px] leading-[1.4] ${productTierDescriptionClass[tier]}`}>{compactCopy(plan.variant)}</span></span>
                <strong className={`whitespace-nowrap text-right text-[16px] font-black tracking-[-.02em] ${productTierPriceClass[tier]}`}>{plan.price}</strong>
              </button>
            );
          })}
        </div>

        {selected ? (
          <div className="mt-3 rounded-xl border border-[#DFE5EC] bg-white p-4">
            <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-black text-[#16243A]">선택한 과정의 제공내용</h3><button type="button" onClick={() => setDetailsOpen((open) => !open)} aria-expanded={detailsOpen} className="min-h-11 shrink-0 px-1 text-xs font-black text-[#23476C] underline underline-offset-4">{detailsOpen ? "접기" : "자세히 보기"}</button></div>
            <ul className="mt-2.5 grid min-w-0 gap-2 text-[13px] font-semibold leading-5 text-[#111827]">{(detailsOpen ? selected.items : summaryItems(selected.variant)).map((item) => <li key={item} className="flex min-w-0 items-start gap-2"><span aria-hidden="true" className="shrink-0 font-black text-[#23476C]">✓</span><span className="min-w-0 break-keep [overflow-wrap:anywhere]">{item}</span></li>)}</ul>
            <p className={`mt-3 rounded-lg p-2.5 text-[11px] font-semibold leading-[1.55] ${selected.variant === "counseling" ? "bg-[#FFF8E8] text-[#6F5528]" : "bg-[#F5F7FA] text-[#627188]"}`}>{importantNotice(selected.variant)}</p>
          </div>
        ) : null}

        <Link href={href} className="mt-3 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#23476C] px-4 text-[15px] font-black !text-white transition active:bg-[#172B45]">{selected ? "선택한 과정으로 교육 찾기" : "교육유형 선택하러 가기"}<span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import type { ApplicationProduct } from "@/lib/course/application-products";
import { formatApplicationKrw, isCounselingProductId } from "@/lib/course/application-products";
import { productTierCardClass, productTierDescriptionClass, productTierPriceClass, productTierTitleClass, selectedTierClass, type ProductTier } from "./product-tier-styles";

function tierFor(product: ApplicationProduct): ProductTier {
  if (product.planId === "counseling" || isCounselingProductId(product.id)) return "counseling";
  if (product.planId === "advanced" || product.planId === "premium" || product.id.endsWith("advanced") || product.id.endsWith("premium")) return "advanced";
  return "basic";
}

function summary(product: ApplicationProduct) {
  if (product.planId === "counseling" || isCounselingProductId(product.id)) return "종합과정 단독 · 재범방지 일일기록 제공 · PDF 출력";
  if (product.planId === "advanced" || product.planId === "premium" || product.id.endsWith("advanced") || product.id.endsWith("premium")) return "기본 수료과정 전체 포함 + 인지행동·준법의식 교육 및 이수자료";
  return "교육 수료증 + 기본 실천자료";
}

export default function MobileProductSelector({ courseId, courseTitle, courseSummary, products, learning, recommended, materials, faqs }: { courseId: string; courseTitle: string; courseSummary: string; products: ApplicationProduct[]; learning: { title: string; body: string }[]; recommended: string[]; materials: string[][]; faqs: readonly (readonly [string, string])[] }) {
  const [selectedId, setSelectedId] = useState<string>("");
  const selected = products.find((product) => product.id === selectedId) || null;
  return <section className="mobile-product-selector bg-[#F5F7FA] px-4 pb-8 pt-6 md:hidden">
    <div className="mx-auto max-w-md">
      <Link href="/courses/" className="inline-flex min-h-11 items-center text-sm font-bold text-[#23476C]">← 교육과정</Link>
      <h1 className="break-keep text-[28px] font-black leading-[1.25] tracking-[-0.035em] text-[#16243A]">{courseTitle}</h1>
      <p className="mt-3 break-keep text-[14px] leading-6 text-[#627188]">{courseSummary}</p>
      <h2 className="mt-7 text-xl font-black text-[#16243A]">교육과정을 선택하세요</h2>
      <div className="mt-4 grid gap-2.5" role="radiogroup" aria-label="교육상품 선택">
        {products.filter((product) => product.planId !== "family-counseling").map((product) => {
          const checked = product.id === selectedId;
          const tier = tierFor(product);
          return <button key={product.id} type="button" role="radio" aria-checked={checked} onClick={() => setSelectedId(product.id)} className={`grid min-h-[88px] w-full grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] p-4 text-left transition focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 ${productTierCardClass[tier]} ${selectedTierClass(checked)}`}>
            <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white ${checked ? "border-[#2563EB]" : tier === "counseling" ? "border-[#D4B174]" : "border-[#B9C6D6]"}`}>{checked ? <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]"/> : null}</span>
            <span className="min-w-0"><strong className={`block break-keep text-[15px] ${productTierTitleClass[tier]}`}>{product.title}</strong><span className={`mt-1 block break-keep text-[12px] leading-5 ${productTierDescriptionClass[tier]}`}>{summary(product)}</span></span>
            <strong className={`whitespace-nowrap text-[18px] ${productTierPriceClass[tier]}`}>{formatApplicationKrw(product.price)}</strong>
          </button>;
        })}
      </div>
      {selected ? <Link href={`/checkout/order/?category=${encodeURIComponent(courseId)}&productId=${encodeURIComponent(selected.id)}`} className="mt-4 flex min-h-14 w-full items-center justify-center rounded-xl bg-[#23476C] px-5 text-base font-black !text-white">{formatApplicationKrw(selected.price)} 결제하기</Link> : <div className="mt-4 flex min-h-14 items-center justify-center rounded-xl bg-[#D9E0E8] px-5 text-sm font-bold text-[#627188]">과정을 선택하면 결제로 이동할 수 있습니다</div>}
      <details className="mt-5 rounded-[14px] border-2 border-[#DC2626] bg-[#FFF7F7] p-4 shadow-[0_8px_24px_rgba(220,38,38,0.12)] [&>summary::-webkit-details-marker]:hidden">
        <summary className="flex min-h-10 cursor-pointer items-center gap-2 break-keep text-sm font-black text-[#B91C1C]">
          <span className="shrink-0 rounded-md bg-[#DC2626] px-2 py-1 text-xs font-black !text-white">※ 필독</span>
          <span>과정별 제공자료 자세히 보기</span>
          <span className="ml-auto shrink-0 text-lg" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 grid gap-4 border-t border-red-200 pt-4">{products.filter((product) => product.planId !== "family-counseling").map((product) => <div key={product.id}><h3 className="text-sm font-black text-[#16243A]">{product.title}</h3><ul className="mt-2 grid gap-1.5 text-[13px] leading-5 text-[#627188]">{product.includes.map((item) => <li key={item}>• {item}</li>)}</ul></div>)}</div>
      </details>
      <details className="mt-2.5 rounded-[14px] border border-[#DFE5EC] bg-white p-4"><summary className="cursor-pointer text-sm font-black text-[#23476C]">교육내용과 이용 안내</summary><div className="mt-4 space-y-5"><div><h3 className="text-sm font-black">주요 학습내용</h3>{learning.map((item) => <div key={item.title} className="mt-3"><strong className="text-[13px]">{item.title}</strong><p className="mt-1 text-[13px] leading-5 text-[#627188]">{item.body}</p></div>)}</div><div><h3 className="text-sm font-black">교육대상</h3><ul className="mt-2 grid gap-1.5 text-[13px] leading-5 text-[#627188]">{recommended.map((item) => <li key={item}>• {item}</li>)}</ul></div><div><h3 className="text-sm font-black">과정별 자료</h3>{materials.map(([title, body]) => <p key={title} className="mt-2 text-[13px] leading-5"><strong>{title}</strong><span className="block text-[#627188]">{body}</span></p>)}</div></div></details>
      <details className="mt-2.5 rounded-[14px] border border-[#DFE5EC] bg-white p-4"><summary className="cursor-pointer text-sm font-black text-[#23476C]">자주 묻는 질문</summary><div className="mt-3">{faqs.map(([q, a]) => <details key={q} className="border-t border-[#DFE5EC] py-3 first:border-0"><summary className="cursor-pointer text-[13px] font-bold">{q}</summary><p className="mt-2 text-[13px] leading-5 text-[#627188]">{a}</p></details>)}</div></details>
    </div>
  </section>;
}

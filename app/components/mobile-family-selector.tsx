"use client";

import Link from "next/link";
import { useState } from "react";

type FamilyChoice = { key: string; title: string; categoryId: string; courseId: string; digitalShared?: boolean };
type ComprehensiveChoice = { id: string; categoryId: string; title: string };

export default function MobileFamilySelector({ courses, comprehensive, prices }: { courses: FamilyChoice[]; comprehensive: ComprehensiveChoice[]; prices: { basic: number; practice: number; comprehensive: number } }) {
  const [selectedKey, setSelectedKey] = useState(courses[0]?.key || "");
  const selected = courses.find((course) => course.key === selectedKey) || courses[0];
  const matchingComprehensive = comprehensive.find((product) => {
    if (selectedKey === "digital-sexual-offense") return product.title.includes("디지털성범죄");
    if (selectedKey === "sexual-offense") return product.title.startsWith("성범죄");
    if (selectedKey === "dui") return product.title.includes("음주운전");
    return product.title.includes("폭력범죄");
  });
  const won = (value: number) => value.toLocaleString("ko-KR") + "원";
  if (!selected) return null;
  return <section className="mobile-family-selector bg-[#F5F7FA] px-4 pb-10 pt-7 md:hidden">
    <div className="mx-auto max-w-md"><p className="text-xs font-black tracking-[.14em] text-[#23476C]">RESET FAMILY EDUCATION</p><h1 className="mt-2 text-[28px] font-black leading-tight text-[#16243A]">가족참여형 재범방지교육</h1><p className="mt-3 break-keep text-sm leading-6 text-[#627188]">가족이 사건유형별 위험요인과 구체적인 재범방지 지원방법을 배우는 교육입니다.</p>
      <h2 className="mt-7 text-xl font-black">사건유형 선택</h2><div className="mt-3 grid grid-cols-2 gap-2.5">{courses.map((course) => <button key={course.key} type="button" onClick={() => setSelectedKey(course.key)} className={`min-h-[76px] rounded-[14px] px-3 text-sm font-black ${course.key === selectedKey ? "border-2 border-[#23476C] bg-[#23476C] text-white" : "border border-[#DFE5EC] bg-white text-[#16243A]"}`}>{course.title.replace(" 재범방지 가족교육", "").replace(" 가족교육", "")}</button>)}</div>
      {selected.digitalShared ? <p className="mt-3 rounded-xl bg-[#EAF0F6] p-3 text-xs font-bold leading-5 text-[#23476C]">디지털성범죄 과정은 현재 성범죄 가족교육 영상을 공통으로 사용합니다.</p> : null}
      <h2 className="mt-7 text-xl font-black">교육상품 선택</h2><div className="mt-3 grid gap-2.5"><Link href={`/checkout/order/?category=${selected.categoryId}&productId=${selected.courseId}-basic`} className="flex min-h-[82px] items-center justify-between rounded-[14px] border border-[#DFE5EC] bg-white p-4"><span><strong className="block text-[15px] text-[#16243A]">가족교육 기본형</strong><small className="mt-1 block text-xs text-[#627188]">교육영상 + 가족 명의 수료증</small></span><strong className="text-lg text-[#16243A]">{won(prices.basic)}</strong></Link><Link href={`/checkout/order/?category=${selected.categoryId}&productId=${selected.courseId}-practice`} className="flex min-h-[82px] items-center justify-between rounded-[14px] border-2 border-[#23476C] bg-white p-4"><span><strong className="block text-[15px] text-[#16243A]">가족교육 실천형</strong><small className="mt-1 block text-xs text-[#627188]">기본형 + 가족 실천자료</small></span><strong className="text-lg text-[#23476C]">{won(prices.practice)}</strong></Link></div>
      {matchingComprehensive ? <div className="mt-5 border-t border-[#DFE5EC] pt-5"><p className="text-xs font-black text-[#8B6A33]">별도 통합상품</p><Link href={`/checkout/order/?category=${matchingComprehensive.categoryId}&productId=${matchingComprehensive.id}`} className="mt-2 flex min-h-[92px] items-center justify-between rounded-[14px] bg-[#172B45] p-4 !text-white"><span className="min-w-0 pr-3"><strong className="block break-keep text-[15px]">가족참여 심리상담 종합과정</strong><small className="mt-1 block text-xs text-slate-300">당사자 심화·상담 + 가족교육</small></span><strong className="shrink-0 text-lg">{won(prices.comprehensive)}</strong></Link></div> : null}
      <details className="mt-5 rounded-[14px] border border-[#DFE5EC] bg-white p-4"><summary className="cursor-pointer text-sm font-black text-[#23476C]">가족교육 이용 안내</summary><p className="mt-3 text-[13px] leading-6 text-[#627188]">가족 명의 수료증은 실제 가족 수강자가 교육을 이수한 후 발급됩니다. 실천계획서와 탄원서 참고자료는 실제 경험과 재범방지 지원계획을 가족이 직접 작성하는 교육자료입니다.</p></details>
    </div>
  </section>;
}

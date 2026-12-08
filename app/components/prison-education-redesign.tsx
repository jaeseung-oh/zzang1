"use client";

import Link from "next/link";
import { useState } from "react";
import {
  formatApplicationKrw,
  prisonEducationOpinionDescription,
  prisonEducationOpinionTitle,
  prisonEducationProducts,
} from "@/lib/course/application-products";
import { usePrisonCourses } from "@/app/components/prison-application-fields";
import { siteInfo } from "@/lib/site-info";

import { prisonAssetPrefix } from "@/lib/prison/api";

const workbook = prisonAssetPrefix + "/images/%EC%88%98%EA%B0%90%EC%9E%90%EA%B5%90%EC%9C%A1%20%EC%9B%8C%ED%81%AC%EB%B6%81%20%ED%91%9C%EC%A7%80.png";
const features = [
  ["사건유형별 전문교육", "범죄 발생 원인과 심리적 특성, 재범 위험요인을 반영해 센터가 자체 개발한 전문교재로 자신의 행동과 사고방식을 돌아봅니다."],
  ["교육이수상세내역서 발급", "구체적인 학습내용과 확인된 교육활동을 기록해 양형자료로 활용할 수 있도록 제공합니다."],
  ["직접 작성하는 자기성찰 자료", "재범방지계획서, 서약서, 반성문, 교육소감문 등 교육생이 직접 작성하는 자료를 제공합니다."],
  [prisonEducationOpinionTitle, "심화솔루션과정은 교육생의 자기성찰과 재범방지계획을 제출자료에 근거해 개별 검토합니다."],
];
const steps = [
  ["교육 신청", "교육과정을 선택합니다. 가족·보호자·변호인도 대신 신청할 수 있습니다."],
  ["교재 전달", "전문교재와 교육워크북을 준비해 교정시설 또는 지정된 수령처로 전달합니다."],
  ["직접 학습 및 작성", "교육생이 전문교재를 학습하고 자기성찰 및 재범방지계획 등 관련 자료를 직접 작성합니다."],
  ["회신 및 검토", "회신 자료로 교육 이수 여부를 검토합니다. 심화솔루션과정은 개별 기관종합의견서를 추가로 작성합니다."],
  ["문서 발급", "이수기준과 검토 절차를 충족하면 신청한 상품에 해당하는 교육 문서를 발급합니다."],
];
const questions = [
  ["가족이나 변호사가 대리신청할 수 있나요?", "네. 가족, 보호자 및 변호인이 대신 신청할 수 있습니다. 신청 시 실제 교육생의 정보를 별도로 등록합니다."],
  ["구치소나 교도소에서도 교육을 받을 수 있나요?", "네. 전문교재 기반 서면교육으로 진행합니다. 신청 전 교정시설별 우편 및 반입 규정을 확인해 주세요."],
  ["기본과정과 심화솔루션과정의 차이는 무엇인가요?", "심화솔루션과정은 기본과정의 모든 구성에 개인별 맞춤형 기관종합의견서가 추가됩니다."],
  ["기관종합의견서는 어떤 서류인가요?", prisonEducationOpinionDescription],
  ["교육비를 결제하면 수료증이 바로 발급되나요?", "전문교재 학습과 작성자료 회신을 거쳐 교육기관이 이수기준 충족 여부를 확인한 후 관련 문서를 발급합니다."],
  ["발급자료를 재판에 제출할 수 있나요?", "교육 이수 사실과 자기성찰, 재범방지 노력을 확인하는 자료로 제출할 수 있습니다. 적용 여부는 제출받는 기관의 판단에 따릅니다."],
  ["재판 일정이 정해져 있는데 신청할 수 있나요?", "자료 제출기한이 정해져 있으면 신청 전에 문의해 주세요. 교재 준비, 우편 전달 및 교육자료 검토에 필요한 기간을 안내합니다."],
  ["교재가 반송되면 어떻게 되나요?", "시설 반입 제한이나 미수령으로 자료가 반송되면 환불을 요청할 수 있습니다. 교재비와 실제 발송 비용 등은 환불규정을 확인해 주세요."],
];

function checkoutHref(productId: string, courseId: string) {
  const query = new URLSearchParams({ category: "prison-education", productId });
  if (courseId) query.set("studyCourseId", courseId);
  const checkoutPath = process.env.NEXT_PUBLIC_PRISON_API_BASE_URL ? "/prison-education/checkout/" : "/checkout/order/";
  return `${checkoutPath}?${query}`;
}

export default function PrisonEducationRedesign() {
  const courses = usePrisonCourses(true);
  const [productId, setProductId] = useState("");
  const [courseId, setCourseId] = useState("");
  const selected = prisonEducationProducts.find((product) => product.id === productId);
  const applicableCourses = courses.filter((course) => !selected || course[selected.planId]);
  const selectedCourse = applicableCourses.find((course) => course.id === courseId);
  const primaryButton = "inline-flex min-h-12 items-center justify-center rounded-lg bg-[#173968] px-5 text-center text-sm font-bold !text-white";
  const container = "mx-auto max-w-6xl px-4 sm:px-6";
  const heading = "break-keep text-2xl font-black tracking-tight text-[#16243A] sm:text-4xl";

  function chooseProduct(id: string) {
    const product = prisonEducationProducts.find((item) => item.id === id);
    if (product && !courses.some((course) => course.id === courseId && course[product.planId])) setCourseId("");
    setProductId(id);
  }

  return (
    <main className="keep-korean bg-white pb-[calc(6rem+env(safe-area-inset-bottom))] text-slate-950 md:pb-0">
      <section className="border-b border-slate-200 bg-[#F5F7FA] py-9 sm:py-14">
        <div className={`${container} grid items-center gap-7 md:grid-cols-[1.55fr_1fr]`}>
          <div>
            <p className="text-sm font-bold text-[#176b68]">리셋재범방지교육센터</p>
            <h1 className="mt-3 break-keep text-[30px] font-black leading-tight tracking-tight text-[#16243A] sm:text-5xl">
              수용 중에도 시작하는 변화,<br className="hidden sm:block" /> <span className="text-[#176b68]">재범방지를 위한 전문 서면교육</span>
            </h1>
            <p className="mt-5 max-w-3xl break-keep text-sm leading-7 text-slate-700 sm:text-base">구치소·교도소에서도 사건유형별 전문교재를 학습하고, 직접 작성한 자기성찰 자료와 교육이수 자료를 준비할 수 있습니다. 자신의 행동에 대한 성찰부터 구체적인 재범방지계획 수립까지, 수용 환경에 적합한 체계적인 서면교육을 제공합니다.</p>
            <ul className="mt-5 grid gap-2 text-sm font-semibold sm:grid-cols-2">
              {["가족·보호자·변호인 대신 신청 가능", "전문교재 및 워크북 기반 자기주도 학습", "교육생 직접 작성 및 자기성찰", "교육 이수 확인 후 관련 문서 발급"].map((item) => <li key={item} className="flex items-start gap-2"><span aria-hidden="true" className="text-[#176b68]">✓</span>{item}</li>)}
            </ul>
            <a href="#courses" onClick={(event) => {
              event.preventDefault();
              document.getElementById("courses")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            }} className={`${primaryButton} mt-6`}>교육과정 선택하기</a>
          </div>
          <img src={workbook} alt="수용자교육 워크북 표지" className="mx-auto max-h-52 max-w-full rounded-lg object-contain shadow-md md:max-h-[27rem]" />
        </div>
      </section>

      <section id="courses" className="scroll-mt-24 py-10 sm:py-14">
        <div className={container}>
          <h2 className={heading}>기본과정 및 심화솔루션과정 비교</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {prisonEducationProducts.map((product) => {
              const advanced = product.planId === "advanced";
              const price = formatApplicationKrw(product.price);
              const isSelected = selected?.id === product.id;
              const availableCourse = courses.find((course) => course.id === courseId && course[product.planId]);
              return (
                <article key={product.id} className={`flex flex-col overflow-hidden rounded-2xl border-2 ${isSelected || advanced ? "border-[#176b68]" : "border-slate-200"}`}>
                  <div className={`p-5 sm:p-6 ${advanced ? "bg-[#155752] text-white" : "bg-[#EEF3F8] text-[#16243A]"}`}>
                    <h3 className="text-xl font-black">{advanced ? "심화솔루션과정" : "기본과정"}</h3>
                    <p className="mt-2 text-3xl font-black">{price}</p>
                    <p className="mt-3 break-keep text-sm leading-6">{product.description}</p>
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    {advanced ? (
                      <>
                        <p className="font-bold text-[#176b68]">✓ 기본과정 제공자료 전체 포함</p>
                        <div className="mt-4 rounded-xl bg-[#EDF7F4] p-4">
                          <h4 className="font-black text-[#155752]">{prisonEducationOpinionTitle}</h4>
                          <p className="mt-2 break-keep text-sm leading-6 text-slate-700">{prisonEducationOpinionDescription}</p>
                        </div>
                      </>
                    ) : (
                      <ul className="grid gap-2 text-sm text-slate-700">
                        {product.includes.map((item) => <li key={item} className="flex gap-2"><span aria-hidden="true" className="font-bold text-[#176b68]">✓</span>{item}</li>)}
                      </ul>
                    )}
                    <div className="mt-auto pt-5">
                      {availableCourse ? (
                        <Link href={checkoutHref(product.id, availableCourse.id)} className={`${primaryButton} w-full`}>{price} 결제하기</Link>
                      ) : (
                        <a href="#study-course" onClick={() => chooseProduct(product.id)} className={`${primaryButton} w-full`}>{price} 결제하기</a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-[#F5F7FA] py-10 sm:py-14">
        <div className={container}>
          <h2 className={heading}>단순히 교육을 받았다는 사실보다, 무엇을 배우고 성찰했는지가 중요합니다.</h2>
          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(([title, description]) => <div key={title}><dt className="font-bold text-[#176b68]">✓ {title}</dt><dd className="mt-2 break-keep text-sm leading-6 text-slate-700">{description}</dd></div>)}
          </dl>
        </div>
      </section>

      <section id="prison-method" className="scroll-mt-24 py-10 sm:py-14">
        <div className={container}>
          <h2 className={heading}>수용자교육은 이렇게 진행됩니다.</h2>
          <ol className="mt-6 grid gap-4 lg:grid-cols-5">
            {steps.map(([title, description], index) => <li key={title} className="border-l-2 border-[#A8CBC5] pl-4 lg:border-l-0 lg:border-t-2 lg:pl-0 lg:pt-4"><p className="text-xs font-bold text-[#176b68]">{index + 1}단계</p><h3 className="mt-1 font-bold">{title}</h3><p className="mt-2 break-keep text-sm leading-6 text-slate-700">{description}</p></li>)}
          </ol>
          <p className="mt-6 rounded-lg bg-[#F5F7FA] p-4 text-sm leading-6 text-slate-700">※ 교육자료 반입 및 회신은 교정시설별 운영기준에 따라 달라질 수 있습니다. 교육 이수 및 발급자료가 특정한 처분이나 판결 결과를 보장하지 않습니다.</p>
        </div>
      </section>

      <section id="study-course" className="scroll-mt-24 border-y border-slate-200 bg-[#F5F7FA] py-10 sm:py-14">
        <div className={container}>
          <h2 className={heading}>신청 가능한 교육과정</h2>
          <p className="mt-3 text-sm leading-6 text-slate-700">교육과정과 상품을 선택하면 결제 페이지에서 신청을 계속할 수 있습니다.</p>
          <div className="mt-5 grid max-w-3xl gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold">신청 상품
              <select value={productId} onChange={(event) => chooseProduct(event.target.value)} className="min-h-12 rounded-lg border border-slate-300 bg-white px-3">
                <option value="">상품을 선택해 주세요</option>
                {prisonEducationProducts.map((product) => <option key={product.id} value={product.id}>{product.planId === "basic" ? "기본과정" : "심화솔루션과정"} · {formatApplicationKrw(product.price)}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-bold">교육과정
              <select value={selectedCourse?.id || ""} onChange={(event) => setCourseId(event.target.value)} className="min-h-12 rounded-lg border border-slate-300 bg-white px-3">
                <option value="">교육과정을 선택해 주세요</option>
                {applicableCourses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
              </select>
            </label>
          </div>
          {selected && selectedCourse ? <Link href={checkoutHref(selected.id, selectedCourse.id)} className={`${primaryButton} mt-4`}>교육 신청 및 결제</Link> : null}
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className={container}>
          <h2 className={heading}>자주 묻는 질문</h2>
          <div className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
            {questions.map(([question, answer]) => <details key={question} className="py-4"><summary className="cursor-pointer break-keep font-bold text-[#173968]">{question}</summary><p className="mt-2 break-keep text-sm leading-6 text-slate-700">{answer}</p></details>)}
          </div>
          <div className="mt-5 flex flex-wrap gap-4 text-sm font-bold text-[#173968]">
            <Link href="/refund-policy/">환불규정</Link>
            <a href="/columns/inmate-sentencing-materials/">구치소·교도소 수용 중 양형자료 준비방법</a>
            <a href={siteInfo.supportPhoneHref}>교육 문의 {siteInfo.supportPhone}</a>
          </div>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 pt-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] shadow-lg md:hidden">
        <div className="min-w-0 break-keep text-xs font-semibold text-slate-700">
          {selected ? <>{selected.planId === "basic" ? "기본과정" : "심화솔루션과정"}<br /><strong className="text-sm text-[#173968]">{formatApplicationKrw(selected.price)}</strong></> : "수용자 전문 서면교육"}
        </div>
        {selected && selectedCourse
          ? <Link href={checkoutHref(selected.id, selectedCourse.id)} className={primaryButton}>결제하기</Link>
          : <a href={selected ? "#study-course" : "#courses"} className={primaryButton}>교육과정 선택하기</a>}
      </div>
    </main>
  );
}

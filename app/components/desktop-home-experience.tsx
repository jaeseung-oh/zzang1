"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { productTierButtonClass, productTierCardClass, productTierDescriptionClass, productTierPriceClass, productTierTitleClass } from "./product-tier-styles";

type Plan = "basic" | "advanced" | "counseling";
type DocumentItem = {
  title: string;
  label?: string;
  imageSrc?: string;
  privateNotice?: string;
  description?: string;
  tier?: "basic" | "prevention" | "advanced" | "counseling";
};

const planContent: Record<
  Plan,
  {
    title: string;
    purpose: string;
    includes: string[];
    tab: string;
    notice?: string;
  }
> = {
  basic: {
    title: "기본 수료과정",
    purpose: "재범방지교육 이수와 기본 양형자료를 준비하는 과정",
    includes: [
      "온라인 재범방지교육",
      "교육 수료증",
      "재발방지계획서",
      "실천계획서",
      "재범방지서약서",
    ],
    tab: "기본 수료",
  },
  advanced: {
    title: "심화이수과정",
    purpose: "기본과정 전체와 인지행동·준법의식 교육 및 추가 이수자료",
    includes: [
      "기본 수료과정 전체",
      "인지행동기반 재발방지교육",
      "인지행동기반 재발방지교육 이수증",
      "준법의식교육",
      "준법의식교육 수료증",
      "반성문 참고자료",
      "교육소감문",
      "이수 상세내역서",
    ],
    tab: "심화이수",
  },
  counseling: {
    title: "심리상담 종합과정",
    purpose: "심화과정 전체와 개별 심리상담 및 맞춤형 상담문서",
    includes: [
      "심화이수과정 전체",
      "사건유형별 재범방지 실천·성찰 일일기록지",
      "서면 또는 유선 심리상담 중 한 가지 방식",
      "개별 맞춤형 상담의견서 발급",
      "기관탄원서 발급",
    ],
    tab: "심리상담 종합",
    notice: "일일 실천·성찰 기록은 PC·모바일에서 작성하고 원하는 기간을 A4 PDF로 출력할 수 있습니다.",
  },
};

const descriptions: Record<string, string> = {
  "교육 수료증": "온라인 재범방지교육 과정에 포함되는 교육 수료자료입니다.",
  재발방지계획서:
    "위험상황과 재발방지를 위한 구체적인 실천계획을 정리하는 자료입니다.",
  실천계획서:
    "교육 내용을 실제 생활에서 어떻게 실천할지 구체화하는 자료입니다.",
  서약서: "향후 재범방지를 위한 본인의 실천 의지를 정리하는 자료입니다.",
  "인지행동기반 재범방지교육 이수증":
    "인지행동기반 교육 내용을 별도 자료로 확인할 수 있습니다.",
  "준법의식교육 수료증":
    "준법 기준과 책임 인식 교육 내용을 확인하는 이수자료입니다.",
  "반성문 자기점검 및 작성 참고자료":
    "가상사례를 참고해 본인의 행동과 재범방지 계획을 직접 점검하는 참고자료입니다.",
  교육소감문: "교육 후 느낀 점과 재범방지 실천계획을 직접 정리하는 자료입니다.",
  "교육이수 상세내역서":
    "교육과정 및 주요 학습내용을 보다 구체적으로 확인할 수 있는 자료입니다.",
  상담의견서:
    "실제 상담에서 확인된 개인의 상황, 생활환경, 위험요인 및 재범방지 노력을 검토하여 작성하는 개인별 상담문서입니다.",
  기관탄원서:
    "교육과 상담에서 확인된 변화와 향후 실천계획을 바탕으로 담당자 검토 후 작성하는 문서입니다.",
  "재범방지 실천·성찰 일일기록지":
    "매일의 성찰과 재범예방 실천을 날짜별로 기록하고 A4 PDF로 정리하는 회원 작성자료입니다.",
};

export default function DesktopHomeExperience({
  prices,
  documents,
  operatorInfo,
  faqs,
  supportEmailHref,
  supportEmail,
  supportPhoneHref,
  supportPhone,
  children,
  columns,
}: {
  prices: Record<Plan, string>;
  documents: readonly DocumentItem[];
  operatorInfo: readonly (readonly [string, string])[];
  faqs: readonly (readonly [string, string])[];
  supportEmailHref: string;
  supportEmail: string;
  supportPhoneHref: string;
  supportPhone: string;
  children?: ReactNode;
  columns?: ReactNode;
}) {
  const [plan, setPlan] = useState<Plan>("basic");
  const [selectedTitle, setSelectedTitle] = useState("");
  const [modalDocument, setModalDocument] = useState<DocumentItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const visibleDocuments = useMemo(
    () =>
      documents.filter((item) =>
        plan === "basic"
          ? item.tier === "basic" || item.tier === "prevention"
          : item.tier === plan,
      ),
    [documents, plan],
  );
  const selectedDocument =
    visibleDocuments.find((item) => item.title === selectedTitle) ||
    visibleDocuments[0];

  useEffect(() => {
    setSelectedTitle(visibleDocuments[0]?.title || "");
  }, [plan, visibleDocuments]);
  useEffect(() => {
    if (!modalDocument) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalDocument(null);
    };
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", close);
    };
  }, [modalDocument]);

  function showDocuments(nextPlan: Plan) {
    setPlan(nextPlan);
    requestAnimationFrame(() =>
      galleryRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      }),
    );
  }

  return (
    <div className="hidden md:block">
      <section
        id="plan-comparison"
        className="scroll-mt-24 bg-white px-6 py-16 lg:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-7xl">
          <h2 className="text-[30px] font-black text-[#16243A]">
            필요한 교육과정을 선택하세요
          </h2>
          <p className="mt-3 text-base text-[#627188]">
            기본 교육부터 심화이수, 전문상담까지 필요한 서비스 범위에 따라
            선택할 수 있습니다.
          </p>
          <div className="mt-6 max-w-4xl border-l-4 border-[#173968] bg-[#F5F8FC] px-5 py-4">
            <h3 className="text-[26px] font-black text-[#102A43]">양형자료는 <span className="text-[#173968]">개수보다 내용</span>이 중요합니다.</h3>
            <p className="mt-2 break-keep text-[15px] leading-7 text-[#475569]">리셋재범방지교육센터는 단순히 양형자료의 개수를 늘리는 데 집중하지 않습니다. 사건유형별 특성과 재범 위험요인, 교육과정의 핵심 내용을 검토해 수료증부터 재발방지계획서·실천계획서·서약서까지 자료 하나하나의 구성과 내용을 세심하게 설계합니다.</p>
            <p className="mt-2 text-sm font-black text-[#173968]">서류의 숫자가 아닌, 자료 하나하나의 충실함을 생각합니다.</p>
          </div>
          <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-3">
            {(["basic", "advanced", "counseling"] as Plan[]).map((value) => {
              const item = planContent[value];
              return (
                <article
                  key={value}
                  className={`flex min-h-[330px] flex-col rounded-2xl p-6 ${productTierCardClass[value]}`}
                >
                  <h3 className={`text-[19px] font-black ${productTierTitleClass[value]}`}>
                    {item.title}
                  </h3>
                  <p className={`mt-3 text-[31px] font-black tracking-[-.03em] ${productTierPriceClass[value]}`}>
                    {prices[value]}
                  </p>
                  <p className={`mt-3 break-keep text-sm font-semibold leading-6 ${productTierDescriptionClass[value]}`}>
                    {item.purpose}
                  </p>
                  <ul className="mt-5 grid min-w-0 gap-2.5 text-sm text-[#111827]">
                    {item.includes.map((include) => (
                      <li key={include} className="flex min-w-0 items-start gap-2 leading-6">
                        <span aria-hidden="true" className={`shrink-0 font-black ${value === "counseling" ? "text-[#D4B174]" : "text-[#23476C]"}`}>✓</span>
                        <span className="min-w-0 break-keep [overflow-wrap:anywhere]">{include}</span>
                      </li>
                    ))}
                  </ul>
                  {item.notice ? (
                    <p className="mt-4 text-xs leading-5 text-[#E2C48B]">
                      {item.notice}
                    </p>
                  ) : null}
                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      onClick={() => showDocuments(value)}
                      className={`mb-2 flex min-h-11 w-full items-center justify-center text-sm font-black ${value === "counseling" ? "text-[#111827]" : "text-[#23476C]"}`}
                    >
                      제공자료 자세히 보기 →
                    </button>
                    <Link
                      href={`/courses/?plan=${value}`}
                      className={`flex min-h-[50px] w-full items-center justify-center rounded-[10px] px-4 text-sm font-black ${productTierButtonClass[value]}`}
                    >
                      {value === "counseling"
                        ? "상담과정 선택하기"
                        : `${item.title} 선택하기`}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        ref={galleryRef}
        id="desktop-document-gallery"
        className="scroll-mt-24 bg-[#F5F7FA] px-6 py-16 lg:px-8 lg:py-20"
      >
        <div className="mx-auto max-w-7xl">
          <h2 className="text-[30px] font-black text-[#16243A]">
            실제 제공자료를 확인하세요
          </h2>
          <p className="mt-3 text-base text-[#627188]">
            과정별 제공자료를 선택하고 실제 문서 예시와 구성내용을 확인할 수
            있습니다.
          </p>
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(300px,.35fr)_minmax(0,.65fr)]">
            <aside className="rounded-2xl border border-[#DFE5EC] bg-white p-5">
              <div
                className="grid grid-cols-3 gap-1 rounded-xl bg-[#E8EEF5] p-1"
                role="tablist"
              >
                {(["basic", "advanced", "counseling"] as Plan[]).map(
                  (value) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={plan === value}
                      onClick={() => setPlan(value)}
                      className={`min-h-[58px] rounded-lg px-2 text-xs font-black leading-4 ${plan === value ? "bg-[#23476C] text-white" : "text-[#45556C]"}`}
                    >
                      {planContent[value].tab}
                      <small className="mt-1 block font-semibold opacity-80">
                        {value === "basic"
                          ? "기본자료 4종"
                          : value === "advanced"
                            ? "기본 전체 + 5종"
                            : "심화 전체 + 추가자료 3종"}
                      </small>
                    </button>
                  ),
                )}
              </div>
              <div
                className="mt-5 grid gap-1.5"
                role="listbox"
                aria-label="문서 선택"
              >
                {visibleDocuments.map((document) => {
                  const active = selectedDocument?.title === document.title;
                  return (
                    <button
                      key={document.title}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => setSelectedTitle(document.title)}
                      className={`flex min-h-[50px] items-center border-l-[3px] px-3 text-left text-sm font-bold ${active ? "border-[#23476C] bg-[#EAF1F8] text-[#23476C]" : "border-transparent text-[#405065] hover:bg-[#F5F7FA]"}`}
                    >
                      ▧<span className="ml-3 break-keep">{document.title}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
            <article className="min-h-[520px] rounded-2xl border border-[#DFE5EC] bg-white p-6 shadow-sm">
              {selectedDocument ? (
                <>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-black tracking-[.1em] text-[#23476C]">
                        DOCUMENT PREVIEW
                      </p>
                      <h3 className="mt-2 text-xl font-black text-[#16243A]">
                        {selectedDocument.title}
                      </h3>
                    </div>
                    {selectedDocument.imageSrc ? (
                      <button
                        type="button"
                        onClick={() => setModalDocument(selectedDocument)}
                        className="min-h-11 rounded-xl border border-[#C8D4E0] px-4 text-sm font-black text-[#23476C]"
                      >
                        크게 보기
                      </button>
                    ) : null}
                  </div>
                  {selectedDocument.imageSrc ? (
                    <button
                      type="button"
                      onClick={() => setModalDocument(selectedDocument)}
                      className="mt-5 flex h-[340px] w-full min-w-0 items-center justify-center overflow-hidden rounded-xl bg-[#F0F3F7] p-5"
                      aria-label={`${selectedDocument.title} 크게 보기`}
                    >
                      <span className="flex h-[280px] w-[198px] max-w-full shrink-0 items-center justify-center overflow-hidden border border-[#D8E0E8] bg-white shadow-sm">
                        <img
                          src={selectedDocument.imageSrc}
                          alt={`${selectedDocument.title} 예시`}
                          loading="lazy"
                          className="block max-h-full w-auto max-w-full object-contain"
                          style={{ maxHeight: "100%", width: "auto" }}
                        />
                      </span>
                    </button>
                  ) : (
                    <div className="mt-5 flex h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-[#C8D4E0] bg-[#F8FAFC] p-8 text-center">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF1F8] text-3xl text-[#23476C]">
                        ▣
                      </span>
                      <p className="mt-5 text-sm font-black text-[#16243A]">
                        개별 작성·검토 자료
                      </p>
                      <p className="mt-2 text-xs text-[#627188]">
                        개인정보 및 문서 특성상 예시 이미지는 공개하지 않습니다.
                      </p>
                    </div>
                  )}
                  <p className="mt-5 break-keep text-sm leading-7 text-[#627188]">
                    {selectedDocument.description ||
                      descriptions[selectedDocument.title] ||
                      "선택한 과정에 포함되는 교육 제공자료입니다."}
                  </p>
                </>
              ) : null}
            </article>
          </div>
        </div>
      </section>

      {children}
      {columns}

      <section className="bg-[#F5F7FA] px-6 py-16 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[.45fr_.55fr]">
          <article className="rounded-2xl border border-[#DFE5EC] bg-white p-6">
            <h2 className="text-2xl font-black text-[#16243A]">
              운영기관 및 고객지원
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#627188]">
              리셋 재범방지교육센터는 보듬심리상담센터가 운영하는 민간 온라인
              재범방지교육 서비스입니다.
            </p>
            <dl className="mt-5 divide-y divide-[#DFE5EC]">
              {operatorInfo.map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[145px_1fr] gap-4 py-3 text-sm"
                >
                  <dt className="font-bold text-[#627188]">{label}</dt>
                  <dd className="break-keep font-semibold text-[#16243A]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </article>
          <article className="rounded-2xl border border-[#DFE5EC] bg-white p-6">
            <h2 className="text-2xl font-black text-[#16243A]">
              자주 묻는 질문
            </h2>
            <div className="mt-5 grid gap-2">
              {faqs.map(([question, answer], index) => {
                const open = openFaq === index;
                return (
                  <div
                    key={question}
                    className="rounded-[10px] border border-[#DFE5EC]"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : index)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 text-left text-sm font-black text-[#16243A]"
                    >
                      <span>{question}</span>
                      <span aria-hidden="true">⌄</span>
                    </button>
                    {open ? (
                      <p className="border-t border-[#DFE5EC] px-4 py-4 text-sm leading-6 text-[#627188]">
                        {answer}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      </section>

      <section className="bg-white px-6 py-16 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-7 rounded-[18px] bg-[#172B45] p-8 text-white lg:grid-cols-[1fr_300px] lg:items-center">
          <div>
            <h2
              className="text-2xl font-black !text-[#FACC15]"
              style={{ color: "#FACC15" }}
            >
              기관·기업·법무법인 제휴 및 비즈니스 문의
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              기관·기업·법무법인·변호사사무실을 대상으로 단체교육 및 교육서비스
              협업 문의를 받고 있습니다.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                "단체교육",
                "교육서비스 제휴",
                "의뢰인 교육 연계",
                "기타 비즈니스 협업",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div>
            <a
              href={supportEmailHref}
              className="block text-sm font-bold !text-white"
            >
              {supportEmail}
            </a>
            <a
              href={supportPhoneHref}
              className="mt-2 block text-sm font-bold !text-white"
            >
              {supportPhone}
            </a>
            <a
              href={supportEmailHref}
              className="mt-5 flex min-h-[50px] items-center justify-center rounded-xl bg-[#D4B174] px-5 text-sm font-black !text-[#0B172A]"
            >
              비즈니스 문의하기
            </a>
          </div>
        </div>
      </section>

      {modalDocument?.imageSrc ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B172A]/85 p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${modalDocument.title} 확대 보기`}
          onClick={() => setModalDocument(null)}
        >
          <div
            className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DFE5EC] px-5 py-3">
              <h3 className="text-lg font-black text-[#16243A]">
                {modalDocument.title}
              </h3>
              <button
                type="button"
                onClick={() => setModalDocument(null)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DFE5EC] text-xl"
                aria-label="확대 보기 닫기"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-[#F0F3F7] p-5">
              <img
                src={modalDocument.imageSrc}
                alt={`${modalDocument.title} 확대 예시`}
                className="mx-auto max-h-[80vh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

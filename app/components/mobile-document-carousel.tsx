"use client";

import { useState } from "react";

type MobileDocumentItem = {
  title: string;
  label?: string;
  imageSrc?: string;
  privateNotice?: string;
  description?: string;
  tier?: "basic" | "advanced" | "counseling" | "prevention";
};

type MobileDocumentCarouselProps = {
  documents: readonly MobileDocumentItem[];
};

const basicDocumentTitles = new Set(["교육 수료증", "재발방지계획서", "서약서", "실천계획서"]);
const advancedDocumentTitles = new Set(["인지행동기반 재범방지교육 이수증", "준법의식교육 수료증", "반성문 자기점검 및 작성 참고자료", "교육소감문", "교육이수 상세내역서"]);
const counselingDocumentTitles = new Set(["상담의견서", "기관탄원서"]);

function getDocumentTierClass(document: MobileDocumentItem) {
  if (basicDocumentTitles.has(document.title)) return "basic";
  if (advancedDocumentTitles.has(document.title)) return "advanced";
  if (counselingDocumentTitles.has(document.title)) return "counseling";
  if (document.tier === "advanced") return "advanced";
  if (document.tier === "counseling") return "counseling";
  return "basic";
}

function CounselingDocumentDescription({ document }: { document: MobileDocumentItem }) {
  if (!document.description) return null;
  if (document.title === "상담의견서") {
    return <p className="mt-4 break-keep border-t border-[#E4D2AD] pt-4 text-[13px] font-semibold leading-[1.7] text-slate-700">획일적인 문구가 아닌, 개인의 <strong className="font-black text-[#173968]">실제 상황·생활환경·재범방지 노력</strong>을 상담을 통해 구체적으로 반영한 <strong className="font-black text-[#173968]">맞춤형 상담의견서</strong>를 제공합니다.</p>;
  }
  return <p className="mt-4 break-keep border-t border-[#E4D2AD] pt-4 text-[13px] font-semibold leading-[1.7] text-slate-700">교육·상담 과정에서 확인된 <strong className="font-black text-[#173968]">변화와 재범방지 노력</strong>, <strong className="font-black text-[#173968]">향후 실천계획</strong> 등을 종합적으로 반영하여 <strong className="font-black text-[#173968]">진정성 있는 기관탄원서</strong>를 작성·제공합니다.</p>;
}

function DocumentPreviewSurface({ document, priority = false }: { document: MobileDocumentItem; priority?: boolean }) {
  if (!document.imageSrc) {
    return (
      <div className="flex aspect-[3/4] w-full flex-col items-center justify-center border border-dashed border-slate-300 bg-white p-4 text-center">
        <div className="relative h-12 w-9 border-2 border-[#173968] bg-white shadow-sm">
          <span className="absolute right-0 top-0 h-3 w-3 border-b border-l border-[#d7deea] bg-[#eef4fb]" />
          <span className="absolute left-1.5 right-1.5 top-5 h-0.5 bg-slate-300" />
          <span className="absolute left-1.5 right-1.5 top-7 h-0.5 bg-slate-200" />
        </div>
        <p className="mt-3 text-sm font-black leading-5 text-slate-950">이미지 비공개</p>
        <p className="mt-1 max-w-[8.5rem] break-keep text-[11px] font-bold leading-4 text-slate-600">{document.privateNotice || "개인정보 및 상담내용 보호를 위해 예시 이미지는 공개하지 않습니다."}</p>
        <span className="mt-2 border border-[#d3b271] bg-[#fffaf0] px-2 py-0.5 text-[10px] font-black text-[#5f4514]">보안 자료</span>
      </div>
    );
  }

  return (
    <div className="flex aspect-[3/4] w-full items-center justify-center border border-slate-200 bg-[#f8fafc] p-2">
      <img
        src={document.imageSrc}
        alt={document.title + " 예시"}
        width={520}
        height={690}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full object-contain text-[11px] font-semibold leading-4 text-slate-500"
      />
    </div>
  );
}

function DocumentCard({ document, index, onSelect }: { document: MobileDocumentItem; index: number; onSelect: (document: MobileDocumentItem) => void }) {
  const tierClass = `mobile-document-card-${getDocumentTierClass(document)}`;

  if (!document.imageSrc) {
    return (
      <article data-document-tier={getDocumentTierClass(document)} className={`mobile-document-card ${tierClass} col-span-2 flex min-h-[132px] flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm`}>
        <span className="w-fit rounded-full border border-[#d3b271] bg-white px-2.5 py-1 text-[10px] font-black text-[#5f4514]">보안 문서 · 이미지 비공개</span>
        <div className="mt-5">
          <p className="break-keep text-[15px] font-black leading-5 text-slate-950">{document.title}</p>
          <p className="mt-1.5 break-keep text-[11px] font-semibold leading-4 text-slate-600">{document.privateNotice || "보안 문서이므로 예시 이미지는 공개하지 않습니다."}</p>
          <CounselingDocumentDescription document={document} />
        </div>
      </article>
    );
  }

  return (
    <article data-document-tier={getDocumentTierClass(document)} className={`mobile-document-card ${tierClass} flex h-full min-w-0 flex-col overflow-hidden rounded-lg border bg-white shadow-sm`}>
      <button type="button" onClick={() => onSelect(document)} className="block w-full p-2 text-left" aria-label={document.title + " 확대 보기"}>
        <DocumentPreviewSurface document={document} priority={index < 2} />
      </button>
      <div className="flex min-h-[74px] flex-col justify-between border-t border-slate-200 px-3 py-3">
        <p className="mobile-document-card-title break-keep text-[12px] font-black leading-4 text-slate-950">{document.title}</p>
        {document.label ? <p className="mobile-document-card-label mt-1 break-keep text-[11px] font-bold leading-4 text-[#176b68]">{document.label}</p> : <p className="mobile-document-card-label mt-1 text-[11px] font-bold leading-4 text-slate-500">기본 수료과정 제공</p>}
      </div>
    </article>
  );
}


export default function MobileDocumentCarousel({ documents }: MobileDocumentCarouselProps) {
  const [selected, setSelected] = useState<MobileDocumentItem | null>(null);
  const basicDocuments = documents.filter((document) => document.tier === "basic");
  const preventionPackDocuments = documents.filter((document) => document.tier === "prevention");
  const advancedDocuments = documents.filter((document) => document.tier === "advanced");
  const counselingDocuments = documents.filter((document) => document.tier === "counseling");
  const advancedStartIndex = basicDocuments.length + preventionPackDocuments.length;
  const counselingStartIndex = advancedStartIndex + advancedDocuments.length;

  return (
    <>
      <div className="mobile-document-carousel mt-5 border border-slate-200 bg-[#f8fafc] p-3">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3" aria-label="과정별 제공자료 구분">
          {["기본 수료", "심화이수", "심리상담 종합"].map((label) => <span key={label} className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-black text-slate-700">{label}</span>)}
        </div>

        <section className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-black text-slate-950">기본 수료과정</h3>
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-600">기본 제공</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 min-[360px]:gap-3.5">
            {basicDocuments.map((document, index) => <DocumentCard key={document.title} document={document} index={index} onSelect={setSelected} />)}
            {preventionPackDocuments.map((document, index) => <DocumentCard key={document.title} document={document} index={basicDocuments.length + index} onSelect={setSelected} />)}
          </div>
        </section>

        <section className="mt-6 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-black text-slate-950">심화이수과정</h3>
            <span className="rounded-md bg-[#eef4fb] px-2 py-1 text-[10px] font-black text-[#173968]">추가 제공</span>
          </div>
          <p className="mt-1 break-keep text-[12px] font-bold leading-5 text-slate-600">인지행동기반 자료와 준법의식 교육 수료증을 함께 제공합니다.</p>
          <div className="mt-3 grid grid-cols-2 gap-3 min-[360px]:gap-3.5">
            {advancedDocuments.map((document, index) => <DocumentCard key={document.title} document={document} index={advancedStartIndex + index} onSelect={setSelected} />)}
          </div>
        </section>

        <section className="mt-6 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-black text-slate-950">심리상담 종합과정</h3>
            <span className="rounded-md bg-[#fffaf0] px-2 py-1 text-[10px] font-black text-[#5f4514]">상담 추가</span>
          </div>
          <p className="mt-1 break-keep text-[12px] font-bold leading-5 text-slate-600">심화이수과정 전체에 상담 관련 자료가 더해집니다.</p>
          <div className="mt-3 grid grid-cols-2 gap-3 min-[360px]:gap-3.5">
            {counselingDocuments.map((document, index) => <DocumentCard key={document.title} document={document} index={counselingStartIndex + index} onSelect={setSelected} />)}
          </div>
        </section>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/75 px-3 py-5" role="dialog" aria-modal="true" aria-label={selected.title + " 확대 미리보기"}>
          <div className="max-h-full w-full max-w-3xl overflow-hidden rounded-lg bg-white shadow-[0_28px_90px_rgba(0,0,0,0.36)]">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <h3 className="break-keep text-base font-black text-slate-950">{selected.title}</h3>
              <button type="button" onClick={() => setSelected(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-xl font-black text-slate-700" aria-label="확대 미리보기 닫기">x</button>
            </div>
            <div className="max-h-[78vh] overflow-auto bg-slate-100 p-3">
              {selected.imageSrc ? <img src={selected.imageSrc} alt={selected.title + " 확대 예시"} className="mx-auto w-full max-w-2xl border border-slate-200 bg-white object-contain" /> : <DocumentPreviewSurface document={selected} />}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

"use client";

import { useState } from "react";

export type HomeDocumentItem = {
  title: string;
  label?: string;
  imageSrc?: string;
  privateNotice?: string;
  description?: string;
};

type Props = {
  basicDocuments: readonly HomeDocumentItem[];
  advancedDocuments: readonly HomeDocumentItem[];
  counselingDocuments: readonly HomeDocumentItem[];
};

function CounselingDocumentDescription({ document }: { document: HomeDocumentItem }) {
  if (!document.description) return null;
  if (document.title === "상담의견서") {
    return <p className="mt-4 max-w-2xl break-keep border-t border-[#E4D2AD] pt-4 text-sm font-semibold leading-7 text-slate-700">획일적인 문구가 아닌, 개인의 <strong className="font-black text-[#173968]">실제 상황·생활환경·재범방지 노력</strong>을 상담을 통해 구체적으로 반영한 <strong className="font-black text-[#173968]">맞춤형 상담의견서</strong>를 제공합니다.</p>;
  }
  return <p className="mt-4 max-w-2xl break-keep border-t border-[#E4D2AD] pt-4 text-sm font-semibold leading-7 text-slate-700">교육·상담 과정에서 확인된 <strong className="font-black text-[#173968]">변화와 재범방지 노력</strong>, <strong className="font-black text-[#173968]">향후 실천계획</strong> 등을 종합적으로 반영하여 <strong className="font-black text-[#173968]">진정성 있는 기관탄원서</strong>를 작성·제공합니다.</p>;
}

function DocumentCard({ document, onPreview }: { document: HomeDocumentItem; onPreview: (document: HomeDocumentItem) => void }) {
  const canPreview = Boolean(document.imageSrc);
  if (!canPreview) {
    return (
      <article className="flex min-h-[150px] flex-col justify-between rounded-2xl border border-[#d3b271] bg-[#fffaf0] p-5 shadow-sm">
        <span className="w-fit rounded-full border border-[#d3b271] bg-white px-3 py-1 text-xs font-black text-[#5f4514]">보안 문서 · 이미지 비공개</span>
        <div className="mt-6"><h4 className="break-keep text-lg font-black leading-7 text-slate-950">{document.title}</h4><p className="mt-2 break-keep text-xs font-semibold leading-5 text-slate-600">{document.privateNotice || "보안 문서이므로 예시 이미지는 공개하지 않습니다."}</p><CounselingDocumentDescription document={document} /></div>
      </article>
    );
  }

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_32px_rgba(15,23,42,0.07)] transition hover:-translate-y-1 hover:border-[#173968] hover:shadow-[0_20px_46px_rgba(15,23,42,0.13)]">
      <button type="button" disabled={!canPreview} onClick={() => canPreview && onPreview(document)} className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-[#f3f6fa] p-3 text-left disabled:cursor-default">
        {document.imageSrc ? (
          <>
            <img src={document.imageSrc} alt={document.title + " 예시"} loading="lazy" decoding="async" className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.02]" />
            <span className="absolute bottom-3 right-3 rounded-full bg-[#173968]/95 px-3 py-1.5 text-xs font-black text-white shadow-lg">크게 보기</span>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center">
            <div className="relative h-16 w-12 border-2 border-[#173968] bg-white shadow-sm"><span className="absolute right-0 top-0 h-4 w-4 border-b border-l border-slate-300 bg-[#eef4fb]" /></div>
            <p className="mt-4 text-sm font-black text-slate-950">보안 자료</p>
            <p className="mt-2 break-keep text-xs font-semibold leading-5 text-slate-500">{document.privateNotice || "개인정보 보호를 위해 예시 이미지를 공개하지 않습니다."}</p>
          </div>
        )}
      </button>
      <div className="flex min-h-[100px] flex-1 flex-col border-t border-slate-200 p-4">
        <h4 className="break-keep text-base font-black leading-6 text-slate-950">{document.title}</h4>
        <p className="mt-2 text-xs font-black leading-5 text-[#176b68]">{document.label || "과정별 제공자료"}</p>
      </div>
    </article>
  );
}

function DocumentGroup({ eyebrow, title, description, documents, accent, onPreview }: { eyebrow: string; title: string; description: string; documents: readonly HomeDocumentItem[]; accent: "navy" | "gold" | "slate"; onPreview: (document: HomeDocumentItem) => void }) {
  const styles = accent === "navy" ? "border-[#173968] bg-[#eef4fb] text-[#173968]" : accent === "gold" ? "border-[#d3b271] bg-[#fffaf0] text-[#5f4514]" : "border-slate-300 bg-slate-50 text-slate-800";
  return (
    <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{eyebrow}</p><h3 className="mt-2 text-2xl font-black text-slate-950">{title}</h3><p className="mt-2 max-w-3xl break-keep text-sm font-semibold leading-6 text-slate-600">{description}</p></div>
        <span className={"w-fit shrink-0 rounded-full border px-3 py-1.5 text-xs font-black " + styles}>{documents.length}개 자료</span>
      </div>
      <div className={accent === "gold" ? "mt-5 grid grid-cols-1 gap-4 md:grid-cols-2" : accent === "navy" ? "mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" : "mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"}>
        {documents.map((document) => <DocumentCard key={document.title} document={document} onPreview={onPreview} />)}
      </div>
    </section>
  );
}

export default function HomeDocumentShowcase({ basicDocuments, advancedDocuments, counselingDocuments }: Props) {
  const [selected, setSelected] = useState<HomeDocumentItem | null>(null);
  return (
    <>
      <div className="mt-8 rounded-[1.75rem] border border-slate-200 bg-[#f6f8fb] p-4 shadow-[0_22px_60px_rgba(15,23,42,0.10)] sm:p-6 lg:p-8">
        <div className="max-w-4xl">
          <p className="w-fit rounded-full border border-[#173968] bg-white px-3 py-1.5 text-xs font-black text-[#173968]">양형자료 미리보기</p>
          <h2 className="mt-4 break-keep text-3xl font-black leading-tight text-slate-950 sm:text-4xl">결제 전에 실제 제공자료를 확인하세요</h2>
          <p className="mt-4 break-keep text-base leading-8 text-slate-700">기본 수료자료부터 심화 이수자료와 상담 관련 문서까지 과정별 구성을 한눈에 비교할 수 있습니다. 이미지가 있는 자료는 눌러 크게 확인할 수 있습니다.</p>
        </div>
        <div className="mt-8 grid gap-6">
          <DocumentGroup eyebrow="Basic documents" title="기본 수료과정 제공자료" description="교육 수료증과 직접 작성하는 재발방지계획서·서약서·실천계획서를 각각 독립된 자료로 제공합니다." documents={basicDocuments} accent="slate" onPreview={setSelected} />
          <DocumentGroup eyebrow="Advanced documents" title="심화이수과정 추가자료" description="기본 수료자료 전체에 인지행동기반·준법의식 이수자료와 자기점검 자료, 교육소감문, 교육이수 상세내역서가 추가됩니다." documents={advancedDocuments} accent="navy" onPreview={setSelected} />
          <DocumentGroup eyebrow="Counseling documents" title="심리상담 종합과정 추가자료" description="전문 심리상담 내용을 바탕으로 맞춤형 심리상담 의견서와 상담내용을 반영한 기관 탄원서를 작성·발급합니다." documents={counselingDocuments} accent="gold" onPreview={setSelected} />
        </div>
        <p className="mt-6 break-keep text-center text-sm font-semibold leading-6 text-slate-500">실제 문서는 수강자 정보와 이수 기록에 맞춰 생성되며, 보안 자료는 개인정보 보호를 위해 예시 이미지를 공개하지 않습니다.</p>
      </div>
      {selected?.imageSrc ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={selected.title + " 확대 보기"} onClick={() => setSelected(null)}>
          <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 sm:px-5"><div><p className="text-xs font-black text-[#176b68]">DOCUMENT PREVIEW</p><h3 className="mt-1 text-lg font-black text-slate-950">{selected.title}</h3></div><button type="button" onClick={() => setSelected(null)} className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-xl font-black text-slate-700" aria-label="확대 보기 닫기">×</button></div>
            <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-3 sm:p-6"><img src={selected.imageSrc} alt={selected.title + " 확대 예시"} className="mx-auto max-h-[78vh] w-auto max-w-full rounded-lg bg-white object-contain shadow-lg" /></div>
          </div>
        </div>
      ) : null}
    </>
  );
}

import type { ReactNode } from "react";
import SealStamp, { centerLogoPath } from "@/app/components/SealStamp";

type Props = {
  number: string;
  englishTitle: string;
  title: string;
  person: [string, string][];
  body: string;
  rows: string[][];
  issueDate: string;
  issuer: string;
  contact?: ReactNode;
  preview?: boolean;
  fitA4?: boolean;
  verification?: ReactNode;
};

export default function CertificatePaper({ number, englishTitle, title, person, body, rows, issueDate, issuer, contact, preview, verification, fitA4 }: Props) {
  return (
    <section className={`certificate-print-root certificate-paper certificate-completion-document px-[18mm] py-[20mm] mx-auto min-h-[297mm] w-full max-w-[210mm] bg-white shadow-[0_24px_72px_rgba(15,23,42,0.16)] ring-1 ring-[#d9c08a] print:ring-0${fitA4 ? " prison-official-completion" : ""}`}>
      <div className={`certificate-inner relative flex h-full min-h-[257mm] px-8 py-10 flex-col overflow-hidden border-[3px] border-[#d9c08a] text-center`}>
        <img src={centerLogoPath} alt="" aria-hidden="true" className="certificate-watermark pointer-events-none absolute left-1/2 top-1/2 z-0 h-[430px] w-[430px] -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.055]" />
        <div className="relative z-10 flex h-full min-h-0 flex-col">
        <p className="certificate-no self-start text-left text-sm font-semibold text-slate-600">{preview ? "발급번호: SAMPLE (정식 발급 시 자동 생성)" : "발급번호: " + number}</p>
        {englishTitle ? <p className="mt-4 text-sm font-semibold tracking-[0.26em] text-[#8a6a2d]">{englishTitle}</p> : null}
        <h2 className="certificate-title mt-8 text-5xl font-bold tracking-[0.22em] text-[#111827]">{title}</h2>

          <div className="certificate-person mx-auto mt-10 w-full max-w-[620px] space-y-1.5 text-left text-[17px] leading-[1.6] text-slate-950">
            {person.map(([label, value]) => <p key={label}><span className="font-bold text-[#5f4514]">{label}:</span> <span className="font-semibold">{value}</span></p>)}
          </div>

          <p className="certificate-body mx-auto mt-9 max-w-[680px] whitespace-normal break-keep text-justify text-[17.2px] leading-[1.72] tracking-normal text-slate-800 [line-break:strict] [overflow-wrap:normal] [text-align-last:left] [word-break:keep-all] [word-spacing:0]">
            {body}
          </p>

          <div className="certificate-table mt-9 overflow-hidden rounded-xl border border-[#d9c08a] text-left text-[15px]">
            {rows.map(([label, value]) => (
              <div key={label} className="certificate-table-row grid grid-cols-[150px_minmax(0,1fr)] border-b border-[#eadfcb] last:border-b-0">
                <div className="certificate-table-cell bg-[#fbf4e4] px-4 py-3 font-bold text-[#5f4514]">{label}</div>
                <div className="certificate-table-cell px-4 py-3 font-semibold text-slate-900">{value}</div>
              </div>
            ))}
          </div>

      <div className="certificate-sign mt-auto shrink-0 pt-8">
        <p className="certificate-issued-date text-[19px] font-semibold text-slate-900">{issueDate}</p>
        <div className="certificate-issuer-row mt-5 flex items-center justify-center gap-5"><p className="certificate-issuer text-[26px] font-bold tracking-[0.08em] text-slate-950">{issuer}</p>{preview ? <span className="certificate-seal-placeholder grid size-[104px] shrink-0 place-items-center rounded-md border-2 border-dashed border-[#c9a7a7] text-center text-[11px] font-semibold leading-tight text-[#a05a5a]">직인 위치<br />정식 발급본에만 표시</span> : <SealStamp size={104} className="certificate-seal shrink-0" withTexture />}</div>
        {contact}
        {verification && <p className="mt-2 text-xs text-slate-600">{verification}</p>}
      </div>
      </div>
    </div>
  </section>
  );
}

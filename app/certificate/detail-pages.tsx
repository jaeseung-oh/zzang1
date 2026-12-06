"use client";

import { useLayoutEffect, useRef, useState } from "react";
import SealStamp, { centerLogoPath } from "@/app/components/SealStamp";
import type { CompletionDetailSection } from "@/lib/course/completion-detail-content";
import { paginateDetail, type DetailBlock } from "./detail-pagination";

type DetailPagesProps = {
  sections: CompletionDetailSection[];
  bullets: boolean;
  number: string;
  course: string;
  person: [string, string][];
  rows: [string, string][];
  issuer: string;
  issueDate: string;
  contact: string;
  title?: string;
  confirmation?: string[];
  preview?: boolean;
  verification?: string;
  onReady: (ready: boolean) => void;
};

const sectionDigits = {
  1: "M9 9.4 12 7v10m-2.7 0h5.4",
  2: "M8.5 9.4a3.5 3.5 0 0 1 7 .2c0 2.7-3.2 4.2-7 7.4h7",
  3: "M8.7 8.8A3.6 3.6 0 0 1 12 7c4 0 4 4.5.6 5 3.7.3 3.4 5-.6 5a3.7 3.7 0 0 1-3.4-1.8",
  4: "m13.8 17 0-10-5.4 6.5h7.3",
};

function SectionTitle({ number, children }: { number: keyof typeof sectionDigits; children: string }) {
  return <h3 className="certificate-flow-section-title">
    <svg className="certificate-flow-section-number" viewBox="0 0 24 24" role="img" aria-label={String(number)}>
      <circle cx="12" cy="12" r="12" fill="#705725" />
      <path d={sectionDigits[number]} fill="none" stroke="#fff" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <span>{children}</span>
  </h3>;
}

function InformationTable({ rows }: { rows: [string, string][] }) {
  return <table className="certificate-flow-table"><tbody>
    {rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}
  </tbody></table>;
}

export default function DetailPages({ sections, bullets, number, course, person, rows, issuer, issueDate, contact, title = "교육이수 상세내역서", confirmation, preview, verification, onReady }: DetailPagesProps) {
  const measurements = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<DetailBlock[][]>([]);

  useLayoutEffect(() => {
    let active = true;
    onReady(false);

    void document.fonts.ready.then(() => {
      const root = measurements.current;
      if (!root || !active) return;
      const [first, continuation] = root.querySelectorAll<HTMLElement>(".certificate-flow-body");
      const footer = root.querySelector<HTMLElement>(".certificate-flow-sign");
      if (!first || !continuation || !footer) return;

      const probe = document.createElement("p");
      continuation.appendChild(probe);
      try {
        const cache = new Map<string, number>();
        const measure = ({ kind, text }: DetailBlock) => {
          const key = kind + "\n" + text;
          const cached = cache.get(key);
          if (cached !== undefined) return cached;
          probe.className = "certificate-flow-block certificate-flow-" + kind;
          probe.textContent = text;
          const height = probe.getBoundingClientRect().height;
          cache.set(key, height);
          return height;
        };
        const contentHeight = (body: HTMLElement) => {
          const style = getComputedStyle(body);
          return body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        };
        probe.className = "certificate-flow-block certificate-flow-paragraph";
        const lineHeight = parseFloat(getComputedStyle(probe).lineHeight);
        setPages(paginateDetail(sections, bullets, {
          firstHeight: contentHeight(first),
          continuationHeight: contentHeight(continuation),
          footerHeight: footer.getBoundingClientRect().height,
          lineHeight,
          measure,
        }));
        onReady(true);
      } finally {
        probe.remove();
      }
    });

    return () => { active = false; };
  }, [sections, bullets, number, course, person, rows, issueDate, issuer, contact, title, confirmation, preview, verification, onReady]);

  function renderPage(index: number, last: boolean, blocks: DetailBlock[], measuring = false) {
    const first = index === 0;
    return (
      <section key={index} className={"certificate-flow-paper" + (measuring ? "" : " certificate-paper certificate-print-root")}>
        <div className="certificate-inner certificate-flow-frame">
          {!measuring && <img src={centerLogoPath} alt="" aria-hidden="true" className="certificate-flow-watermark" />}
          <div className="certificate-flow-content">
            <div className="certificate-flow-number-row">
              <p>{preview ? "발급번호: SAMPLE (정식 발급 시 자동 생성)" : "발급번호: " + number}</p>
              {!first && <p className="certificate-flow-course">{course}</p>}
            </div>
            <h2 className="certificate-flow-title">{title}</h2>
            {first && (
              <>
                <section className="certificate-flow-section">
                  <SectionTitle number={1}>교육 이수자 정보</SectionTitle>
                  <InformationTable rows={person} />
                </section>
                <section className="certificate-flow-section">
                  <SectionTitle number={2}>교육과정 정보</SectionTitle>
                  <InformationTable rows={rows} />
                </section>
              </>
            )}
            <div className="certificate-flow-detail certificate-flow-section">
              {(blocks.length > 0 || measuring) && (
                <>
                  <SectionTitle number={3}>{first ? "주요 교육내용" : "주요 교육내용 (계속)"}</SectionTitle>
                  <div className={"certificate-flow-body" + (measuring ? " certificate-flow-measure-body" : "")}>
                    {blocks.map(({ kind, text }, blockIndex) => {
                      const Tag = kind === "heading" ? "h4" : "p";
                      return <Tag key={blockIndex} className={"certificate-flow-block certificate-flow-" + kind}>{text}</Tag>;
                    })}
                  </div>
                </>
              )}
              {(last || measuring) && (
                <section className={"certificate-flow-sign" + (measuring ? " certificate-flow-measure-sign" : "")}>
                  <SectionTitle number={4}>교육 이수 확인</SectionTitle>
                  <div className="certificate-flow-confirmation">
                    {confirmation ? confirmation.map((line) => <p key={line}>{line}</p>) : <>
                      <p><strong>확인</strong> 온라인 동영상 강의 100% 수료</p>
                      <p><strong>확인</strong> 전체 교육과정 이수 완료</p>
                    </>}
                  </div>
                  <div className="certificate-flow-signature">
                    <p className="certificate-flow-date">{issueDate}</p>
                    <div className="certificate-flow-issuer"><strong>{issuer}</strong>{preview ? <span style={{ width: "23mm", height: "23mm", display: "grid", placeItems: "center", border: "2px dashed #c9a7a7", borderRadius: "1.5mm", color: "#a05a5a", fontSize: "9px", fontWeight: 600, lineHeight: 1.3, textAlign: "center" }}>직인 위치<br />정식 발급본에만 표시</span> : <SealStamp size={87} />}</div>
                    {contact && <p className="certificate-flow-contact">{contact}</p>}
                    {verification && <p className="certificate-flow-contact">{verification}</p>}
                  </div>
                </section>
              )}
            </div>
            <p className="certificate-flow-number">{index + 1} / {pages.length || 1}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <div ref={measurements} className="certificate-flow-measure no-print" aria-hidden="true">
        {renderPage(0, false, [], true)}
        {renderPage(1, false, [], true)}
      </div>
      {pages.map((blocks, index) => renderPage(index, index === pages.length - 1, blocks))}
    </>
  );
}

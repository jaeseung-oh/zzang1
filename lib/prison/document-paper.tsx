"use client";

import { createRoot } from "react-dom/client";
import { useLayoutEffect } from "react";
import CertificatePaper from "@/app/certificate/certificate-paper";
import DetailPages from "@/app/certificate/detail-pages";
import { captureCertificatePaper, renderDetailPageImages } from "@/app/certificate/detail-output";
import { detailPaperStyles } from "@/app/certificate/detail-styles";
import { siteInfo } from "@/lib/site-info";
import { prisonDocumentFields, prisonOpinionFields, type PrisonPdfSnapshot } from "./pdf";
import { prisonFieldSections } from "./course-templates";

// Issuer name matches the seal ("리셋에듀센터"); user directive 2026-12-06.
const issuer = "리셋에듀센터";
const method = "전문교재 기반 수용자 서면 재범방지교육";
// Footer: business registration number only, then the verification line (user directive 2026-12-06:
// no institution phone number or email on prison documents).
const contact = `사업자등록번호 ${siteInfo.businessNumber}`;
const verification = "문서 진위확인 · https://resetedu.kr/verify-document/";
// Same line in the preview so the preview layout matches the issued document exactly.
const previewVerification = "문서 진위확인 · https://resetedu.kr/verify-document/ (정식 발급 후 조회 가능)";

function koreanDate(value: string) {
  const date = value.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return date ? `${date[1]}년 ${Number(date[2])}월 ${Number(date[3])}일` : value;
}

function PrisonPaper({ snapshot, preview, onReady }: {
  snapshot: PrisonPdfSnapshot;
  preview: boolean;
  onReady: (ready: boolean) => void;
}) {
  useLayoutEffect(() => {
    if (snapshot.kind === "completion") onReady(true);
  }, [snapshot.kind, onReady]);

  const person: [string, string][] = [["성명", snapshot.studentName], ["생년월일", koreanDate(snapshot.studentBirthDate)]];
  if (snapshot.prisonerNumber) person.push(["수용번호", snapshot.prisonerNumber]);
  if (snapshot.facility) person.push(["수용기관", snapshot.facility]);
  const period = `${koreanDate(snapshot.educationStart)} ~ ${koreanDate(snapshot.educationEnd)}`;
  const { content } = snapshot;
  if (snapshot.kind === "completion") {
    const rows: [string, string][] = [["교육과정명", snapshot.course], ["교육방법", method], ["교육기간", period]];
    const summary = content.certificateSummary || [content.cbt, content.extra].filter(Boolean).join(" · ");
    if (summary) rows.push(["주요 교육내용", summary]);
    rows.push(["교육 이수 여부", snapshot.confirmed ? "기관 교육 이수 승인" : "교육 이수 승인 확인 전"]);
    // Same heading as the online completion certificate; the course name is in the table.
    return <CertificatePaper number={snapshot.number} englishTitle="CERTIFICATE OF COMPLETION" title="수 료 증"
      person={person} body={content.certificateBody || ""} rows={rows} issueDate={koreanDate(snapshot.issuedAt)} issuer={issuer}
      contact={<p className="mt-4 text-xs text-slate-600">{contact}</p>} fitA4 preview={preview} verification={preview ? previewVerification : verification} />;
  }

  const opinion = snapshot.kind === "opinion";
  const rows: [string, string][] = [
    ["교육기관", issuer], ["교육과정", snapshot.course], ["교육방법", method], ["교육기간", period],
  ];
  if (!opinion && content.purpose) rows.splice(2, 0, ["교육목적", content.purpose]);
  if (!opinion && content.criteria) rows.push(["교육 이수기준", content.criteria]);
  if (opinion && snapshot.submittedMaterials?.length) rows.push(["실제 제출자료", snapshot.submittedMaterials.join(", ")]);
  // Detail sections follow the course order: chapters, cognitive-behavioral, law-abiding education,
  // then the practice plan. "### " lines inside a field become numbered subsections.
  const detailOrder = ["curriculum", "cbt", "compliance", "reflection", "extra"];
  const fields = opinion ? prisonOpinionFields : detailOrder.map((key) => prisonDocumentFields.find(([field]) => field === key)!);
  const sections = fields.flatMap(([key, heading]) => prisonFieldSections(content[key], heading))
    .map((section, index) => opinion ? section : { ...section, heading: `${index + 1}) ${section.heading}` });
  const confirmation = [
    // Plain wording for written self-study (user directive 2026-12-07); the submitted-material review
    // is part of this one line.
    ...(snapshot.confirmed ? ["서면교육 및 작성내용 확인 완료"] : ["서면교육 및 작성내용 확인 전"]),
    ...(!opinion && content.completion ? [content.completion] : []),
  ];
  return <DetailPages title={opinion ? snapshot.title : undefined} sections={sections} bullets={false}
    number={snapshot.number} course={snapshot.course} person={person} rows={rows} issuer={issuer} issueDate={koreanDate(snapshot.issuedAt)}
    contact={contact} confirmation={confirmation} preview={preview} verification={preview ? previewVerification : verification} onReady={onReady} />;
}

export async function renderPrisonPapers(snapshot: PrisonPdfSnapshot, preview: boolean) {
  const host = document.createElement("div");
  Object.assign(host.style, { position: "fixed", top: "0", left: "-16000px", width: "210mm", background: "white" });
  host.className = "prison-official-paper";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);
  const styles = document.createElement("style");
  styles.textContent = detailPaperStyles + `
    /* Captured clones are appended outside the host, so these rules must not depend on it. The style
       element only exists while a prison document is being rendered. */
    .certificate-flow-paper .certificate-flow-number-row { grid-template-columns: max-content minmax(0, 1fr); column-gap: 6mm; }
    .certificate-flow-paper .certificate-flow-number-row > p:first-child { white-space: nowrap; }
    .prison-official-completion { width: 210mm; height: 297mm; }
    .prison-official-completion .certificate-inner { overflow: visible; }
    /* The content column is a flex container; without this an overflow-hidden table shrinks and clips rows. */
    .prison-official-completion .certificate-person,
    .prison-official-completion .certificate-body,
    .prison-official-completion .certificate-table { flex-shrink: 0; overflow-wrap: anywhere; }
    /* Same spacing as the online certificate unless the longer prison text would leave the frame. */
    .prison-official-completion.prison-compact .certificate-inner { padding-top: 6mm; padding-bottom: 6mm; }
    .prison-official-completion.prison-compact .certificate-title { margin-top: 6mm; }
    .prison-official-completion.prison-compact .certificate-person,
    .prison-official-completion.prison-compact .certificate-body,
    .prison-official-completion.prison-compact .certificate-table { margin-top: 5mm; }
    .prison-official-completion.prison-compact .certificate-table-cell { padding-top: 2mm; padding-bottom: 2mm; }
    .prison-official-completion.prison-compact .certificate-sign { padding-top: 5mm; }
  `;
  document.head.appendChild(styles);
  const root = createRoot(host);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      timer = setTimeout(() => {
        settled = true;
        reject(new Error("공식 문서 페이지를 구성하지 못했습니다."));
      }, 10000);
      // DetailPages reports readiness in the same tick that it schedules its paginated pages, so wait
      // until React has committed the printable papers instead of assuming the next frame is enough.
      const waitForPapers = () => requestAnimationFrame(() => {
        if (settled) return;
        if (!host.querySelector(".certificate-print-root")) return waitForPapers();
        settled = true;
        resolve();
      });
      root.render(<PrisonPaper snapshot={snapshot} preview={preview} onReady={(ready) => {
        if (ready) waitForPapers();
      }} />);
    });
    let images;
    if (snapshot.kind === "completion") {
      const paper = host.querySelector<HTMLElement>(".certificate-print-root");
      const frame = paper?.querySelector(".certificate-inner");
      const signature = paper?.querySelector(".certificate-sign");
      const fits = () => !!paper && !!frame && !!signature &&
        ![...paper.querySelectorAll<HTMLElement>(".certificate-person, .certificate-body, .certificate-table")].some((block) => block.scrollHeight > block.clientHeight + 1) &&
        signature.getBoundingClientRect().bottom <= frame.getBoundingClientRect().bottom - 15;
      if (paper && !fits()) paper.classList.add("prison-compact");
      if (!paper || !fits()) {
        const over = signature && frame ? Math.ceil(signature.getBoundingClientRect().bottom - frame.getBoundingClientRect().bottom + 15) : 0;
        throw new Error(`수료증 본문이 A4 한 페이지를 넘습니다(${over}px). 문구 길이를 확인해 주세요.`);
      }
      images = [await captureCertificatePaper(paper)];
    } else {
      images = await renderDetailPageImages(host);
    }
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    pdf.setTitle(snapshot.title);
    for (const { bytes } of images) {
      const image = await pdf.embedJpg(bytes);
      const page = pdf.addPage([210 * 72 / 25.4, 297 * 72 / 25.4]);
      const { width, height } = image.scaleToFit(page.getWidth(), page.getHeight());
      page.drawImage(image, { x: (page.getWidth() - width) / 2, y: (page.getHeight() - height) / 2, width, height });
    }
    return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
  } finally {
    clearTimeout(timer);
    root.unmount();
    host.remove();
    styles.remove();
  }
}

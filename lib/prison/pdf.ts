import { prisonAssetPrefix } from "./api";
import type { jsPDF } from "jspdf";

export type PrisonDocumentKind = "completion" | "detail" | "opinion";
export type PrisonDraftFields = Record<"purpose" | "curriculum" | "cbt" | "reflection" | "completion" | "extra", string>;

export type PrisonPdfSnapshot = {
  number: string;
  issuedAt: string;
  title: string;
  kind: PrisonDocumentKind;
  studentName: string;
  studentBirthDate: string;
  course: string;
  educationStart: string;
  educationEnd: string;
  content: Partial<PrisonDraftFields>;
};

export const prisonOpinionFields: [keyof PrisonDraftFields, string][] = [
  ["purpose", "교육 참여 경위"],
  ["reflection", "제출자료와 자기성찰 검토"],
  ["cbt", "재범 위험요인 및 변화 노력"],
  ["curriculum", "재범방지 실천계획"],
  ["completion", "기관 종합의견"],
  ["extra", "기타 확인사항"],
];

export const prisonDocumentFields: [keyof PrisonDraftFields, string][] = [
  ["purpose", "교육 목적"],
  ["curriculum", "세부 교육내용"],
  ["cbt", "인지행동기반 교육내용"],
  ["reflection", "자기성찰 및 실천활동"],
  ["completion", "교육 이수 확인"],
  ["extra", "기타 확인사항"],
];

const fontName = "NanumGothic";
const issuer = "리셋재범방지교육센터";
const method = "전문교재 기반 수용자 서면 재범방지교육";

type Assets = { font: string; logo: Uint8Array; seal: Uint8Array };

export function renderPrisonPdf(pdf: jsPDF, snapshot: PrisonPdfSnapshot, assets: Assets, preview = false) {
  pdf.addFileToVFS("NanumGothic.ttf", assets.font);
  pdf.addFont("NanumGothic.ttf", fontName, "normal");
  pdf.setFont(fontName, "normal");
  pdf.setProperties({ title: snapshot.title, author: issuer, subject: snapshot.number });
  const left = 22;
  const width = 166;
  const pageEnd = 266;
  const navy = "#173968";
  const grey = "#26364b";
  let y = 22;

  function startPage() {
    pdf.addImage(assets.logo, "PNG", left, 16, 14, 14);
    pdf.setFontSize(11);
    pdf.setTextColor(navy);
    pdf.text(issuer, left + 19, 24);
    pdf.setDrawColor("#95a5b6");
    pdf.line(left, 33, left + width, 33);
    if (preview) {
      pdf.setFontSize(10);
      pdf.text("발급 전 미리보기", left + width, 25, { align: "right" });
    }
    y = 44;
  }

  function nextPage() {
    pdf.addPage();
    startPage();
  }

  function writeBlock(title: string, content: string) {
    if (!content.trim()) return;
    pdf.setFontSize(10.5);
    const lines: string[] = content.split("\n").flatMap((line) => line.trim() ? pdf.splitTextToSize(line, width) : [""]);
    if (y + 13 + Math.min(lines.length, 2) * 5.5 > pageEnd) nextPage();
    pdf.setFontSize(12);
    pdf.setTextColor(navy);
    pdf.text(title, left, y);
    y += 8;
    pdf.setFontSize(10.5);
    pdf.setTextColor(grey);
    for (const line of lines) {
      if (y + 5.5 > pageEnd) {
        nextPage();
        pdf.setFontSize(10.5);
        pdf.setTextColor(grey);
      }
      if (line) pdf.text(line, left, y);
      y += 5.5;
    }
    y += 7;
  }

  startPage();
  pdf.setTextColor(navy);
  pdf.setFontSize(22);
  pdf.text(snapshot.title, 105, y + 3, { align: "center" });
  y += 16;
  const identity = [
    ["발급번호", snapshot.number],
    ["성명", snapshot.studentName],
    ["생년월일", snapshot.studentBirthDate],
    ["교육과정", snapshot.course],
    ["교육기간", `${snapshot.educationStart} ~ ${snapshot.educationEnd}`],
    ["교육방법", method],
  ];
  for (const [label, value] of identity) {
    pdf.setFontSize(10.5);
    pdf.setTextColor(grey);
    const lines: string[] = pdf.splitTextToSize(value || "-", width - 31);
    const rowHeight = Math.max(8, lines.length * 5.5 + 3);
    pdf.setDrawColor("#d6dfe8");
    pdf.line(left, y + rowHeight, left + width, y + rowHeight);
    pdf.text(label, left + 2, y + 5.5);
    pdf.text(lines, left + 31, y + 5.5, { lineHeightFactor: 1.47 });
    y += rowHeight;
  }

  y += 13;
  if (snapshot.kind === "completion") {
    writeBlock("수료 확인", "위 사람은 리셋재범방지교육센터에서 운영하는 위 교육과정에 참여하여 소정의 교육 이수기준을 충족하였으므로 본 수료증을 발급합니다.");
    writeBlock("교육 내용 및 확인사항", [snapshot.content.cbt, snapshot.content.extra].filter(Boolean).join("\n"));
  } else {
    const fields = snapshot.kind === "opinion" ? prisonOpinionFields : prisonDocumentFields;
    for (const [key, label] of fields) writeBlock(label, snapshot.content[key] || "");
  }
  if (y + 31 > pageEnd) nextPage();
  pdf.setTextColor(navy);
  pdf.setFontSize(11);
  pdf.text(snapshot.issuedAt, 105, y + 6, { align: "center" });
  pdf.setFontSize(14);
  pdf.text(issuer, 105, y + 18, { align: "center" });
  if (!preview) pdf.addImage(assets.seal, "PNG", 140, y + 4, 23, 23);

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    pdf.setPage(page);
    pdf.setTextColor("#52657c");
    pdf.setFontSize(8.5);
    pdf.text(snapshot.number, left, 281);
    pdf.text(`${page} / ${pageCount}`, left + width, 281, { align: "right" });
  }
  return pdf;
}

async function asset(path: string) {
  const response = await fetch(prisonAssetPrefix + path);
  if (!response.ok) throw new Error("PDF에 필요한 글꼴 또는 기관 자산을 불러오지 못했습니다.");
  return new Uint8Array(await response.arrayBuffer());
}

function base64(bytes: Uint8Array) {
  let buffer = "";
  for (let offset = 0; offset < bytes.length; offset += 16384) {
    buffer += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
  }
  return btoa(buffer);
}

export async function buildPrisonPdf(snapshot: PrisonPdfSnapshot, preview = false) {
  const [{ jsPDF }, font, logo, seal] = await Promise.all([
    import("jspdf"),
    asset("/fonts/NanumGothic-Regular.ttf"),
    asset("/images/resetedu-document-watermark.png"),
    preview ? Promise.resolve(new Uint8Array()) : asset("/images/%EB%A6%AC%EC%85%8B%EC%97%90%EB%93%80%EC%84%BC%ED%84%B0%20%EC%A7%81%EC%9D%B8.png"),
  ]);
  return renderPrisonPdf(new jsPDF({ format: "a4", unit: "mm", compress: true, putOnlyUsedFonts: true }), snapshot, { font: base64(font), logo, seal }, preview).output("blob");
}

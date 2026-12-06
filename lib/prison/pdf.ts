import type { PrisonDocumentKind, PrisonDraftFields } from "./document-template";

export type { PrisonDocumentKind, PrisonDraftFields } from "./document-template";

export type PrisonPdfSnapshot = {
  number: string;
  issuedAt: string;
  title: string;
  kind: PrisonDocumentKind;
  studentName: string;
  studentBirthDate: string;
  prisonerNumber?: string;
  facility?: string;
  course: string;
  educationStart: string;
  educationEnd: string;
  content: Partial<PrisonDraftFields>;
  confirmed?: boolean;
  requiredMaterialsReviewed?: boolean;
  submittedMaterials?: string[];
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
  ["certificateBody", "수료증 본문"],
  ["certificateSummary", "수료증 주요 교육내용"],
  ["criteria", "교육 이수기준"],
  ["compliance", "준법의식교육"],
];

export async function buildPrisonPdf(snapshot: PrisonPdfSnapshot, preview = false) {
  const { renderPrisonPapers } = await import("./document-paper");
  return renderPrisonPapers(snapshot, preview);
}

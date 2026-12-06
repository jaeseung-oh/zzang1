export type PrisonDocumentKind = "completion" | "detail" | "opinion";
export type PrisonDraftFields = Record<"purpose" | "curriculum" | "cbt" | "reflection" | "completion" | "extra" | "certificateBody" | "certificateSummary" | "criteria" | "compliance", string>;
export type WorkbookDocumentTemplate = {
  content: Partial<PrisonDraftFields>;
  source: string;
  version: string;
};

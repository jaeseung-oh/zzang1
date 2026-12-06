import { requireAuthenticatedUser } from "@/lib/firebase/session";
import type { PrisonApplicationFieldsValue, PrisonCourseChoice } from "@/app/components/prison-application-fields";
import type { PrisonDocumentKind, PrisonDraftFields } from "@/lib/prison/pdf";
import type { WorkbookDocumentTemplate } from "@/lib/prison/document-template";
import { prisonApiBase as apiBase } from "@/lib/prison/api";

export type DocumentDraft = { content: Partial<PrisonDraftFields>; draftStatus: string; currentVersion?: string; currentNumber?: string; issuedAt?: string; updatedAt?: string };
export type StoredFile = { id: string; name: string; type?: string; title?: string; mime: string; active?: boolean; reviewStatus: string; reviewNote?: string; submittedAt?: string };
export type DocumentVersion = StoredFile & { kind: PrisonDocumentKind; number: string; issuedAt: string; reason?: string };
export type WorkbookVersion = { id: string; courseId: string; title: string; versionLabel: string; documentTemplate?: WorkbookDocumentTemplate; pages: number; published: boolean; files: StoredFile[] };
export type PrisonCourseSettings = PrisonCourseChoice & { active: boolean; workbookStatus?: string; currentWorkbookVersion?: string; educationPurpose?: string; curriculum?: string; requiredTypes?: string[] };
export type History = { id: string; action: string; createdAt: string; actor: string; reason?: string; before?: unknown; after?: unknown };
export type Application = PrisonApplicationFieldsValue & {
  id: string; studentName: string; studentBirthDate: string; studyCourseId: string; studyCourseTitle: string;
  applicantName: string; applicantPhone: string; facility: string; prisonerNumber?: string; productId: string; productTitle: string;
  paymentStatus: string; paymentId: string; source: string; appliedAt: string; stage: string; educationStart: string; educationEnd: string;
  approvedAt?: string; assignedTo: string; dueDate: string; payerName: string; paidAt?: string;
  listPrice: number; paidAmount: number | null; additionalPaid?: number; workbookVersion?: string;
  requiredTypes: string[]; materials: StoredFile[]; documents: Partial<Record<PrisonDocumentKind, DocumentDraft>>;
  shipment?: { method: string; tracker: string; memo: string; sentAt: string; delivered: boolean; resend: boolean };
};


export async function callPrisonApi(path: string, body?: Record<string, unknown> | FormData) {
  if (!apiBase) throw new Error("수용자교육 API 주소가 설정되지 않았습니다.");
  const user = await requireAuthenticatedUser();
  const headers = new Headers({ Authorization: `Bearer ${await user.getIdToken()}` });
  if (body && !(body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${apiBase}/api/admin/prison/${path}`, {
    headers,
    cache: "no-store",
    method: body ? "POST" : "GET",
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "수용자교육 작업을 완료하지 못했습니다.");
  }
  return response;
}

export function downloadPrisonBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function prisonFilePath(id: string, file: string, inline = false) {
  return `file?${new URLSearchParams({ id, fileId: file, ...(inline ? { inline: "1" } : {}) })}`;
}

export function safeFilename(name: string) {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 140);
}

export async function exportPrisonRows(rows: string[][]) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const ns = "http://schemas.openxmlformats.org";
  const quote = (value: string) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  zip.file("[Content_Types].xml", `<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`);
  zip.file("_rels/.rels", `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file("xl/workbook.xml", `<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets><sheet name="수용자교육" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  zip.file("xl/_rels/workbook.xml.rels", `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`);
  zip.file("xl/worksheets/sheet1.xml", `<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetData>${rows.map((row, index) => `<row r="${index + 1}">${row.map((value, column) => `<c r="${String.fromCharCode(65 + column)}${index + 1}" t="inlineStr"><is><t xml:space="preserve">${quote(value)}</t></is></c>`).join("")}</row>`).join("")}</sheetData></worksheet>`);
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

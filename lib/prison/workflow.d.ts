export const PRISON_CATEGORY: "prison-education";
export const PRISON_DOCUMENTS: Readonly<{ completion: string; detail: string; opinion: string }>;
export const PRISON_STAGES: readonly string[];
export const PRISON_DEFAULT_COURSES: { id: string; title: string; active: boolean; basic: boolean; advanced: boolean }[];
export const PRISON_PAYMENT_METHODS: readonly string[];
export const PRISON_RELATIONS: readonly string[];
export const PRISON_DELIVERY_TYPES: readonly string[];
export const PRISON_RECIPIENT_TYPES: readonly string[];
export function prisonText(value: unknown, limit?: number): string;
export function normalizePrisonApplication(input: unknown): (Record<string, string | boolean> & { studyCourseId: string; studentName: string }) | null;
export function isPrisonDate(value: string): boolean;
export const PRISON_RELAXED_DOCUMENTS: string[];
export function isDirectPrisonRegistration(application: unknown): boolean;
export function prisonPeriodIssuable(application: unknown, today?: string, kind?: string): boolean;
export function normalizeAdminPrisonApplication(input: unknown): (Record<string, string | boolean> & { studyCourseId: string; studentName: string }) | null;
export function normalizePrisonApplicationRecord<T>(application: T): T;
export function isManualPrisonRegistration(application: { registration?: string; paymentId?: string | null; source?: string } | null | undefined): boolean;
export function isPrisonEducationApproved(
  application: { registration?: string; paymentId?: string | null; source?: string; approvedAt?: string | null; paymentStatus: string; educationStart: string; educationEnd: string },
  materials: { active?: boolean; type: string; reviewStatus: string }[],
  requiredTypes: string[],
): boolean;
export function prisonMaterialsReviewed(materials: { active?: boolean; type: string; reviewStatus: string }[], requiredTypes: string[]): boolean;
export function prisonStageLabel(application: { stage?: string; registration?: string; paymentId?: string | null; source?: string } | null | undefined): string;
export function canApprovePrisonEducation(
  application: { paymentStatus: string; educationStart: string; educationEnd: string },
  materials: { active?: boolean; type: string; reviewStatus: string }[],
  requiredTypes: string[],
): boolean;

export function getPrisonDocumentKinds(productId: string): (keyof typeof PRISON_DOCUMENTS)[];
export function hasPrisonDocumentContent(kind: keyof typeof PRISON_DOCUMENTS, content: Partial<Record<string, unknown>>): boolean;


export const PRISON_OFFICIAL_TEMPLATE: "reset-correspondence-2";
export const PRISON_TEMPLATE_FIELDS: Readonly<Record<keyof import("./document-template").PrisonDraftFields, number>>;
export function normalizePrisonDocumentTemplate(template: unknown): import("./document-template").WorkbookDocumentTemplate | null;
export function getAssignedPrisonDocumentTemplate(application: { workbookVersion?: string; studyCourseId: string } | null, workbook: {
  id: string; courseId: string; published: boolean; documentTemplate?: import("./document-template").WorkbookDocumentTemplate;
} | null): import("./document-template").WorkbookDocumentTemplate | null;
export function getOfficialPrisonDraft<T>(kind: keyof typeof PRISON_DOCUMENTS, saved: T | undefined, template: import("./document-template").WorkbookDocumentTemplate | null):
  T | { content: Partial<import("./document-template").PrisonDraftFields>; draftStatus: string; automatic: true } | null;
export function hasOfficialPrisonDraft(kind: keyof typeof PRISON_DOCUMENTS, draft: { content: Partial<import("./document-template").PrisonDraftFields>; draftStatus: string } | null): boolean;
export const PRISON_LEGACY_DRAFT_FIELDS: readonly string[];
export const PRISON_DRAFT_BACKUP: "officialDraftBackups";
export function restorePrisonDocumentDrafts<T>(application: T): T;
export function prisonKoreaDate(now?: Date): string;
export function prisonEducationPeriodComplete(application: { educationStart?: string; educationEnd?: string } | null | undefined, today?: string): boolean;

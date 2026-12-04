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
export function canApprovePrisonEducation(
  application: { paymentStatus: string; educationStart: string; educationEnd: string },
  materials: { active?: boolean; type: string; reviewStatus: string }[],
  requiredTypes: string[],
): boolean;

export function getPrisonDocumentKinds(productId: string): (keyof typeof PRISON_DOCUMENTS)[];
export function hasPrisonDocumentContent(kind: keyof typeof PRISON_DOCUMENTS, content: Partial<Record<string, unknown>>): boolean;

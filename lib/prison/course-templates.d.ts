import type { WorkbookDocumentTemplate } from "./document-template";

type Sources = { certificateBodies: Record<string, string>; detailContent: Partial<Record<string, { heading: string; paragraphs: string[] }[]>> };
export const PRISON_COURSE_TEMPLATE_SOURCE: string;
export function buildPrisonCourseTemplate(course: { id: string; title: string }, sources?: Sources): WorkbookDocumentTemplate | null;
export function getPrisonDocumentTemplate(application: { studyCourseId?: string; studyCourseTitle?: string; workbookVersion?: string } | null | undefined,
  workbook: Parameters<typeof import("./workflow").getAssignedPrisonDocumentTemplate>[1], sources?: Sources): WorkbookDocumentTemplate | null;
export function hasPrisonCourseTemplate(courseId: string, sources?: Sources): boolean;
export function prisonFieldSections(text: string | undefined, fallbackHeading: string): { heading: string; paragraphs: string[] }[];

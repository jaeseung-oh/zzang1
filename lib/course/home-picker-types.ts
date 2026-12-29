// Types and constants of the home page picker that the browser needs (no catalog import).
export type HomePlanTier = "basic" | "advanced" | "counseling";
/** `written`: a form the member fills in, never a finished document. */
export type HomePickMaterial = { label: string; written: boolean };
export type HomePickPlan = {
  tier: HomePlanTier;
  productId: string;
  name: string;
  summary: string;
  price: number;
  href: string;
  materials: HomePickMaterial[];
};
export type HomePickCourse = { id: string; name: string; title: string; plans: HomePickPlan[] };

// Shown before "다른 사건 더 보기", in this order (user request 2026-12-26).
export const homePickerFirst = [
  "dui", "sexual-offense-prevention", "digital-sexual-crime-prevention", "unlicensed-driving-prevention",
  "property-crime-prevention", "fraud-prevention", "legal-compliance-awareness", "prostitution-prevention",
];

// Sent by the home page search box; the picker chooses that course.
export const COURSE_SEARCHED_EVENT = "resetedu:course-searched";

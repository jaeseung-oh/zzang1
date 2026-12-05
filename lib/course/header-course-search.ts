import { platformCourseCategories } from "./platform-courses";
import { publicCourseGuide } from "./public-course-guide";

// Spelling variants of case types in the public guide and existing course material.
const aliases: Record<string, readonly string[]> = {
  dui: ["음주"],
  "fraud-prevention": ["사기죄", "중고거래사기"],
  "property-crime-prevention": ["절도죄", "사기죄", "횡령죄", "배임죄", "장물", "장물범죄", "재물손괴죄"],
  "corporate-crime-prevention": ["횡령죄", "배임죄"],
  "violence-prevention": ["폭행죄", "상해죄"],
  "digital-sexual-crime-prevention": ["불법촬영", "카촬", "카촬죄", "카메라등이용촬영"],
  "school-violence-prevention": ["학폭", "따돌림"],
  "drug-rehab-prevention": ["마약", "마약류"],
  "hangover-driving-prevention": ["숙취"],
  "defamation-insult-prevention": ["모욕죄"],
  "gambling-venue-prevention": ["도박장개설"],
};

const index = [
  ...platformCourseCategories.map((course) => ({
    id: course.id,
    title: course.title,
    shortTitle: course.shortTitle,
    href: `/courses/${course.slug}/`,
    cases: publicCourseGuide[course.id]?.caseTypes ?? [],
    aliases: aliases[course.id] ?? [],
    label: "",
  })),
  {
    id: "prison-education",
    title: "수용자 재범방지교육",
    shortTitle: "수용자교육",
    href: "/prison-education/",
    cases: ["수용자", "수감자", "구치소", "교도소", "서면교육", "교재교육"],
    aliases: ["수감자교육", "구속"],
    label: "수용자 서면교육",
  },
  {
    id: "family-education",
    title: "가족참여형 재범방지교육",
    shortTitle: "가족교육",
    href: "/family-education/",
    cases: ["가족교육", "가족참여", "가족참여형"],
    aliases: ["가족"],
    label: "",
  },
];

export const normalizeCourseQuery = (text: string) =>
  text.normalize("NFKC").toLocaleLowerCase("ko").replace(/[^\p{L}\p{N}]/gu, "");

const searchIndex = index.map((course) => ({
  course,
  names: [course.title, course.shortTitle].map(normalizeCourseQuery),
  subjects: [course.title.replace(/\s*(?:재범|재발)방지교육$/, ""), course.shortTitle].map(normalizeCourseQuery),
  cases: course.cases.map(normalizeCourseQuery),
  aliases: course.aliases.map(normalizeCourseQuery),
}));

export function searchHeaderCourses(value: string) {
  const query = normalizeCourseQuery(value);
  if (!query) return [];
  const genericTerm = ["재범방지교육", "재발방지교육"].some((suffix) => suffix.includes(query));
  return searchIndex.flatMap(({ course, names, subjects, cases, aliases }) => {
    let score: number;
    if (names.includes(query)) score = 0;
    else if (names.some((name) => name.startsWith(query))) score = 1;
    else if ((genericTerm ? subjects : names).some((name) => name.includes(query))) score = 2;
    else if (cases.includes(query)) score = 3;
    else if (aliases.includes(query)) score = 4;
    else if ([...cases, ...aliases].some((keyword) => keyword.includes(query))) score = 5;
    else return [];
    return [{ course, score }];
  }).sort((a, b) => a.score - b.score).map(({ course }) => course);
}

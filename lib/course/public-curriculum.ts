import { renewedCourseCurricula } from "@/lib/course/catalog";

// Lesson topics shown on the public page of the six courses whose platform data
// (lib/course/platform-courses.ts, addedPlatformCourses) uses the shared template.
// Each list is the course's own curriculum, never the shared template:
// - renewedCourseCurricula (lib/course/catalog.ts) titles the lessons in the course room;
// - 공무집행방해 has no renewed curriculum, so its list repeats the basic chapters 1)–6) of
//   its 재범방지 교육 이수 상세 내역서 (lib/course/completion-detail-content.ts).
// test/public-curriculum.test.mjs checks both sources.
const renewedCurriculumKeyBySlug: Record<string, string> = {
  "gambling-venue-prevention": "gambling-venue",
  "corporate-crime-prevention": "corporate-crime",
  "property-crime-prevention": "property-crime",
  "school-violence-prevention": "school-violence",
  "domestic-violence-prevention": "domestic-violence",
};

const obstructionLessonTopics = [
  "공무집행방해의 기본 구조",
  "정당한 항의와 폭행·협박의 구분",
  "현장 갈등이 확대되는 심리 과정",
  "공적 업무와 타인에게 미치는 영향",
  "STOP 기법과 비폭력적 의사표현",
  "상황별 재발방지계획",
] as const;

export function getCourseLessonTopics(slug: string): readonly string[] {
  if (slug === "obstruction-public-duty-prevention") return obstructionLessonTopics;
  const key = renewedCurriculumKeyBySlug[slug];
  return key ? renewedCourseCurricula[key] ?? [] : [];
}

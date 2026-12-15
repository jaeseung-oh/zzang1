import { completionDetailContent } from "@/lib/course/completion-detail-content";

// The two chapters of each course's 재범방지 교육 이수 상세 내역서 (lib/course/completion-detail-content.ts)
// that teach relapse prevention: the chapter on the thoughts and situations that lead back to the
// offence, and the chapter on the concrete prevention plan. The course page shows them as the course's
// 재발방지교육 content, so the text is the course's own curriculum and never a shared template.
// Indexes are positions in that course's chapter list; test/course-relapse-section.test.mjs checks them.
export const relapsePreventionChapterIndexes: Record<string, readonly [number, number]> = {
  "dui-prevention": [4, 5],
  "sexual-offense-prevention": [3, 5],
  "digital-sexual-crime-prevention": [3, 5],
  "violence-prevention": [2, 5],
  "fraud-prevention": [4, 5],
  "prostitution-prevention": [3, 5],
  "voice-phishing-prevention": [4, 5],
  "gambling-relapse-prevention": [2, 5],
  "drug-addiction-relapse-prevention": [3, 5],
  "unlicensed-driving-prevention": [3, 5],
  "hangover-driving-prevention": [4, 5],
  "digital-crime-prevention": [3, 5],
  "reckless-retaliatory-driving-prevention": [3, 5],
  "property-crime-prevention": [4, 5],
  "domestic-violence-prevention": [3, 5],
  "defamation-insult-prevention": [4, 5],
  "obstruction-public-duty-prevention": [2, 5],
  "school-violence-prevention": [4, 5],
  "gambling-venue-prevention": [3, 5],
  "corporate-crime-prevention": [2, 6],
  "legal-compliance-awareness": [5, 7],
};

// The detail document is written in report style ("…교육하였음"); the public page uses the
// ordinary polite style. Only sentence endings change, never the content.
export function toPoliteStyle(text: string) {
  return text
    .replace(/살펴보았음/g, "살펴봅니다")
    .replace(/다루었음/g, "다룹니다")
    .replace(/삼았음/g, "삼습니다")
    .replace(/하였음/g, "합니다")
    .replace(/살펴보았으며/g, "살펴보며")
    .replace(/다루었으며/g, "다루며")
    .replace(/하였으며/g, "하며")
    .replace(/하였고/g, "하고");
}

export function stripChapterNumber(heading: string) {
  return heading.replace(/^(?:제\d+장\.|\d+\)|\d+\.)\s*/, "");
}

export type RelapsePreventionChapter = { heading: string; paragraphs: string[] };

export function getRelapsePreventionChapters(slug: string): RelapsePreventionChapter[] {
  const chapters = completionDetailContent[slug];
  const indexes = relapsePreventionChapterIndexes[slug];
  if (!chapters || !indexes) return [];
  return indexes
    .map((index) => chapters[index])
    .filter(Boolean)
    .map((chapter) => ({
      heading: stripChapterNumber(chapter.heading),
      paragraphs: chapter.paragraphs.map(toPoliteStyle),
    }));
}

// Chapter titles of the course's 교육이수 상세내역서, without the 심화이수과정 chapters that every
// course shares (인지행동기반 재발방지교육, 준법의식). Shown as what the detail document records.
export function getCompletionDetailHeadings(slug: string): { basic: string[]; advanced: string[] } {
  const chapters = completionDetailContent[slug] ?? [];
  const isShared = (heading: string) => /인지행동\s?기반|준법의식/.test(heading) && !/^[1-6]\)|^0[1-6]\.|^제[1-6]장/.test(heading);
  return {
    basic: chapters.filter((chapter) => !isShared(chapter.heading)).map((chapter) => stripChapterNumber(chapter.heading)),
    advanced: chapters.filter((chapter) => isShared(chapter.heading)).map((chapter) => stripChapterNumber(chapter.heading)),
  };
}

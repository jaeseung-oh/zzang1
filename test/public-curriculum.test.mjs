import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const templatedSlugs = [
  "obstruction-public-duty-prevention",
  "gambling-venue-prevention",
  "corporate-crime-prevention",
  "property-crime-prevention",
  "school-violence-prevention",
  "domestic-violence-prevention",
];

test("the six templated courses show their own lesson topics, not the shared template", () => {
  const source = read("lib/course/public-curriculum.ts");
  const catalog = read("lib/course/catalog.ts");
  const platform = read("lib/course/platform-courses.ts");
  for (const slug of templatedSlugs) {
    assert.ok(platform.includes(`["${slug}", "${slug}",`), `${slug} is still a templated course`);
    if (slug === "obstruction-public-duty-prevention") continue;
    const key = slug.replace(/-prevention$/, "");
    assert.match(source, new RegExp(`"${slug}": "${key}"`), slug);
    assert.match(catalog, new RegExp(`\\n  "${key}": \\["`), `${key} curriculum exists in catalog`);
  }
  // The shared template items must never be the public list.
  assert.doesNotMatch(source, /"개념과 주요 유형"|"30일 실천계획"/);
});

test("공무집행방해 topics repeat the basic chapters of its completion detail", () => {
  const source = read("lib/course/public-curriculum.ts");
  const detail = read("lib/course/completion-detail-content.ts");
  const start = detail.indexOf('"obstruction-public-duty-prevention": [');
  assert.ok(start > 0);
  const block = detail.slice(start, detail.indexOf("\n  ],", start));
  const chapters = [...block.matchAll(/"heading": "[1-6]\) ([^"]+)"/g)].map((match) => match[1]);
  assert.equal(chapters.length, 6);
  const listed = [...source.slice(source.indexOf("obstructionLessonTopics = [")).matchAll(/^  "([^"]+)",$/gm)].map((match) => match[1]);
  assert.deepEqual(listed, chapters);
});

test("course page renders the lesson topics only where the course-specific section is absent", () => {
  const detail = read("app/components/course-detail-redesign.tsx");
  assert.match(detail, /const lessonTopics = hasCourseSpecificLearning\(course\) \? \[\] : getCourseLessonTopics\(course\.slug\);/);
  assert.match(detail, /\) : lessonTopics\.length \? \(/);
  assert.match(detail, /\{course\.shortTitle\} 교육 주제/);
  assert.match(detail, /lessonTopics\.map\(\(item, index\)/);
});

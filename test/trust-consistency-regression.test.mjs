import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("support hours are shown as the official hours, not as 24-hour counseling", () => {
  const siteInfo = read("lib/site-info.ts");
  assert.match(siteInfo, /supportHours: "연중무휴 10:00-23:00/);
  for (const path of ["app/page.tsx", "app/checkout/checkout-content.tsx"]) {
    const source = read(path);
    // "24시간 언제든" on the home page is about watching the lessons.
    assert.doesNotMatch(source, /24시간 (?:고객 )?(?:상담|문의)/, path);
    assert.match(source, /siteInfo\.supportHours/, path);
  }
});

test("course pages show course-specific curriculum, never the shared template", () => {
  const detail = read("app/components/course-detail-redesign.tsx");
  const courses = read("lib/course/platform-courses.ts");
  assert.match(detail, /hasCourseSpecificLearning\(course\) \?/);
  assert.match(detail, /course\.whyNeeded\.map/);
  assert.match(detail, /course\.learningPoints\.map/);
  assert.match(courses, /templatedLearningCourseIds = new Set<string>\(addedPlatformCourses\.map/);
  // Key facts in the hero come from the product data, not hard-coded prices.
  assert.match(detail, /\["교육비", topProducts\.map\(\(product\) => formatApplicationKrw\(product\.price\)\)/);
  assert.doesNotMatch(detail, /시험평가|종합평가서/);
});

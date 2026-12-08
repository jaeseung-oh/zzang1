import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("home reviews do not claim 'no reviews' while loading or after an API error", () => {
  const source = read("app/components/home-reviews.tsx");
  assert.match(source, /useState<"loading" \| "ready" \| "error">\("loading"\)/);
  assert.match(source, /status === "loading"/);
  assert.match(source, /status === "error"/);
  // The empty message is only reachable from the "ready" state.
  assert.match(source, /:\s*"아직 등록된 이용후기가 없습니다\./);
});

test("support hours are shown as the official hours, not as 24-hour counseling", () => {
  const siteInfo = read("lib/site-info.ts");
  assert.match(siteInfo, /supportHours: "연중무휴 10:00-23:00/);
  for (const path of ["app/components/home-premium-intro.tsx", "app/checkout/checkout-content.tsx"]) {
    const source = read(path);
    assert.doesNotMatch(source, /24시간 고객 상담|24시간 언제든/, path);
    assert.match(source, /siteInfo\.supportHours/, path);
  }
});

test("home trust line shows only confirmed expertise facts", () => {
  const source = read("app/components/home-premium-intro.tsx");
  assert.match(source, /심리상담사 1급 운영/);
  assert.match(source, /발급번호 진위확인/);
  assert.doesNotMatch(source, /시험평가|종합평가서|국내 최대/);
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

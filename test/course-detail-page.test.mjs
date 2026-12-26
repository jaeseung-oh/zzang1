// Course detail pages (/courses/<slug>/): order, wording and data rules of the 2026-12-26 redesign.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const detail = read("app/components/course-detail-redesign.tsx");
const picker = read("app/components/course-plan-picker.tsx");
const content = read("lib/course/course-page-content.ts");
const slugs = [...content.matchAll(/^  "([a-z-]+)": \[/gm)].map((match) => match[1]);

test("the course page runs from choosing a plan to documents, lessons, certificate and questions", () => {
  const catalog = read("lib/course/platform-courses.ts");
  assert.equal(new Set(slugs).size, 21);
  for (const slug of slugs) assert.ok(catalog.includes(`"${slug}"`), slug);
  const order = ["현재 위치", "<h1>", "<CoursePlanPicker", 'id="docs"', "주요 학습내용</h2>", "4단계", "<CourseCertificateGuide course", "<CourseCompletionProofSection", "자주 묻는 질문</h2>", "함께 보면 좋은 안내"];
  let previous = -1;
  for (const mark of order) {
    const at = detail.indexOf(mark);
    assert.ok(at > previous, mark);
    previous = at;
  }
  assert.equal(detail.match(/<h1/g).length, 1);
});

test("addresses used by ads and links keep working", () => {
  assert.match(detail, /id="course-documents"/);
  assert.match(detail, /id="course-certificate"/);
  assert.match(picker, /id="plan"/);
  assert.match(picker, /id="course-products"/);
});

test("the plan starts unselected, asks for a choice and pays through the catalog address", () => {
  assert.match(picker, /useState<HomePlanTier \| "">\(""\)/);
  for (const text of ["수료증이 빨리 필요한 분", "배운 내용까지 보여 주고 싶은 분", "전문가 의견서까지 필요한 분", "과정을 골라 주세요", "결제하러 가기"]) assert.ok(picker.includes(text), text);
  assert.match(picker, /href=\{plan\.href\}/);
  assert.doesNotMatch(picker + detail, /49,000|99,000|219,000|255,000/, "prices come from the product data");
  assert.doesNotMatch(picker, /localStorage|trackEvent|gtag/, "the chosen case is not stored for later or sent to analytics");
});

test("every course has its own samples, share image and two or three related courses", () => {
  for (const slug of slugs) {
    for (const name of ["certificate", "plan", "action", "detail"]) assert.ok(existsSync(new URL(`../public/images/course-samples/${slug}-${name}.webp`, import.meta.url)), `${slug}-${name}`);
    assert.ok(existsSync(new URL(`../public/images/og/courses/${slug}.png`, import.meta.url)), `share image ${slug}`);
    const related = content.match(new RegExp(`^  "${slug}": \\[(.*)\\],$`, "m"));
    assert.ok(related, slug);
    const items = [...related[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
    assert.ok(items.length >= 2 && items.length <= 3, slug);
    for (const item of items) assert.ok(slugs.includes(item) && item !== slug, `${slug} -> ${item}`);
  }
});

test("counseling documents are described as given after the counseling, and nothing is overclaimed", () => {
  assert.match(detail, /상담의견서와 기관탄원서는 서면 또는 유선 상담과 검토가 끝난 뒤 드리며 결제 즉시 나오지 않습니다/);
  assert.match(content, /맞춤형 심리상담의견서/);
  assert.match(content, /재범방지 교육 이수 상세 내역서/);
  assert.doesNotMatch(detail + content + picker, /최고|1위|최저가|감형 보장|선처 보장|법원 인정|마감 임박|남은 자리|시험평가 /);
  assert.doesNotMatch(read("app/courses/[slug]/page.tsx"), /AggregateRating|FAQPage|CourseInfo/);
});

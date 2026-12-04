import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const page = fs.readFileSync(new URL("../app/courses/page.tsx", import.meta.url), "utf8");
const mobile = fs.readFileSync(new URL("../app/components/mobile-courses-purchase.tsx", import.meta.url), "utf8");
const desktop = fs.readFileSync(new URL("../app/components/desktop-course-finder.tsx", import.meta.url), "utf8");
const platform = fs.readFileSync(new URL("../lib/course/platform-courses.ts", import.meta.url), "utf8");
const family = fs.readFileSync(new URL("../lib/course/family-education.ts", import.meta.url), "utf8");

test("mobile courses renders a category-first purchase flow without desktop card repetition", () => {
  assert.match(page, /<MobileCoursesPurchase courses=\{mobileCourses\}/);
  assert.match(page, /hidden[^\n]+md:block/);
  assert.match(mobile, /selectedCategoryId/);
  assert.match(mobile, /selectedProductId/);
  assert.match(mobile, /orderedCourses\.slice\(0, 8\)/);
  assert.match(mobile, /selectedCourse\.products\.map/);
  assert.match(mobile, /selectedProduct\.includes\.map/);
  assert.doesNotMatch(mobile, /courses\.flatMap/);
});

test("desktop and tablet use the same course data in a category-first finder", () => {
  assert.match(page, /<DesktopCourseFinder courses=\{mobileCourses\}/);
  assert.match(page, /\{false && <>/);
  assert.match(desktop, /교육명 검색/);
  assert.match(desktop, /id="course-catalog"/);
  assert.match(desktop, /\{premiumContent\}/);
  assert.match(desktop, /selected\.products\.map/);
  assert.match(desktop, /md:grid-cols-2 xl:grid-cols-3/);
  assert.match(desktop, /제공자료 자세히 보기/);
  assert.match(desktop, /이 과정 신청하기/);
  assert.match(desktop, /addEventListener\("popstate"/);
  assert.doesNotMatch(desktop, /courses\.flatMap/);
});

test("all fifteen real course categories remain available and application links preserve product ids", () => {
  const categoryIds = [...platform.matchAll(/^    id: "([^"]+)",$/gm)].map((match) => match[1]);
  assert.equal(categoryIds.length, 15);
  assert.equal(new Set(categoryIds).size, 15);
  assert.match(
    page,
    /href: `\/checkout\/order\/\?category=\$\{encodeURIComponent\(course\.id\)\}&productId=\$\{encodeURIComponent\(product\.id\)\}`/,
  );
  assert.match(platform, /query\.set\("productId", productId\)/);
  assert.match(platform, /categoryId: course\.id/);
});

test("family comprehensive products remain distinct and limited to their four real categories", () => {
  const familyCategoryIds = [...family.matchAll(/categoryId: "(dui|sexual-offense-prevention|digital-sexual-crime-prevention|violence-prevention)",/g)].map((match) => match[1]);
  assert.deepEqual(familyCategoryIds, ["dui", "sexual-offense-prevention", "digital-sexual-crime-prevention", "violence-prevention"]);
  assert.match(mobile, /product\.planId === "family-counseling"/);
  assert.match(mobile, /title: "가족참여 종합과정"/);
  assert.match(mobile, /심리상담 종합 전체 \+ 가족교육 및 실천자료/);
});

test("mobile course cards are accessible direct links and legacy category URLs redirect", () => {
  assert.match(mobile, /href=\{`\/courses\/\$\{course\.slug\}\/`\}/);
  assert.match(mobile, /role="listitem"/);
  assert.match(mobile, /window\.location\.replace\(`\/courses\/\$\{course\.slug\}\/`\)/);
  assert.match(mobile, /addEventListener\("popstate"/);
});

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const home = fs.readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const selector = fs.readFileSync(new URL("../app/components/mobile-home-plan-selector.tsx", import.meta.url), "utf8");
const courses = fs.readFileSync(new URL("../app/components/mobile-courses-purchase.tsx", import.meta.url), "utf8");

test("mobile home uses one compact accessible plan selector", () => {
  assert.match(home, /<MobileHomePlanSelector\s+plans=/);
  assert.match(selector, /role="radiogroup"/);
  assert.match(selector, /role="radio" aria-checked=\{checked\}/);
  assert.match(selector, /selectedVariant/);
  assert.match(selector, /선택한 과정의 제공내용/);
  assert.match(selector, /detailsOpen \? selected\.items : summaryItems/);
  assert.match(selector, /"인지행동기반 재발방지교육 이수증"/);
  assert.match(selector, /"준법의식교육 수료증"/);
  assert.match(selector, /"개별 맞춤형 상담의견서 발급"/);
  assert.match(selector, /"기관탄원서 발급"/);
  assert.match(selector, /text-\[#111827\]/);
  assert.equal((selector.match(/선택한 과정으로 교육 찾기/g) || []).length, 1);
});

test("selected plan opens the course directory and course cards lead to detail first", () => {
  assert.match(selector, /`\/courses\/\?plan=\$\{encodeURIComponent\(selected\.variant\)\}`/);
  assert.match(courses, /href=\{`\/courses\/\$\{course\.slug\}\/`\}/);
  assert.match(courses, /window\.location\.replace\(`\/courses\/\$\{course\.slug\}\/`\)/);
});

test("mobile duplicate document summaries are not rendered while previews remain", () => {
  assert.match(home, /\{false && \(\s*<div className="mt-6 grid gap-4">/);
  assert.match(home, /<MobileDocumentCarousel\s+documents=\{documentSamples\}/);
  assert.match(home, /id="plan-comparison"/);
});

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const home = fs.readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const lower = fs.readFileSync(new URL("../app/components/mobile-home-lower-content.tsx", import.meta.url), "utf8");
const shared = fs.readFileSync(new URL("../app/components/home-shared-lower.tsx", import.meta.url), "utf8");
const selector = fs.readFileSync(new URL("../app/components/mobile-home-plan-selector.tsx", import.meta.url), "utf8");

test("mobile lower content keeps the document gallery and compact inquiry banner", () => {
  assert.match(home, /<MobileHomeLowerContent\s+documents=\{documentSamples\}/);
  assert.match(home, /\{false && \(\s*<>\s*<section\s+id="mobile-documents"/);
  assert.match(lower, /실제 제공자료를 확인하세요/);
  assert.match(shared, /기관·기업·법무법인 제휴 문의/);
  assert.doesNotMatch(lower, /안심하고 이용하세요/);
  assert.doesNotMatch(lower, /운영기관 및 이용안내/);
});

test("document tabs show only one tier in a horizontal snap gallery", () => {
  assert.match(lower, /role="tablist"/);
  assert.match(lower, /aria-selected=\{tab === value\}/);
  assert.match(lower, /visibleDocuments\.map/);
  assert.match(lower, /scrollSnapType: "x proximity"/);
  assert.match(lower, /이미지 비공개/);
  assert.match(selector, /dispatchEvent\(new CustomEvent\("reset-plan-change"/);
  assert.match(lower, /addEventListener\("reset-plan-change"/);
});

test("mobile document thumbnails use one fixed A4 paper frame", () => {
  assert.match(lower, /h-\[154px\] w-\[109px\][^\"]*p-1\.5/);
  assert.match(lower, /className="block max-h-full w-auto max-w-full object-contain"/);
  assert.match(lower, /style=\{\{ maxHeight: "100%", width: "auto" \}\}/);
  assert.match(lower, /max-h-\[72vh\]/);
});

test("preview modal and existing inquiry link are preserved", () => {
  assert.match(lower, /role="dialog"\s+aria-modal="true"/);
  assert.match(lower, /document\.body\.style\.overflow = "hidden"/);
  assert.match(lower, /event\.key === "Escape"/);
  assert.match(
    lower,
    /onClick=\{\(\) => setSelectedImage\(null\)\}[\s\S]*?aria-label=\{`\$\{selectedImage\.title\} 확대 보기 닫기`\}/,
  );
  assert.match(shared, /href=\{supportEmailHref\}/);
  assert.match(home, /<BusinessInquiry \/>/);
});

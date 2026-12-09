import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const home = fs.readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const desktop = fs.readFileSync(new URL("../app/components/desktop-home-experience.tsx", import.meta.url), "utf8");
const footer = fs.readFileSync(new URL("../app/components/legal-footer.tsx", import.meta.url), "utf8");
const premiumHero = fs.readFileSync(new URL("../app/components/home-premium-intro.tsx", import.meta.url), "utf8");

test("desktop home renders one integrated experience from shared data", () => {
  assert.match(home, /<DesktopHomeExperience\s+prices=/);
  assert.match(home, /documents=\{documentSamples\}/);
  assert.match(home, /operatorInfo=\{operatorInfo\}/);
  assert.match(home, /faqs=\{homeFaqs\}/);
  assert.match(home, /\{false && \(\s*<>\s*<section\s+id="plan-comparison"/);
});

test("desktop product comparison and document gallery are interactive", () => {
  assert.match(desktop, /id="plan-comparison"/);
  assert.match(desktop, /<ul className="mt-5 grid min-w-0 gap-2\.5 text-sm text-\[#111827\]">/);
  assert.match(desktop, /제공자료 자세히 보기 →/);
  assert.match(desktop, /id="desktop-document-gallery"/);
  assert.match(desktop, /role="tablist"/);
  assert.match(desktop, /role="listbox"/);
  assert.match(desktop, /selectedDocument\.imageSrc/);
  assert.match(desktop, /role="dialog"\s+aria-modal="true"/);
});

test("desktop document preview stays compact until explicitly enlarged", () => {
  assert.match(desktop, /h-\[340px\][^\"]*overflow-hidden/);
  assert.match(desktop, /h-\[280px\] w-\[198px\]/);
  assert.match(desktop, /className="block max-h-full w-auto max-w-full object-contain"/);
  assert.match(desktop, /style=\{\{ maxHeight: "100%", width: "auto" \}\}/);
  assert.match(desktop, /onClick=\{\(\) => setModalDocument\(selectedDocument\)\}/);
});

test("desktop trust, FAQ, business inquiry and footer support note remain available", () => {
  assert.doesNotMatch(desktop, /재범방지 실천을 위한 교육/);
  assert.match(desktop, /"인지행동기반 재발방지교육"/);
  assert.match(desktop, /"인지행동기반 재발방지교육 이수증"/);
  assert.match(desktop, /"준법의식교육"/);
  assert.match(desktop, /"준법의식교육 수료증"/);
  assert.match(desktop, /"반성문 참고자료"/);
  assert.match(desktop, /"교육소감문"/);
  assert.match(desktop, /"이수 상세내역서"/);
  assert.match(desktop, /"개별 맞춤형 상담의견서 발급"/);
  assert.match(desktop, /"기관탄원서 발급"/);
  // Operator info, FAQ and the business inquiry moved to the shared lower section (rendered once).
  const shared = fs.readFileSync(new URL("../app/components/home-shared-lower.tsx", import.meta.url), "utf8");
  assert.match(shared, /운영기관 및 고객지원/);
  assert.match(shared, /<FaqAccordion items=\{faqs\}/);
  assert.match(shared, /기관·기업·법무법인 제휴 및 비즈니스 문의/);
  assert.match(shared, /text-\[#FACC15\]/);
  assert.match(footer, /부재시 순차적으로 회신드립니다/);
});

test("hero document previews close when the enlarged image is activated again", () => {
  assert.match(premiumHero, /className=\{styles\.previewBody\}/);
  assert.match(premiumHero, /aria-label=\{`\$\{selected\.title\} 확대 보기 닫기`\}/);
  assert.match(premiumHero, /onClick=\{\(\) => setSelected\(null\)\}/);
  assert.match(premiumHero, /event\.key === "Enter" \|\| event\.key === " "/);
});

test("customer-facing brand copy uses the full center name", () => {
  assert.match(desktop, /리셋재범방지교육센터는 단순히 양형자료의 개수를 늘리는 데 집중하지 않습니다/);
  assert.doesNotMatch(desktop, /리셋은 단순히/);
  assert.doesNotMatch(premiumHero, /리셋교육의 특징/);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const cache = {};
function load(file) {
  if (cache[file]) return cache[file];
  const exports = (cache[file] = {});
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const require = (name) => !/^(?:@\/|\.)/.test(name) || name.includes("firebase") ? {} : load((name.startsWith("@/") ? name.slice(2) : join(dirname(file), name)) + ".ts");
  vm.runInNewContext(outputText, { exports, require, URLSearchParams, process: { env: {} } }, { filename: file });
  return exports;
}
const { homePickCourses } = load("lib/course/home-picker.ts");
const { homePickerFirst } = load("lib/course/home-picker-types.ts");
const { platformCourseCategories } = load("lib/course/platform-courses.ts");
const { getApplicationCategory, getApplicationProduct } = load("lib/course/application-products.ts");

test("the picker offers every course, and every option is a real product with its own price and order address", () => {
  assert.equal(homePickCourses.map((course) => course.id).sort().join(), platformCourseCategories.map((course) => course.id).sort().join());
  for (const course of homePickCourses) {
    assert.ok(getApplicationCategory(course.id), course.id);
    assert.equal(course.plans.map((plan) => plan.tier).join(), "basic,advanced,counseling", course.id);
    for (const plan of course.plans) {
      const product = getApplicationProduct(course.id, plan.productId);
      assert.equal(product?.id, plan.productId);
      assert.equal(plan.price, product.price, plan.productId);
      assert.ok(product.title.endsWith(plan.name), plan.productId);
      assert.equal(plan.href, `/checkout/order/?categoryId=${course.id}&productId=${plan.productId}`);
      assert.ok(plan.materials.length > 0);
      for (const { label, written } of plan.materials) {
        assert.ok(product.includes.some((item) => item.startsWith(label)), label);
        if (/계획서|서약서|소감문|반성문|일일기록지/.test(label)) assert.ok(written, label);
        if (/수료증|이수증|내역서|의견서|탄원서/.test(label)) assert.ok(!written, label);
      }
    }
  }
});

test("eight cases come first in the requested order; 준법의식 교육 does not list the same education twice", () => {
  assert.equal(homePickCourses.slice(0, 8).map((course) => course.name).join(), "음주운전,성범죄,디지털성범죄,무면허운전,재산범죄,사기,준법의식 교육,성매매");
  assert.equal(homePickerFirst.length, 8);
  const compliance = homePickCourses.find((course) => course.id === "legal-compliance-awareness").plans[1];
  assert.match(compliance.summary, /교육 1개/);
  assert.ok(!compliance.materials.some((item) => item.label.startsWith("준법의식교육 및 수료증")));
});

test("the chosen case stays in this tab and is never sent to analytics", () => {
  const picker = read("app/components/home/home-picker.tsx") + read("app/components/home/plan-parts.tsx");
  assert.match(picker, /sessionStorage/);
  // Comments may name what the code must not do.
  const code = picker.split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
  assert.doesNotMatch(code, /localStorage|trackGa|gtag|dataLayer|wcs/);
  assert.deepEqual(code.match(/data-ga-[a-z]+="[^"]+"/g), ['data-ga-event="customer_center_click"', 'data-ga-location="mobile_sticky"']);
  assert.match(read("app/components/conversion-tools.tsx"), /dispatchEvent\(new CustomEvent\(COURSE_RECOMMENDED_EVENT/);
});

test("plan cards: events name the plan and price only; the price gap and course count come from the product", () => {
  const cards = read("app/components/home/plan-cards.tsx");
  assert.deepEqual(cards.match(/trackEvent\(.*\);/g), [
    'trackEvent("plan_select", { plan_tier: plan.tier, price: plan.price, method });',
    'trackEvent("plan_upgrade_click", { plan_tier: plan.tier, price: plan.price });',
    'trackEvent("plan_sample_view", { document: name });',
  ]);
  assert.match(cards, /won\(advanced\.price - plan\.price\)/);
  assert.doesNotMatch(cards, /\d{2,3},?000|감형|재판 필수|가장 많이|마감/);
  assert.doesNotMatch(read("app/courses/page.tsx"), /samples=/);
  // A paid 마약중독 심화이수과정 (drug-addiction-premium) is counted under its plan too.
  assert.match(read("app/payment/success/page.tsx"), /\.replace\("premium", "advanced"\)/);
});

test("home page: one h1 with the search phrase, sections in the requested order, prices from the catalog", () => {
  const page = read("app/page.tsx");
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.match(page, /<h1 id="home-title">\s*<span[^>]*>온라인 재범방지교육 및 양형자료 준비<\/span>/);
  const order = ['id="home-title"', "<HomePicker", "<HomeCourtCases", 'id="prison"', 'id="docs"', 'id="process"', 'id="home-reviews"', "<HomeColumnGuide", 'id="courses"', 'id="home-more"', 'id="home-faq"', 'id="business-inquiry"'];
  order.reduce((previous, text) => { const at = page.indexOf(text); assert.ok(at > previous, text); return at; }, -1);
  assert.doesNotMatch(page, /\d{2,3},000원/);
  assert.doesNotMatch(page, /noindex|index: false|AggregateRating|ratingValue/);
  // Only the channel the owner confirmed (2027-01-02).
  assert.deepEqual(page.match(/sameAs: .*/g), ['sameAs: ["https://blog.naver.com/resetedu-"],']);
  assert.match(page, /legalName: siteInfo\.businessName/);
  assert.match(page, /card: "summary_large_image"/);
});

test("home reviews: newest first, 16 at most, none that mention how a case ended", () => {
  const { pickHomeReviews, HOME_REVIEW_COUNT } = load("lib/reviews/home-reviews.ts");
  const review = (id, day, content = "자료가 좋았어요") => ({ id, title: "후기", content, createdAt: `2026-11-${String(day).padStart(2, "0")}T00:00:00Z` });
  const shown = pickHomeReviews([review("a", 9, "집행유예를 받았습니다"), review("b", 2), review("c", 8, "좋은 결과 있었습니다"), review("d", 5), review("e", 1)]);
  assert.equal(shown.map((item) => item.id).join(), "d,b,e");
  const many = pickHomeReviews(Array.from({ length: 20 }, (_, index) => review(String(index + 1), index + 1)));
  assert.equal(many.map((item) => item.id).join(), "20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5");
  assert.equal(HOME_REVIEW_COUNT, 3);
});

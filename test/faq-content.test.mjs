import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// FAQ rules (docs/seo/SEO_GUIDE.md section 10): one data source, answers in the
// HTML, prices from the product constants, unique course-specific questions,
// working internal links and no unsupported claims.
const read = (file) => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
function load(file, dependencies = {}, globals = {}) {
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => dependencies[name], ...globals }, { filename: file });
  return exports;
}

const family = load("lib/course/family-education.ts");
const products = load("lib/course/application-products.ts", { "@/lib/course/family-education": family });
const courses = load("lib/course/platform-courses.ts", {
  "@/lib/course/application-products": products,
  "@/lib/course/daily-reflection-marketing": load("lib/course/daily-reflection-marketing.ts"),
});
const faq = load("lib/faq/faq-content.ts", {
  "@/lib/course/application-products": products,
  "@/lib/course/family-education": family,
});
const catalog = load("lib/columns/catalog.ts", {
  "./initial": load("lib/columns/initial.ts"),
  "./dui-relapse-prevention-plan": load("lib/columns/dui-relapse-prevention-plan.ts"),
  "./library": load("lib/columns/library.ts"),
  react: { cache: (fn) => fn },
}, { process: { env: {} }, Intl, Date });

const courseSlugs = courses.platformCourseCategories.map((course) => course.slug);
const allSets = () => [
  ["home", faq.homeFaqs],
  ["common", faq.commonCourseFaqs],
  ["family", faq.familyFaqs],
  ["prison", faq.prisonFaqs],
  ...Object.entries(faq.courseFaqs),
];
const text = (item) => [item.question, ...item.answer].join(" ");

test("home FAQ has the 20 requested questions in priority order", () => {
  assert.equal(faq.homeFaqs.length, 20);
  assert.equal(faq.homeFaqs[0].question, "재범방지교육이란 무엇이며, 누가 받아야 하나요?");
  assert.equal(faq.homeFaqs[19].question, "리셋재범방지교육센터는 어떤 기관인가요?");
  assert.equal(faq.HOME_FAQ_TITLE, "재범방지교육 및 양형자료 자주 묻는 질문");
  assert.equal(faq.HOME_FAQ_PRIMARY_COUNT, 10);
});

test("every course page has 5 to 8 FAQs of its own, plus family and prison sets", () => {
  assert.equal(courseSlugs.length, 21);
  for (const slug of courseSlugs) {
    const items = faq.getCourseFaqs(slug);
    assert.ok(items.length >= 5 && items.length <= 8, `${slug} has ${items.length}`);
  }
  assert.deepEqual(Object.keys(faq.courseFaqs).sort(), [...courseSlugs].sort(), "no FAQ for a missing course");
  assert.ok(faq.familyFaqs.length >= 5);
  assert.ok(faq.prisonFaqs.length >= 5 && faq.prisonFaqs.length <= 10);
});

test("questions and answers are not repeated across sets", () => {
  const questions = new Map();
  const answers = new Map();
  for (const [set, items] of allSets()) {
    for (const item of items) {
      assert.ok(!questions.has(item.question), `"${item.question}" in ${set} and ${questions.get(item.question)}`);
      questions.set(item.question, set);
      for (const paragraph of item.answer) {
        assert.ok(!answers.has(paragraph), `answer repeated in ${set} and ${answers.get(paragraph)}`);
        answers.set(paragraph, set);
      }
      assert.ok(item.answer.length >= 1 && item.intent, `${set}: ${item.question} needs an answer and intent`);
    }
  }
});

test("answers make no unsupported or guaranteed claims", () => {
  const banned = [/시험\s*평가/, /종합평가서/, /국내\s*최대/, /국가\s*공인/, /국가\s*자격/, /의료\s*면허/, /(감형|기소유예|집행유예|무죄)[^.]{0,12}보장(합니다|됩니다|해)/, /100\s*%/, /치료(합니다|해 드립니다|를 제공)/];
  for (const [set, items] of allSets()) {
    for (const item of items) for (const pattern of banned) assert.doesNotMatch(text(item), pattern, `${set}: ${item.question}`);
  }
});

test("FAQ prices come from the product settings", () => {
  const home = faq.homeFaqs.map(text).join(" ");
  for (const price of [products.APPLICATION_PRICES.PREVENTION_BASIC, products.APPLICATION_PRICES.PREVENTION_ADVANCED, products.APPLICATION_PRICES.COUNSELING_COMPREHENSIVE, products.APPLICATION_PRICES.PRISON_BASIC, products.APPLICATION_PRICES.PRISON_ADVANCED]) {
    assert.ok(home.includes(products.formatApplicationKrw(price)), `home FAQ shows ${price}`);
  }
  assert.ok(faq.familyFaqs.map(text).join(" ").includes(products.formatApplicationKrw(family.FAMILY_EDUCATION_PRICES.PRACTICE)));
  assert.doesNotMatch(read("lib/faq/faq-content.ts"), /\d{2,3},000원/, "no hard-coded prices");
});

test("FAQ links point only to public pages that exist", async () => {
  const columns = new Set((await catalog.getColumns()).map((column) => `/columns/${column.slug}/`));
  const pages = new Set(["/courses/", "/education-certificates/", "/verify-document/", "/prison-education/", "/family-education/", "/about/", ...courseSlugs.map((slug) => `/courses/${slug}/`)]);
  for (const page of ["about", "education-certificates", "family-education", "prison-education", "verify-document"]) assert.ok(fs.existsSync(new URL(`../app/${page}/page.tsx`, import.meta.url)), page);
  for (const [set, items] of allSets()) {
    for (const item of items) {
      for (const link of item.links || []) {
        assert.ok(columns.has(link.href) || pages.has(link.href), `${set}: ${link.href}`);
        assert.ok(link.label.length >= 4, link.href);
      }
    }
  }
});

test("existing FAQs were kept when the home FAQ was rebuilt", () => {
  const daily = load("lib/course/daily-reflection-marketing.ts").DAILY_REFLECTION_FAQS;
  const common = faq.commonCourseFaqs.map((item) => item.question);
  for (const [question] of daily) assert.ok(common.includes(question), question);
  for (const question of ["재범방지교육 수료증과 양형자료는 왜 준비하나요?", "재범방지교육 이수가 진지한 반성과 어떤 관련이 있나요?", "양형자료를 제출하면 특정한 법적 결과가 보장되나요?"]) assert.ok(common.includes(question), question);
});

test("pages render FAQ answers in the HTML with native details, not on click", () => {
  const accordion = read("app/components/faq-accordion.tsx");
  assert.doesNotMatch(accordion, /^"use client"/m);
  assert.match(accordion, /<details/);
  assert.match(accordion, /<summary/);
  assert.doesNotMatch(accordion, /useState/);
  const desktop = read("app/components/desktop-home-experience.tsx");
  assert.doesNotMatch(desktop, /openFaq|FaqAccordion/, "the home FAQ is rendered once, in the shared lower section");
  assert.match(read("app/components/home-shared-lower.tsx"), /<FaqAccordion items=\{faqs\} primaryCount=\{HOME_FAQ_PRIMARY_COUNT\}/);
  assert.match(read("app/components/course-detail-redesign.tsx"), /<FaqAccordion items=\{\[\.\.\.courseFaqItems, \.\.\.commonCourseFaqs\]\}/);
  const familyPage = read("app/family-education/page.tsx");
  const legacyFamily = familyPage.indexOf("function LegacyFamilyEducationPage");
  assert.ok(familyPage.indexOf("<FaqAccordion items={familyFaqs}") > 0 && (legacyFamily < 0 || familyPage.indexOf("<FaqAccordion items={familyFaqs}") < legacyFamily), "family FAQ is in the rendered component");
  // The home FAQ is rendered once for mobile and desktop, outside the dead {false && (...)} legacy blocks.
  const homePage = read("app/page.tsx");
  assert.ok(homePage.lastIndexOf("<HomeSharedLower") > homePage.lastIndexOf("home-reskin-desktop"), "shared home FAQ follows the live desktop tree");
  assert.match(read("app/components/prison-education-redesign.tsx"), /<FaqAccordion items=\{prisonFaqs\}/);
  // FAQ rich results ended in 2026; no FAQPage markup is added for ranking.
  assert.doesNotMatch(read("app/page.tsx") + read("app/courses/[slug]/page.tsx"), /"FAQPage"/);
});

test("priority ad landing courses answer case-specific sentencing-material questions", () => {
  const need = {
    "dui-prevention": "음주운전 양형자료는 어떤 종류를 준비할 수 있나요?",
    "sexual-offense-prevention": "성범죄 양형자료는 어떤 순서로 준비하나요?",
    "drug-addiction-relapse-prevention": "마약 사건 양형자료로 무엇을 준비할 수 있나요?",
    "voice-phishing-prevention": "보이스피싱 사건 양형자료로 어떤 서류를 받을 수 있나요?",
  };
  for (const [slug, question] of Object.entries(need)) {
    const item = faq.courseFaqs[slug].find((entry) => entry.question === question);
    assert.ok(item, `${slug}: ${question}`);
    assert.match(text(item), /수료증/);
  }
  assert.match(text(faq.courseFaqs["drug-addiction-relapse-prevention"].at(-1)), /대신할 수 없습니다/, "designated diversion programs are not replaced");
});

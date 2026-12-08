// Writes docs/seo/FAQ_CONTENT.md from lib/faq/faq-content.ts: every question,
// answer, link and search intent, for review. Run: node scripts/faq-report.mjs
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const read = (file) => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
function load(file, dependencies = {}) {
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => dependencies[name] }, { filename: file });
  return exports;
}
const family = load("lib/course/family-education.ts");
const products = load("lib/course/application-products.ts", { "@/lib/course/family-education": family });
const courses = load("lib/course/platform-courses.ts", { "@/lib/course/application-products": products, "@/lib/course/daily-reflection-marketing": load("lib/course/daily-reflection-marketing.ts") });
const faq = load("lib/faq/faq-content.ts", { "@/lib/course/application-products": products, "@/lib/course/family-education": family });

const titles = Object.fromEntries(courses.platformCourseCategories.map((course) => [course.slug, course.title]));
const section = (title, where, items) => [
  `## ${title}`, "", `표시 위치: ${where}. ${items.length}문항.`, "",
  ...items.flatMap((item, index) => [
    `### ${index + 1}. ${item.question}`, "",
    ...item.answer.map((paragraph) => paragraph + "\n"),
    item.links?.length ? "링크: " + item.links.map((link) => `[${link.label}](${link.href})`).join(", ") + "\n" : "",
    `검색 의도: ${item.intent}`, "",
  ]),
];
const courseEntries = Object.entries(faq.courseFaqs);
const total = faq.homeFaqs.length + faq.commonCourseFaqs.length + faq.familyFaqs.length + faq.prisonFaqs.length + courseEntries.reduce((sum, [, items]) => sum + items.length, 0);
const lines = [
  "# FAQ 전체 문답", "",
  "`node scripts/faq-report.mjs`로 `lib/faq/faq-content.ts`에서 생성한 문서다. 직접 고치지 말고 데이터 파일을 고친 뒤 다시 생성한다.", "",
  `총 ${total}문항: 메인 ${faq.homeFaqs.length}, 교육과정별 ${courseEntries.reduce((sum, [, items]) => sum + items.length, 0)}(${courseEntries.length}개 과정), 과정 공통 ${faq.commonCourseFaqs.length}, 가족교육 ${faq.familyFaqs.length}, 수용자교육 ${faq.prisonFaqs.length}.`, "",
  ...section("메인 홈페이지", `메인 PC·모바일, 처음 ${faq.HOME_FAQ_PRIMARY_COUNT}개 표시 후 나머지는 '질문 더 보기'`, faq.homeFaqs),
  ...courseEntries.flatMap(([slug, items]) => section(`${titles[slug] || slug} (/courses/${slug}/)`, "교육과정 상세 하단", items)),
  ...section("과정 공통 질문", "모든 교육과정 상세의 '과정 공통 질문 더 보기'(기존 과정 FAQ 보존)", faq.commonCourseFaqs),
  ...section("가족교육 (/family-education/)", "가족교육 페이지 하단", faq.familyFaqs),
  ...section("수용자교육 (/prison-education/)", "수용자교육 페이지(수용자 전용 빌드 배포 시 반영)", faq.prisonFaqs),
];
fs.writeFileSync(new URL("../docs/seo/FAQ_CONTENT.md", import.meta.url), lines.join("\n"));
console.log(`FAQ_CONTENT.md: ${total} questions`);

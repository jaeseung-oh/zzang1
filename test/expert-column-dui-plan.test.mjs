import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const read = (file) => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
function load(file, dependencies = {}, globals = {}) {
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => dependencies[name], ...globals }, { filename: file });
  return exports;
}

const { duiRelapsePreventionPlanColumn: column } = load("lib/columns/dui-relapse-prevention-plan.ts");
const initial = load("lib/columns/initial.ts");
const catalog = load("lib/columns/catalog.ts", {
  "./initial": initial, "./dui-relapse-prevention-plan": { duiRelapsePreventionPlanColumn: column }, "./library": load("lib/columns/library.ts"), react: { cache: (fn) => fn },
}, { process: { env: {} }, Intl, Date });

test("DUI relapse prevention plan column keeps its URL, SEO fields and the existing column", async () => {
  assert.equal(column.slug, "dui-relapse-prevention-plan");
  assert.equal(column.seoTitle, "음주운전 재발방지계획서 작성 방법 및 예시 | 리셋재범방지교육센터");
  assert.match(column.description, /^음주운전 재발방지계획서에는 어떤 내용을 작성해야 할까요\?/);
  assert.equal(column.coverAlt, "음주운전 재발방지계획서 작성 및 실천계획 수립");
  assert.ok(fs.existsSync(new URL("../public" + column.cover, import.meta.url)));
  const columns = await catalog.getColumns();
  const slugs = columns.map((entry) => entry.slug);
  assert.equal(new Set(slugs).size, slugs.length, "no duplicate slugs");
  assert.ok(slugs.includes(initial.initialColumn.slug), "existing column kept");
  const dates = columns.map((entry) => entry.publishedAt);
  assert.equal(JSON.stringify(dates), JSON.stringify([...dates].sort().reverse()), "newest first");
  assert.ok(slugs.includes(column.slug));
  const related = await catalog.getRelatedColumns(column);
  assert.equal(related[0].slug, initial.initialColumn.slug, "chosen related column first");
  assert.ok(related.every((entry) => entry.slug !== column.slug));
});

test("column body keeps all seven sections, the example and the disclaimer, without placeholder text", () => {
  const headings = column.body.match(/^## .+$/gm);
  assert.equal(headings.length, 7);
  headings.forEach((heading, index) => assert.ok(heading.startsWith("## 0" + (index + 1) + ". "), heading));
  assert.doesNotMatch(column.body, /이 위치에|삽입\]|버튼\]|칼럼 본문 종료/);
  assert.match(column.body, /:::document\n### 음주운전 재발방지계획서[\s\S]+\[\[sign\]\]\n:::/);
  assert.match(column.body, /법령에 따른 의무교육을 대체하지 않습니다\.$/);
  for (const figure of ["letter-vs-plan", "dui-reasons", "plan-steps", "prevention-methods", "hangover-morning"]) {
    assert.ok(column.body.includes(`[[figure:${figure}]]`), figure);
  }
  assert.equal((column.body.match(/^\|/gm) || []).length, 6 + 7 + 7, "three comparison tables");
});

test("figures use committed static images and the chart matches the survey figures", () => {
  const figures = read("app/components/columns/column-figures.tsx");
  for (const file of figures.match(/file="[\w-]+\.svg"/g).map((match) => match.slice(6, -1))) {
    assert.ok(fs.existsSync(new URL("../public/images/columns/dui-plan/" + file, import.meta.url)), file);
  }
  assert.match(figures, /value: 20\.7[\s\S]+value: 20\.4[\s\S]+value: 18\.1/);
  assert.match(figures, /음주운전 교통안전교육 수강생/);
  assert.match(figures, /width: \(value \/ axisMax\) \* 100 \+ "%"/);
});

test("related courses link to existing course pages and no conversion events are added", () => {
  const courses = read("lib/course/platform-courses.ts");
  for (const { slug } of column.relatedCourses) assert.match(courses, new RegExp(`slug: "${slug}"`));
  const page = read("app/columns/[slug]/page.tsx") + read("app/components/columns/column-figures.tsx");
  assert.doesNotMatch(page, /trackGoogleAdsPurchaseConversion|wcs_do|conversion|purchase/i);
});

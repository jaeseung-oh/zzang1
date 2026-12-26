import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const url = (file) => new URL("../" + file, import.meta.url);
const read = (file) => fs.readFileSync(url(file), "utf8");
function load(file, dependencies = {}, globals = {}) {
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => dependencies[name], ...globals }, { filename: file });
  return exports;
}
const catalog = load("lib/columns/catalog.ts", {
  "./initial": load("lib/columns/initial.ts"),
  "./dui-relapse-prevention-plan": load("lib/columns/dui-relapse-prevention-plan.ts"),
  "./library": load("lib/columns/library.ts"),
  react: { cache: (fn) => fn },
}, { process: { env: {} }, Intl, Date });
const picksWith = (columns) => load("lib/columns/home-picks.ts", { "./catalog": { getColumns: async () => columns } });

test("the home band shows the three chosen columns in order, with their own titles", async () => {
  const shown = await picksWith(await catalog.getColumns()).getHomeColumns();
  assert.equal(JSON.stringify(shown.map(({ column, label }) => [column.slug, label, column.title])), JSON.stringify([
    ["dui-relapse-prevention-plan", "작성 가이드", "음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요?"],
    ["sentencing-materials-guide", "양형자료", "형사재판 양형자료에는 어떤 것이 있을까? 종류와 준비 순서"],
    ["certificate-issuance-and-submission", "수료증", "재범방지교육 수료증 발급방법과 제출 전에 확인할 것"],
  ]));
});

test("a private or missing pick is replaced by the newest published column", async () => {
  const published = await catalog.getColumns();
  const columns = published.filter((column) => column.slug !== "sentencing-materials-guide");
  const shown = await picksWith(columns).getHomeColumns();
  const newest = columns.find((column) => !["dui-relapse-prevention-plan", "certificate-issuance-and-submission"].includes(column.slug));
  assert.equal(shown.map(({ column }) => column.slug).join(), ["dui-relapse-prevention-plan", "certificate-issuance-and-submission", newest.slug].join());
  assert.equal(shown[2].label, newest.category);
  assert.equal((await picksWith([]).getHomeColumns()).length, 0);
});

test("every built-in cover has a home page thumbnail; other image addresses are kept", () => {
  const { columnThumb } = picksWith([]);
  for (const column of catalog.builtInColumns) {
    assert.match(columnThumb(column.cover), /^\/images\/columns\/thumbs\//, column.slug);
    assert.ok(fs.existsSync(url("public" + columnThumb(column.cover))), `${column.slug}: run node scripts/build-column-thumbs.mjs`);
  }
  assert.equal(columnThumb("https://example.com/cover.jpg"), "https://example.com/cover.jpg");
});

test("the band sits between the reviews and the course list", () => {
  const page = read("app/page.tsx");
  const at = (text) => page.indexOf(text);
  assert.ok(at('id="home-reviews"') < at("<HomeColumnGuide />") && at("<HomeColumnGuide />") < at('id="home-courses"'));
});

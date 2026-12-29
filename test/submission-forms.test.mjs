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
  vm.runInNewContext(outputText, { exports, require }, { filename: file });
  return exports;
}
const { submissionForms } = load("lib/course/submission-forms.ts");
const { preventionDocumentCategoryLabels, preventionDocuments } = load("lib/course/prevention-documents.ts");
const { buildSubmission, buildReference, buildRuledSheet, REFERENCE_BANNER } = load("lib/documents/prevention-paper.ts");
const metrics = { charWidth: (char) => /[가-힣]/.test(char) ? 0.33 : 0.2 };
const kinds = ["prevention-plan", "action-plan", "pledge"];
const text = (page) => page.filter((op) => op.kind === "text").map((op) => op.text).join("\n");
const empty = { name: "김시험", birthDate: "1990년 1월 1일", answers: ["", "", ""], checks: [], extra: "", promiseLines: true };
const each = (run) => { for (const category of Object.keys(preventionDocumentCategoryLabels)) for (const kind of kinds) run(category, kind, preventionDocuments.find((item) => item.category === category && item.kind === kind)); };

test("every case type has the three documents and their wording", () => {
  assert.equal(Object.keys(submissionForms).sort().join(), Object.keys(preventionDocumentCategoryLabels).sort().join());
  each((category, kind, document) => assert.ok(document, category + kind));
});

test("the form to hand in carries no help text, centre name or claim about what happened", () => {
  each((category, kind, { title }) => {
    const pages = buildSubmission(metrics, category, kind, title, empty).pages;
    const all = pages.map(text).join("\n");
    assert.doesNotMatch(all, /참고용|작성 ?(요령|코멘트|예시|메모)|중요 작성내용|리셋|센터|resetedu|제출하지|주세요/, category + kind);
    assert.doesNotMatch(all, /이수(했|하였)|학습(했|하였)|수료(했|하였)|치료를 받(고|았)|변제|피해를 회복|감형|선처/, category + kind);
    assert.match(all, /작성일: 20 {6}년 {6}월 {6}일/);
    assert.equal(pages.flat().filter((op) => op.kind === "image" || (op.color && op.color !== "#000000" && op.color !== "#555555")).length, 0);
  });
});

test("long answers keep the signature together and number the pages", () => {
  const long = "멈출 수 있었던 순간이 있었습니다. ".repeat(60);
  each((category, kind, { title }) => {
    const pages = buildSubmission(metrics, category, kind, title, { ...empty, name: "가".repeat(60), answers: [long, long, "나".repeat(900)], extra: long, checks: submissionForms[category].checks.map(() => ({ done: "yes", note: "다".repeat(60) })) }).pages.map(text);
    assert.match(pages.find((page) => page.includes("작성일:")), /\(서명\)/);
    assert.ok(pages.at(-1).split("\n").length > 6, "signature alone on " + category + kind);
    if (pages.length > 1) pages.forEach((page, index) => assert.ok(page.includes(`${index + 1} / ${pages.length}`)));
  });
});

test("every page of the example is marked, the ruled sheet is not", () => {
  const identity = { name: "", birthDate: "", phoneNumber: "", address: "", writtenDate: "" };
  each((category, kind, { title }) => {
    for (const page of buildReference(metrics, category, kind, identity, "logo").pages) assert.ok(text(page).includes(REFERENCE_BANNER) && text(page).includes("리셋재범방지교육센터"), category + kind);
    const [sheet, ...more] = buildRuledSheet(metrics, kind, title).pages;
    assert.equal(more.length, 0);
    assert.doesNotMatch(text(sheet), /참고용|리셋/);
  });
});

test("what the member writes stays in memory", () => {
  const screen = read("app/prevention-documents/form-document.tsx");
  assert.doesNotMatch(screen, /sessionStorage|trackEvent|gtag|dataLayer|fetch\(/);
  assert.equal((screen.match(/localStorage\.setItem/g) || []).length, 1);
  assert.match(screen, /JSON\.stringify\(\{ login, documents: /);
  assert.doesNotMatch(screen + read("lib/course/submission-forms.ts"), /자필이면 감형|자필만 인정/);
});

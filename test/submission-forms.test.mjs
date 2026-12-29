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
const { writingGuides, blankGuides } = load("lib/course/writing-guides.ts");
const { getSubmissionBody, readBlanks, fillBlanks } = load("lib/documents/submission-body.ts");
const metrics = { charWidth: (char) => /[가-힣]/.test(char) ? 0.33 : 0.2 };
const kinds = ["prevention-plan", "action-plan", "pledge"];
const text = (page) => page.filter((op) => op.kind === "text").map((op) => op.text).join("\n");
const empty = { name: "김시험", birthDate: "1990년 1월 1일", answers: ["", "", ""], edits: {}, blanks: {}, checks: [], extra: "", promise: "", promiseLines: true };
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
    assert.doesNotMatch(all, /이수(했|하였)|수료(했|하였)|치료를 받(고|았)|변제(했|하였)|피해를 회복(했|하였)|감형|선처|지인으로부터 관련 업무를 제안받았을|저는 당시/, category + kind);
    assert.match(all, /작성일: 20 {6}년 {6}월 {6}일/);
    assert.equal(pages.flat().filter((op) => op.kind === "image" || (op.color && op.color !== "#000000" && op.color !== "#555555")).length, 0);
  });
});

test("the form keeps the existing text and has only a few places to fill in", () => {
  each((category, kind, { title }) => {
    const { blocks, checks } = getSubmissionBody(category, kind);
    const flat = (value) => value.replace(/\s/g, "");
    const all = flat(buildSubmission(metrics, category, kind, title, empty).pages.map((page) => text(page).replace(/\n\d+ \/ \d+$/, "")).join(""));
    const words = blocks.filter((block) => "text" in block);
    for (const block of words) assert.ok(all.includes(flat(block.text)), category + kind + block.text.slice(0, 30));
    assert.ok(words.map((block) => block.text).join("").length > { "prevention-plan": 1200, "action-plan": 280, pledge: 280 }[kind], category + kind);
    assert.ok(words.some((block) => /겠습니다/.test(block.text)), category + kind);
    assert.equal(blocks.filter((block) => block.type === "own").map((block) => block.field).join(), kind === "prevention-plan" ? "0,1,2" : "");
    assert.equal(blocks.filter((block) => block.type === "checks").length, kind === "action-plan" ? 1 : 0);
    assert.ok(kind !== "action-plan" || checks.length >= 3);
    // Text the member changed or removed on the screen.
    const at = blocks.findIndex((block) => block.type === "text");
    const changed = flat(buildSubmission(metrics, category, kind, title, { ...empty, edits: { [at]: "내가 고친 문장입니다." } }).pages.map(text).join(""));
    assert.ok(changed.includes("내가고친문장입니다.") && !changed.includes(flat(blocks[at].text)));
  });
});

test("every blank of the text can be filled in on the screen", () => {
  let lines = 0;
  each((category, kind, { title }) => {
    getSubmissionBody(category, kind).blocks.forEach((block, index) => {
      if (!("text" in block) || !block.text.includes("__")) return;
      lines += 1;
      const line = readBlanks(block.text);
      assert.ok(line.label && line.pieces.length > 1, category + block.text);
      const values = line.pieces.slice(1).map((_, at) => `값${at}`);
      const page = buildSubmission(metrics, category, kind, title, { ...empty, blanks: { [index]: { picks: line.choices.slice(0, 1), values } } }).pages.map(text).join("\n");
      for (const value of [...values, ...line.choices.slice(0, 1)]) assert.ok(page.includes(value), category + block.text);
      assert.ok(!page.includes(block.text));
    });
  });
  assert.equal(lines, 20);
  assert.equal(fillBlanks("평균 음주량: 소주 ____병 / 맥주 ____잔 / 기타 ____________", { picks: [], values: ["1", "", "막걸리 한 병"] }), "평균 음주량: 소주 1병 / 막걸리 한 병");
  assert.equal(fillBlanks("음주 빈도: 주 ____회 / 월 ____회", { picks: [], values: ["2"] }), "음주 빈도: 주 2회");
  assert.equal(fillBlanks("주된 음주 상황: 회식, 혼술, 기타 ____", { picks: ["혼술"], values: [] }), "주된 음주 상황: 혼술");
  assert.equal(fillBlanks("음주 빈도: 주 ____회", { picks: [], values: [" "] }), "음주 빈도: 주 ____회");
  const pledge = buildSubmission(metrics, "dui", "pledge", "서약서", { ...empty, promise: "차 열쇠를 집에 두고 나가겠습니다." }).pages.map(text).join("\n");
  assert.match(pledge, /나의 다짐\n차 열쇠를 집에 두고 나가겠습니다\./);
});

test("every case has its own guidance for each place, and none of it is printed", () => {
  const seen = new Set();
  each((category, kind, { title }) => {
    const page = buildSubmission(metrics, category, kind, title, empty).pages.map(text).join("").replace(/\s/g, "");
    for (const place of ["cause", "risk", "action", "extra", "promise"]) {
      const { how, example } = writingGuides[category][place];
      assert.ok(how.length > 12 && /니다\.$/.test(example), category + place);
      assert.ok(!page.includes(how.replace(/\s/g, "")) && !page.includes(example.replace(/\s/g, "")), category + kind + place);
      if (kind === "pledge") { assert.ok(!seen.has(example), example); seen.add(example); }
    }
    for (const block of getSubmissionBody(category, kind).blocks) if ("text" in block && readBlanks(block.text)) assert.ok(blankGuides[readBlanks(block.text).label], block.text);
  });
});

test("long answers keep the signature together and number the pages", () => {
  const long = "멈출 수 있었던 순간이 있었습니다. ".repeat(60);
  each((category, kind, { title }) => {
    const pages = buildSubmission(metrics, category, kind, title, { ...empty, name: "가".repeat(60), answers: [long, long, "나".repeat(900)], extra: long, checks: getSubmissionBody(category, kind).checks.map(() => ({ done: "yes", note: "다".repeat(60) })) }).pages.map(text);
    assert.match(pages.find((page) => page.includes("작성일:")), /\(서명\)/);
    assert.ok(pages.at(-1).split("\n").length > 4, "signature alone on " + category + kind);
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

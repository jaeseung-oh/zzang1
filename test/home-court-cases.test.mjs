import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const read = (file) => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
const exports = {};
vm.runInNewContext(ts.transpileModule(read("lib/course/court-recognition.ts"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });

test("every court case has its case number, court, date, quote and sentence", () => {
  assert.ok(exports.courtCases.length >= 3);
  for (const item of exports.courtCases) {
    assert.match(item.caseNumber, /^20\d\d(고단|고합|고정|노)\d+$/);
    assert.match(item.court, /법원/);
    assert.match(item.date, /^20\d\d\. \d+\. \d+\.$/);
    assert.match(item.quote, /교육/);
    assert.ok(item.result);
  }
  for (const item of exports.pressReports) assert.ok(item.outlet && item.date && item.quote.includes("교육") && item.result);
});

test("the section promises no result and does not present the cases as our students'", () => {
  const section = read("app/components/home-court-cases.tsx");
  assert.doesNotMatch(section, /수강생|저희|본 센터/);
  assert.doesNotMatch(section + JSON.stringify(exports), /보장|100\s*%|무조건|반드시/);
});

test("case numbers in the FAQ answer are in the checked list", () => {
  const numbers = read("lib/faq/faq-content.ts").match(/20\d\d(고단|고합|고정|노)\d+/g);
  assert.ok(numbers.length >= 2);
  for (const number of numbers) assert.ok(exports.courtCases.some((item) => item.caseNumber === number), number);
});

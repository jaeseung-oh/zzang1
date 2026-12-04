import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = fs.readFileSync(new URL("../app/certificate/detail-pagination.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const holder = { exports: {} };
new Function("exports", compiled)(holder.exports);
const { paginateDetail } = holder.exports;

const lineHeight = 20;
const lineCount = (text) => Math.ceil([...text.trim()].length / 30);
const measure = ({ kind, text }) => (kind === "heading" ? 30 : 8 + lineCount(text) * lineHeight);
const layout = { firstHeight: 310, continuationHeight: 430, footerHeight: 95, lineHeight, measure };
const text = "실제 교육내용 CBT, STOP 및 If–Then 계획을 검토합니다. ";
const sections = (count, repeat) => Array.from({ length: count }, (_, index) => ({
  heading: `${index + 1}) 교육내용`,
  paragraphs: [(text.repeat(repeat) + `항목 ${index + 1}.`).trim()],
}));

function checkDocument(input, size = layout) {
  const pages = paginateDetail(input, false, size);
  assert.ok(pages.every((page) => page.length), "no empty printed pages");
  const expected = input.flatMap(({ heading, paragraphs }) => [heading, ...paragraphs]).join("");
  assert.equal(pages.flat().map((block) => block.text).join(""), expected);
  pages.forEach((page, index) => {
    const height = page.reduce((sum, block) => sum + measure(block), 0);
    const last = index === pages.length - 1;
    assert.ok(height + (last ? size.footerHeight : 0) <= (index ? size.continuationHeight : size.firstHeight));
    assert.notEqual(page.at(-1).kind, "heading", "heading must travel with its opening");
    if (!last && pages[index + 1][0].kind === "paragraph") {
      assert.ok(lineCount(page.at(-1).text) >= 3);
      assert.ok(lineCount(pages[index + 1][0].text) >= 3);
    }
  });
  return pages;
}

test("one short section uses one sheet", () => {
  assert.equal(checkDocument(sections(1, 1)).length, 1);
});

test("three, eight and sixteen items paginate by their measured size", () => {
  const pageCounts = [3, 8, 16].map((quantity) => checkDocument(sections(quantity, 4)).length);
  assert.ok(pageCounts[0] < pageCounts[1] && pageCounts[1] < pageCounts[2]);
});

test("a long mixed-language paragraph splits across sheets without losing text", () => {
  const result = checkDocument(sections(1, 80));
  assert.ok(result.length > 3);
  assert.equal(result.flat().filter((block) => block.kind === "heading").length, 1);
});

test("a heading moves with its text when the remaining room is too small", () => {
  const result = checkDocument(sections(3, 4), { ...layout, firstHeight: 224 });
  assert.equal(result[1][0].kind, "heading");
  assert.equal(result[1][0].text, "2) 교육내용");
});

test("space for issuance is reserved on the last page with body text", () => {
  const input = sections(2, 4);
  const result = checkDocument(input, { ...layout, firstHeight: 350, footerHeight: 165 });
  assert.ok(result.length > 1);
  assert.ok(result.at(-1).some((block) => block.kind === "paragraph"));
});

test("the first sheet can contain only identification tables when the last section needs more room", () => {
  const input = sections(1, 1);
  const result = paginateDetail(input, false, { ...layout, firstHeight: 120 });
  assert.deepEqual(result, [[], [
    { kind: "heading", text: input[0].heading },
    { kind: "paragraph", text: input[0].paragraphs[0] },
  ]]);
});

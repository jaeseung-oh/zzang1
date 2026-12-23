import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFileSync(path, "utf8");

function load(path) {
  const { outputText } = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const module = { exports: {} };
  // Only pure data and category filters are used here, so imports are stubbed.
  new Function("module", "exports", "require", outputText)(module, module.exports, () => ({}));
  return module.exports;
}

const { preventionDocuments } = load("lib/course/prevention-documents.ts");
const detail = read("app/components/course-detail-redesign.tsx");
const categories = [...new Set(preventionDocuments.map((document) => document.category))];

test("every course has one education review whose title is a 소감문, separate from the reflection guide", () => {
  assert.ok(categories.length >= 21, `categories: ${categories.length}`);
  for (const category of categories) {
    const reviews = preventionDocuments.filter((d) => d.category === category && d.kind === "education-review");
    assert.equal(reviews.length, 1, category);
    assert.match(reviews[0].title, /소감문$/, category);
    assert.equal(reviews[0].advancedOnly, true, category);
  }
});

test("course detail picks the review document by kind, not the first advanced-only document", () => {
  assert.match(detail, /const review = provided\.find\(\(document\) => document\.kind === "education-review"\)/);
  assert.doesNotMatch(detail, /provided\.find\(\(document\) => document\.advancedOnly\)/);
});

test("the six courses with a reflection guide have real 소감문 and 반성문 content files", () => {
  const bodies = {
    ...load("lib/course/course-writing-materials.ts").courseWritingMaterials,
    ...load("lib/course/new-course-document-fulltext.ts").newCourseDocumentBodies,
  };
  const withGuide = preventionDocuments.filter((d) => d.kind === "reflection-guide").map((d) => d.category);
  assert.deepEqual([...withGuide].sort(), ["corporate-crime", "domestic-violence", "gambling-venue", "obstruction-public-duty", "property-crime", "school-violence"]);
  for (const category of withGuide) {
    assert.match(bodies[category]["education-review"].split("\n")[0], /소감문$/, category);
    assert.match(bodies[category]["reflection-guide"].split("\n")[0], /반성문/, category);
  }
});

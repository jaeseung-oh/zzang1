import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync(new URL("../lib/course/prevention-documents.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const module = { exports: {} };
vm.runInNewContext(js, { module, exports: module.exports, Set, String, Number, Date, console }, { filename: "prevention-documents.ts" });
const { buildDocumentIdentity, canAccessPreventionDocument, getPreventionDocumentCategoryFromEnrollment, getPreventionDocumentsForCategory, getPreventionDocumentsForEnrollment, isAdvancedPreventionDocumentsEnrollment, isPreventionDocumentsEnrollment } = module.exports;

test("paid DUI basic enrollment can open prevention documents", () => {
  const enrollment = { courseId: "dui-prevention-basic", productId: "basic", courseTitle: "음주운전 재범방지교육", amount: 49000 };
  assert.equal(isPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), "dui");
});

test("manual enrollment without payment amount can open prevention documents", () => {
  const enrollment = { courseId: "dui-prevention-basic", productId: "basic", courseTitle: "음주운전 재범방지교육", amount: null };
  assert.equal(isPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), "dui");
});

test("DUI CBT basic payment id opens exactly the basic DUI documents", () => {
  const enrollment = { courseId: "dui-prevention-basic", productId: "dui-cbt-basic", courseTitle: "음주운전 재범방지교육", amount: null };
  assert.equal(isPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), "dui");
  assert.equal(isAdvancedPreventionDocumentsEnrollment(enrollment), false);
  assert.equal(getPreventionDocumentsForEnrollment(enrollment).map((document) => document.id).join(","), "prevention-plan,drinking-action-plan,pledge");
});

test("specific course id decides non-DUI document category even with generic basic product id", () => {
  const enrollment = { courseId: "violence-basic", productId: "basic", courseTitle: "폭력범죄 재범방지교육", amount: null };
  assert.equal(isPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), "violence");
});


test("new prevention document categories resolve and expose three documents", () => {
  const cases = [
    ["fraud-basic", "fraud"],
    ["unlicensed-driving-basic", "unlicensed-driving"],
    ["hangover-driving-basic", "hangover-driving"],
    ["legal-compliance-awareness-basic", "legal-compliance-awareness"],
    ["prostitution-basic", "prostitution"],
  ];
  cases.forEach(([courseId, category]) => {
    const enrollment = { courseId, productId: courseId, courseTitle: courseId, amount: 49000 };
    assert.equal(isPreventionDocumentsEnrollment(enrollment), true, courseId);
    assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), category, courseId);
    assert.equal(getPreventionDocumentsForCategory(category).length, 3, category);
  });
});

test("renewed property, school, and domestic advanced courses expose reflection guide and education review", () => {
  ["property-crime", "school-violence", "domestic-violence"].forEach((category) => {
    const basic = getPreventionDocumentsForCategory(category);
    const advanced = getPreventionDocumentsForCategory(category, { includeAdvancedOnly: true });
    assert.equal(basic.length, 3, category + " basic documents");
    assert.equal(advanced.length, 5, category + " advanced documents");
    assert.deepEqual(
      Array.from(advanced.slice(3).map((document) => document.kind)),
      ["reflection-guide", "education-review"],
      category + " advanced-only document kinds",
    );
  });
});


test("DUI CBT advanced payment id opens basic and advanced DUI documents", () => {
  const enrollment = { courseId: "dui-cbt-advanced", productId: "dui-cbt-advanced", courseTitle: "인지행동기반 재발방지교육 심화과정", amount: null };
  assert.equal(isPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), "dui");
  assert.equal(isAdvancedPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentsForEnrollment(enrollment).map((document) => document.id).join(","), "prevention-plan,drinking-action-plan,pledge,dui-education-review");
});

test("counseling DUI enrollment is treated as advanced prevention documents access", () => {
  const enrollment = { courseId: "dui-cbt-advanced", productId: "dui-cbt-counseling", productTitle: "심리상담 종합과정", amount: 199000 };
  assert.equal(isPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(isAdvancedPreventionDocumentsEnrollment(enrollment), true);
  assert.equal(getPreventionDocumentsForEnrollment(enrollment).map((document) => document.id).join(","), "prevention-plan,drinking-action-plan,pledge,dui-education-review");
  assert.equal(getPreventionDocumentCategoryFromEnrollment(enrollment), "dui");
});

test("every education category exposes the correct documents for basic, advanced, and counseling tiers", () => {
  const families = [
    { category: "dui", basicCourse: "dui-prevention-basic", basicProduct: "dui-cbt-basic", advancedCourse: "dui-cbt-advanced", advancedProduct: "dui-cbt-advanced", counselingProduct: "dui-cbt-counseling" },
    { category: "violence", basicCourse: "violence-basic", advancedCourse: "violence-advanced" },
    { category: "gambling", basicCourse: "gambling-basic", advancedCourse: "gambling-advanced" },
    { category: "sexual-offense", basicCourse: "sexual-offense-basic", advancedCourse: "sexual-offense-advanced" },
    { category: "prostitution", basicCourse: "prostitution-basic", advancedCourse: "prostitution-advanced" },
    { category: "drug", basicCourse: "drug-addiction-relapse-prevention", basicProduct: "drug-addiction-basic", advancedCourse: "drug-addiction-relapse-prevention", advancedProduct: "drug-addiction-premium", counselingProduct: "drug-addiction-premium-counseling" },
    { category: "digital-crime", basicCourse: "digital-crime-basic", advancedCourse: "digital-crime-advanced" },
    { category: "fraud", basicCourse: "fraud-basic", advancedCourse: "fraud-advanced" },
    { category: "unlicensed-driving", basicCourse: "unlicensed-driving-basic", advancedCourse: "unlicensed-driving-advanced" },
    { category: "hangover-driving", basicCourse: "hangover-driving-basic", advancedCourse: "hangover-driving-advanced" },
    { category: "reckless-retaliatory-driving", basicCourse: "reckless-retaliatory-driving-basic", advancedCourse: "reckless-retaliatory-driving-advanced" },
    { category: "defamation-insult", basicCourse: "defamation-insult-basic", advancedCourse: "defamation-insult-advanced" },
    { category: "voice-phishing", basicCourse: "voice-phishing-basic", advancedCourse: "voice-phishing-advanced" },
    { category: "digital-sexual-crime", basicCourse: "digital-sexual-crime-basic", advancedCourse: "digital-sexual-crime-advanced" },
    { category: "legal-compliance-awareness", basicCourse: "legal-compliance-awareness-basic", advancedCourse: "legal-compliance-awareness-advanced" },
  ];

  families.forEach((family) => {
    const basic = { courseId: family.basicCourse, productId: family.basicProduct || family.basicCourse, productTitle: "기본 수료과정", planId: "basic" };
    const advancedProduct = family.advancedProduct || family.advancedCourse;
    const advanced = { courseId: family.advancedCourse, productId: advancedProduct, productTitle: "심화이수과정", planId: "advanced" };
    const counseling = { courseId: family.advancedCourse, productId: family.counselingProduct || advancedProduct + "-counseling", productTitle: "심리상담 종합과정", planId: "counseling" };

    assert.equal(getPreventionDocumentCategoryFromEnrollment(basic), family.category, family.category + " basic category");
    assert.equal(getPreventionDocumentCategoryFromEnrollment(advanced), family.category, family.category + " advanced category");
    assert.equal(getPreventionDocumentCategoryFromEnrollment(counseling), family.category, family.category + " counseling category");
    assert.equal(getPreventionDocumentsForEnrollment(basic).length, 3, family.category + " basic documents");
    assert.equal(getPreventionDocumentsForEnrollment(advanced).length, 4, family.category + " advanced documents");
    assert.equal(getPreventionDocumentsForEnrollment(counseling).length, 4, family.category + " counseling documents");
    getPreventionDocumentsForEnrollment(basic).forEach((document) => assert.equal(canAccessPreventionDocument(document, basic), true, family.category + " basic " + document.id));
    getPreventionDocumentsForEnrollment(advanced).forEach((document) => assert.equal(canAccessPreventionDocument(document, advanced), true, family.category + " advanced " + document.id));
    getPreventionDocumentsForEnrollment(counseling).forEach((document) => assert.equal(canAccessPreventionDocument(document, counseling), true, family.category + " counseling " + document.id));
  });
});


test("prevention document identity uses corrected profile birth date and phone before locked fallback", () => {
  const identity = buildDocumentIdentity({
    fullName: "회원",
    realName: "홍길동",
    dateOfBirth: "2000-02-03",
    birthDate: "2000-02-03",
    phone: "010-2222-3333",
    phoneNumber: "010-1111-2222",
    certificateIdentity: { realName: "홍길동", dateOfBirth: "1999-01-01" },
  });
  assert.equal(identity.birthDate, "2000-02-03");
  assert.equal(identity.phoneNumber, "010-1111-2222");
});

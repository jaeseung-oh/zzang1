import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// Every product on sale, bought or given by hand in the admin: the server must allow the course, and the member's
// screens must find the course, its lessons and every written document of the case type.
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file);
  const module = { exports: {} };
  cache.set(file, module.exports);
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const resolve = (name) => {
    if (name.includes("firebase")) return {};
    if (!name.startsWith("@/") && !name.startsWith(".")) return require(name);
    const base = name.startsWith("@/") ? name.slice(2) : path.join(path.dirname(file), name);
    const found = [base + ".ts", base + ".tsx", base + "/index.ts"].find((item) => fs.existsSync(path.join(root, item)));
    return load(found);
  };
  new Function("require", "module", "exports", js)(resolve, module, module.exports);
  cache.set(file, module.exports);
  return module.exports;
};
const documents = load("lib/course/prevention-documents.ts");
const catalog = load("lib/course/catalog.ts");
const enrollments = load("lib/course/enrollment-service.ts");

const source = fs.readFileSync(path.join(root, "worker.js"), "utf8").replace(/^import .*;$/gm, "").replace("export default {", "const __defaultExport = {").replace(/export \{[^}]*\};\s*$/, "")
  + "\nglobalThis.__exports = { APPLICATION_PRODUCTS, getEnrollmentAccessDecision, isFirestoreEnrollmentActiveRecord, resolveCanonicalCourseId, buildEnrollmentApiRecord };";
const context = { console, crypto: { subtle: {} }, TextEncoder, TextDecoder, URL, URLSearchParams, Date, Promise, Set, Map, Object, String, Number, Boolean, Array, Math, RegExp, Error };
vm.runInNewContext(source, context, { filename: "worker.js" });
const { APPLICATION_PRODUCTS, getEnrollmentAccessDecision, isFirestoreEnrollmentActiveRecord, resolveCanonicalCourseId, buildEnrollmentApiRecord } = context.__exports;

const uid = "matrix-fixture";
const shared = (product) => ({
  enrollmentId: `${uid}_${product.courseId}`, userId: uid, uid, courseId: product.courseId, categoryId: product.categoryId, productId: product.productId, productTitle: product.title, courseTitle: product.courseTitle,
  status: "active", isActive: true, enrollmentStatus: "active", accessStatus: "active", purchasedAt: "2026-12-28T10:00:00.000Z", startsAt: "2026-12-28T10:00:00.000Z", expiresAt: "2099-01-01T00:00:00.000Z",
});
const rows = {
  paid: (product) => ({ ...shared(product), sourceType: "PAYMENT", paymentStatus: "paid", paymentId: "pay-1", orderId: "pay-1", amount: product.amount }),
  // As handleAdminEnrollmentGrant writes it: no payment and no amount.
  manual: (product) => ({ ...shared(product), sourceType: "MANUAL", grantType: "MANUAL", issueType: "MANUAL", manualGrant: true, grantReason: "ADMIN_MANUAL", adminGranted: true, paymentStatus: null, paymentId: null, orderId: null }),
};
const products = Object.values(APPLICATION_PRODUCTS).filter((product) => product.categoryId !== "prison-education");

for (const [kind, make] of Object.entries(rows)) test(`${kind}: every product opens its course, lessons and written documents`, () => {
  assert.ok(products.length > 60, String(products.length));
  const problems = [];
  const categories = new Set();
  for (const product of products) {
    const saved = make(product);
    const name = `${product.productId} (${product.courseId})`;
    // The server turns the requested course into its canonical id first, as handleCurrentUserEnrollments does.
    const decision = getEnrollmentAccessDecision(saved, uid, resolveCanonicalCourseId({ courseId: product.courseId }) || product.courseId);
    if (!decision.allowed) problems.push(`${name}: server refuses, ${decision.reason}`);
    const row = buildEnrollmentApiRecord(saved, null);
    if (!enrollments.isEnrollmentActive(row)) problems.push(`${name}: the screen treats it as inactive`);
    if (!isFirestoreEnrollmentActiveRecord(saved)) problems.push(`${name}: not active`);
    if (!catalog.getCourseModules(row.courseId).length) problems.push(`${name}: no lessons`);
    if (/family/.test(product.categoryId)) continue; // these courses have documents of their own
    const own = documents.getPreventionDocumentsForEnrollment(row);
    categories.add(documents.getPreventionDocumentCategoryFromEnrollment(row));
    for (const wanted of ["prevention-plan", "action-plan", "pledge"]) if (!own.some((item) => item.kind === wanted)) problems.push(`${name}: no ${wanted}`);
    for (const item of own) {
      if (!documents.canAccessPreventionDocument(item, row)) problems.push(`${name}: ${item.id} refused`);
      if (documents.getPreventionDocument(item.id, row.courseId).id !== item.id) problems.push(`${name}: ${item.id} opens another document`);
    }
  }
  assert.deepEqual(problems, []);
  assert.equal(categories.size, Object.keys(documents.preventionDocumentCategoryLabels).length);
});

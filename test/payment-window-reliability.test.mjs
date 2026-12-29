// The real worker.js runs here against an in-memory Firestore, PortOne and Supabase. No request leaves the test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";
import * as attributionModel from "../lib/marketing/attribution-model.js";
import * as workflow from "../lib/prison/workflow.js";
import * as courseTemplates from "../lib/prison/course-templates.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const uid = "memberuid123456";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function startWorker({ source = read("worker.js"), latency = 0 } = {}) {
  const store = new Map();
  const payments = new Map();
  const calls = [];
  let revision = 0;
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const plain = (value) => "stringValue" in value ? value.stringValue : value.timestampValue ?? null;
  const fetch = async (input, init = {}) => {
    const url = new URL(String(input?.url || input));
    const method = init.method || "GET";
    calls.push(method + " " + url.hostname + url.pathname);
    if (latency) await wait(latency);
    if (url.hostname === "identitytoolkit.googleapis.com") {
      const { idToken } = JSON.parse(init.body);
      return reply({ users: [{ localId: idToken === "admin" ? "adminuid" : idToken, email: idToken + "@example.invalid", emailVerified: true }] });
    }
    if (url.hostname === "api.portone.io") {
      if (url.pathname === "/payments") return reply({ items: [...payments.values()].filter((item) => item.status === "PAID") });
      const payment = payments.get(decodeURIComponent(url.pathname.split("/").pop()));
      return payment ? reply(payment) : reply({ message: "없음" }, 404);
    }
    if (url.hostname === "firestore.googleapis.com") {
      if (url.pathname.endsWith(":runQuery")) {
        const { structuredQuery: query } = JSON.parse(init.body);
        const filters = query.where?.compositeFilter?.filters || [query.where];
        const collection = query.from[0].collectionId;
        const rows = [...store].filter(([key, row]) => key.startsWith(collection + "/") && filters.every(({ fieldFilter: { field, op, value } }) => {
          const actual = row.fields[field.fieldPath];
          if (!actual) return false;
          if (op === "IN") return value.arrayValue.values.some((item) => plain(item) === plain(actual));
          if (op === "GREATER_THAN_OR_EQUAL") return plain(actual) >= plain(value);
          if (op === "LESS_THAN_OR_EQUAL") return plain(actual) <= plain(value);
          return plain(actual) === plain(value);
        }));
        return reply(rows.map(([key, row]) => ({ document: { name: "x/documents/" + key, ...row } })));
      }
      const key = decodeURIComponent(url.pathname.split("/documents/")[1]);
      const row = store.get(key);
      if (method === "GET") return row ? reply(row) : reply({}, 404);
      const expected = url.searchParams.get("currentDocument.updateTime");
      if ((expected && row?.updateTime !== expected) || (url.searchParams.get("currentDocument.exists") === "false" && row)) return reply({}, 412);
      store.set(key, { fields: { ...row?.fields, ...JSON.parse(init.body).fields }, updateTime: "t" + ++revision });
      return reply({});
    }
    return reply([]);
  };
  const quiet = { log() {}, info() {}, warn() {}, error() {} };
  const context = vm.createContext({ ...attributionModel, ...workflow, ...courseTemplates, console: quiet, crypto, fetch, Request, Response, Headers, FormData, File, Blob, URL, URLSearchParams, TextEncoder, TextDecoder, TransformStream, structuredClone, setTimeout, clearTimeout, atob, btoa });
  vm.runInContext(source.replace(/^import .*;$/gm, "").replace("export default {", "globalThis.worker = {").replace(/export \{[^}]*\};\s*$/, "") + "\ngetGoogleAccessToken = async () => 'token'; globalThis.products = APPLICATION_PRODUCTS;", context);
  const env = { FIREBASE_WEB_API_KEY: "k", FIREBASE_PROJECT_ID: "jaeseung-try-2-34973152-e44aa", PORTONE_API_SECRET: "s", PORTONE_STORE_ID: "store", ADMIN_EMAILS: "admin@example.invalid", SUPABASE_URL: "https://supabase.invalid", SUPABASE_SERVICE_ROLE_KEY: "k", PORTONE_WEBHOOK_QUEUE: { async send() {} } };
  const background = [];
  const post = async (path, body, token = uid, method = "POST") => {
    const response = await context.worker.fetch(new Request("https://api.invalid" + path, { method, headers: { Authorization: "Bearer " + token, "User-Agent": "Mozilla/5.0 (iPhone) KAKAOTALK 10" }, body: method === "GET" ? undefined : JSON.stringify(body) }), env, { waitUntil: (work) => background.push(work) });
    return { status: response.status, body: await response.json() };
  };
  const documents = (collection) => [...store].filter(([key]) => key.startsWith(collection + "/")).map(([key, row]) => ({ key, ...context.fromFirestoreFields(row.fields) }));
  return { post, store, payments, calls, documents, products: context.products, settle: () => Promise.all(background), context };
}

const order = (product, paymentId) => ({
  paymentId, uid, categoryId: product.categoryId, productId: product.productId, courseId: product.courseId, amount: product.amount, paymentMethod: "CARD", certificateName: "시험",
  ...(String(product.planId).startsWith("family-") ? { familyInfo: { familyStudentName: "가", familyStudentBirthDate: "1990-01-01", educationTargetName: "나", familyRelation: "부모" } } : {}),
});
const paidAt = (product, paymentId, more = {}) => ({ id: paymentId, status: "PAID", storeId: "store", channel: { type: "LIVE" }, amount: { total: product.amount }, currency: "KRW", orderName: product.title, method: { type: "PaymentMethodCard" }, paidAt: new Date().toISOString(), customData: JSON.stringify({ uid, courseId: product.courseId, productId: product.productId, categoryId: product.categoryId }), ...more });

const cache = {};
function load(file) {
  if (cache[file]) return cache[file];
  const exports = (cache[file] = {});
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const require = (name) => !/^(?:@\/|\.)/.test(name) || name.includes("firebase") ? {} : load((name.startsWith("@/") ? name.slice(2) : join(dirname(file), name)) + ".ts");
  vm.runInNewContext(outputText, { exports, require, URLSearchParams, process: { env: {} } }, { filename: file });
  return exports;
}

test("every product on the order page is accepted by the server at the price shown, and at no other price", async () => {
  const { applicationCourseCategories, isCounselingProductId } = load("lib/course/application-products.ts");
  const { getCourseDefinition } = load("lib/course/catalog.ts");
  const worker = startWorker();
  let checked = 0;
  for (const category of applicationCourseCategories) {
    if (category.status !== "available" || category.id === "prison-education") continue;
    for (const product of category.products) {
      const server = worker.products[product.id];
      assert.ok(server, product.id);
      const body = order({ ...server, amount: product.price, categoryId: category.id, courseId: product.courseId || "dui-prevention-basic" }, "paytest" + checked);
      const accepted = await worker.post("/api/payments/portone-order", body);
      assert.equal(accepted.status, 200, `${category.id} ${product.id} ${JSON.stringify(accepted.body)}`);
      assert.equal((await worker.post("/api/payments/portone-order", { ...body, paymentId: "payx" + checked, amount: 100 })).status, 400);
      // The same rule as checkout-content.tsx: counseling plans also carry the course name.
      const counseling = isCounselingProductId(product.id) || product.planId === "counseling";
      const courseTitle = product.canonicalCourseId ? product.title : getCourseDefinition(product.courseId)?.title || product.title;
      const orderName = product.planId === "family-counseling" ? product.title : counseling ? `${category.title} - ${product.title}` : courseTitle;
      assert.ok(new TextEncoder().encode(orderName).length <= 100, `KCP allows 100 bytes: ${orderName}`);
      checked += 1;
    }
  }
  assert.ok(checked >= 60, String(checked));
  await worker.settle();
});

test("payment numbers follow the KCP rule: letters and digits, 40 at most", () => {
  const checkout = read("app/checkout/checkout-content.tsx");
  const body = checkout.slice(checkout.indexOf("function createPaymentId"), checkout.indexOf("const birthDateMissingDocumentNotice"));
  const createPaymentId = vm.runInNewContext(ts.transpile(body) + ";createPaymentId", { crypto, Uint32Array, Date });
  const ids = new Set(Array.from({ length: 500 }, () => createPaymentId("naver:12_34가")));
  assert.equal(ids.size, 500);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9]{10,40}$/);
});

test("the order answer waits for three rounds of requests, not for the logs", async () => {
  const worker = startWorker({ latency: 100 });
  const started = Date.now();
  const result = await worker.post("/api/payments/portone-order", order(worker.products["dui-cbt-basic"], "paylatency1"));
  const took = Date.now() - started;
  assert.equal(result.status, 200);
  assert.ok(took < 500, `${took}ms`);
  await worker.settle();
  assert.ok(worker.documents("paymentLogs").some((row) => row.type === "portone_order_created"));
});

test("page return, webhook and repeats at the same moment open the course exactly once", async () => {
  const worker = startWorker();
  const product = worker.products["dui-cbt-basic"];
  await worker.post("/api/payments/portone-order", order(product, "paysame1"));
  worker.payments.set("paysame1", paidAt(product, "paysame1"));
  const confirm = () => worker.post("/api/payments/confirm", { ...order(product, "paysame1") });
  await Promise.all([confirm(), confirm(), confirm()]);
  const last = await confirm();
  assert.equal(last.status, 200);
  assert.equal(last.body.accessStatus, "active");
  await worker.settle();
  assert.equal(worker.documents("purchases").length, 1);
  assert.equal(worker.documents("enrollments").filter((row) => row.courseId === (product.canonicalCourseId || product.courseId)).length, 1);
  assert.equal(worker.documents("payments").length, 1);
  const attempt = worker.documents("paymentLogs").find((row) => row.key === "paymentLogs/attempt_paysame1");
  assert.ok(attempt.stage_paid && attempt.stage_access_open);
});

test("no access before the money: unpaid, failed, wrong amount and an unpaid deposit", async () => {
  const cases = { READY: {}, FAILED: {}, PAID: { amount: { total: 100 } }, VIRTUAL_ACCOUNT_ISSUED: { method: { type: "PaymentMethodVirtualAccount" } } };
  for (const [status, more] of Object.entries(cases)) {
    const worker = startWorker();
    const product = worker.products["dui-cbt-basic"];
    await worker.post("/api/payments/portone-order", order(product, "payunpaid1"));
    worker.payments.set("payunpaid1", paidAt(product, "payunpaid1", { status, ...more }));
    const result = await worker.post("/api/payments/confirm", order(product, "payunpaid1"));
    assert.equal(result.status, status === "VIRTUAL_ACCOUNT_ISSUED" ? 200 : 400, status);
    assert.equal(worker.documents("enrollments").length, 0, status);
    await worker.settle();
  }
});

test("the earlier payment is looked up at PortOne, only by its owner", async () => {
  const worker = startWorker();
  const product = worker.products["dui-cbt-basic"];
  await worker.post("/api/payments/portone-order", order(product, "paystate1"));
  const state = async (token) => worker.post("/api/payments/portone-status", { paymentId: "paystate1" }, token);
  assert.deepEqual((await state()).body, { state: "none" });
  for (const [status, expected] of [["READY", "none"], ["CANCELLED", "none"], ["PAY_PENDING", "processing"], ["VIRTUAL_ACCOUNT_ISSUED", "deposit"], ["PAID", "paid"]]) {
    worker.payments.set("paystate1", paidAt(product, "paystate1", { status }));
    assert.deepEqual((await state()).body, { state: expected });
  }
  assert.equal((await state("someoneelse")).status, 403);
  assert.equal((await worker.post("/api/payments/portone-status", { paymentId: "paystate1" }, "")).status, 401);
});

test("the attempt record keeps steps only, and the admin page counts them by day", async () => {
  const worker = startWorker();
  const now = Date.now();
  const id = "payabc" + uid.slice(0, 8) + "1";
  const send = (body, token) => worker.post("/api/payments/attempt-event", { attemptId: id, stages: { page_enter: now - 4000, click: now - 2000, timeout: now, bogus: now }, productId: "dui-cbt-basic", method: "CARD", failureCode: "WINDOW_NOT_OPENED", phone: "01012345678", name: "홍길동", ...body }, token);
  assert.equal((await send()).status, 200);
  assert.equal((await send({}, "othermember")).status, 400);
  const [row] = worker.documents("paymentLogs");
  assert.equal(row.device, "iPhone · 카카오톡");
  assert.equal(row.uid, undefined);
  assert.doesNotMatch(JSON.stringify(row), /01012345678|홍길동|bogus|@/);
  const report = await worker.post("/api/admin/payment-attempts", null, "admin", "GET");
  assert.equal(report.status, 200);
  assert.deepEqual(report.body.days.map(({ visits, attempts, openFailed, completed }) => [visits, attempts, openFailed, completed]), [[1, 1, 1, 0]]);
  assert.deepEqual(report.body.reasons, [{ reason: "WINDOW_NOT_OPENED", count: 1 }]);
  assert.equal((await worker.post("/api/admin/payment-attempts", null, uid, "GET")).status, 403);
});

test("a paid order without a course is found, and a finished one is not", async () => {
  const worker = startWorker();
  const product = worker.products["dui-cbt-basic"];
  const old = { paidAt: new Date(Date.now() - 3600_000).toISOString() };
  await worker.post("/api/payments/portone-order", order(product, "payfine1"));
  worker.payments.set("payfine1", paidAt(product, "payfine1", old));
  await worker.post("/api/payments/confirm", order(product, "payfine1"));
  worker.payments.set("paylost1", paidAt(product, "paylost1", old));
  const writes = () => worker.calls.filter((call) => call.startsWith("PATCH")).length;
  await worker.settle();
  const before = writes();
  const report = await worker.post("/api/admin/paid-without-access", null, "admin", "GET");
  assert.equal(report.body.checked, 2);
  assert.deepEqual(report.body.missing.map((row) => [row.paymentId, row.uid, row.amount]), [["paylost1", uid, product.amount]]);
  assert.equal(writes(), before);
  assert.equal((await worker.post("/api/admin/paid-without-access", null, uid, "GET")).status, 403);
});

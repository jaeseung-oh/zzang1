import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as workflow from "../lib/prison/workflow.js";
import * as attributionModel from "../lib/marketing/attribution-model.js";

const workerSource = readFileSync(new URL("../worker.js", import.meta.url), "utf8")
  .replace(/^import .*;$/gm, "")
  .replace("export default {", "globalThis.worker = {")
  .replace(/^export \{[^}]*\};?$/gm, "")
  .replace(/^export (?=(?:async )?function|const|class)/gm, "");

function createIsolatedWorker() {
  const records = new Map();
  const files = new Map();
  let revision = 0;
  const clone = (value) => structuredClone(value);
  const idOf = (collection, id) => collection + "/" + id;
  const isolated = vm.createContext({
    ...workflow, ...attributionModel, console, crypto, Request, Response, Headers, File, FormData, URL, URLSearchParams, TextDecoder, TextEncoder, TransformStream,
    store: {
      read(collection, id) { const row = records.get(idOf(collection, id)); return row ? clone(row) : null; },
      list(collection) { return [...records.entries()].filter(([key]) => key.startsWith(collection + "/")).map(([, row]) => clone(row.data)); },
      write(writes) {
        for (const write of writes) {
          const row = records.get(idOf(write.collection, write.id));
          if ((row?.version || null) !== write.version) throw Object.assign(new Error("concurrent update"), { status: 409 });
        }
        for (const { collection, id, data } of writes) {
          const key = idOf(collection, id);
          records.set(key, { data: { ...records.get(key)?.data, ...clone(data), id }, version: String(++revision) });
        }
      },
      objects(path, options) {
        if (options?.file) { assert.ok(!files.has(path)); files.set(path, options.file); return; }
        const file = files.get(path);
        return new Response(file);
      },
    },
  });
  vm.runInContext(workerSource, isolated);
  vm.runInContext(`
    verifyFirebaseIdToken = async token => {
      if (token !== "test-admin") throw Error("Permission denied");
      return { uid: "test-admin", email: "admin@example.test", emailVerified: true };
    };
    readPrisonRecord = async (_, collection, id) => store.read(collection, id);
    commitPrisonRecords = async (_, records) => store.write(records);
    listPrisonRecords = async (_, collection, field, value) => store.list(collection).filter(row => !field || row[field] === value);
    firestoreGetDataOrNull = async (_, collection, id) => store.read(collection, id)?.data ?? null;
    firestoreQuery = async (_, collection, filters) => store.list(collection).filter(row => filters.every(({ field, value }) => row[field] === value));
    prisonObjectRequest = async (_, path, options) => store.objects(path, options);
    syncPaymentLedgerOrQueue = async () => {};
  `, isolated);
  const headers = new Headers();
  async function admin(path, body, authorized = true) {
    const url = new URL("https://preview.invalid/api/admin/prison/" + path);
    const isForm = body instanceof FormData;
    const request = new Request(url, {
      method: body ? "POST" : "GET",
      headers: { ...(authorized ? { Authorization: "Bearer test-admin" } : {}), ...(body && !isForm ? { "Content-Type": "application/json" } : {}) },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    return isolated.handlePrisonAdmin(request, { ADMIN_EMAILS: "admin@example.test" }, headers, url);
  }
  function verify(number) {
    return isolated.handleDocumentVerification(new Request("https://preview.invalid/api/documents/verify", { method: "POST", body: JSON.stringify({ number }) }), {}, headers);
  }
  return { admin, verify, records, isolated, store: isolated.store };
}

const person = {
  studyCourseId: "property-crime-prevention", applicantName: "가상 신청자", applicantPhone: "010-0000-0000",
  applicantEmail: "applicant@example.test", relation: "가족", studentName: "가상 교육생", studentBirthDate: "1989-02-01",
  deliveryType: "신청자", deliveryName: "가상 신청자", deliveryAddress: "가상 주소 1", deliveryPhone: "010-0000-0000",
  recipientType: "신청자", recipientEmail: "recipient@example.test", recipientMethod: "이메일", authorized: true,
};

const payload = (response) => response.json();
const fakePdf = () => new File(["%PDF-1.4\nPreview test fixture"], "교육생.pdf", { type: "application/pdf" });

test("수용자교육 전용 Worker에서 일반교육과 공용 결제 큐로 접근하지 않는다", async () => {
  const { isolated } = createIsolatedWorker();
  vm.runInContext(`
    firestoreGet = firestorePatch = getGoogleAccessToken = async () => {
      throw Error("Scoped release cannot access Firestore");
    };
    handlePortOneWebhookSafely = async () => new Response(null, { status: 202 });
  `, isolated);
  const env = { PRISON_RELEASE_ONLY: "true", PORTONE_WEBHOOK_QUEUE: {
    send() { assert.fail("Scoped release cannot publish to the existing queue"); },
  } };
  const fetch = (path, body) => isolated.worker.fetch(new Request("https://preview.invalid" + path, {
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  }), env);
  assert.equal((await fetch("/api/prison/courses")).status, 200);
  assert.equal((await fetch("/api/stream/token")).status, 404);
  assert.equal((await fetch("/api/payments/confirm", { paymentId: "pay-existing" })).status, 404);
  assert.equal((await fetch("/api/payments/portone-order", { paymentId: "prison-new", productId: "dui-prevention" })).status, 404);
  assert.equal((await fetch("/api/documents/verify", { number: "RESET-DUI-20261202-10001" })).status, 400);
  assert.deepEqual(await (await fetch("/api/payments/portone-webhook", { data: { paymentId: "pay-existing" } })).json(), { ok: true, ignored: true });
  assert.equal((await fetch("/api/payments/portone-webhook", { data: { paymentId: "prison-new" } })).status, 202);
});

test("신청자와 교육생은 분리하고 시설 정보는 직접 발송에만 요구한다", () => {
  assert.notEqual(workflow.normalizePrisonApplication(person).applicantName, workflow.normalizePrisonApplication(person).studentName);
  assert.equal(workflow.normalizePrisonApplication({ ...person, deliveryType: "교정시설" }), null);
  assert.ok(workflow.normalizePrisonApplication({ ...person, deliveryType: "교정시설", facility: "가상 시설", prisonerNumber: "0000" }));
  assert.equal(workflow.normalizePrisonApplication({ ...person, studentBirthDate: "2025-02-30" }), null);
  assert.equal(workflow.normalizePrisonApplication({ ...person, authorized: false }), null);
});

for (const [course, product, amount] of [
  ["property-crime-prevention", "prison-education-basic", 299000],
  ["drug-addiction-relapse-prevention", "prison-education-advanced", 399000],
]) {
  test(`${product} 직접 등록, 비공개 제출자료, 승인, 재발급과 번호 조회`, async () => {
    const { admin, verify } = createIsolatedWorker();
    const create = await admin("create", {
      application: { ...person, studyCourseId: course }, productId: product, source: "계좌이체", paidAmount: amount,
      educationStart: "2024-11-01", educationEnd: "2024-11-11",
    });
    assert.equal(create.status, 201);
    const { id } = await payload(create);
    const path = (action) => action + "?id=" + id;
    assert.equal((await admin(path("application"), undefined, false)).status, 403);
    assert.equal((await admin(path("approve"), { reason: "가상 검수" })).status, 409);
    assert.equal((await admin(path("payment"), { paymentStatus: "paid", paidAmount: amount, reason: "테스트 입금 확인" })).status, 200);
    assert.equal((await admin(path("approve"), { reason: "확인" })).status, 409);

    const form = new FormData();
    form.set("file", fakePdf());
    form.set("type", "반성문");
    form.set("title", "가상 학습자료");
    const uploaded = await admin(path("file"), form);
    assert.equal(uploaded.status, 201);
    const fileId = (await payload(uploaded)).id;
    assert.equal((await admin(path("file") + "&fileId=" + fileId, undefined, false)).status, 403);
    assert.equal((await admin(path("file") + "&fileId=" + fileId)).status, 200);

    assert.equal((await admin(path("review"), { fileId, status: "reviewed", reason: "교육생이 작성한 자료를 가상 검수에서 확인" })).status, 200);
    assert.equal((await admin(path("approve"), { reason: "가상 이수 증빙 확인" })).status, 200);
    assert.equal((await admin(path("draft"), { kind: "cbt", content: {}, final: true })).status, 400);
    const draft = { purpose: "가상 교육 목적", curriculum: "가상 과정 학습 내용", reflection: "가상 제출자료", completion: "가상 증빙 확인" };
    assert.equal((await admin(path("draft"), { kind: "detail", content: draft })).status, 200);
    assert.equal((await admin(path("prepare"), { kind: "detail" })).status, 409);
    const reread = await payload(await admin(path("application")));
    assert.equal(reread.application.documents.detail.content.purpose, draft.purpose);
    assert.equal(reread.application.documents.detail.draftStatus, "draft");
    assert.equal((await admin(path("draft"), { kind: "detail", content: draft, final: true })).status, 200);

    async function issue(kind, reason) {
      const prepared = await admin(path("prepare"), { kind, reason });
      assert.equal(prepared.status, 200);
      const { snapshot } = await payload(prepared);
      assert.equal(snapshot.studentName, person.studentName);
      assert.notEqual(snapshot.studentName, person.applicantName);
      assert.deepEqual(await payload(await verify(snapshot.number)), { verified: false });
      const pdf = new FormData();
      pdf.set("file", fakePdf());
      pdf.set("mode", "issued");
      pdf.set("kind", kind);
      pdf.set("number", snapshot.number);
      const issued = await admin(path("file"), pdf);
      assert.equal(issued.status, 201);
      const { id: version } = await payload(issued);
      assert.deepEqual(await payload(await verify(snapshot.number)), { verified: true });
      return { number: snapshot.number, version };
    }

    const first = await issue("detail");
    assert.equal((await admin(path("draft"), { kind: "completion", content: {}, final: true })).status, 200);
    const completion = await issue("completion");
    const corrected = await issue("detail", "가상 정정");
    const advanced = product === "prison-education-advanced";
    const opinionDraft = await admin(path("draft"), { kind: "opinion", content: {}, final: true });
    assert.equal(opinionDraft.status, advanced ? 200 : 400);
    if (advanced) {
      assert.equal((await admin(path("prepare"), { kind: "opinion" })).status, 409);
      assert.equal((await admin(path("draft"), {
        kind: "opinion", content: { reflection: "가상 제출자료 개별 검토", completion: "가상 기관 종합의견" }, final: true,
      })).status, 200);
      const opinion = await issue("opinion");
      assert.equal((await admin(path("file") + "&fileId=" + opinion.version)).status, 200);
    }
    assert.notEqual(corrected.number, first.number);
    assert.deepEqual(await payload(await verify(first.number)), { verified: false });
    assert.equal((await admin(path("file") + "&fileId=" + first.version)).status, 200);
    const detail = await payload(await admin(path("application")));
    assert.equal(detail.application.stage, "문서 발급 완료");
    assert.equal(detail.versions.length, advanced ? 4 : 3);
    assert.ok(detail.history.some((record) => record.action === "문서 발급"));
    assert.equal((await admin(path("cancel-document"), { kind: "completion", reason: "가상 취소" })).status, 200);
    assert.deepEqual(await payload(await verify(completion.number)), { verified: false });
  });
}

test("기존 수료증 조회는 개인정보를 반환하지 않고 번호 중복은 유효 처리하지 않는다", async () => {
  const { store, verify } = createIsolatedWorker();
  const number = "RESET-DUI-20250101-00009";
  store.write([{ collection: "certificates", id: "one", version: null, data: { certificateNo: number, issueNumber: number, status: "issued", issuedAt: "2025-01-01", userName: "공개 금지" } }]);
  assert.deepEqual(await payload(await verify(number.toLowerCase())), { verified: true });
  const invalid = await verify("not-a-number");
  assert.equal(invalid.status, 400);
  assert.equal(invalid.headers.get("cache-control"), "private, no-store");
  store.write([{ collection: "certificates", id: "two", version: null, data: { issueNumber: number, status: "issued", issuedAt: "2025-01-01" } }]);
  assert.deepEqual(await payload(await verify(number)), { verified: false });
});

test("이전 CERT-DUI 번호와 PDF에 표시된 PREV 번호도 원본 발급 기록으로 확인한다", async () => {
  const { store, verify } = createIsolatedWorker();
  store.write([
    { collection: "certificates", id: "legacy", version: null, data: { issueNumber: "CERT-DUI-20250101-A01F29", certificateIssuedAt: "2025-01-01" } },
    { collection: "certificates", id: "formatted", version: null, data: { certificateNo: "RESET-SEX-20260101-12345", status: "issued", issuedAt: "2026-01-01" } },
    { collection: "certificates", id: "revoked", version: null, data: { certificateNo: "RESET-DUI-20260101-12345", issuedAt: "2026-01-01", revokedAt: "2026-01-02" } },
  ]);
  assert.deepEqual(await payload(await verify(" cert-dui-20250101-a01f29 ")), { verified: true });
  assert.deepEqual(await payload(await verify("RESET-PREV-20260101-12345")), { verified: true });
  assert.deepEqual(await payload(await verify("RESET-DUI-20260101-12345")), { verified: false });
});

test("서면교육 결제 저장은 온라인 수강권 없이 결제와 신청을 같이 반영한다", async () => {
  const { isolated, store } = createIsolatedWorker();
  const paymentId = "payment-prison-test";
  store.write([
    { collection: "prisonPayments", id: paymentId, version: null, data: { paymentId, uid: "test-uid", productId: "prison-education-basic", status: "pending" } },
    { collection: "prisonApplications", id: paymentId, version: null, data: { ...person, uid: "test-uid", productId: "prison-education-basic", paymentStatus: "pending" } },
  ]);
  const paid = {
    paymentId, uid: "test-uid", productId: "prison-education-basic", courseId: "prison-education-basic",
    amount: 299000, educationMode: "correspondence", paymentStatus: "paid", approvedAt: "2025-01-01", updatedAt: "2025-01-01",
    rawResponse: { status: "PAID", amount: { total: 299000 } },
  };
  const response = await isolated.finishPrisonPayment({}, new Headers(), paid, { productId: paid.productId, amount: 299000 }, store.read("prisonPayments", paymentId).version);
  assert.equal(response.status, 200);
  assert.equal((await payload(response)).accessStatus, "correspondence");
  assert.equal(store.read("prisonApplications", paymentId).data.paidAmount, 299000);
  assert.equal(store.read("prisonPayments", paymentId).data.paymentStatus, "paid");
  assert.equal(store.list("enrollments").length, 0);
});

test("기본·심화 온라인 주문에서 가족과 변호인 대리 신청을 각각 별도 교육생으로 저장한다", async () => {
  const { isolated, store } = createIsolatedWorker();
  vm.runInContext(`
    verifyFirebaseIdToken = async () => ({ uid: "test-buyer", email: "billing@example.test" });
    firestoreGet = firestorePatch = async () => { throw Error("Prison orders must not access Firestore"); };
    savePaymentLog = async () => {};
    getPortOnePayment = async (_, paymentId) => {
      const order = store.read("prisonPayments", paymentId).data;
      const awaitingDeposit = order.productId.endsWith("-advanced") && order.paymentStatus === "pending";
      return {
        status: awaitingDeposit ? "VIRTUAL_ACCOUNT_ISSUED" : "PAID",
        orderName: order.orderName, paidAt: "2026-11-15T07:00:00.000Z", currency: "KRW",
        amount: { total: order.amount }, channel: { type: "TEST" },
        method: { type: order.productId.endsWith("-advanced") ? "PaymentMethodVirtualAccount" : "PaymentMethodCard" },
        customData: JSON.stringify({ uid: order.uid, courseId: order.courseId, productId: order.productId, categoryId: order.categoryId }),
      };
    };
  `, isolated);
  for (const [plan, amount, studyCourseId, relation] of [
    ["basic", 299000, "property-crime-prevention", "가족"],
    ["advanced", 399000, "drug-addiction-relapse-prevention", "변호사"],
  ]) {
    const productId = "prison-education-" + plan;
    const paymentId = "prison-order-" + plan;
    const response = await isolated.handlePortOneOrderCreate(
      new Request("https://preview.invalid/api/payments/portone-order", {
        method: "POST",
        headers: { Authorization: "Bearer preview-buyer", "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId, uid: "test-buyer", categoryId: "prison-education", productId, courseId: productId, amount,
          certificateName: "가상 결제자", paymentMethod: plan === "advanced" ? "VIRTUAL_ACCOUNT" : "CARD",
          prisonInfo: { ...person, studyCourseId, relation },
        }),
      }), { FIREBASE_PROJECT_ID: "preview-only" }, new Headers(),
    );
    assert.equal(response.status, 200, JSON.stringify(await response.json()));
    const payment = store.read("prisonPayments", paymentId).data;
    const application = store.read("prisonApplications", paymentId).data;
    assert.equal(payment.requestedAmount, amount);
    assert.equal(payment.educationMode, "correspondence");
    assert.ok(!Object.hasOwn(payment, "studentName"));
    assert.ok(!Object.hasOwn(payment, "studentBirthDate"));
    assert.equal(application.studyCourseId, studyCourseId);
    assert.equal(application.studentName, person.studentName);
    assert.equal(application.payerName, "가상 결제자");
    assert.equal(application.relation, relation);
    assert.equal(application.stage, "교재 제작 필요");
    assert.equal(application.paymentStatus, "pending");
    const confirm = () => isolated.handlePortOnePaymentConfirm(
      { paymentId }, { uid: "test-buyer" },
      { FIREBASE_PROJECT_ID: "preview-only", PORTONE_EXPECTED_CHANNEL_TYPE: "TEST" }, new Headers(),
    );
    if (plan === "advanced") {
      const issued = await confirm();
      assert.equal((await issued.json()).paymentStatus, "awaiting_deposit");
      assert.equal(store.read("prisonPayments", paymentId).data.educationMode, "correspondence");
      assert.equal(store.read("prisonApplications", paymentId).data.paymentStatus, "pending");
    }
    const confirmed = await confirm();
    const result = await confirmed.json();
    assert.equal(confirmed.status, 200, JSON.stringify(result));
    assert.equal(result.educationMode, "correspondence");
    assert.equal(store.read("prisonPayments", paymentId).data.paymentStatus, "paid");
    assert.equal(store.read("prisonApplications", paymentId).data.paymentStatus, "paid");
    const paidVersion = store.read("prisonPayments", paymentId).version;
    assert.equal((await confirm()).status, 200);
    assert.equal(store.read("prisonPayments", paymentId).version, paidVersion);
    assert.equal(store.list("enrollments").length, 0);
  }
});

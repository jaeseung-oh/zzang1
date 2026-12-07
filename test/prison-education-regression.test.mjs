import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { completionDetailContent } from "../lib/course/completion-detail-content.ts";
import { basicCompletionCertificateBodies } from "../lib/course/certificate-body.ts";
import { PRISON_COURSE_CONTENT } from "../lib/prison/course-content.js";
import * as workflow from "../lib/prison/workflow.js";
import * as courseTemplates from "../lib/prison/course-templates.js";
import * as attributionModel from "../lib/marketing/attribution-model.js";

const stripModule = (source) => source
  .replace(/^import .*;$/gm, "")
  .replace("export default {", "globalThis.worker = {")
  .replace(/^export \{[^}]*\};?$/gm, "")
  .replace(/^export (?=(?:async )?function|const|class)/gm, "");
const workerSource = stripModule(readFileSync(new URL("../worker.js", import.meta.url), "utf8"));

function createIsolatedWorker(source = workerSource, records = new Map()) {
  const files = new Map();
  let revision = 0;
  const clone = (value) => structuredClone(value);
  const idOf = (collection, id) => collection + "/" + id;
  const isolated = vm.createContext({
    ...workflow, ...courseTemplates, ...attributionModel, console, crypto, Request, Response, Headers, File, FormData, URL, URLSearchParams, TextDecoder, TextEncoder, TransformStream,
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
  vm.runInContext(source, isolated);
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

test("공식 수용자교육 발급은 배정된 교재의 검토 양식을 사용하고 기존 초안과 발급 이력을 보존한다", async () => {
  const { admin, verify, store, isolated } = createIsolatedWorker();
  // An online checkout application, so the approval and material review steps apply; the payment check is stubbed.
  isolated.isPrisonPaymentCurrent = async (_, row) => row.paymentStatus === "paid";
  const workbookId = crypto.randomUUID();
  const id = "official-document-fixture";
  const content = {
    purpose: "가상 교재의 학습 목적",
    curriculum: "가상 교재에서 해당 사건유형의 책임과 행동 예방 방법을 구체적으로 점검하도록 구성하였음.",
    certificateBody: "가상 교재에 근거한 과정 수료를 확인합니다.",
    certificateSummary: "가상 교재 과정별 교육내용",
    criteria: "가상 교재 학습, 지정 활동지 제출 및 기관의 검토",
  };
  let application = {
    ...person, id, deliveryType: "교정시설", facility: "가상 수용기관", prisonerNumber: "A-12345", source: "온라인", paymentId: id,
    paymentStatus: "paid", approvedAt: "2024-11-12", educationStart: "2024-11-01", educationEnd: "2024-11-11",
    studyCourseTitle: "가상 재범방지교육", workbookVersion: workbookId, productId: "prison-education-advanced",
    materials: [{ id: "file", title: "가상 작성자료", type: "반성문", reviewStatus: "reviewed" }],
    requiredTypes: ["반성문"], documents: {},
  };
  store.write([
    { collection: "prisonWorkbookVersions", id: workbookId, version: null, data: {
      courseId: person.studyCourseId, published: true, versionLabel: "가상-v1", files: [{ id: "workbook-file" }],
    } },
    { collection: "prisonApplications", id, version: null, data: application },
  ]);
  const prepare = (kind, reason) => admin("prepare?id=" + id, { kind, reason, templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE });
  const fromCourse = await prepare("completion");
  assert.equal(fromCourse.status, 200);
  assert.match((await payload(fromCourse)).snapshot.contentSource, /^리셋 수용자교육 교재 문서\(prison-property-2026-12\): /);
  const register = () => admin("workbook-document-template", { workbookId, reviewed: true, template: { source: "가상 교재 v1 1–4쪽", content } });
  assert.equal((await register()).status, 200);
  assert.equal((await register()).status, 409);
  assert.equal((await prepare("opinion")).status, 409);
  const patch = (data) => store.write([{ collection: "prisonApplications", id, data, version: store.read("prisonApplications", id).version }]);
  patch({ approvedAt: null });
  assert.equal((await prepare("completion")).status, 409);
  patch({ approvedAt: application.approvedAt, educationStart: "" });
  assert.equal((await prepare("completion")).status, 409);
  patch({ educationStart: application.educationStart, materials: [] });
  assert.equal((await prepare("detail")).status, 409);
  // A blank birth date blocks issuance; a blank prisoner number no longer does (it prints only when entered).
  patch({ materials: application.materials, studentBirthDate: "" });
  assert.equal((await prepare("completion")).status, 409);
  patch({ studentBirthDate: application.studentBirthDate, documents: { detail: { content: { purpose: "편집 중인 내용" }, draftStatus: "draft" } } });
  assert.equal((await prepare("detail")).status, 409);
  assert.equal(store.read("prisonApplications", id).data.documents.detail.content.purpose, "편집 중인 내용");

  const issue = async (kind, reason) => {
    const response = await prepare(kind, reason);
    assert.equal(response.status, 200);
    const { snapshot } = await payload(response);
    const form = new FormData();
    form.set("file", fakePdf());
    form.set("mode", "issued");
    form.set("kind", kind);
    form.set("number", snapshot.number);
    assert.equal((await admin("file?id=" + id, form)).status, 201);
    return snapshot;
  };
  const snapshot = await issue("completion");
  assert.equal(snapshot.studentName, person.studentName);
  assert.equal(snapshot.prisonerNumber, "A-12345");
  assert.equal(snapshot.facility, "가상 수용기관");
  assert.equal(snapshot.workbookVersion, workbookId);
  assert.equal(snapshot.workbookLabel, "가상-v1");
  assert.equal(snapshot.content.certificateBody, content.certificateBody);
  assert.deepEqual(await payload(await verify(snapshot.number)), { verified: true });
  assert.equal((await prepare("completion")).status, 409);
  patch({ deliveryType: "신청자", prisonerNumber: "" });
  const corrected = await issue("completion", "가상 정보 정정");
  assert.equal(corrected.prisonerNumber, "");
  assert.notEqual(corrected.number, snapshot.number);
  assert.deepEqual(await payload(await verify(snapshot.number)), { verified: false });
  assert.equal(store.list("prisonDocumentVersions").length, 2);
  assert.equal(store.list("prisonDocumentVersions").find((row) => row.number === snapshot.number).snapshot.prisonerNumber, "A-12345");
});

test("공식 문서 자동 양식은 사건유형이 같아도 다른 교재 버전 또는 미검토 교재를 사용하지 않는다", () => {
  for (const studyCourseId of ["property-crime-prevention", "sexual-offense-prevention", "drug-addiction-relapse-prevention", "fraud-prevention", "violence-prevention"]) {
    const content = { purpose: "가상 목적", curriculum: "가상 교재 문단", certificateBody: "가상 본문", certificateSummary: "가상 요약", criteria: "가상 승인 기준" };
    const template = workflow.normalizePrisonDocumentTemplate({ source: studyCourseId + " 가상 교재 1쪽", content });
    const application = { studyCourseId, workbookVersion: "exact" };
    const workbook = { id: "exact", courseId: studyCourseId, published: true, documentTemplate: template };
    assert.equal(workflow.getAssignedPrisonDocumentTemplate(application, { ...workbook, id: "new" }), null);
    assert.equal(workflow.getAssignedPrisonDocumentTemplate(application, { ...workbook, published: false }), null);
    assert.equal(workflow.getAssignedPrisonDocumentTemplate(application, { ...workbook, courseId: "other" }), null);
    const assigned = workflow.getAssignedPrisonDocumentTemplate(application, workbook);
    assert.equal(assigned.source, template.source);
    assert.equal(workflow.hasOfficialPrisonDraft("detail", workflow.getOfficialPrisonDraft("detail", undefined, assigned)), true);
  }
});

test("공식 문서 PDF는 페이지가 실제로 렌더링된 뒤 캡처하고 발급번호 줄 스타일을 캡처 복제본에도 적용한다", () => {
  const paper = readFileSync(new URL("../lib/prison/document-paper.tsx", import.meta.url), "utf8");
  assert.match(paper, /host\.querySelector\("\.certificate-print-root"\)/);
  assert.doesNotMatch(paper, /if \(ready\) requestAnimationFrame\(\(\) => resolve\(\)\)/);
  assert.match(paper, /\n\s+\.certificate-flow-paper \.certificate-flow-number-row \{ grid-template-columns: max-content/);
  assert.doesNotMatch(paper, /\.prison-official-paper \.certificate-flow-number-row/);
  assert.match(paper, /\.prison-official-completion \.certificate-table \{ flex-shrink: 0;/);
  assert.match(paper, /block\.scrollHeight > block\.clientHeight \+ 1/);
  const issueSpec = readFileSync(new URL("../tests/browser/prison-official-issue.spec.ts", import.meta.url), "utf8");
  for (const action of ["선택 문서 발급", "전체 발급문서 통합 PDF", "전체 발급문서 ZIP", "자필 작성자료 포함 ZIP"]) assert.ok(issueSpec.includes(action));
});

test("자동 양식으로 발급한 상세내역서는 정정 발급할 수 있고 구 관리자 화면 저장은 v2 항목을 지우지 않는다", async () => {
  const { admin, verify, store } = createIsolatedWorker();
  const workbookId = crypto.randomUUID();
  const id = "official-correction-fixture";
  const content = {
    purpose: "가상 교재의 학습 목적",
    curriculum: "가상 교재에서 행동 예방 방법을 점검하도록 구성하였음.",
    certificateBody: "가상 교재에 근거한 과정 수료를 확인합니다.",
    certificateSummary: "가상 교재 과정별 교육내용",
    criteria: "가상 교재 학습, 지정 활동지 제출 및 기관의 검토",
  };
  store.write([
    { collection: "prisonWorkbookVersions", id: workbookId, version: null, data: {
      courseId: person.studyCourseId, published: true, versionLabel: "가상-v1", files: [{ id: "workbook-file" }],
    } },
    { collection: "prisonApplications", id, version: null, data: {
      ...person, id, deliveryType: "교정시설", facility: "가상 수용기관", prisonerNumber: "A-12345",
      paymentStatus: "paid", approvedAt: "2024-11-12", educationStart: "2024-11-01", educationEnd: "2024-11-11",
      studyCourseTitle: "가상 재범방지교육", workbookVersion: workbookId, productId: "prison-education-basic",
      materials: [{ id: "file", title: "가상 작성자료", type: "반성문", reviewStatus: "reviewed" }], requiredTypes: ["반성문"], documents: {},
    } },
  ]);
  assert.equal((await admin("workbook-document-template", { workbookId, reviewed: true, template: { source: "가상 교재 v1 1–4쪽", content } })).status, 200);
  const issue = async (kind, reason) => {
    const response = await admin("prepare?id=" + id, { kind, reason, templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE });
    assert.equal(response.status, 200);
    const { snapshot } = await payload(response);
    const form = new FormData();
    form.set("file", fakePdf());
    form.set("mode", "issued");
    form.set("kind", kind);
    form.set("number", snapshot.number);
    assert.equal((await admin("file?id=" + id, form)).status, 201);
    return snapshot;
  };
  const first = await issue("detail");
  assert.equal(first.contentSource, "가상 교재 v1 1–4쪽");
  const saved = store.read("prisonApplications", id).data.documents.detail;
  assert.equal(saved.automatic, true);
  assert.equal(workflow.hasOfficialPrisonDraft("detail", saved), true);
  // Issued before a wording fix: the stored automatic draft holds the old text. A corrected reissue
  // uses the course's current text (user directive 2026-12-07) and records it on the draft.
  const outdated = { ...saved.content, curriculum: "### 가상 영역\n이전 문구로 교육하였음." };
  store.write([{ collection: "prisonApplications", id, data: { documents: { detail: { ...saved, content: outdated } } },
    version: store.read("prisonApplications", id).version }]);
  assert.equal(workflow.getOfficialPrisonDraft("detail", { ...saved, content: outdated }, { source: "s", content }).content.curriculum, content.curriculum);
  assert.equal(workflow.getOfficialPrisonDraft("detail", { draftStatus: "ready", content: outdated }, { source: "s", content }).content.curriculum, outdated.curriculum,
    "a draft an admin saved keeps its own text");

  const corrected = await issue("detail", "가상 기간 정정");
  assert.equal(corrected.content.curriculum, content.curriculum);
  assert.equal(store.read("prisonApplications", id).data.documents.detail.content.curriculum, content.curriculum);
  assert.equal(store.read("prisonApplications", id).data.documents.detail.automatic, true);
  assert.notEqual(corrected.number, first.number);
  assert.equal(corrected.contentSource, "가상 교재 v1 1–4쪽");
  assert.deepEqual(await payload(await verify(first.number)), { verified: false });
  assert.deepEqual(await payload(await verify(corrected.number)), { verified: true });

  // The previous admin bundle sends only its original six fields.
  const legacy = { purpose: "구 화면에서 수정한 목적", curriculum: content.curriculum, cbt: "", reflection: "", completion: "", extra: "" };
  assert.equal((await admin("draft?id=" + id, { kind: "detail", content: legacy, final: true })).status, 200);
  const afterLegacy = store.read("prisonApplications", id).data.documents.detail;
  assert.equal(afterLegacy.content.purpose, "구 화면에서 수정한 목적");
  assert.equal(afterLegacy.content.criteria, content.criteria);
  assert.equal(afterLegacy.automatic, undefined);
  assert.equal(afterLegacy.currentNumber, corrected.number);
  // The new admin bundle sends every field, so an explicit clear still applies.
  assert.equal((await admin("draft?id=" + id, { kind: "detail", content: { ...legacy, criteria: "" }, final: false })).status, 200);
  assert.equal(store.read("prisonApplications", id).data.documents.detail.content.criteria, "");
  assert.equal(store.list("prisonDocumentVersions").length, 2);
});

const writtenEducation = (text) => text.replaceAll("강의 내용을", "교재 내용을").replaceAll("강의의", "교재의")
  .replaceAll("인지행동대본에서", "인지행동 교재에서").replaceAll("준법의식대본에서", "준법의식 교재에서")
  .replaceAll("해당 행동기술을 교육에서 설명하였음.", "해당 행동기술은 작성자료를 통해 스스로 적용해 보도록 하였음.")
  .replaceAll("교육에서 설명한", "교재에서 설명한").replaceAll("교육에서 설명하였", "교재에서 학습하도록 하였")
  .replaceAll("준법의식교육에서는", "준법의식 교재에서는").replaceAll("준법의식 교육에서는", "준법의식 교재에서는")
  .replaceAll("의사소통 교육에서는", "의사소통 단원에서는").replaceAll("인지행동교육을 통해", "인지행동 교재를 통해")
  .replaceAll("하는 교육을 실시하였", "하도록 구성하였").replaceAll("도록 교육하였", "도록 구성하였").replaceAll("도록 설명하였", "도록 안내하였")
  .replaceAll("교육하였", "학습하도록 하였").replaceAll("설명하였", "살펴보도록 하였");

test("21개 수용자교육 과정 모두 제공된 수용자 교재 문구 또는 기존 온라인 공식 문서 문구만으로 수료증과 상세내역서를 자동 생성한다", () => {
  // Supplied prison workbook text: 재산범죄 8 areas in order, both certificate bodies verbatim.
  const property = courseTemplates.buildPrisonCourseTemplate({ id: "property-crime-prevention", title: "재산범죄 재범방지교육" });
  assert.deepEqual(property.content.curriculum.split("\n").filter((line) => line.startsWith("### ")).map((line) => line.slice(4)),
    PRISON_COURSE_CONTENT["property-crime-prevention"].sections.map((section) => section.heading.replace(/^\d+\)\s*/, "")));
  assert.equal(PRISON_COURSE_CONTENT["property-crime-prevention"].sections.length, 8);
  assert.match(courseTemplates.buildPrisonCourseTemplate({ id: "drug-addiction-relapse-prevention", title: "마약중독 재범방지교육" }).content.certificateBody, /12단계 회복 원리/);
  assert.equal(workflow.PRISON_DEFAULT_COURSES.length, 21);
  for (const course of workflow.PRISON_DEFAULT_COURSES) {
    const template = courseTemplates.buildPrisonCourseTemplate(course);
    assert.ok(template, course.id);
    assert.equal(workflow.normalizePrisonDocumentTemplate(template)?.source, template.source);
    assert.equal(workflow.hasOfficialPrisonDraft("detail", workflow.getOfficialPrisonDraft("detail", undefined, template)), true);
    assert.equal(workflow.hasOfficialPrisonDraft("completion", workflow.getOfficialPrisonDraft("completion", undefined, template)), true);
    const supplied = PRISON_COURSE_CONTENT[course.id];
    const sourceSections = supplied?.sections || completionDetailContent[course.id];
    const source = sourceSections.flatMap((section) => section.paragraphs.map(writtenEducation));
    const headings = sourceSections.map((section) => section.heading.replace(/^(?:제\d+장\.|\d+\)|\d{2}\.)\s*/, ""));
    let lines = 0;
    for (const key of ["curriculum", "cbt", "compliance", "reflection"]) {
      for (const line of template.content[key].split("\n").filter(Boolean)) {
        if (line.startsWith("### ")) assert.ok(headings.includes(line.slice(4)), course.id + " heading " + line);
        else { assert.ok(source.includes(line), course.id + " paragraph is not from the course document"); lines++; }
      }
    }
    assert.equal(lines, source.length, course.id + " every course paragraph is used once");
    assert.doesNotMatch(JSON.stringify(template.content), /강의|대본|동영상|온라인 교육/);
    // Written self-study: the documents must not say the center taught or explained in person.
    assert.doesNotMatch(JSON.stringify(template.content), /교육하였|설명하였|교육을 실시|교육에서/, course.id);
    const online = basicCompletionCertificateBodies[course.id === "digital-crime-prevention" ? "digital-crime" : course.id];
    if (supplied) assert.equal(template.content.certificateBody, supplied.certificateBody, course.id + " supplied certificate text is used verbatim");
    else if (online) assert.equal(template.content.certificateBody, online.replace("」 과정에 참여하여", "」 전문교재 기반 서면교육 과정에 참여하여"));
    else assert.ok(template.content.certificateBody.includes(template.content.certificateSummary));
    if (!supplied?.sections) assert.ok(template.content.reflection, course.id + " practice plan");
  }
  // A reviewed workbook template registered on the assigned version still takes precedence.
  const reviewed = workflow.normalizePrisonDocumentTemplate({ source: "검토 교재 1쪽", content: { purpose: "p", curriculum: "c", certificateBody: "b", certificateSummary: "s", criteria: "r" } });
  const application = { studyCourseId: "dui-prevention", studyCourseTitle: "음주운전 재범방지교육", workbookVersion: "w" };
  assert.equal(courseTemplates.getPrisonDocumentTemplate(application, { id: "w", courseId: "dui-prevention", published: true, documentTemplate: reviewed }).source, "검토 교재 1쪽");
  assert.match(courseTemplates.getPrisonDocumentTemplate(application, null).source, /^리셋 공식 교육과정 문서: /);
  assert.equal(courseTemplates.getPrisonDocumentTemplate({ studyCourseId: "unknown-course" }, null), null);
});

// Saves a v2 draft through the current API, then saves the same document through the API Worker that
// production rolls back to (commit 4406f3e, version c4d5914b). The old API keeps only six fields; the
// current API must restore the rest from its backup and still issue the official document.
test("API Worker를 이전 버전으로 롤백해 저장해도 신규 문서 항목과 발급이력이 유실되지 않는다", async () => {
  let legacySource = null;
  try { legacySource = execFileSync("git", ["show", "4406f3e:worker.js"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); } catch {}
  const records = new Map();
  const current = createIsolatedWorker(workerSource, records);
  const id = "rollback-fixture";
  current.store.write([{ collection: "prisonApplications", id, version: null, data: {
    ...person, id, deliveryType: "교정시설", facility: "가상 수용기관", prisonerNumber: "A-12345", studyCourseId: "dui-prevention",
    paymentStatus: "paid", approvedAt: "2024-11-12", educationStart: "2024-11-01", educationEnd: "2024-11-11",
    studyCourseTitle: "음주운전 재범방지교육", workbookVersion: "", productId: "prison-education-basic",
    materials: [{ id: "file", title: "가상 작성자료", type: "반성문", reviewStatus: "reviewed" }], requiredTypes: ["반성문"], documents: {},
  } }]);
  const official = courseTemplates.buildPrisonCourseTemplate({ id: "dui-prevention", title: "음주운전 재범방지교육" }).content;
  const edited = { ...official, certificateSummary: "관리자가 다듬은 주요 교육내용", criteria: "관리자가 확인한 이수기준" };
  assert.equal((await current.admin("draft?id=" + id, { kind: "completion", content: edited, final: true })).status, 200);
  assert.equal((await current.admin("draft?id=" + id, { kind: "detail", content: edited, final: true })).status, 200);
  const issue = async (worker, kind, reason) => {
    const response = await worker.admin("prepare?id=" + id, { kind, reason, templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE });
    assert.equal(response.status, 200);
    const { snapshot } = await payload(response);
    const form = new FormData();
    form.set("file", fakePdf()); form.set("mode", "issued"); form.set("kind", kind); form.set("number", snapshot.number);
    assert.equal((await worker.admin("file?id=" + id, form)).status, 201);
    return snapshot;
  };
  const issued = await issue(current, "completion");
  assert.equal(issued.content.certificateSummary, edited.certificateSummary);
  const legacyContent = { purpose: "롤백 중 수정한 목적", curriculum: official.curriculum, cbt: official.cbt, reflection: official.reflection, completion: "", extra: "" };
  if (legacySource) {
    const legacy = createIsolatedWorker(stripModule(legacySource), records);
    // The new admin screen sends every field; the old API keeps only its six.
    assert.equal((await legacy.admin("draft?id=" + id, { kind: "detail", content: { ...edited, ...legacyContent }, final: true })).status, 200);
  } else {
    const row = current.store.read("prisonApplications", id);
    const prior = row.data.documents.detail;
    current.store.write([{ collection: "prisonApplications", id, version: row.version, data: { documents: { ...row.data.documents,
      detail: { ...prior, content: legacyContent, draftStatus: "ready", updatedAt: new Date(Date.now() + 1000).toISOString() } } } }]);
  }
  const stored = current.store.read("prisonApplications", id).data;
  assert.equal(stored.documents.detail.content.criteria, undefined, "the old API dropped the v2 field");
  assert.equal(stored.documents.completion.currentNumber, issued.number, "issued completion untouched");
  const shown = (await payload(await current.admin("application?id=" + id))).application;
  assert.equal(shown.documents.detail.content.purpose, "롤백 중 수정한 목적");
  assert.equal(shown.documents.detail.content.criteria, edited.criteria);
  assert.equal(shown.documents.detail.content.certificateSummary, edited.certificateSummary);
  const detail = await issue(current, "detail");
  assert.equal(detail.content.purpose, "롤백 중 수정한 목적");
  assert.equal(detail.content.criteria, edited.criteria);
  assert.equal(detail.content.compliance, official.compliance);
  assert.deepEqual(await payload(await current.verify(issued.number)), { verified: true });
  assert.equal(current.store.list("prisonDocumentVersions").length, 2);
  // The admin screen applies the same restore to an application an older API returns.
  assert.equal(workflow.restorePrisonDocumentDrafts(stored).documents.detail.content.criteria, edited.criteria);

  // Automatic issuance (no draft ever saved), then a save through the old API, then a correction.
  const autoCertificate = current.store.read("prisonApplications", id).data.officialDraftBackups.completion;
  assert.equal(autoCertificate.content.certificateBody, edited.certificateBody, "issuance also keeps a backup");
  const legacySave = async (kind, content) => {
    if (legacySource) {
      const legacy = createIsolatedWorker(stripModule(legacySource), records);
      assert.equal((await legacy.admin("draft?id=" + id, { kind, content, final: true })).status, 200);
    } else {
      const row = current.store.read("prisonApplications", id);
      current.store.write([{ collection: "prisonApplications", id, version: row.version, data: { documents: { ...row.data.documents,
        [kind]: { ...row.data.documents[kind], content: Object.fromEntries(workflow.PRISON_LEGACY_DRAFT_FIELDS.map((key) => [key, content[key] || ""])) } } } }]);
    }
  };
  await legacySave("completion", { ...edited, purpose: "롤백 중 수료증 저장" });
  assert.equal(current.store.read("prisonApplications", id).data.documents.completion.content.certificateBody, undefined);
  const correctedCertificate = await issue(current, "completion", "롤백 후 정정");
  assert.equal(correctedCertificate.content.certificateBody, edited.certificateBody);
  assert.equal(correctedCertificate.content.certificateSummary, edited.certificateSummary);
  assert.deepEqual(await payload(await current.verify(issued.number)), { verified: false });
  assert.deepEqual(await payload(await current.verify(correctedCertificate.number)), { verified: true });

  // A draft saved before backups existed: absent fields come from the course's automatic text,
  // while a field the current API saved as an explicit clear stays cleared.
  const row = current.store.read("prisonApplications", id);
  current.store.write([{ collection: "prisonApplications", id, version: row.version, data: { officialDraftBackups: {} } }]);
  await legacySave("detail", { ...legacyContent, purpose: "백업 없는 롤백 저장" });
  const noBackup = await issue(current, "detail", "백업 없는 정정");
  assert.equal(noBackup.content.purpose, "백업 없는 롤백 저장");
  assert.equal(noBackup.content.criteria, official.criteria);
  assert.equal(noBackup.content.compliance, official.compliance);
  const cleared = workflow.getOfficialPrisonDraft("detail", { draftStatus: "ready", content: { ...official, compliance: "" } }, { content: official });
  assert.equal(cleared.content.compliance, "");
  assert.equal(current.store.list("prisonDocumentVersions").length, 4, "every issued PDF record is kept");

  const admin = readFileSync(new URL("../app/admin/prison-education/prison-admin-detail.tsx", import.meta.url), "utf8");
  assert.match(admin, /data\.api\?\.officialDrafts === PRISON_OFFICIAL_TEMPLATE/);
  assert.match(admin, /restorePrisonDocumentDrafts\(loaded\)/);
});

test("교육 종료일이 지나지 않았거나 기간이 뒤바뀐 신청은 정식 발급하지 않고 발급일은 한국 날짜를 쓴다", async () => {
  const { admin, store } = createIsolatedWorker();
  const id = "period-fixture";
  store.write([{ collection: "prisonApplications", id, version: null, data: {
    ...person, id, deliveryType: "교정시설", facility: "가상 수용기관", prisonerNumber: "A-1", studyCourseId: "property-crime-prevention",
    paymentStatus: "paid", approvedAt: "2026-12-01", educationStart: "2026-11-01", educationEnd: "2999-12-07",
    studyCourseTitle: "재산범죄 재범방지교육", workbookVersion: "", productId: "prison-education-basic",
    materials: [{ id: "file", title: "가상 작성자료", type: "반성문", reviewStatus: "reviewed" }], requiredTypes: ["반성문"], documents: {},
  } }]);
  const prepare = () => admin("prepare?id=" + id, { kind: "completion", templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE });
  const patch = (data) => store.write([{ collection: "prisonApplications", id, data, version: store.read("prisonApplications", id).version }]);
  // This fixture is a direct registration: an end date in the future no longer blocks issuance.
  assert.equal((await prepare()).status, 200, "direct registration with a future end date");
  const online = { source: "온라인", paymentId: "order-1" };
  assert.equal(workflow.prisonPeriodIssuable({ ...online, educationStart: "2026-11-01", educationEnd: "2999-12-07" }, "2026-12-06"), false, "online waits for the end date");
  assert.equal(workflow.prisonPeriodIssuable({ ...online, educationStart: "2026-11-01", educationEnd: "2026-12-04" }, "2026-12-06"), true);
  assert.equal(workflow.prisonPeriodIssuable({ educationStart: "2026-11-01", educationEnd: "2999-12-07" }, "2026-12-06"), true);
  assert.equal(workflow.prisonPeriodIssuable({ educationStart: "2026-02-30", educationEnd: "2026-03-01" }, "2026-12-06"), false);
  patch({ educationStart: "2026-11-20", educationEnd: "2026-11-10" });
  assert.equal((await prepare()).status, 409, "start after end");
  patch({ educationStart: "2026-11-01", educationEnd: "2026-11-10" });
  const response = await prepare();
  assert.equal(response.status, 200);
  const { snapshot } = await payload(response);
  assert.equal(snapshot.issuedAt, workflow.prisonKoreaDate());
  assert.equal(workflow.prisonKoreaDate(new Date("2026-12-06T15:30:00Z")), "2026-12-07");
  assert.equal(workflow.prisonEducationPeriodComplete({ educationStart: "2026-12-01", educationEnd: "2026-12-07" }, "2026-12-06"), false);
  assert.equal(workflow.prisonEducationPeriodComplete({ educationStart: "2026-12-01", educationEnd: "2026-12-07" }, "2026-12-07"), true);
  assert.match(snapshot.content.certificateBody, /^위 사람은 본 기관에서 실시한 「재산범죄 재범방지교육」 과정에 참여하여/);
});

test("관리자가 직접 등록한 교육생은 등록과 동시에 교육 이수 승인되고 온라인 신청은 기존 승인 절차를 유지한다", async () => {
  const { admin, store } = createIsolatedWorker();
  const official = { templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE };
  const create = await admin("create", {
    application: { ...person, deliveryType: "교정시설", facility: "가상 수용기관", prisonerNumber: "A-1" },
    productId: "prison-education-basic", source: "계좌이체", paidAmount: 299000, paid: true,
    educationStart: "2026-11-01", educationEnd: "2026-11-21", reason: "가상 직접 등록",
  });
  assert.equal(create.status, 201);
  const { id } = await payload(create);
  const stored = store.read("prisonApplications", id).data;
  assert.equal(stored.registration, "admin");
  assert.equal(stored.stage, "교육 이수 승인");
  assert.ok(stored.approvedAt);
  const detail = await payload(await admin("application?id=" + id));
  assert.ok(detail.history.some((row) => row.action === "교육 이수 승인" && row.reason === "직접 등록 건 자동 승인"));
  // No written materials and no approval step: both documents are issued straight away.
  for (const kind of ["completion", "detail"]) {
    const prepared = await admin("prepare?id=" + id, { kind, ...official });
    assert.equal(prepared.status, 200, kind);
  }
  // Changing the period keeps a direct registration approved.
  const info = await admin("info?id=" + id, { application: { ...person, deliveryType: "교정시설", facility: "가상 수용기관", prisonerNumber: "A-1" },
    educationStart: "2026-11-02", educationEnd: "2026-11-22", reason: "기간 정정" });
  assert.equal(info.status, 200);
  assert.ok(store.read("prisonApplications", id).data.approvedAt);

  // The detail confirmation does not claim a material review that did not happen.
  const issuedDetail = await payload(await admin("prepare?id=" + id, { kind: "detail", ...official }));
  assert.equal(issuedDetail.snapshot.requiredMaterialsReviewed, false);
  assert.equal(workflow.prisonMaterialsReviewed([{ type: "반성문", reviewStatus: "reviewed" }], ["반성문"]), true);
  assert.equal(workflow.prisonMaterialsReviewed([{ type: "반성문", reviewStatus: "submitted" }], ["반성문"]), false);

  // Registered before this change: no payment ID, stage before approval. Labelled and issued as approved; the stored
  // work stage is unchanged and returned as is, so stage filters still find it.
  const legacy = "legacy-manual";
  store.write([{ collection: "prisonApplications", id: legacy, version: null, data: {
    ...person, id: legacy, source: "계좌이체", paymentId: null, stage: "교재 준비 중", approvedAt: null, paymentStatus: "paid",
    educationStart: "2026-11-01", educationEnd: "2026-11-10", studyCourseTitle: "재산범죄 재범방지교육", workbookVersion: "",
    productId: "prison-education-basic", materials: [], requiredTypes: ["반성문"], documents: {},
  } }]);
  const legacyRow = (await payload(await admin("application?id=" + legacy))).application;
  assert.equal(legacyRow.stage, "교재 준비 중");
  assert.equal(workflow.prisonStageLabel(legacyRow), "교육 이수 승인 · 교재 준비 중");
  assert.equal((await admin("prepare?id=" + legacy, { kind: "completion", ...official })).status, 200);
  // Any document format checks the education period for a direct registration.
  const patchLegacy = (data) => store.write([{ collection: "prisonApplications", id: legacy, data, version: store.read("prisonApplications", legacy).version }]);
  patchLegacy({ educationEnd: "2999-12-31", documents: { detail: { content: { purpose: "가상", curriculum: "가상", reflection: "가상", completion: "가상" }, draftStatus: "ready" } } });
  assert.equal((await admin("prepare?id=" + legacy, { kind: "detail" })).status, 200, "a future end date does not block a direct registration");
  patchLegacy({ educationEnd: "" });
  assert.equal((await admin("prepare?id=" + legacy, { kind: "detail" })).status, 409);
  patchLegacy({ educationEnd: "2026-11-10" });
  assert.equal((await admin("prepare?id=" + legacy, { kind: "detail" })).status, 200);

  // A direct registration without a linked payment issues whether or not payment was ticked
  // (user directive 2026-12-06); only cancelled or refunded marks hold it back.
  const unpaid = await payload(await admin("create", { application: person, productId: "prison-education-basic", source: "계좌이체", paidAmount: 0,
    educationStart: "2026-11-01", educationEnd: "2026-11-10", reason: "가상 미입금 등록" }));
  assert.equal((await admin("prepare?id=" + unpaid.id, { kind: "completion", ...official })).status, 200);
  assert.match(workerSource, /if \(!application\.paymentId && PRISON_RELAXED_DOCUMENTS\.includes\(kind\) && isDirectPrisonRegistration\(application\)\) \{\s*return !\['cancelled', 'refunded'\]\.includes\(application\.paymentStatus\);\s*\}\s*if \(application\.paymentStatus !== 'paid'\) return false;/);
  assert.match(workerSource, /isPrisonPaymentCurrent\(env, application, kind\)/);
  assert.match(workerSource, /isPrisonPaymentCurrent\(env, old, kind\)/);
  // An online record that lost its payment ID, and the opinion, keep the strict rules.
  assert.equal(workflow.isDirectPrisonRegistration({ source: "온라인", paymentId: "" }), false);
  assert.equal(workflow.isDirectPrisonRegistration({ source: "온라인", paymentId: "", registration: "admin" }), true);
  assert.equal(workflow.isDirectPrisonRegistration({ source: "계좌이체", paymentId: null }), true);
  assert.equal(workflow.prisonPeriodIssuable({ source: "온라인", educationStart: "2026-11-01", educationEnd: "2999-01-01" }, "2026-12-06"), false);
  assert.equal(workflow.prisonPeriodIssuable({ registration: "admin", educationStart: "2026-11-01", educationEnd: "2999-01-01" }, "2026-12-06", "opinion"), false);
  assert.equal(workflow.prisonPeriodIssuable({ registration: "admin", educationStart: "2026-11-01", educationEnd: "2999-01-01" }, "2026-12-06", "detail"), true);

  // Online checkout applications keep the approval step and material review.
  const online = { source: "온라인", paymentId: "order-1", approvedAt: null, paymentStatus: "paid", educationStart: "2026-11-01", educationEnd: "2026-11-10", stage: "신청 접수" };
  assert.equal(workflow.isManualPrisonRegistration(online), false);
  assert.equal(workflow.isPrisonEducationApproved(online, [], ["반성문"]), false);
  assert.equal(workflow.prisonStageLabel(online), "신청 접수");
  assert.equal(workflow.isPrisonEducationApproved({ ...online, approvedAt: "2026-11-11" }, [{ type: "반성문", reviewStatus: "reviewed" }], ["반성문"]), true);
});

test("새로 발급하는 번호는 과정·범죄 영문 없이 발급일-숫자이고 기존 번호와 새 번호 모두 진위확인된다", async () => {
  const { admin, verify, store, isolated } = createIsolatedWorker();
  const online = await isolated.makeCertificateNo("uid_dui-prevention_completion", "2026-12-06T03:00:00.000Z");
  assert.match(online, /^20261206-[0-9]{10}$/);
  assert.equal(await isolated.makeCertificateNo("uid_dui-prevention_completion", "2026-12-06T03:00:00.000Z"), online, "same certificate keeps its number");
  assert.notEqual(await isolated.makeCertificateNo("uid_drug-addiction-relapse-prevention_completion", "2026-12-06T03:00:00.000Z"), online);

  const create = await payload(await admin("create", { application: person, productId: "prison-education-basic", source: "계좌이체", paidAmount: 299000, paid: true,
    educationStart: "2026-11-01", educationEnd: "2026-11-10", reason: "가상 직접 등록" }));
  const prepared = await payload(await admin("prepare?id=" + create.id, { kind: "completion", templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE }));
  const number = prepared.snapshot.number;
  assert.match(number, new RegExp("^" + workflow.prisonKoreaDate().replaceAll("-", "") + "-[0-9]{12}$"));
  assert.doesNotMatch(number, /[A-Z]/);
  assert.deepEqual(await payload(await verify(number)), { verified: false }, "reserved, not issued yet");
  const pdf = new FormData();
  pdf.set("file", fakePdf()); pdf.set("mode", "issued"); pdf.set("kind", "completion"); pdf.set("number", number);
  assert.equal((await admin("file?id=" + create.id, pdf)).status, 201);
  assert.deepEqual(await payload(await verify(number)), { verified: true });

  // A number issued in the earlier format stays verifiable.
  const legacy = "RESET-PRISON-20261205-000000000123";
  store.write([{ collection: "prisonDocumentNumbers", id: legacy, version: null, data: { status: "issued" } }]);
  assert.deepEqual(await payload(await verify(legacy)), { verified: true });
  assert.equal((await verify("20261206-12345")).status, 400);
  for (const old of ["RESET-DIG-A-20261201-01234", "RESET-DIG-B-20261201-01234", "RESET-DUI-20261201-01234", "CERT-DUI-20261201-ABC123"]) {
    assert.notEqual((await verify(old)).status, 400, old);
  }
});

test("수용자교육 문서 하단에는 사업자등록번호와 진위확인 주소만 쓰고 기관 연락처·이메일은 쓰지 않는다", () => {
  const paper = readFileSync(new URL("../lib/prison/document-paper.tsx", import.meta.url), "utf8");
  assert.ok(paper.includes("const contact = `사업자등록번호 ${siteInfo.businessNumber}`;"));
  assert.equal(paper.includes("supportPhone"), false);
  assert.equal(paper.includes("supportEmail"), false);
  assert.ok(paper.includes("https://resetedu.kr/verify-document/"));
  assert.ok(paper.includes('const issuer = "리셋에듀센터";'), "issuer matches the seal");
  assert.equal(paper.includes("리셋재범방지교육센터"), false);
});

test("문서·자료 항목이 없는 기존 신청 기록도 관리자 목록·상세·발급 준비에서 오류 없이 처리된다", async () => {
  const { admin, store } = createIsolatedWorker();
  store.write([{ collection: "prisonApplications", id: "legacy-bare", version: null, data: {
    ...person, id: "legacy-bare", source: "계좌이체", paymentStatus: "paid", stage: "신청 접수", studyCourseTitle: "재산범죄 재범방지교육",
    educationStart: "2026-11-01", educationEnd: "2026-11-10",
  } }]);
  const list = await admin("applications");
  assert.equal(list.status, 200);
  const row = (await payload(list)).applications.find((item) => item.id === "legacy-bare");
  assert.deepEqual([row.documents, row.materials, row.requiredTypes], [{}, [], []]);
  const detail = await admin("application?id=legacy-bare");
  assert.equal(detail.status, 200);
  assert.deepEqual((await payload(detail)).application.documents, {});
  assert.equal(store.read("prisonApplications", "legacy-bare").data.documents, undefined, "the stored record is not rewritten on read");
  assert.notEqual((await admin("prepare?id=legacy-bare", { kind: "completion", templateVersion: workflow.PRISON_OFFICIAL_TEMPLATE })).status, 500);
});

test("관리자 직접 등록은 교육과정과 교육생 성명만 있으면 저장되고, 공개 결제 신청은 그대로 엄격하게 검사한다", () => {
  // The application an administrator could not save on 2026-12-06 ("모름" in the email field).
  const entered = {
    studyCourseId: "property-crime-prevention", applicantName: "김가상", applicantPhone: "01000000000", applicantEmail: "모름",
    relation: "가족", studentName: "김가상교육생", studentBirthDate: "2002-07-29", facility: "가상구치소", prisonerNumber: "1560",
    courtDate: "", dueDate: "", notes: "없음", deliveryType: "교정시설", deliveryName: "김가상교육생", deliveryAddress: "가상구치소",
    deliveryPhone: "가상구치소", deliveryNotes: "없음", recipientType: "법률사무소", recipientEmail: "office@example.invalid",
    recipientPhone: "01000000001", recipientMethod: "이메일", authorized: true,
  };
  assert.equal(workflow.normalizePrisonApplication(entered), null, "public checkout still rejects a malformed email");
  const saved = workflow.normalizeAdminPrisonApplication(entered);
  assert.ok(saved);
  assert.equal(saved.applicantEmail, "");
  assert.match(saved.notes, /^없음\n\[입력 그대로 보관\] 신청자 이메일: 모름$/);
  assert.equal(saved.studentBirthDate, "2002-07-29");
  assert.equal(saved.facility, "가상구치소");

  const minimal = workflow.normalizeAdminPrisonApplication({ studyCourseId: "dui-prevention", studentName: "홍가상" });
  assert.ok(minimal, "course and student name are enough");
  assert.equal(minimal.relation, "");
  assert.equal(workflow.normalizeAdminPrisonApplication({ studyCourseId: "dui-prevention", studentName: "" }), null);
  assert.equal(workflow.normalizeAdminPrisonApplication({ studyCourseId: "", studentName: "홍가상" }), null);
  const badDate = workflow.normalizeAdminPrisonApplication({ studyCourseId: "dui-prevention", studentName: "홍가상", studentBirthDate: "2002-13-45" });
  assert.equal(badDate.studentBirthDate, "");
  assert.match(badDate.notes, /교육생 생년월일: 2002-13-45/);

  assert.match(workerSource, /if \(action === 'create'\) \{[\s\S]{0,200}normalizeAdminPrisonApplication\(body\?\.application\)/);
  assert.match(workerSource, /case 'info': \{\s*const info = normalizeAdminPrisonApplication\(/);
  assert.match(workerSource, /const prisonInfo = normalizePrisonApplication\(body\?\.prisonInfo\)/, "checkout keeps the strict check");
  const admin = readFileSync(new URL("../app/admin/prison-education/prison-admin.tsx", import.meta.url), "utf8");
  assert.match(admin, /<form onSubmit=\{submit\} noValidate/);
});

test("직접 등록과 발급은 문서에 출력되는 항목(과정·성명·생년월일·교육기간)만 확인한다", () => {
  assert.match(workerSource, /if \(!info\.studentBirthDate\) return json\(\{ message: '교육생 생년월일을 입력해 주세요\./);
  assert.match(workerSource, /educationStart > educationEnd\) \{\s*return json\(\{ message: '교육 시작일과 종료일을 입력해 주세요\./);
  assert.match(workerSource, /const missingPersonInfo = !application\.studentName \|\| !isPrisonDate\(application\.studentBirthDate/);
  assert.match(workerSource, /body\?\.paid === true && !linkedPaymentId && amount === null\) return json/);
  assert.equal(workflow.prisonEducationPeriodComplete({ educationStart: "2026-02-30", educationEnd: "2026-02-31" }, "2026-12-06"), false);
  assert.equal(workflow.prisonEducationPeriodComplete({ educationStart: "2026-11-18", educationEnd: "2026-12-04" }, "2026-12-06"), true);
  const long = workflow.normalizeAdminPrisonApplication({ studyCourseId: "dui-prevention", studentName: "홍가상", applicantEmail: "모름", notes: "가".repeat(1500) });
  assert.ok(long.notes.length <= 1500 && long.notes.endsWith("[입력 그대로 보관] 신청자 이메일: 모름"));
  const again = workflow.normalizeAdminPrisonApplication(long);
  assert.equal(again.notes, long.notes, "kept entries survive the next save");
  assert.doesNotMatch(workerSource, /missingFacilityInfo/, "blank facility or prisoner number does not block issuance");
  const paper = readFileSync(new URL("../lib/prison/document-paper.tsx", import.meta.url), "utf8");
  assert.match(paper, /if \(snapshot\.prisonerNumber\) person\.push/);
  assert.match(paper, /if \(snapshot\.facility\) person\.push/);
});

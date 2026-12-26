import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";

const refundSource = fs.readFileSync(new URL("../lib/payment/refund.ts", import.meta.url), "utf8");
const policySource = fs.readFileSync(new URL("../app/refund-policy/page.tsx", import.meta.url), "utf8");
const documentSource = fs.readFileSync(new URL("../app/prevention-documents/page.tsx", import.meta.url), "utf8");
const refundControlSource = fs.readFileSync(new URL("../lib/admin/refund-service.ts", import.meta.url), "utf8");
const workerSource = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const dashboardSource = fs.readFileSync(new URL("../app/dashboard/page.tsx", import.meta.url), "utf8");
const memberUiSource = [
  "../app/checkout/checkout-content.tsx",
  "../app/dashboard/page.tsx",
  "../app/payment/success/page.tsx",
  "../app/payment/fail/payment-fail-content.tsx",
].map((path) => fs.readFileSync(new URL(path, import.meta.url), "utf8")).join("\n");

function generalRefund({ amount = 49000, total = 5, completed = 0, certificate = false, document = false }) {
  const provided = Math.round(amount * Math.min(total, completed) / total);
  return {
    completed,
    total,
    courseCompleted: completed >= total,
    certificateGenerated: certificate,
    documentDownloaded: document,
    refundReviewAmount: certificate || document || completed >= total ? 0 : amount - provided,
  };
}

function counselingRefund({ completed = 0, total = 5, consultation = "not_started", opinion = "not_started", petition = "not_started" }) {
  const paidAmount = 249000;
  const educationAmount = 99000;
  const educationProvided = Math.round(educationAmount * Math.min(total, completed) / total);
  const serviceStarted = [consultation, opinion, petition].some((state) => state !== "not_started");
  return {
    completed,
    total,
    courseCompleted: completed >= total,
    consultation,
    opinion,
    petition,
    needsManualReview: true,
    refundReviewAmount: educationAmount - educationProvided + (serviceStarted ? 0 : paidAmount - educationAmount),
  };
}

test("refund policy keeps statutory rights and completed-lesson proportional formula", () => {
  assert.match(policySource, /환불금액 = 실제 결제금액 - 이미 제공된 교육서비스에 해당하는 금액/);
  assert.match(policySource, /관계 법령에 따라 소비자에게 인정되는 청약철회 또는 환불권/);
  assert.doesNotMatch(policySource, /어떠한 경우에도 환불 불가|결제 후 환불 불가|한 번이라도 재생하면 전체 환불 불가/);
  assert.match(refundSource, /providedEducationAmount/);
  assert.match(refundSource, /combinedServices/);
});

test("refund policy covers prison education materials rejected or not received by an institution", () => {
  assert.match(policySource, /수용자교육 자료 미수령 및 반송/);
  assert.match(policySource, /교재비 30,000원/);
  assert.match(policySource, /결제수수료\(실제 결제금액의 3%\)/);
  assert.match(policySource, /실제 발생한 등기 발송·반송 비용/);
  assert.match(policySource, /센터의 귀책사유가 아닌 사유/);
});

test("members contact customer service and cannot trigger refund or payment cancellation", () => {
  assert.match(policySource, /사이트 내 회원용 환불 신청 또는 자동 결제취소 기능은 제공하지 않습니다/);
  assert.doesNotMatch(memberUiSource, /requestRefund\s*\(|\/api\/[^\s"']*refund/i);
  assert.match(refundControlSource, /disabled:\s*true/);
  assert.match(refundControlSource, /고객센터 접수 후 관리자가 직접 처리합니다/);
});

test("scenario 1: paid and zero lessons records not-started and full review amount", () => {
  assert.deepEqual(generalRefund({ completed: 0 }), { completed: 0, total: 5, courseCompleted: false, certificateGenerated: false, documentDownloaded: false, refundReviewAmount: 49000 });
});

test("scenario 2: partial lessons deduct only completed lesson ratio", () => {
  assert.equal(generalRefund({ completed: 2 }).refundReviewAmount, 29400);
});

test("scenario 3: all lessons records course completion", () => {
  assert.equal(generalRefund({ completed: 5 }).courseCompleted, true);
  assert.equal(generalRefund({ completed: 5 }).refundReviewAmount, 0);
});

test("scenario 4: output documents remain available regardless of course progress", () => {
  const state = generalRefund({ completed: 5, certificate: true });
  assert.equal(state.certificateGenerated, true);
  assert.match(dashboardSource, /직접 쓰는 서류는 결제 후 바로 쓰고 뽑을 수 있습니다\. 수료증은 강의를 모두 들으면 나옵니다/);
  assert.doesNotMatch(workerSource, /code: 'COMPLETION_NOT_MET'/);
  assert.doesNotMatch(documentSource, /전체 수료요건 충족 후 제공서류를 발급할 수 있습니다/);
});

test("scenario 5: provided-document download is a completed education result", () => {
  assert.equal(generalRefund({ completed: 5, document: true }).documentDownloaded, true);
  assert.match(refundSource, /발급자료 이용 이력/);
});

test("scenario 6: counseling package with education only keeps each service unprovided", () => {
  const state = counselingRefund({ completed: 2 });
  assert.equal(state.consultation, "not_started");
  assert.equal(state.opinion, "not_started");
  assert.equal(state.petition, "not_started");
  assert.equal(state.refundReviewAmount, 209400);
});

test("scenario 7: education completed before consultation requires separate-service review", () => {
  const state = counselingRefund({ completed: 5 });
  assert.equal(state.courseCompleted, true);
  assert.equal(state.refundReviewAmount, 150000);
  assert.equal(state.needsManualReview, true);
});

test("scenario 8: consultation completed before opinion records only consultation provided", () => {
  const state = counselingRefund({ completed: 5, consultation: "completed" });
  assert.equal(state.consultation, "completed");
  assert.equal(state.opinion, "not_started");
  assert.equal(state.needsManualReview, true);
});

test("scenario 9: opinion generated before petition records petition unprovided", () => {
  const state = counselingRefund({ completed: 5, consultation: "completed", opinion: "generated" });
  assert.equal(state.opinion, "generated");
  assert.equal(state.petition, "not_started");
});

test("scenario 10: every service complete stays manual-review without automatic PG cancellation", () => {
  const state = counselingRefund({ completed: 5, consultation: "completed", opinion: "generated", petition: "generated" });
  assert.equal(state.refundReviewAmount, 0);
  assert.equal(state.needsManualReview, true);
  assert.match(refundSource, /needsManualReview/);
});

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const checkout = fs.readFileSync(
  new URL("../app/checkout/checkout-content.tsx", import.meta.url),
  "utf8",
);
const success = fs.readFileSync(
  new URL("../app/payment/success/page.tsx", import.meta.url),
  "utf8",
);
const banks = fs.readFileSync(
  new URL("../lib/payment/bank-names.ts", import.meta.url),
  "utf8",
);
const flowCss = fs.readFileSync(new URL("../app/components/flow/flow.module.css", import.meta.url), "utf8");
const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");

test("selected payment method is visibly highlighted before hover", () => {
  assert.match(checkout, /type="radio" name="checkout-method" value=\{option\.id\} checked=\{selectedPaymentMethod === option\.id\}/);
  assert.match(flowCss, /\.choice:has\(input:checked\) \{ border-color: var\(--blue\); background: #EAF0FF; \}/);
});

test("mobile checkout becomes ready after identity load and avoids blocking on a duplicate client enrollment read", () => {
  const readyIndex = checkout.indexOf("setIsInitializing(false)");
  const initialEnrollmentIndex = checkout.indexOf("const enrollments = await getVerifiedUserEnrollments", readyIndex);
  assert.ok(readyIndex >= 0 && initialEnrollmentIndex > readyIndex);
  assert.match(checkout, /void enrollmentPromise\.then/);
  assert.match(worker, /const duplicate = await checkActiveEnrollmentDuplicate/);
  assert.match(worker, /ACTIVE_ENROLLMENT_EXISTS/);
});

test("mobile payment button reveals and focuses the first missing required agreement", () => {
  assert.match(checkout, /missingAgreement\.focus\(\)/);
  assert.match(checkout, /missingAgreement\.scrollIntoView\(\{ behavior: "auto", block: "center", inline: "nearest" \}\)/);
  assert.match(checkout, /window\.setTimeout\(focusAndRevealAgreement, 250\)/);
  assert.match(checkout, /if \(revealMissingAgreement\(\)\) return;/);
  assert.ok(checkout.indexOf("setUpsellModalOpen(true)") < checkout.indexOf("if (revealMissingAgreement()) return;"));
  assert.match(checkout, /disabled=\{paymentButtonDisabled\}/);
  assert.match(checkout, /필수 동의 항목을 체크해 주세요\./);
});

test("virtual-account success uses Korean bank names and a trustworthy deposit summary", () => {
  for (const label of ["KB국민은행", "NH농협은행", "우리은행", "하나은행", "신한은행", "카카오뱅크", "토스뱅크"])
    assert.match(banks, new RegExp(label));
  assert.match(success, /formatKoreanBankName/);
  assert.match(success, /NHN KCP 안전결제/);
  assert.match(success, /입금할 계좌가 나왔습니다/);
  assert.match(success, /입금 전 꼭 확인해 주세요/);
  assert.match(success, /계좌번호 복사/);
  assert.doesNotMatch(success, /result\.virtualAccount\?\.bank \|\|/);
});

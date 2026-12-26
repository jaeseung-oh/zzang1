import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const functionsSource = readFileSync(new URL("../firebase-functions/src/index.ts", import.meta.url), "utf8");
const authPage = readFileSync(new URL("../app/components/auth-page.tsx", import.meta.url), "utf8");
const checkoutPage = readFileSync(new URL("../app/checkout/checkout-content.tsx", import.meta.url), "utf8");
const storageRules = readFileSync(new URL("../storage.rules", import.meta.url), "utf8");
const firestoreRules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const adminLayout = readFileSync(new URL("../app/admin/layout.tsx", import.meta.url), "utf8");
const globalStyles = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const adminCounselingPage = readFileSync(new URL("../app/admin/counseling/page.tsx", import.meta.url), "utf8");

test("admin action buttons use the shared white and black style scope", () => {
  assert.match(adminLayout, /className="admin-area"/);
  assert.match(globalStyles, /\.admin-area button/);
  assert.match(globalStyles, /background-color: #ffffff !important/);
  assert.match(globalStyles, /color: #000000 !important/);
  assert.match(globalStyles, /\.admin-area a\[class\*="rounded"\]/);
});

test("admin counseling purchase and request lists default to latest payment first", () => {
  assert.match(adminCounselingPage, /setSortOrder\] = useState\("recent"\)/);
  assert.match(worker, /new Date\(b\.paid_at \|\| b\.submitted_at/);
  assert.match(worker, /counselingEnrollmentById/);
});

test("certificate issuance requires active entitlement but does not require course completion", () => {
  const start = worker.indexOf("async function handleCertificateIssue");
  const end = worker.indexOf("async function handleDocumentOutputLog", start);
  const source = worker.slice(start, end);
  assert.match(source, /isFirestoreEnrollmentActiveRecord/);
  assert.match(source, /getWorkerCourseProgressRecord/);
  assert.doesNotMatch(source, /COMPLETION_NOT_MET/);
  assert.doesNotMatch(source, /const progressRate = 100/);
});

test("Supabase progress ledger derives access and completion from server records", () => {
  const start = worker.indexOf("async function handleSupabaseLedgerProgressEvent");
  const end = worker.indexOf("async function handleAccountFindId", start);
  const source = worker.slice(start, end);
  assert.match(source, /getWorkerEnrollmentRecord/);
  assert.match(source, /getWorkerCourseProgressRecord/);
  assert.doesNotMatch(source, /body\.enrollmentStatus/);
  assert.doesNotMatch(source, /body\.completedAt/);
});

test("viewer admins cannot mutate through Worker admin APIs", () => {
  const start = worker.indexOf("async function requireFirebaseAdmin");
  const end = worker.indexOf("function getRequestIp", start);
  const source = worker.slice(start, end);
  assert.match(source, /role === 'viewer'/);
  assert.match(source, /\['GET', 'HEAD', 'OPTIONS'\]/);
});

test("AI document generation requires an authenticated uid", () => {
  const start = functionsSource.indexOf("export const generateSentencingDraft");
  const source = functionsSource.slice(start);
  assert.match(source, /const uid = getAuthenticatedUid\(request\)/);
  assert.match(source, /uid,/);
  assert.doesNotMatch(source, /uid: request\.auth\?\.uid \|\| null/);
});

test("external network-path login redirects are rejected", () => {
  const start = authPage.indexOf("function resolveNextPath");
  const end = authPage.indexOf("function getAuthErrorCode", start);
  assert.match(authPage.slice(start, end), /!value\.startsWith\("\/\/"\)/);
});

test("auth preserves only catalog-backed checkout selections and shows their server-catalog price", () => {
  const start = authPage.indexOf("function getSelectedProductIntent");
  const end = authPage.indexOf("function getAuthErrorCode", start);
  const source = authPage.slice(start, end);
  assert.match(source, /getApplicationCategory\(categoryId\)/);
  assert.match(source, /getApplicationProduct\(categoryId, productId\)/);
  assert.match(source, /category\.status !== "available"/);
  assert.match(authPage, /formatApplicationKrw\(selectedProductIntent\.product\.price\)/);
  assert.match(authPage, /선택하신 교육과정/);
  assert.match(authPage, /이제 결제만 남았어요/);
  assert.match(authPage, /고른 교육은 그대로 있습니다\./);
  assert.match(authPage, /가입하고 결제하러 가기/);
});

test("checkout rejects mismatched category and product ids before payment", () => {
  assert.match(checkoutPage, /선택한 교육과정과 상품 정보가 일치하지 않습니다/);
  assert.match(checkoutPage, /explicitlyRequestedCategory\.products\.some/);
});

test("login and signup carry only the form: no promotion, no password confirmation, a show button", () => {
  assert.doesNotMatch(authPage, /AuthPromotion|양형자료/);
  assert.doesNotMatch(authPage, /passwordConfirm\b|한 번 더 입력/);
  assert.match(authPage, /type=\{showPassword \? "text" : "password"\}/);
  assert.match(authPage, /처음이에요[\s\S]*가입했어요/);
  assert.match(authPage, /target="_blank" rel="noopener noreferrer"/);
});

test("members cannot change a stored name themselves", () => {
  assert.match(authPage, /nameIsSet \? \(/);
  assert.match(authPage, /이름이 틀리면/);
  const profile = readFileSync(new URL("../lib/firebase/user-profile.ts", import.meta.url), "utf8");
  const save = profile.slice(profile.indexOf("export async function saveMemberIdentity"), profile.indexOf("export async function recordUserLoginSummary"));
  assert.match(save, /if \(!profile\.fullName\?\.trim\(\)\) Object\.assign\(payload, \{ fullName: realName, realName \}\);/);
  assert.match(save, /assertValidDateOfBirth\(input\.birthDate\)/);
  assert.match(save, /\{ merge: true \}/);
});

test("certificate storage and audit logs are server-write only", () => {
  assert.match(storageRules, /allow write: if false/);
  const start = firestoreRules.indexOf("match /adminLogs/{logId}");
  const end = firestoreRules.indexOf("match /paymentLogs", start);
  assert.match(firestoreRules.slice(start, end), /allow create, update, delete: if false/);
});

test("signup keeps both consents unticked and explains each mistake under its field", () => {
  assert.match(authPage, /\[termsAccepted, setTermsAccepted\] = useState\(false\)/);
  assert.match(authPage, /\[privacyAccepted, setPrivacyAccepted\] = useState\(false\)/);
  assert.match(authPage, /필수 약관 전체 동의/);
  assert.match(authPage, /setTermsAccepted\(event\.target\.checked\);\s*setPrivacyAccepted\(event\.target\.checked\);/);
  assert.match(authPage, /if \(!isSignupConsentComplete\) found\.agreements =/);
  assert.match(authPage, /id=\{`auth-\$\{field\}-error`\} role="alert"/);
  for (const field of ['autoComplete="name"', 'autoComplete="bday"', 'autoComplete="tel"', 'autoComplete="email"', '"new-password"']) assert.ok(authPage.includes(field), field);
});

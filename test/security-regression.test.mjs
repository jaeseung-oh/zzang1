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
  assert.match(authPage, /가입.*로그인.*후 선택한 과정의 결제 단계로 이동합니다/);
});

test("checkout rejects mismatched category and product ids before payment", () => {
  assert.match(checkoutPage, /선택한 교육과정과 상품 정보가 일치하지 않습니다/);
  assert.match(checkoutPage, /explicitlyRequestedCategory\.products\.some/);
});

test("auth promotion explains concrete sentencing materials without changing the form flow", () => {
  for (const copy of [
    "수료증은 한 장.",
    "재범방지 노력은 그 이상.",
    "수료증만 제공하지 않습니다.",
    "교육이수의 깊이가 다릅니다.",
    "필요한 경우, 전문가의 의견까지 담습니다.",
    "어떤 양형자료를 받는지, 결제 전에 직접 확인하세요.",
    "온라인 즉시 수강 · 과정별 양형자료 제공 · 기본 49,000원부터",
  ]) assert.ok(authPage.includes(copy), copy);
  assert.match(authPage, /양형자료<\/strong>, 단순한 교육이수 기록에서 끝내지 마세요\./);

  assert.doesNotMatch(authPage, /필요한 교육을 선택하고 바로 수강하세요/);
  assert.doesNotMatch(authPage, /교육 선택 후 결제/);
  assert.match(authPage, /target="_blank" rel="noopener noreferrer"/);

  const mobileIntro = authPage.indexOf('<AuthPromotionIntro />', authPage.indexOf('lg:hidden'));
  const authForm = authPage.indexOf('max-w-\[680px\] rounded', mobileIntro);
  const mobileDetails = authPage.indexOf('<AuthPromotionDetails documentHref="\/#mobile-documents" />', authForm);
  assert.ok(mobileIntro >= 0 && authForm > mobileIntro && mobileDetails > authForm);
});

test("certificate storage and audit logs are server-write only", () => {
  assert.match(storageRules, /allow write: if false/);
  const start = firestoreRules.indexOf("match /adminLogs/{logId}");
  const end = firestoreRules.indexOf("match /paymentLogs", start);
  assert.match(firestoreRules.slice(start, end), /allow create, update, delete: if false/);
});

test("signup shows the form first and keeps the submit button reachable", () => {
  // Mobile signup: promotion intro after the form, not above it.
  assert.match(authPage, /\{!isSignup \? \(\s*<div className="w-full max-w-\[680px\] lg:hidden">\s*<AuthPromotionIntro \/>/);
  assert.match(authPage, /\{isSignup \? <div className="mb-6"><AuthPromotionIntro \/><\/div> : null\}/);
  // PC signup: no inner scroll box hiding the button.
  assert.match(authPage, /isSignup \? "px-4 py-4 sm:px-7 sm:py-6" : "px-4 py-5 sm:px-7 sm:py-7 lg:max-h-\[calc\(100vh-36px\)\] lg:overflow-y-auto"/);
  // Mobile signup: sticky submit, all-agree only toggles the two existing consents.
  assert.match(authPage, /sticky bottom-0 z-10/);
  assert.match(authPage, /필수 약관 전체 동의/);
  assert.match(authPage, /setTermsAccepted\(event\.target\.checked\);\s*setPrivacyAccepted\(event\.target\.checked\);/);
  assert.match(authPage, /disabled=\{loading \|\| isSubmitting \|\| \(mode === "signup" && !isSignupConsentComplete\)\}/);
  for (const field of ['autoComplete="name"', 'autoComplete="bday"', 'autoComplete="tel"', 'autoComplete="email"', 'autoComplete="new-password"']) assert.ok(authPage.includes(field), field);
});

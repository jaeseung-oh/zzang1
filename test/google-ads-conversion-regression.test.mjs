import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const gaSource = fs.readFileSync(new URL("../lib/analytics/ga.ts", import.meta.url), "utf8");
const layoutSource = fs.readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
const successSource = fs.readFileSync(new URL("../app/payment/success/page.tsx", import.meta.url), "utf8");
const attributionSource = fs.readFileSync(new URL("../lib/marketing/attribution.ts", import.meta.url), "utf8");
const conversionToolsSource = fs.readFileSync(new URL("../app/components/conversion-tools.tsx", import.meta.url), "utf8");
const accountBarLegacy = fs.readFileSync(new URL("../releases/home-cards/account-bar-legacy.txt", import.meta.url), "utf8");
const nextConfigSource = fs.readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");

// ─── Google Ads 픽셀 초기화 ──────────────────────────────────────────────────

test("레이아웃에 Google Ads 픽셀 ID가 존재한다", () => {
  assert.ok(layoutSource.includes("AW-18408125908"), "Google Ads 픽셀 ID AW-18408125908 없음");
});

test("레이아웃에 gtag 스크립트 태그가 존재한다", () => {
  assert.ok(
    layoutSource.includes("googletagmanager.com/gtag/js"),
    "gtag 스크립트 src 없음"
  );
});

test("레이아웃에 gtag config가 존재한다", () => {
  assert.ok(layoutSource.includes("gtag('config'"), "gtag config 없음");
});

// ─── 전환 함수 구조 ──────────────────────────────────────────────────────────

test("ga.ts에 Google Ads 전환 함수가 존재한다", () => {
  assert.ok(
    gaSource.includes("trackGoogleAdsPurchaseConversionOnce"),
    "trackGoogleAdsPurchaseConversionOnce 함수 없음"
  );
});

test("ga.ts에 Google Ads 전환 send_to 조합 로직이 존재한다", () => {
  assert.ok(
    gaSource.includes("googleAdsPurchaseConversionSendTo"),
    "googleAdsPurchaseConversionSendTo 없음"
  );
  assert.ok(
    gaSource.includes("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL"),
    "환경 변수 참조 없음"
  );
});

test("ga.ts에 PII 필터 sanitizeParams가 존재한다", () => {
  assert.ok(gaSource.includes("sanitizeParams"), "sanitizeParams 없음");
});

test("ga.ts에 프로덕션 도메인 가드가 존재한다", () => {
  assert.ok(gaSource.includes("isProductionAnalyticsHost"), "isProductionAnalyticsHost 없음");
  assert.ok(gaSource.includes("resetedu.kr"), "resetedu.kr 도메인 가드 없음");
});

test("ga.ts에 중복 방지 로직이 존재한다", () => {
  assert.ok(gaSource.includes("isAlreadyTracked"), "isAlreadyTracked 없음");
  assert.ok(gaSource.includes("markTracked"), "markTracked 없음");
  assert.ok(gaSource.includes("ads_purchase_conversion"), "ads_purchase_conversion 키 없음");
});

test("ga.ts에 전환 이벤트 event_callback이 설정되어 있다", () => {
  assert.ok(
    gaSource.includes("event_callback"),
    "event_callback 없음 — 태그 처리 후 markTracked 필요"
  );
});

test("Google Ads 전환은 태그 초기화를 기다리고 timeout을 전송 확인으로 취급하지 않는다", () => {
  assert.match(gaSource, /typeof window.gtag !== "function" && attempt < 40/);
  assert.doesNotMatch(gaSource, /event_timeout:/);
});

test("ga.ts에 세션 내 중복 발송 방지 메모리 집합이 존재한다", () => {
  assert.ok(
    gaSource.includes("_conversionInProgress"),
    "_conversionInProgress Set 없음 — 세션 내 이중 발송 방지 필요"
  );
});

test("ga.ts에서 markTracked가 event_callback 내에서 호출된다", () => {
  const callbackIdx = gaSource.indexOf("event_callback");
  assert.ok(callbackIdx !== -1, "event_callback 없음");
  const markAfterCallback = gaSource.indexOf('markTracked("ads_purchase_conversion"', callbackIdx);
  assert.ok(
    markAfterCallback > callbackIdx,
    "markTracked가 event_callback 이전에 위치함 — 태그 처리 전 중복 방지 처리됨"
  );
});

// ─── 결제 완료 페이지에서 전환 발동 구조 ───────────────────────────────────────

test("결제 완료 페이지에서 Google Ads 전환 함수를 호출한다", () => {
  assert.ok(
    successSource.includes("trackGoogleAdsPurchaseConversionOnce"),
    "결제 완료 페이지에서 전환 함수 호출 없음"
  );
});

test("결제 완료 페이지에서 GA4 구매 이벤트를 호출한다", () => {
  assert.ok(
    successSource.includes("trackPurchaseOnce"),
    "trackPurchaseOnce 없음"
  );
});

test("결제 완료 페이지에서 가상계좌 대기 상태에는 전환을 발동하지 않는다", () => {
  assert.ok(
    successSource.includes("isDepositWaiting"),
    "isDepositWaiting 조건 없음"
  );
  // if (!isDepositWaiting) 블록 안에 전환 함수 호출이 있는지 확인
  const guardIdx = successSource.indexOf("!isDepositWaiting && isPaidResponse && payload.paymentId === paymentId");
  assert.ok(guardIdx !== -1, "if (!isDepositWaiting) 가드 없음");
  const conversionIdx = successSource.indexOf("trackGoogleAdsPurchaseConversionOnce", guardIdx);
  assert.ok(
    conversionIdx > guardIdx,
    "trackGoogleAdsPurchaseConversionOnce가 if (!isDepositWaiting) 블록 이후에 있어야 함"
  );
});

test("결제 완료 페이지에서 transaction_id를 전환 이벤트에 전달한다", () => {
  assert.ok(
    successSource.includes("transaction_id: payload.paymentId"),
    "transaction_id 전달 없음"
  );
});

test("GA4 purchase 이벤트의 item_id가 범죄유형 productId를 직접 사용하지 않는다", () => {
  // productId를 그대로 넘기면 'dui-prevention-basic', 'sexual-offense-basic' 등
  // 범죄 유형이 광고 측정 데이터에 포함된다.
  // 수정 후: `course-${_courseTier}` 형식의 익명화된 값을 사용한다.
  assert.ok(
    !successSource.includes("item_id: productId,"),
    "item_id에 productId가 그대로 사용됨 — 범죄유형 노출 가능"
  );
  assert.ok(
    successSource.includes("course-"),
    "item_id에 course- 접두어가 없음 — 익명화 미적용"
  );
});

test("GA4 purchase 이벤트의 item_name이 courseTitle을 직접 사용하지 않는다", () => {
  // courseTitle은 '음주운전 재범방지교육 기본과정' 형태로 범죄 유형을 포함한다.
  // 수정 후: 수료 유형 기반 일반 명칭을 사용한다.
  assert.ok(
    !successSource.includes("item_name:\n                    payload.courseTitle"),
    "item_name에 courseTitle이 그대로 사용됨 — 범죄유형 노출 가능"
  );
});

// ─── 광고 귀속 캡처 구조 ────────────────────────────────────────────────────

test("AttributionCapture 컴포넌트가 존재한다", () => {
  assert.ok(
    conversionToolsSource.includes("AttributionCapture"),
    "AttributionCapture 컴포넌트 없음"
  );
});

test("AttributionCapture가 captureCurrentAttribution을 호출한다", () => {
  assert.ok(
    conversionToolsSource.includes("captureCurrentAttribution"),
    "captureCurrentAttribution 호출 없음"
  );
});

test("레이아웃에 AttributionCapture가 포함되어 있다", () => {
  assert.ok(
    layoutSource.includes("AttributionCapture"),
    "레이아웃에 AttributionCapture 없음"
  );
});

test("attribution.ts에 GCLID 보존 로직이 존재한다", () => {
  assert.ok(
    attributionSource.includes("gclid") || attributionSource.includes("googleGclid"),
    "GCLID 처리 로직 없음"
  );
  assert.ok(
    attributionSource.includes("captureCurrentAttribution"),
    "captureCurrentAttribution 함수 없음"
  );
});

// ─── 빌드 시 전환 레이블 검증 가드 ──────────────────────────────────────────

test("next.config.ts에 프로덕션 빌드 전환 레이블 검증 가드가 존재한다", () => {
  assert.ok(
    nextConfigSource.includes("APPROVED_ADS_LABEL"),
    "next.config.ts에 APPROVED_ADS_LABEL 상수 없음"
  );
  assert.ok(
    nextConfigSource.includes("8QAaCN7_lMUdENTr1slE"),
    "next.config.ts에 승인된 전환 레이블 값 없음"
  );
  assert.ok(
    nextConfigSource.includes('process.env.NODE_ENV === "production"'),
    "next.config.ts에 NODE_ENV 프로덕션 가드 없음"
  );
  assert.ok(
    nextConfigSource.includes("NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL"),
    "next.config.ts에 환경 변수 검사 없음"
  );
  assert.ok(
    nextConfigSource.includes("throw new Error"),
    "next.config.ts에 빌드 오류 throw 없음 — 잘못된 레이블로 빌드 시 차단되지 않음"
  );
});

// ─── account-bar-legacy.txt 셀렉터 (계정 띠 표시 보호) ──────────────────────

test("account-bar-legacy.txt에 .site-account-bar 예외 셀렉터가 존재한다", () => {
  assert.ok(
    accountBarLegacy.includes(":not(.site-account-bar)"),
    "account-bar-legacy.txt에서 .site-account-bar 예외 셀렉터가 없음 — 이 셀렉터가 없으면 React account bar가 Worker CSS에 의해 숨겨짐"
  );
});

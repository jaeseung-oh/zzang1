import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
const ga = readFileSync(new URL("../lib/analytics/ga.ts", import.meta.url), "utf8");

test("Google Ads 태그는 모든 페이지에서 광고 개인화 신호를 끈다", () => {
  assert.match(layout, /gtag\('config', '\$\{googleAdsId\}', \{ \.\.\.paymentTagContext, allow_ad_personalization_signals: false \}\);/);
});

test("맞춤 이벤트와 page_view는 GA4로만 보낸다", () => {
  const trackEvent = ga.slice(ga.indexOf("export function trackEvent"), ga.indexOf("function sanitizePagePath"));
  assert.match(trackEvent, /send_to: gaMeasurementId,/);
  assert.doesNotMatch(trackEvent, /paymentEvent \?/);
  const trackPageView = ga.slice(ga.indexOf("export function trackPageView"), ga.indexOf("function localStorageKey"));
  assert.match(trackPageView, /send_to: gaMeasurementId,/);
});

test("구매 전환은 계속 Google Ads 라벨로 보낸다", () => {
  assert.match(ga, /send_to: googleAdsPurchaseConversionSendTo/);
});

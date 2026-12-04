export type GaItem = {
  item_id?: string;
  item_name?: string;
  price?: number;
  quantity?: number;
};

type GaParams = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    wcs?: { cnv?: (type: string, value?: string) => unknown; inflow?: (domain: string) => void };
    wcs_do?: (params?: unknown) => void;
    _nasa?: Record<string, unknown>;
  }
}

export const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
export const googleAdsId = "AW-18408125908";
export const googleAdsPurchaseConversionLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL || "";
export const googleAdsPurchaseConversionSendTo = googleAdsPurchaseConversionLabel ? `${googleAdsId}/${googleAdsPurchaseConversionLabel}` : "";

function isProductionAnalyticsHost(hostname: string) {
  const normalized = hostname.toLowerCase();
  return normalized === "resetedu.kr" || normalized === "www.resetedu.kr";
}

export function canUseAnalytics() {
  if (!gaMeasurementId || typeof window === "undefined" || typeof window.gtag !== "function") {
    return false;
  }

  return isProductionAnalyticsHost(window.location.hostname);
}

function getDebugMode() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("ga_debug") === "1";
}

function sanitizeParams(params: GaParams = {}) {
  const blockedKeys = new Set(["email", "name", "phone", "phoneNumber", "uid", "firebaseUid", "userId", "customerId", "buyerName", "buyerEmail", "buyerPhone"]);
  return Object.fromEntries(Object.entries(params).filter(([key, value]) => !blockedKeys.has(key) && value !== undefined && value !== null && value !== ""));
}

export function trackEvent(eventName: string, params: GaParams = {}) {
  if (!canUseAnalytics()) return false;
  const paymentEvent = eventName === "purchase" || eventName === "payment_success" || eventName === "payment_fail";
  window.gtag?.("event", eventName, {
    ...sanitizeParams(params),
    ...(paymentEvent ? { send_to: gaMeasurementId } : {}),
    debug_mode: getDebugMode() || undefined,
  });
  return true;
}

function sanitizePagePath(path: string) {
  const [pathname, query = ""] = path.split("?");
  if (!query) return pathname;

  const params = new URLSearchParams(query);
  ["paymentId", "paymentKey", "orderId", "amount", "code", "message"].forEach((key) => params.delete(key));
  const safeQuery = params.toString();
  return safeQuery ? `${pathname}?${safeQuery}` : pathname;
}

export function trackPageView(path: string, title?: string) {
  if (!canUseAnalytics()) return false;
  const isPaymentReturn = /^\/(?:prison-education\/)?payment\/(?:success|fail)\/?(?:\?|$)/.test(path);
  const safePath = isPaymentReturn ? "/payment/" : sanitizePagePath(path);
  window.gtag?.("event", "page_view", {
    page_path: safePath,
    page_location: window.location.origin + safePath,
    page_title: isPaymentReturn ? "결제" : title || document.title,
    ...(isPaymentReturn ? { send_to: gaMeasurementId, page_referrer: window.location.origin + "/" } : {}),
    debug_mode: getDebugMode() || undefined,
  });
  return true;
}

function localStorageKey(prefix: string, id: string) {
  return `resetedu:ga:${prefix}:${id}`;
}

function isAlreadyTracked(prefix: string, id: string) {
  try {
    return window.localStorage.getItem(localStorageKey(prefix, id)) === "1";
  } catch {
    return false;
  }
}

function markTracked(prefix: string, id: string) {
  try {
    window.localStorage.setItem(localStorageKey(prefix, id), "1");
  } catch {
    // GA 중복 방지 저장 실패는 서비스 이용을 막지 않습니다.
  }
}

// 결제 ID에 포함될 수 있는 회원 식별자와 결제 복귀 URL을 Google에 전달하지 않습니다.
async function getPurchaseMeasurementId(paymentId: string) {
  const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(paymentId));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getPurchasePageContext() {
  return {
    page_location: window.location.origin + "/payment/success/",
    page_referrer: window.location.origin + "/",
    page_title: "결제 완료",
  };
}

export async function trackPurchaseOnce(params: { transaction_id: string; value: number; currency: string; items: GaItem[] }) {
  const paymentId = params.transaction_id;
  if (!paymentId || !canUseAnalytics() || isAlreadyTracked("purchase", paymentId)) return false;

  const transactionId = await getPurchaseMeasurementId(paymentId);
  if (isAlreadyTracked("purchase", paymentId)) return false;
  const sent = trackEvent("purchase", {
    ...getPurchasePageContext(),
    transaction_id: transactionId,
    value: params.value,
    currency: params.currency,
    items: params.items,
  });
  if (sent) markTracked("purchase", paymentId);
  return sent;
}

const _conversionInProgress = new Set<string>();

export async function trackGoogleAdsPurchaseConversionOnce(params: { transaction_id: string; value: number; currency: "KRW" }) {
  const paymentId = params.transaction_id;
  if (!paymentId || !Number.isSafeInteger(params.value) || params.value <= 0 || typeof window === "undefined") return false;
  if (!isProductionAnalyticsHost(window.location.hostname) || !googleAdsPurchaseConversionSendTo) return false;
  if (isAlreadyTracked("ads_purchase_conversion", paymentId) || _conversionInProgress.has(paymentId)) return false;

  _conversionInProgress.add(paymentId);
  let queued = false;
  try {
    const transactionId = await getPurchaseMeasurementId(paymentId);
    // Next.js의 태그 초기화가 결제 확인 응답보다 늦을 수 있습니다.
    for (let attempt = 0; typeof window.gtag !== "function" && attempt < 40; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
    if (typeof window.gtag !== "function" || isAlreadyTracked("ads_purchase_conversion", paymentId)) return false;

    window.gtag("event", "conversion", {
      ...getPurchasePageContext(),
      send_to: googleAdsPurchaseConversionSendTo,
      user_data: {},
      allow_ad_personalization_signals: false,
      transaction_id: transactionId,
      value: params.value,
      currency: params.currency,
      // 태그 처리 콜백입니다. 미수신이면 다음 방문에서도 동일 거래 ID를 사용합니다.
      event_callback: () => {
        markTracked("ads_purchase_conversion", paymentId);
      },
    });
    queued = true;
    return true;
  } catch {
    return false;
  } finally {
    if (!queued) _conversionInProgress.delete(paymentId);
  }
}

export function trackNaverPurchaseConversionOnce(params: { transaction_id: string; value?: number }) {
  if (!params.transaction_id || typeof window === "undefined" || isAlreadyTracked("naver_purchase_conversion", params.transaction_id)) {
    return false;
  }

  if (!isProductionAnalyticsHost(window.location.hostname)) return false;
  if (typeof window.wcs_do !== "function" || typeof window.wcs?.cnv !== "function") return false;

  const value = typeof params.value === "number" && Number.isFinite(params.value) ? String(Math.round(params.value)) : undefined;
  window._nasa = window._nasa || {};
  window._nasa["cnv"] = window.wcs.cnv("1", value);
  window.wcs_do(window._nasa);
  markTracked("naver_purchase_conversion", params.transaction_id);
  return true;
}

export function trackBeginCheckout(params: { value?: number; currency?: string; items?: GaItem[] }) {
  return trackEvent("begin_checkout", {
    value: params.value,
    currency: params.currency || "KRW",
    items: params.items,
  });
}

export function trackCourseStart(courseId: string, lessonId?: string) {
  if (!courseId || typeof window === "undefined" || isAlreadyTracked("course_start", courseId)) {
    return false;
  }
  const sent = trackEvent("course_start", { course_id: courseId, lesson_id: lessonId });
  if (sent) markTracked("course_start", courseId);
  return sent;
}

export function trackCourseComplete(courseId: string) {
  if (!courseId || typeof window === "undefined" || isAlreadyTracked("course_complete", courseId)) {
    return false;
  }
  const sent = trackEvent("course_complete", { course_id: courseId });
  if (sent) markTracked("course_complete", courseId);
  return sent;
}

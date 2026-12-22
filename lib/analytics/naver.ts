const domain = "resetedu.kr";
const accountId = "s_282e28d6411b";
const successPath = "/payment/success/";
const completionPaths = new Set([successPath, "/prison-education/payment/success/"]);
const landingStorageKey = "resetedu:naver:landing";
// Measurement is on by default (user directive 2026-12-22). Only an explicit refusal on the privacy
// policy page stops it. The key is new, so refusals from the earlier opt-in box do not carry over.
export const naverConsentKey = "resetedu:naver:consent:v2";

// Pages still served from older fixed deployments (prison education payment) read these keys.
const legacyConsentKeys = [
  "resetedu:naver:consent:v1",
  "resetedu:naver:consent:signup:v1",
  "resetedu:naver:consent:checkout:v1",
];

// Kept for this page's lifetime in case storage refuses the write.
let refusedHere = false;

function hasNaverConsent() {
  if (refusedHere) return false;
  try {
    return localStorage.getItem(naverConsentKey) !== "denied";
  } catch {
    // Without storage a refusal could not be recorded or shown, so nothing is sent.
    return false;
  }
}

export const naverConsentEvent = "resetedu:naver:consent-changed";

export function readNaverConsent() {
  return hasNaverConsent();
}

// Older pages keep their own opt-in keys; mirror the current state into them so they measure too,
// and stop when this browser refused.
function syncLegacyConsent(value: "granted" | "denied") {
  for (const key of legacyConsentKeys) {
    try {
      if (localStorage.getItem(key) !== value) localStorage.setItem(key, value);
    } catch {
      // Storage is optional for the older pages.
    }
  }
}

export function saveNaverConsent(value: "granted" | "denied") {
  refusedHere = value === "denied";
  try {
    syncLegacyConsent(value);
    localStorage.setItem(naverConsentKey, value);
  } catch {
    // The in-memory refusal above still applies on this page.
  } finally {
    window.dispatchEvent(new Event(naverConsentEvent));
    trackNaverPage();
  }
}

type VerifiedPurchase = { paymentId: string; orderId: string; amount: number };
type NaverEvent = "sign_up" | "begin_checkout";
type TrackingWindow = Window & {
  wcs?: {
    inflow?: (domain: string) => void;
    setNAC?: () => void;
    gvar?: { nacm?: HTMLScriptElement };
    trans?: (conversion: { type: "purchase"; value: string; id: string } | { type: NaverEvent }) => boolean;
  };
  wcs_add?: { wa?: string };
  wcs_do?: () => boolean;
  namSynchronizer?: { getNac?: unknown };
};
type Page = { pathname: string; safePath: string; landingQuery: string };

const publicPaths = new Set([
  "/", "/courses/", "/courses/apply/", "/course-application/",
  "/login/", "/signup/", "/checkout/", "/checkout/order/",
  "/payment/", successPath,
]);

let currentPage: Page | undefined;
let landingPage: Page | undefined;
let lastLanding: string | undefined;
let pageviewSent = false;
let landingAttempts = 0;
let sdkScript: HTMLScriptElement | undefined;
let sdk: TrackingWindow | undefined;
let sdkRetryCount = 0;
let sdkRetryTimer: number | undefined;
const pendingEvents = new Set<NaverEvent>();
const pendingPurchases = new Map<string, VerifiedPurchase>();
const sentPurchases = new Set<string>();
const sendingPurchases = new Set<string>();

function getPage(url: URL): Page | undefined {
  if (url.hostname !== domain && url.hostname !== `www.${domain}`) return;

  const pathname = url.pathname.replace(/\/?$/, "/");
  // Even public course slugs can reveal the nature of a visitor's interest.
  const napm = url.searchParams.get("NaPm");
  // Preserve the original encoded value for the SDK, after checking its shape. Naver adds fields over
  // time (nacn, et, ba, ...): short lowercase keys with short id-like values pass, as long as the ad id and
  // type are present. Long or free-form fields (a course name, a phone number) do not.
  // Long digit runs (phone numbers) are refused; real ids mix letters and digits.
  const napmField = "[a-z]{1,5}=(?![0-9]{9})[a-zA-Z0-9_.-]{0,96}";
  const landingQuery = napm && new RegExp(`^(?=.{1,1024}$)${napmField}(?:\\|${napmField})*$`).test(napm)
    && /(?:^|\|)tr=[a-zA-Z0-9_.-]+(?:\||$)/.test(napm)
    && /(?:^|\|)ci=[a-zA-Z0-9_.-]+(?:\||$)/.test(napm)
    ? url.search.match(/(?:^\?|&)NaPm=([a-zA-Z0-9_%=|.~-]+)(?=&|$)/)?.[1] ?? ""
    : "";
  // Naver's common script must run on every page. Pages whose address names a course, an article topic or
  // a guide are reported under one shared address each; deeper member pages are reported as the home page.
  if (pathname.startsWith("/admin/")) return undefined;
  const safePath = completionPaths.has(pathname) ? successPath
    : publicPaths.has(pathname) ? pathname
    : pathname === "/auth/naver/" ? "/login/"
    // The prison checkout is reported as the general checkout, so the page itself is not revealed.
    : pathname === "/prison-education/checkout/" ? "/checkout/"
    : /^\/courses\/[a-z0-9-]+\/$/.test(pathname) || pathname.startsWith("/prison-education/") ? "/courses/detail/"
    : /^\/columns\/[^/]+\/$/.test(pathname) ? "/columns/detail/"
    : /^\/guides\/[^/]+\/$/.test(pathname) ? "/guides/detail/"
    : /^\/[a-z0-9-]+\/$/.test(pathname) ? pathname
    : "/";
  return safePath ? { pathname, safePath, landingQuery } : undefined;
}

const addressSwaps: number[] = [];

// wcslog.js runs in the page itself and reads the address, referrer and title at the moment of
// each call. Those can reveal a course (case type) or a payment number, so every SDK call runs
// synchronously while they show only the safe page, and the real values are restored right after.
function withSafePage<T>(page: Page, run: () => T): T | undefined {
  const realUrl = window.location.href;
  // Safari throws after 100 history calls in a short window. Stay far below it, so that putting
  // the real address back cannot be the call that fails. Skipped events stay queued.
  const now = Date.now();
  while (addressSwaps.length && now - addressSwaps[0] > 30_000) addressSwaps.shift();
  if (addressSwaps.length >= 20) return undefined;
  addressSwaps.push(now);
  // Next.js patches history.replaceState on the instance; the prototype method keeps its router out of this.
  const replace = (url: string) => History.prototype.replaceState.call(window.history, window.history.state, "", url);
  const safeUrl = page.safePath + (page.landingQuery ? `?NaPm=${page.landingQuery}` : "");
  try {
    Object.defineProperty(document, "referrer", { configurable: true, get: () => "" });
    Object.defineProperty(document, "title", { configurable: true, get: () => "리셋 교육센터" });
    replace(safeUrl);
    // Some browsers ignore throttled history calls without an error.
    if (window.location.href !== new URL(safeUrl, realUrl).href) return undefined;
    return run();
  } finally {
    try {
      if (window.location.href !== realUrl) replace(realUrl);
    } finally {
      Reflect.deleteProperty(document, "referrer");
      Reflect.deleteProperty(document, "title");
    }
  }
}

function initializeNaverTracking(target: TrackingWindow) {
  if (typeof target.wcs?.inflow !== "function" || typeof target.wcs_do !== "function") return false;
  target.wcs_add ||= {};
  target.wcs_add.wa = accountId;
  target.wcs.inflow(domain);
  return true;
}

function sendNaverPageview(target: TrackingWindow, page: Page) {
  return withSafePage(page, () => initializeNaverTracking(target)
    && hasSafeAttributionCookies(target) && target.wcs_do?.() === true) === true;
}

function flushNaverTracking() {
  const target = sdk;
  const page = currentPage;
  if (!target || !page) return;

  try {
    if (landingPage && landingPage !== page) {
      // The ad landing must reach the SDK first, with its original NaPm, or NA_SA is never created.
      if (sendNaverPageview(target, landingPage)) {
        clearLanding();
        landingPage = undefined;
      } else if (++landingAttempts >= 3) {
        landingPage = undefined;
      } else {
        return;
      }
    }
    if (!pageviewSent) {
      pageviewSent = sendNaverPageview(target, page);
      if (landingPage === page && pageviewSent) {
        landingPage = undefined;
        clearLanding();
      }
    }
    for (const type of pendingEvents) sendNaverEvent(target, page, type);
    if (completionPaths.has(page.pathname)) {
      for (const purchase of pendingPurchases.values()) {
        void sendNaverPurchase(target, page, purchase);
      }
    }
  } catch {
    // Analytics failures must never interrupt navigation or payment.
  }
}

function loadNaverSdk() {
  if (sdkScript || sdkRetryTimer !== undefined || !currentPage) return;
  const target: TrackingWindow = window;
  const script = document.createElement("script");
  script.src = "https://wcs.naver.net/wcslog.js";
  script.async = true;
  script.referrerPolicy = "no-referrer";
  sdkScript = script;
  if (target.namSynchronizer === stoppedSynchronizer) delete target.namSynchronizer;

  const onFailure = () => {
    if (sdkScript !== script) return;
    unloadNaverSdk();
    if (sdkRetryCount < 3) {
      sdkRetryCount += 1;
      sdkRetryTimer = window.setTimeout(() => {
        sdkRetryTimer = undefined;
        trackNaverPage();
      }, 1_000 * sdkRetryCount);
    }
  };
  script.onload = () => {
    // Consent may have been withdrawn while the script was loading.
    if (sdkScript !== script || !hasNaverConsent()) {
      if (!sdkScript || sdkScript === script) unloadNaverSdk();
      return;
    }
    if (typeof target.wcs?.inflow !== "function" || typeof target.wcs_do !== "function") {
      onFailure();
      return;
    }
    // The SDK's ad-ID helper loads later; its callback must not outlive a withdrawal.
    const helper = target.wcs.gvar?.nacm;
    if (helper) helper.onload = () => {
      window.setTimeout(() => {
        if (sdk === target && typeof target.namSynchronizer?.getNac === "function") target.wcs?.setNAC?.();
      }, 100);
    };
    sdk = target;
    sdkRetryCount = 0;
    flushNaverTracking();
  };
  script.onerror = onFailure;
  document.head.appendChild(script);
}

const stoppedSynchronizer = {};

function unloadNaverSdk() {
  const target: TrackingWindow = window;
  // The ad-ID helper does nothing when this global exists, so one still downloading stays idle.
  if (sdkScript) target.namSynchronizer ??= stoppedSynchronizer;
  sdkScript?.remove();
  sdkScript = undefined;
  sdk = undefined;
  delete target.wcs;
  delete target.wcs_add;
  delete target.wcs_do;
}

export function trackNaverPage() {
  syncLegacyConsent(hasNaverConsent() ? "granted" : "denied");
  if (!hasNaverConsent()) {
    unloadNaverSdk();
    // pageviewSent is kept, so allowing again on the same page does not count a second view.
    landingPage = undefined;
    lastLanding = undefined;
    pendingPurchases.clear();
    pendingEvents.clear();
    clearLanding();
    return;
  }
  const url = new URL(window.location.href);
  const next = getPage(url);
  if (next?.landingQuery && next.landingQuery !== lastLanding) {
    lastLanding = next.landingQuery;
    landingPage = next;
    pageviewSent = false;
    try {
      sessionStorage.setItem(landingStorageKey, `${next.safePath}?NaPm=${next.landingQuery}`);
    } catch {
      // The in-memory landing remains available during client-side navigation.
    }
  } else if (next && !lastLanding) {
    try {
      const stored = sessionStorage.getItem(landingStorageKey);
      const landing = stored && getPage(new URL(stored, window.location.origin));
      if (landing && landing.landingQuery) {
        landingPage = landing;
        lastLanding = landing.landingQuery;
      }
    } catch {
      // Ignore unavailable storage or a malformed entry.
    }
  }
  if (next?.pathname !== currentPage?.pathname) pageviewSent = false;
  const activePaymentId = next && completionPaths.has(next.pathname)
    ? url.searchParams.get("paymentId")
    : null;
  for (const paymentId of pendingPurchases.keys()) {
    if (paymentId !== activePaymentId) pendingPurchases.delete(paymentId);
  }
  if (!next || next.pathname !== currentPage?.pathname || next.landingQuery !== currentPage.landingQuery) currentPage = next;
  if (landingPage && currentPage && landingPage.pathname === currentPage.pathname
    && landingPage.landingQuery === currentPage.landingQuery) landingPage = currentPage;
  loadNaverSdk();
  flushNaverTracking();
}

function clearLanding() {
  try {
    sessionStorage.removeItem(landingStorageKey);
  } catch {
    // Session storage is optional for attribution.
  }
}

// Call once, when a new member account has been completed. Sends no member details.
export function trackNaverSignup() {
  queueNaverEvent("sign_up");
}

// Call when the payment window is about to open. Sends no product, price or member details.
export function trackNaverBeginCheckout() {
  queueNaverEvent("begin_checkout");
}

function queueNaverEvent(type: NaverEvent) {
  try {
    if (!hasNaverConsent() || !getPage(new URL(window.location.href))) return;
    pendingEvents.add(type);
    trackNaverPage();
  } catch {
    // Measurement must never interrupt sign-up or payment.
  }
}

function sendNaverEvent(target: TrackingWindow, page: Page, type: NaverEvent) {
  if (!hasNaverConsent()) {
    pendingEvents.delete(type);
    return;
  }
  if (!navigator.onLine || target.wcs_add?.wa !== accountId || typeof target.wcs?.trans !== "function"
    || !hasSafeAttributionCookies(target)) return;
  if (withSafePage(page, () => target.wcs?.trans?.({ type })) === true) pendingEvents.delete(type);
}

export function queueNaverPurchase(purchase: VerifiedPurchase) {
  if (!hasNaverConsent()) return;
  const { paymentId, orderId, amount } = purchase;
  const url = new URL(window.location.href);
  const page = getPage(url);
  if (!page || !completionPaths.has(page.pathname) || url.searchParams.get("paymentId") !== paymentId
    || !/^[a-f0-9]{64}$/.test(orderId) || !Number.isSafeInteger(amount) || amount <= 0) return;
  try {
    const expiresAt = Number(localStorage.getItem(`resetedu:naver:checkout:${paymentId}`));
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return;
  } catch {
    return;
  }
  pendingPurchases.set(paymentId, purchase);
  trackNaverPage();
}

export function rememberNaverCheckout(paymentId: string) {
  if (!hasNaverConsent()) return;
  try {
    // Bound retries to a checkout observed by this browser, including delayed deposits.
    localStorage.setItem(`resetedu:naver:checkout:${paymentId}`, String(Date.now() + 20 * 86_400_000));
  } catch {
    // Without persistent storage, skip tracking to avoid duplicates on reload.
  }
}

function hasSafeAttributionCookies(target: TrackingWindow) {
  if (unsafeAttributionCookies(target).length === 0) return true;
  // Cookies written by older installations can hold a real course address or referrer. Remove them
  // instead of stopping all measurement; a fresh ad click creates a safe one through inflow().
  for (const name of unsafeAttributionCookies(target)) {
    for (const scope of [`; Domain=${domain}`, `; Domain=.${domain}`, ""]) {
      target.document.cookie = `${name}=; Max-Age=0; Path=/${scope}`;
    }
  }
  return unsafeAttributionCookies(target).length === 0;
}

function unsafeAttributionCookies(target: TrackingWindow) {
  return target.document.cookie.split(/;\s*/).filter((cookie) => !isSafeAttributionCookie(target, cookie))
    .map((cookie) => cookie.split("=")[0]);
}

function isSafeAttributionCookie(target: TrackingWindow, cookie: string) {
  const match = /^(?:NA_SA|NA_DA)=(.*)$/.exec(cookie);
  if (!match) return true;
  try {
    return target.atob(match[1]).split("|").every((field) => {
      if (field.startsWith("r=")) return field === "r=";
      if (!field.startsWith("u=")) return true;
      const url = new URL(decodeURIComponent(field.slice(2)));
      const page = getPage(url);
      return Boolean(page && url.protocol === "https:" && !url.username && !url.password
        && url.pathname === page.safePath && !url.hash
        && (!url.search || url.search === `?NaPm=${page.landingQuery}`));
    });
  } catch {
    return false;
  }
}

async function sendNaverPurchase(target: TrackingWindow, page: Page, { paymentId, orderId, amount }: VerifiedPurchase) {
  if (!navigator.onLine || sendingPurchases.has(paymentId)) return;

  const key = `resetedu:naver:purchase:${paymentId}`;
  const send = () => {
    if (!hasNaverConsent()) return;
    const url = new URL(window.location.href);
    if (currentPage !== page || target !== sdk
      || getPage(url)?.pathname !== page.pathname || url.searchParams.get("paymentId") !== paymentId
      || target.wcs_add?.wa !== accountId
      || typeof target.wcs?.trans !== "function") return;

    const sent = sentPurchases.has(key) || localStorage.getItem(key) === "1"
      || localStorage.getItem(`resetedu:ga:naver_purchase_conversion:${paymentId}`) === "1";
    // The SDK returns whether transport accepted the request for dispatch.
    // This is not a receipt or a reporting/attribution acknowledgment.
    if (!sent) {
      if (!hasSafeAttributionCookies(target)) return;
      if (withSafePage(page, () => target.wcs?.trans?.({ type: "purchase", value: String(amount), id: orderId })) !== true) {
        // The SDK writes its duplicate marker before attempting transport.
        const marker = target.btoa(`purchase|${orderId}`);
        if (target.document.cookie.split(/;\s*/).includes(`NA_TRIDTP=${marker}`)) {
          target.document.cookie = `NA_TRIDTP=; Max-Age=0; Path=/payment; Domain=${domain}`;
        }
        return;
      }
    }
    pendingPurchases.delete(paymentId);
    sentPurchases.add(key);
    if (!sent) localStorage.setItem(key, "1");
    localStorage.removeItem(`resetedu:naver:checkout:${paymentId}`);
  };

  sendingPurchases.add(paymentId);
  try {
    if (navigator.locks) await navigator.locks.request(key, send);
    else send();
  } catch {
    // Leave unsent events eligible for the next attempt.
  } finally {
    sendingPurchases.delete(paymentId);
  }
}

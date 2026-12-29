// Loads the PortOne V2 browser SDK before the pay button is pressed, and tells whether the payment window opened.
// The npm package remembers a failed download until the page is reloaded, so the script is loaded here first;
// once window.PortOne exists the package uses it as it is.
const SDK_URL = "https://cdn.portone.io/v2/browser-sdk.js";
const LOAD_TIMEOUT = 10_000;

const loaded = () => Boolean((window as Window & { PortOne?: unknown }).PortOne);
let loading: Promise<void> | null = null;

function loadOnce() {
  return new Promise<void>((resolve, reject) => {
    document.querySelectorAll(`script[src="${SDK_URL}"]`).forEach((script) => script.remove());
    const script = document.createElement("script");
    const timer = window.setTimeout(() => fail(), LOAD_TIMEOUT);
    const fail = () => { window.clearTimeout(timer); script.remove(); reject(new Error("PORTONE_SDK_LOAD_FAILED")); };
    script.src = SDK_URL;
    script.onerror = fail;
    script.onload = () => { if (!loaded()) return fail(); window.clearTimeout(timer); resolve(); };
    document.head.appendChild(script);
  });
}

/** Tries twice. After a failure the next call starts again. */
export function loadPortOne(): Promise<void> {
  if (loaded()) return Promise.resolve();
  loading ??= loadOnce().catch(loadOnce).finally(() => { loading = null; });
  return loading;
}

/** Calls `onOpen` once when the payment window shows: a layer on this page, a pop-up, or leaving for the payment page. */
export function watchPaymentWindow(onOpen: () => void) {
  const before = new Set(document.querySelectorAll("iframe"));
  const layerShown = () => [...document.querySelectorAll("iframe")].some((frame) => {
    if (before.has(frame)) return false;
    const { width, height } = frame.getBoundingClientRect();
    return frame.id === "imp-iframe" || (width > 200 && height > 200);
  });
  const stop = () => {
    window.clearInterval(timer);
    window.removeEventListener("pagehide", open);
    window.removeEventListener("blur", onBlur);
  };
  const open = () => { stop(); onOpen(); };
  // A pop-up takes the focus while this page stays visible; changing tabs hides the page.
  const onBlur = () => window.setTimeout(() => { if (!document.hidden && !document.hasFocus()) open(); }, 200);
  const timer = window.setInterval(() => { if (layerShown()) open(); }, 150);
  window.addEventListener("pagehide", open);
  window.addEventListener("blur", onBlur);
  return stop;
}

/** Browsers inside other apps, where a payment sometimes cannot open. */
export function inAppBrowserName(userAgent: string) {
  if (/KAKAOTALK/i.test(userAgent)) return "카카오톡";
  if (/NAVER\(inapp/i.test(userAgent)) return "네이버 앱";
  if (/Instagram/i.test(userAgent)) return "인스타그램";
  if (/FBAN|FBAV/.test(userAgent)) return "페이스북";
  return "";
}

/** A link that reopens the address in the phone's own browser, or "" where no app offers one (iPhone Naver and Instagram). */
export function externalBrowserHref(userAgent: string, href: string) {
  if (/KAKAOTALK/i.test(userAgent)) return `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`;
  if (/Android/.test(userAgent)) return `intent://${href.replace(/^https?:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;end`;
  return "";
}

/** KCP takes digits; a number in another form is left out instead of failing the payment. */
export function paymentPhone(value: string) {
  const digits = value.replace(/^\+82\s*/, "0").replace(/\D/g, "");
  return /^0\d{8,10}$/.test(digits) ? digits : undefined;
}

export function isPaymentCancel(code?: string, message?: string) {
  return /cancel/i.test(code || "") || /취소/.test(message || "");
}

/** Plain words for the member. The reason from the card company is kept when it is a readable sentence. */
export function paymentFailureText(code?: string, message?: string) {
  if (isPaymentCancel(code, message)) return "결제를 취소했어요. 고른 교육은 그대로 있어요.";
  const reason = (message || "").replace(/^\[[^\]]*\]\s*/, "").trim();
  return `결제가 되지 않았어요. 다시 시도하거나 다른 결제수단을 골라 주세요.${/^[가-힣]/.test(reason) && reason.length <= 80 ? `\n이유: ${reason}` : ""}`;
}

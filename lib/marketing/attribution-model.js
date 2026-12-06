// Shared visit-source model used by the browser capture, the API Worker and the admin ledger.
// Channels are always derived from stored evidence (click IDs, ad parameters, UTM values,
// referrer host, in-app browser) so that historical rows can be re-read without rewriting them.

export const ATTRIBUTION_MODEL_VERSION = 2;

export const ATTRIBUTION_CHANNELS = Object.freeze({
  naver_ad: "네이버 파워링크",
  google_ad: "구글 검색광고",
  naver_organic: "네이버 자연검색",
  google_organic: "구글 자연검색",
  naver_blog: "네이버 블로그",
  naver_cafe: "네이버 카페",
  kakaotalk: "카카오톡",
  other_referral: "기타 외부 사이트",
  direct: "직접유입",
  unknown: "출처 확인 불가",
});

export const ATTRIBUTION_CHANNEL_ORDER = Object.freeze(Object.keys(ATTRIBUTION_CHANNELS));

export const ATTRIBUTION_CHANNEL_GROUPS = Object.freeze({
  naver_ad: "ad",
  google_ad: "ad",
  naver_organic: "organic",
  google_organic: "organic",
  naver_blog: "referral",
  naver_cafe: "referral",
  kakaotalk: "referral",
  other_referral: "referral",
  direct: "direct",
  unknown: "unknown",
});

export const ATTRIBUTION_GROUP_LABELS = Object.freeze({
  ad: "광고",
  organic: "자연검색",
  referral: "외부유입",
  direct: "직접유입",
  unknown: "출처 확인 불가",
});

export const ATTRIBUTION_BASES = Object.freeze({
  lastAd: "마지막 광고 유입 기준",
  first: "최초 유입 기준",
  recent: "최근 유입 기준",
});

export const GOOGLE_CLICK_ID_KEYS = Object.freeze(["gclid", "gbraid", "wbraid"]);
export const NAVER_PARAM_KEYS = Object.freeze(["n_keyword", "n_query", "n_rank", "n_ad_group", "n_ad", "n_campaign", "n_campaign_type", "n_media", "n_keyword_id"]);
export const UTM_KEYS = Object.freeze(["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]);
export const TOUCH_PARAM_KEYS = Object.freeze([...GOOGLE_CLICK_ID_KEYS, ...UTM_KEYS, ...NAVER_PARAM_KEYS, "NaPm"]);

export const SESSION_IDLE_MS = 30 * 60 * 1000;
const MAX_TOUCHES_JSON = 1800;

const SITE_DOMAINS = ["resetedu.kr", "zzang1.pages.dev", "resetedu-payment-success.pages.dev", "cfv47.workers.dev", "localhost", "127.0.0.1"];
// Payment gateways and sign-in providers send visitors back to the site mid-visit. They are not visit sources.
const PASS_THROUGH_DOMAINS = [
  "portone.io", "iamport.kr", "kcp.co.kr", "inicis.com", "tosspayments.com", "toss.im", "nicepay.co.kr",
  "kakaopay.com", "pay.kakao.com", "payco.com", "danal.co.kr", "kicc.co.kr", "ksnet.co.kr", "settlebank.co.kr",
  "accounts.kakao.com", "kauth.kakao.com", "logins.daum.net", "nid.naver.com", "accounts.google.com",
  "firebaseapp.com", "appleid.apple.com",
];
const NAVER_SEARCH_HOSTS = ["search.naver.com", "m.search.naver.com", "ac.search.naver.com", "com.nhn.android.search"];
const NAVER_AD_REDIRECT_HOSTS = ["adcr.naver.com", "ad.search.naver.com", "searchad.naver.com"];
const NAVER_BLOG_HOSTS = ["blog.naver.com", "m.blog.naver.com"];
const NAVER_CAFE_HOSTS = ["cafe.naver.com", "m.cafe.naver.com"];
const GOOGLE_AD_REDIRECT_DOMAINS = ["googleadservices.com", "doubleclick.net", "syndicatedsearch.goog"];
const KAKAOTALK_HOSTS = ["talk.kakao.com", "talk-apps.kakao.com", "open.kakao.com", "pf.kakao.com", "link.kakao.com", "kakaotalk.link", "com.kakao.talk"];
const NAVER_SOURCES = ["naver", "naver.com", "naversa", "naver_sa", "naver-sa", "naver_powerlink", "naver-powerlink", "powerlink", "naver_search", "naversearch"];
const GOOGLE_SOURCES = ["google", "google.com", "google_ads", "googleads", "google-ads", "adwords"];
const KAKAO_SOURCES = ["kakao", "kakaotalk", "kakao_talk", "kakao-talk", "kakaochannel", "kakao_channel", "kakao-channel", "plusfriend", "talk"];
const PAID_MEDIUM_PATTERN = /(^|[_\-\s])(cpc|ppc|paid|paidsearch|paid_search|sem|sa|searchad|search_ad|powerlink|ad|ads|cpm|cpa|display)([_\-\s]|$)|cpc|paid/;

function text(value, maxLength = 180) {
  const cleaned = String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function lower(value) {
  return String(value ?? "").trim().toLowerCase();
}

function hostMatches(host, domain) {
  return host === domain || host.endsWith("." + domain);
}

function anyHost(host, domains) {
  return domains.some((domain) => hostMatches(host, domain));
}

export function parseHost(value) {
  const raw = text(value, 500);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.hostname ? url.hostname.toLowerCase() : null;
  } catch {
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(raw) ? raw.toLowerCase() : null;
  }
}

export function isSiteHost(host) {
  return Boolean(host) && anyHost(host, SITE_DOMAINS);
}

export function isPassThroughHost(host) {
  return Boolean(host) && anyHost(host, PASS_THROUGH_DOMAINS);
}

function isGoogleSearchHost(host) {
  return /^(www\.|m\.)?google\.[a-z.]{2,7}$/.test(host) || host.startsWith("com.google.android");
}

function parseNaPmType(napm) {
  const match = /(?:^|\|)tr=([a-z0-9_]+)/i.exec(String(napm || ""));
  return match ? match[1].toLowerCase().slice(0, 12) : null;
}

export function readInApp(userAgent) {
  const ua = String(userAgent || "");
  if (/KAKAOTALK/i.test(ua)) return "kakaotalk";
  if (/NAVER\(inapp/i.test(ua)) return "naver";
  return null;
}

/** Collect the evidence the classifier needs from raw URL parameters. */
export function evidenceFromParams(params, referrer, userAgent) {
  const get = (key) => text(params?.[key]);
  const utm = {};
  for (const key of UTM_KEYS) {
    const value = get(key);
    if (value) utm[key.slice(4)] = value.slice(0, 100);
  }
  const clickIds = [];
  for (const key of GOOGLE_CLICK_ID_KEYS) if (get(key)) clickIds.push(key);
  if (get("NaPm")) clickIds.push("NaPm");
  const naverParams = NAVER_PARAM_KEYS.filter((key) => get(key));
  const naver = {};
  const naverFields = { keyword: "n_keyword", query: "n_query", campaign: "n_campaign", adGroup: "n_ad_group", ad: "n_ad", media: "n_media" };
  for (const [field, key] of Object.entries(naverFields)) {
    const value = get(key);
    if (value) naver[field] = value.slice(0, 100);
  }
  const tr = parseNaPmType(get("NaPm"));
  if (tr) naver.tr = tr;
  const referrerText = text(referrer, 200);
  return {
    utm,
    clickIds,
    naverParams,
    naver,
    referrer: referrerText,
    referrerHost: parseHost(referrerText),
    inApp: readInApp(userAgent),
  };
}

function result(channel, reason) {
  return { channel, reason };
}

/** Classify a single visit from its evidence. Domain alone never implies an ad click. */
export function classifyEvidence(evidence) {
  const e = evidence || {};
  const clickIds = Array.isArray(e.clickIds) ? e.clickIds : [];
  const naverParams = Array.isArray(e.naverParams) ? e.naverParams : [];
  const utm = e.utm || {};
  const naver = e.naver || {};
  const source = lower(utm.source);
  const medium = lower(utm.medium);
  const host = lower(e.referrerHost) || null;
  const external = host && !isSiteHost(host) && !isPassThroughHost(host) ? host : null;

  const googleIds = clickIds.filter((key) => GOOGLE_CLICK_ID_KEYS.includes(key));
  if (googleIds.length) return result("google_ad", `구글 광고 클릭 ID(${googleIds.join(", ")}) 확인`);
  if (clickIds.includes("NaPm")) return result("naver_ad", `네이버 광고 파라미터 NaPm${naver.tr ? `(tr=${naver.tr})` : ""} 확인`);
  if (naverParams.length) return result("naver_ad", `네이버 광고 파라미터(${naverParams.slice(0, 3).join(", ")}) 확인`);

  if (source) {
    const paid = PAID_MEDIUM_PATTERN.test(medium);
    const organic = medium.includes("organic");
    const naverSource = NAVER_SOURCES.includes(source) || source.startsWith("naver");
    if (naverSource) {
      if (source.includes("blog") || medium.includes("blog")) return result("naver_blog", `utm_source=${utm.source}, 블로그 표시`);
      if (source.includes("cafe") || medium.includes("cafe")) return result("naver_cafe", `utm_source=${utm.source}, 카페 표시`);
      if (paid || source.includes("powerlink") || source === "naversa" || source === "naver_sa" || source === "naver-sa") return result("naver_ad", `utm_source=${utm.source}, utm_medium=${utm.medium || "-"} (광고 매체 표시)`);
      if (organic) return result("naver_organic", `utm_source=${utm.source}, utm_medium=${utm.medium}`);
      if (external && anyHost(external, NAVER_SEARCH_HOSTS)) return result("naver_organic", `utm_source=${utm.source}, 리퍼러 ${external}, 광고 파라미터 없음`);
      if (external && anyHost(external, NAVER_BLOG_HOSTS)) return result("naver_blog", `utm_source=${utm.source}, 리퍼러 ${external}`);
      if (external && anyHost(external, NAVER_CAFE_HOSTS)) return result("naver_cafe", `utm_source=${utm.source}, 리퍼러 ${external}`);
      return result("unknown", `utm_source=${utm.source}이지만 광고·자연검색을 구분할 근거 없음`);
    }
    if (GOOGLE_SOURCES.includes(source) || source.startsWith("google")) {
      if (paid) return result("google_ad", `utm_source=${utm.source}, utm_medium=${utm.medium} (광고 매체 표시)`);
      if (organic) return result("google_organic", `utm_source=${utm.source}, utm_medium=${utm.medium}`);
      return result("unknown", `utm_source=${utm.source}이지만 광고 클릭 ID·매체 표시 없음`);
    }
    if (KAKAO_SOURCES.includes(source) || source.startsWith("kakao")) return result("kakaotalk", `utm_source=${utm.source}`);
    return result("other_referral", `utm_source=${utm.source}${external ? `, 리퍼러 ${external}` : ""}`);
  }

  if (external) {
    if (anyHost(external, NAVER_AD_REDIRECT_HOSTS)) return result("naver_ad", `네이버 광고 클릭 중계 도메인 ${external}`);
    if (anyHost(external, GOOGLE_AD_REDIRECT_DOMAINS)) return result("google_ad", `구글 광고 클릭 중계 도메인 ${external}`);
    if (anyHost(external, NAVER_SEARCH_HOSTS)) return result("naver_organic", `리퍼러 ${external}, 광고 파라미터(NaPm·n_*) 없음`);
    if (anyHost(external, NAVER_BLOG_HOSTS)) return result("naver_blog", `리퍼러 ${external}`);
    if (anyHost(external, NAVER_CAFE_HOSTS)) return result("naver_cafe", `리퍼러 ${external}`);
    if (isGoogleSearchHost(external)) return result("google_organic", `리퍼러 ${external}, 광고 클릭 ID 없음`);
    if (anyHost(external, KAKAOTALK_HOSTS)) return result("kakaotalk", `리퍼러 ${external}`);
    return result("other_referral", `리퍼러 ${external}, UTM 없음`);
  }
  if (host) return result("unknown", `리퍼러가 사이트 내부 또는 결제·로그인 중계 도메인(${host})`);
  if (e.inApp === "kakaotalk") return result("kakaotalk", "카카오톡 인앱 브라우저, 리퍼러 없음");
  return result("direct", "리퍼러·광고 파라미터·UTM 없음");
}

function stripClickIds(href, origin) {
  const raw = text(href, 1000);
  if (!raw) return null;
  try {
    const url = new URL(raw, origin || "https://resetedu.kr");
    for (const key of [...GOOGLE_CLICK_ID_KEYS, "NaPm", "fbclid", "msclkid", "_gl"]) {
      if (url.searchParams.has(key)) url.searchParams.set(key, "1");
    }
    const search = url.searchParams.toString();
    return (url.pathname + (search ? "?" + search : "")).slice(0, 300);
  } catch {
    return raw.slice(0, 300);
  }
}

function paramsFromUrl(href, origin) {
  const params = {};
  try {
    const url = new URL(String(href || ""), origin || "https://resetedu.kr");
    for (const key of TOUCH_PARAM_KEYS) {
      const value = text(url.searchParams.get(key));
      if (value) params[key] = value;
    }
  } catch {
    // Landing URLs from older records may be partial paths.
  }
  return params;
}

function attachClickValues(touch, params) {
  for (const key of GOOGLE_CLICK_ID_KEYS) {
    const value = text(params?.[key], 150);
    if (value) touch[key] = value;
  }
  return touch;
}

/** Build a stored visit record from the current page. */
export function buildTouch({ href, origin, referrer, userAgent, now, params }) {
  const urlParams = params || paramsFromUrl(href, origin);
  const evidence = evidenceFromParams(urlParams, referrer, userAgent);
  const { channel, reason } = classifyEvidence(evidence);
  const touch = { channel, reason, at: now || new Date().toISOString(), landingPage: stripClickIds(href, origin) };
  if (evidence.referrer) touch.referrer = evidence.referrer;
  if (evidence.referrerHost) touch.referrerHost = evidence.referrerHost;
  if (Object.keys(evidence.utm).length) touch.utm = evidence.utm;
  if (evidence.clickIds.length) touch.clickIds = evidence.clickIds;
  if (evidence.naverParams.length) touch.naverParams = evidence.naverParams;
  if (Object.keys(evidence.naver).length) touch.naver = evidence.naver;
  if (evidence.inApp) touch.inApp = evidence.inApp;
  return attachClickValues(touch, urlParams);
}

function hasCampaignEvidence(touch) {
  return Boolean(touch && ((touch.clickIds && touch.clickIds.length) || (touch.naverParams && touch.naverParams.length) || (touch.utm && touch.utm.source)));
}

function touchKey(touch) {
  if (!touch) return "";
  const utm = touch.utm || {};
  return [touch.referrerHost || "", (touch.clickIds || []).join(","), (touch.naverParams || []).join(","), utm.source || "", utm.medium || "", utm.campaign || "", touch.gclid || "", touch.naver?.keyword || ""].join("|");
}

export function isSessionActive(session, now) {
  if (!session || !session.lastSeenAt) return false;
  const last = Date.parse(session.lastSeenAt);
  const current = Date.parse(now || new Date().toISOString());
  return Number.isFinite(last) && Number.isFinite(current) && current - last >= 0 && current - last < SESSION_IDLE_MS;
}

/**
 * Decide whether the current page load starts a new visit source.
 * Same-site and payment/sign-in referrers are page moves inside one visit, never new sources.
 */
export function decideTouch({ href, origin, referrer, userAgent, now, session }) {
  const params = paramsFromUrl(href, origin);
  const refHost = parseHost(referrer);
  const active = isSessionActive(session, now);
  if (refHost && (isSiteHost(refHost) || isPassThroughHost(refHost))) {
    return { touch: null, skip: "internal" };
  }
  const touch = buildTouch({ href, origin, referrer, userAgent, now, params });
  if (active) {
    if (!refHost && !hasCampaignEvidence(touch)) return { touch: null, skip: "same-visit" };
    if (session.touchKey && session.touchKey === touchKey(touch)) return { touch: null, skip: "same-visit-reload" };
  }
  return { touch, key: touchKey(touch) };
}

export function emptyState() {
  return { v: ATTRIBUTION_MODEL_VERSION, first: null, last: null, lastAd: null, lastNonDirect: null, updatedAt: null };
}

/** Record a new visit: the first visit is kept, the latest visit and the latest ad visit are tracked separately. */
export function applyTouch(state, touch) {
  const next = { ...emptyState(), ...(state || {}) };
  if (!touch) return next;
  if (!next.first) next.first = touch;
  next.last = touch;
  if (ATTRIBUTION_CHANNEL_GROUPS[touch.channel] === "ad") next.lastAd = touch;
  if (touch.channel !== "direct" && touch.channel !== "unknown") next.lastNonDirect = touch;
  next.updatedAt = touch.at;
  return next;
}

/** Convert a pre-v2 record (browser snapshot or ledger row) into a visit record using only what was stored. */
export function touchFromLegacyRecord(record) {
  if (!record || typeof record !== "object") return null;
  const pick = (...keys) => {
    for (const key of keys) {
      const value = text(record[key] ?? record.params?.[key], 500);
      if (value) return value;
    }
    return null;
  };
  const landing = pick("landingPage", "landing_page");
  const referrer = pick("referrer");
  const params = { ...paramsFromUrl(landing || "", "https://resetedu.kr") };
  const explicit = {
    gclid: pick("googleGclid", "google_gclid", "gclid"),
    gbraid: pick("googleGbraid", "google_gbraid", "gbraid"),
    wbraid: pick("googleWbraid", "google_wbraid", "wbraid"),
    utm_source: pick("utm_source"),
    utm_medium: pick("utm_medium", "trafficMedium", "traffic_medium"),
    utm_content: pick("utm_content", "trafficContent", "traffic_content"),
    utm_campaign: pick("utm_campaign"),
    utm_term: pick("utm_term"),
    n_keyword: pick("naverKeyword", "naver_keyword", "n_keyword"),
    n_query: pick("naverQuery", "naver_query", "n_query"),
    n_campaign: pick("n_campaign"),
    n_ad_group: pick("naverAdGroup", "naver_ad_group", "n_ad_group"),
    n_ad: pick("naverAd", "naver_ad", "n_ad"),
    n_media: pick("naverMedia", "naver_media", "n_media"),
  };
  for (const [key, value] of Object.entries(explicit)) if (value && !params[key]) params[key] = value;
  const legacySource = lower(record.trafficSource ?? record.traffic_source);
  if (legacySource === "naver" && !params.utm_source && !Object.keys(params).some((key) => NAVER_PARAM_KEYS.includes(key) || key === "NaPm")) {
    // The old capture only labelled Naver from n_* or utm_source=naver; the parameter itself was not always kept.
    params.utm_source = "naver";
  }
  if (legacySource === "google" && !params.utm_source && !GOOGLE_CLICK_ID_KEYS.some((key) => params[key])) params.utm_source = "google";
  const atRaw = pick("capturedAt", "captured_at");
  const touch = buildTouch({ href: landing || "", origin: "https://resetedu.kr", referrer, now: atRaw || null, params });
  if (!landing) delete touch.landingPage;
  if (!atRaw) delete touch.at;
  const hasEvidence = Boolean(landing || referrer || hasCampaignEvidence(touch));
  if (!hasEvidence) {
    if (legacySource === "direct") {
      touch.channel = "direct";
      touch.reason = "기존 기록: 직접유입(진입 페이지 미보관)";
    } else {
      touch.channel = "unknown";
      touch.reason = legacySource ? `기존 기록 분류값(${record.trafficSource ?? record.traffic_source})만 있고 근거 정보 없음` : "저장된 유입 정보 없음";
    }
  }
  // Older rows merged utm_campaign/n_campaign and utm_term/n_keyword into single columns; show them only when unambiguous.
  const legacyCampaign = pick("trafficCampaign", "traffic_campaign");
  const legacyTerm = pick("trafficKeyword", "traffic_keyword");
  if (touch.utm?.source && !touch.naverParams?.length) {
    if (legacyCampaign && !touch.utm.campaign) touch.utm.campaign = legacyCampaign.slice(0, 100);
    if (legacyTerm && !touch.utm.term) touch.utm.term = legacyTerm.slice(0, 100);
  }
  touch.legacy = true;
  return touch;
}

function sanitizeTouch(input) {
  if (!input || typeof input !== "object") return null;
  const touch = {};
  const at = text(input.at, 40);
  if (at && Number.isFinite(Date.parse(at))) touch.at = new Date(Date.parse(at)).toISOString();
  const landing = text(input.landingPage, 300);
  if (landing) touch.landingPage = landing;
  const referrer = text(input.referrer, 200);
  if (referrer) touch.referrer = referrer;
  const referrerHost = parseHost(input.referrerHost) || parseHost(referrer);
  if (referrerHost) touch.referrerHost = referrerHost;
  const utm = {};
  for (const key of ["source", "medium", "campaign", "term", "content"]) {
    const value = text(input.utm?.[key], 100);
    if (value) utm[key] = value;
  }
  if (Object.keys(utm).length) touch.utm = utm;
  const clickIds = (Array.isArray(input.clickIds) ? input.clickIds : []).filter((key) => [...GOOGLE_CLICK_ID_KEYS, "NaPm"].includes(key));
  if (clickIds.length) touch.clickIds = [...new Set(clickIds)];
  const naverParams = (Array.isArray(input.naverParams) ? input.naverParams : []).filter((key) => NAVER_PARAM_KEYS.includes(key));
  if (naverParams.length) touch.naverParams = [...new Set(naverParams)];
  const naver = {};
  for (const key of ["keyword", "query", "campaign", "adGroup", "ad", "media"]) {
    const value = text(input.naver?.[key], 100);
    if (value) naver[key] = value;
  }
  const tr = text(input.naver?.tr, 12);
  if (tr && /^[a-z0-9_]+$/i.test(tr)) naver.tr = tr.toLowerCase();
  if (Object.keys(naver).length) touch.naver = naver;
  if (input.inApp === "kakaotalk" || input.inApp === "naver") touch.inApp = input.inApp;
  for (const key of GOOGLE_CLICK_ID_KEYS) {
    const value = text(input[key], 150);
    if (value && touch.clickIds?.includes(key)) touch[key] = value;
  }
  if (input.legacy === true) touch.legacy = true;
  // Never trust a client label: derive the channel again from the evidence.
  const { channel, reason } = classifyEvidence(touch);
  touch.channel = channel;
  touch.reason = reason;
  if (touch.legacy && input.channel === "unknown" && !touch.landingPage && !touch.referrerHost && !hasCampaignEvidence(touch)) {
    touch.channel = "unknown";
    touch.reason = "저장된 유입 정보 없음";
  }
  return touch;
}

/** Pack the visit state into a compact, size-limited object for checkout and payment requests. */
export function packState(state, maxLength = MAX_TOUCHES_JSON) {
  if (!state) return null;
  const slots = ["first", "last", "lastAd", "lastNonDirect"];
  const touches = [];
  const packed = { v: ATTRIBUTION_MODEL_VERSION, updatedAt: state.updatedAt || null, touches };
  for (const slot of slots) {
    const touch = state[slot];
    if (!touch) continue;
    let index = touches.indexOf(touch);
    if (index < 0) index = touches.findIndex((item) => item.at === touch.at && touchKey(item) === touchKey(touch) && item.landingPage === touch.landingPage);
    if (index < 0) {
      touches.push(touch);
      index = touches.length - 1;
    }
    packed[slot] = index;
  }
  const reducers = [
    (touch) => { if (touch.referrer && touch.referrerHost) delete touch.referrer; },
    (touch) => { if (touch.landingPage) touch.landingPage = touch.landingPage.split("?")[0].slice(0, 120); },
    (touch) => { delete touch.reason; },
    (touch) => { if (touch.naver) { delete touch.naver.ad; delete touch.naver.adGroup; delete touch.naver.media; } if (touch.utm) delete touch.utm.content; },
    (touch) => { for (const key of GOOGLE_CLICK_ID_KEYS) if (touch[key]) touch[key] = touch[key].slice(0, 60); },
  ];
  const output = JSON.parse(JSON.stringify(packed));
  const fits = () => JSON.stringify(output).length <= maxLength;
  for (const reduce of reducers) {
    if (fits()) break;
    output.touches.forEach(reduce);
  }
  // Drop optional slots (lastNonDirect, then first) before the latest or ad visit.
  for (const slot of ["lastNonDirect", "first"]) {
    if (fits()) break;
    if (output[slot] === undefined) continue;
    const index = output[slot];
    delete output[slot];
    output.truncated = true;
    if (!slots.some((name) => output[name] === index)) {
      output.touches.splice(index, 1);
      for (const name of slots) if (output[name] !== undefined && output[name] > index) output[name] -= 1;
    }
  }
  if (!fits()) {
    output.touches.forEach((touch) => { delete touch.landingPage; delete touch.referrer; delete touch.naver; if (touch.utm) { delete touch.utm.term; delete touch.utm.campaign; } });
    output.truncated = true;
  }
  return output;
}

/** Validate a packed state received from a browser. Returns null when nothing usable remains. */
export function sanitizePackedState(input) {
  if (!input || typeof input !== "object" || Number(input.v) !== ATTRIBUTION_MODEL_VERSION || !Array.isArray(input.touches)) return null;
  const touches = input.touches.slice(0, 4).map(sanitizeTouch);
  const output = { v: ATTRIBUTION_MODEL_VERSION, touches: [] };
  const map = new Map();
  for (const slot of ["first", "last", "lastAd", "lastNonDirect"]) {
    const index = Number(input[slot]);
    if (!Number.isInteger(index) || !touches[index]) continue;
    if (slot === "lastAd" && ATTRIBUTION_CHANNEL_GROUPS[touches[index].channel] !== "ad") continue;
    if (!map.has(index)) {
      output.touches.push(touches[index]);
      map.set(index, output.touches.length - 1);
    }
    output[slot] = map.get(index);
  }
  if (!output.touches.length) return null;
  const updatedAt = text(input.updatedAt, 40);
  if (updatedAt && Number.isFinite(Date.parse(updatedAt))) output.updatedAt = new Date(Date.parse(updatedAt)).toISOString();
  if (input.truncated) output.truncated = true;
  return output;
}

export function unpackState(packed) {
  const clean = sanitizePackedState(packed);
  if (!clean) return null;
  const pick = (slot) => (clean[slot] === undefined ? null : clean.touches[clean[slot]] || null);
  return { first: pick("first"), last: pick("last"), lastAd: pick("lastAd"), lastNonDirect: pick("lastNonDirect"), updatedAt: clean.updatedAt || null, truncated: Boolean(clean.truncated) };
}

export function sanitizeConsent(input) {
  const value = String(input?.naverMeasurement || "").trim();
  return { naverMeasurement: value === "granted" || value === "denied" ? value : "unset" };
}

const NONE = Object.freeze({ channel: null });

/**
 * Build the admin view of one payment.
 * - v2 records carry first, latest and latest-ad visits.
 * - Older rows kept one visit: the first visit, replaced only by later visits with ad/UTM parameters.
 *   That single visit is shown as-is; values it cannot prove are reported as unknown.
 */
export function buildPaymentAttributionView(row, meta) {
  const state = meta && meta.touches ? unpackState(meta.touches) : null;
  const consent = meta && meta.consent ? sanitizeConsent(meta.consent) : null;
  if (state && (state.first || state.last || state.lastAd)) {
    const lastAdOrNonDirect = state.lastAd || state.lastNonDirect || state.last;
    // A v2 record without an ad visit proves there was none in this browser; a truncated one cannot.
    const lastAd = state.lastAd || (state.truncated ? null : NONE);
    return { model: "v2", first: state.first, recent: state.last, lastAd, lastAdOrNonDirect, consent, truncated: state.truncated };
  }
  const single = touchFromLegacyRecord(row || {});
  if (!single || (single.channel === "unknown" && !single.landingPage && !single.referrerHost && !hasCampaignEvidence(single))) {
    return { model: "none", first: null, recent: null, lastAd: null, lastAdOrNonDirect: null, consent, single: single || null };
  }
  const paramBearing = hasCampaignEvidence(single);
  const isAd = ATTRIBUTION_CHANNEL_GROUPS[single.channel] === "ad";
  return {
    model: "legacy",
    single,
    first: paramBearing ? null : single,
    recent: null,
    lastAd: isAd ? single : paramBearing ? null : NONE,
    lastAdOrNonDirect: single,
    consent,
  };
}

export function basisChannel(view, basis) {
  if (!view) return "unknown";
  const touch = basis === "first" ? view.first : basis === "recent" ? view.recent : view.lastAdOrNonDirect;
  return touch && touch.channel ? touch.channel : "unknown";
}

/** Count each payment exactly once per basis. */
export function summarizeAttributionViews(items) {
  const blank = () => Object.fromEntries(ATTRIBUTION_CHANNEL_ORDER.map((channel) => [channel, { count: 0, revenue: 0 }]));
  const groupsBlank = () => Object.fromEntries(Object.keys(ATTRIBUTION_GROUP_LABELS).map((group) => [group, { count: 0, revenue: 0 }]));
  const summary = { total: { count: 0, revenue: 0 }, models: { v2: 0, legacy: 0, none: 0 }, bases: {} };
  for (const basis of Object.keys(ATTRIBUTION_BASES)) summary.bases[basis] = { channels: blank(), groups: groupsBlank() };
  for (const { view, amount } of items || []) {
    const value = Number(amount || 0);
    summary.total.count += 1;
    summary.total.revenue += value;
    summary.models[view?.model || "none"] = (summary.models[view?.model || "none"] || 0) + 1;
    for (const basis of Object.keys(ATTRIBUTION_BASES)) {
      const channel = basisChannel(view, basis);
      const bucket = summary.bases[basis];
      bucket.channels[channel].count += 1;
      bucket.channels[channel].revenue += value;
      const group = ATTRIBUTION_CHANNEL_GROUPS[channel];
      bucket.groups[group].count += 1;
      bucket.groups[group].revenue += value;
    }
  }
  return summary;
}

/** Map a v2 channel onto the legacy traffic_source column values kept for compatibility. */
export function legacyTrafficSource(touch) {
  if (!touch) return "Other";
  if (touch.channel === "google_ad") return "Google";
  if (touch.channel === "naver_ad") return "Naver";
  if (touch.channel === "direct") return "Direct";
  if (touch.referrerHost) return "Referral";
  return "Other";
}

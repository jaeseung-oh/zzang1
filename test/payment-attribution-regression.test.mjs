import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as model from "../lib/marketing/attribution-model.js";
import { generalReleaseRoute } from "../releases/home-cards/general-release.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const worker = read("../worker.js");
const ledgerUi = read("../app/admin/_components/payment-attribution-ledger.tsx");
const memberLedgerUi = read("../app/admin/_components/supabase-ledger-admin-view.tsx");
const applicationPage = read("../app/course-application/CourseApplicationPage.tsx");
const checkout = read("../app/checkout/checkout-content.tsx");
const routerConfig = read("../releases/home-cards/wrangler.toml");

const SITE = "https://resetedu.kr";
const classify = (query, referrer, userAgent) => model.buildTouch({ href: SITE + "/" + query, origin: SITE, referrer, userAgent, now: "2026-12-06T00:00:00.000Z" });

// ---------------------------------------------------------------------------------------------
// Browser capture harness: runs lib/marketing/attribution.ts against fake storage, like a real tab.
function compile(source) {
  return ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
}
const modelCjs = compile(read("../lib/marketing/attribution-model.js"));
const captureCjs = compile(read("../lib/marketing/attribution.ts"));

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) { this.map.set(key, String(value)); }
  removeItem(key) { this.map.delete(key); }
}

function createBrowser({ userAgent = "Mozilla/5.0 Chrome", storageBlocked = false } = {}) {
  const localStorage = new MemoryStorage();
  let sessionStorage = new MemoryStorage();
  let clock = Date.parse("2026-12-01T00:00:00.000Z");
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  const window = {
    location: { href: SITE + "/", origin: SITE, search: "" },
    navigator: { userAgent },
    get localStorage() { return storageBlocked ? blocked : localStorage; },
    get sessionStorage() { return storageBlocked ? blocked : sessionStorage; },
  };
  const document = { referrer: "" };
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock])); }
    static now() { return clock; }
  }
  const context = { window, document, Date: FakeDate, URL, URLSearchParams, JSON, Number, String, Object, Array, Set, Map, Math, console };
  const modelModule = { exports: {} };
  vm.runInNewContext(modelCjs, { ...context, module: modelModule, exports: modelModule.exports });
  const captureModule = { exports: {} };
  vm.runInNewContext(captureCjs, { ...context, module: captureModule, exports: captureModule.exports, require: (name) => {
    if (name === "./attribution-model") return modelModule.exports;
    throw new Error("unexpected import " + name);
  } });
  const api = captureModule.exports;
  return {
    api,
    localStorage,
    /** A full page load: new document with its own referrer. */
    visit(path, referrer = "") {
      const url = new URL(path, SITE);
      window.location.href = url.href;
      window.location.search = url.search;
      document.referrer = referrer;
      return api.captureCurrentAttribution();
    },
    advance(ms) { clock += ms; },
    closeBrowser() { sessionStorage = new MemoryStorage(); clock += 24 * 3600 * 1000; },
    /** What the (legacy) checkout sends with the payment: the shared storage object as-is. */
    paymentAttribution() { return api.readStoredAttribution(); },
    setConsent(value) { localStorage.setItem("resetedu:naver:consent:v2", value); },
    /** The old checkout/payment build rewrites the shared key in the old format when it sees ad parameters. */
    legacyBuildOverwrite(snapshot) { localStorage.setItem("resetedu:attribution", JSON.stringify(snapshot)); },
  };
}

// Worker normalization, extracted from worker.js and run with the shared model like the bundle does.
function workerNormalize() {
  const start = worker.indexOf("function sanitizeAttributionText(");
  const end = worker.indexOf("function pickPaymentAttributionFields(");
  const source = worker.slice(start, end);
  const sandbox = { ...model, module: {} };
  vm.runInNewContext(source + "\nmodule.exports = { normalizePaymentAttribution, getPaymentAttributionActivityMetadata };", sandbox);
  return sandbox.module.exports;
}
const { normalizePaymentAttribution, getPaymentAttributionActivityMetadata } = workerNormalize();

/** Full path: browser storage → legacy checkout body → Worker normalization → Firestore record → ledger activity → admin view. */
function ledgerViewFor(browserAttribution, row = {}) {
  const normalized = normalizePaymentAttribution(browserAttribution || {});
  const firestoreRecord = JSON.parse(JSON.stringify({ attribution: normalized }));
  const meta = getPaymentAttributionActivityMetadata(firestoreRecord);
  const ledgerRow = { ...row };
  for (const key of ["traffic_source", "traffic_medium", "traffic_campaign", "traffic_keyword", "google_gclid", "naver_keyword", "naver_query", "landing_page", "referrer"]) ledgerRow[key] = normalized[key];
  return { view: model.buildPaymentAttributionView(ledgerRow, meta), normalized, meta };
}

const channelOf = (touch) => (touch && touch.channel) || null;
const day = 24 * 3600 * 1000;

// ---------------------------------------------------------------------------------------------
test("classifies each requested channel only from collected evidence", () => {
  const cases = [
    ["?NaPm=ct%3Dabc%7Cci%3D0z%7Ctr%3Dsa%7Chk%3Dx", "https://search.naver.com/", "naver_ad"],
    ["?n_media=27758&n_query=%EC%9D%8C%EC%A3%BC&n_rank=1&n_ad_group=g&n_ad=a&n_keyword_id=k&n_keyword=%EC%9D%8C%EC%A3%BC&n_campaign_type=1", "", "naver_ad"],
    ["?utm_source=naver&utm_medium=cpc&utm_campaign=c", "", "naver_ad"],
    ["?gclid=Cj0KCQ", "https://www.google.com/", "google_ad"],
    ["?gbraid=0AAAA", "", "google_ad"],
    ["?utm_source=google&utm_medium=cpc", "", "google_ad"],
    ["", "https://search.naver.com/", "naver_organic"],
    ["", "https://m.search.naver.com/search.naver?query=x", "naver_organic"],
    ["", "https://www.google.com/", "google_organic"],
    ["", "https://www.google.co.kr/", "google_organic"],
    ["", "android-app://com.google.android.googlequicksearchbox/", "google_organic"],
    ["", "https://blog.naver.com/someone/223", "naver_blog"],
    ["", "https://m.blog.naver.com/", "naver_blog"],
    ["", "https://cafe.naver.com/club", "naver_cafe"],
    ["?utm_source=kakaotalk&utm_medium=share", "", "kakaotalk"],
    ["", "https://open.kakao.com/", "kakaotalk"],
    ["", "https://example.com/post", "other_referral"],
    ["", "https://mail.google.com/", "other_referral"],
    ["?utm_source=newsletter", "", "other_referral"],
    ["", "", "direct"],
    ["?utm_source=naver", "", "unknown"],
    ["?utm_source=google", "", "unknown"],
  ];
  for (const [query, referrer, expected] of cases) {
    const touch = classify(query, referrer);
    assert.equal(touch.channel, expected, `${query} ${referrer} → ${touch.channel} (${touch.reason})`);
    assert.ok(touch.reason && touch.reason.length > 3, "each classification carries a reason");
  }
  assert.equal(classify("", "", "Mozilla/5.0 KAKAOTALK 10.4.5").channel, "kakaotalk");
  assert.equal(Object.keys(model.ATTRIBUTION_CHANNELS).length, 10);
  assert.deepEqual(Object.values(model.ATTRIBUTION_CHANNELS), ["네이버 파워링크", "구글 검색광고", "네이버 자연검색", "구글 자연검색", "네이버 블로그", "네이버 카페", "카카오톡", "기타 외부 사이트", "직접유입", "출처 확인 불가"]);
});

test("a Naver or Google domain alone never counts as an ad click", () => {
  assert.equal(classify("", "https://search.naver.com/").channel, "naver_organic");
  assert.equal(classify("", "https://www.naver.com/").channel, "other_referral");
  assert.equal(classify("", "https://www.google.com/").channel, "google_organic");
  assert.equal(classify("?utm_source=naver&utm_medium=organic", "https://search.naver.com/").channel, "naver_organic");
});

test("click IDs are flagged, values are kept only for Google IDs and landing URLs mask them", () => {
  const touch = classify("courses/?gclid=SECRETCLICKVALUE&utm_source=google&utm_medium=cpc&utm_term=%EC%9D%8C%EC%A3%BC", "https://www.google.com/");
  assert.deepEqual(touch.clickIds, ["gclid"]);
  assert.equal(touch.gclid, "SECRETCLICKVALUE");
  assert.ok(!touch.landingPage.includes("SECRETCLICKVALUE"));
  assert.equal(touch.utm.term, "음주");
  const naver = classify("?NaPm=ct%3Dabc%7Cci%3DSECRET%7Ctr%3Dsa", "");
  assert.deepEqual(naver.clickIds, ["NaPm"]);
  assert.equal(naver.naver.tr, "sa");
  assert.ok(!JSON.stringify(naver).includes("SECRET"));
});

test("same-visit page moves, payment gateway and sign-in returns are not new visits", () => {
  const session = { lastSeenAt: "2026-12-06T00:00:00.000Z", touchKey: "x" };
  const now = "2026-12-06T00:05:00.000Z";
  const decide = (href, referrer, s = session) => model.decideTouch({ href: SITE + href, origin: SITE, referrer, now, session: s });
  assert.equal(decide("/courses/?gclid=abc", "https://resetedu.kr/").touch, null, "internal link carrying old params");
  assert.equal(decide("/payment/success/", "https://mobile.kcp.co.kr/").touch, null);
  assert.equal(decide("/dashboard/", "https://nid.naver.com/oauth2.0/authorize").touch, null, "Naver login return is not Naver traffic");
  assert.equal(decide("/dashboard/", "https://kauth.kakao.com/").touch, null);
  assert.equal(decide("/courses/", "").touch, null, "reload or new tab inside the visit");
  const landing = model.decideTouch({ href: SITE + "/?gclid=abc", origin: SITE, referrer: "https://www.google.com/", now, session: null });
  assert.equal(landing.touch.channel, "google_ad");
  assert.equal(decide("/?gclid=abc", "https://www.google.com/", { lastSeenAt: now, touchKey: landing.key }).touch, null, "reload of the ad landing page");
  assert.equal(decide("/", "https://blog.naver.com/x").touch.channel, "naver_blog", "a different external source inside 30 minutes is a new visit");
  assert.equal(model.decideTouch({ href: SITE + "/", origin: SITE, referrer: "", now: "2026-12-06T01:00:00.000Z", session }).touch.channel, "direct", "after 30 idle minutes a bare visit is direct");
});

test("scenario: Naver ad visit, later direct visit, payment keeps the Naver ad", () => {
  const b = createBrowser();
  b.visit("/?NaPm=ct%3Da%7Cci%3Db%7Ctr%3Dsa", "https://search.naver.com/");
  b.visit("/courses/dui/", "https://resetedu.kr/");
  b.closeBrowser();
  b.visit("/", "");
  const { view } = ledgerViewFor(b.paymentAttribution());
  assert.equal(view.model, "v2");
  assert.equal(channelOf(view.first), "naver_ad");
  assert.equal(channelOf(view.recent), "direct");
  assert.equal(channelOf(view.lastAd), "naver_ad");
  assert.equal(model.basisChannel(view, "lastAd"), "naver_ad");
  assert.equal(b.paymentAttribution().trafficSource, "Naver", "legacy column stays the ad source");
});

test("scenario: Google ad visit, later direct visit, payment keeps the Google ad", () => {
  const b = createBrowser();
  b.visit("/?gclid=Cj0abc", "https://www.google.com/");
  b.closeBrowser();
  b.visit("/", "");
  const { view, normalized } = ledgerViewFor(b.paymentAttribution());
  assert.equal(channelOf(view.lastAd), "google_ad");
  assert.equal(channelOf(view.recent), "direct");
  assert.equal(normalized.google_gclid, "Cj0abc");
  assert.equal(normalized.traffic_source, "Google");
});

test("scenario: direct visit, then Naver blog revisit, then payment", () => {
  const b = createBrowser();
  b.visit("/", "");
  b.closeBrowser();
  b.visit("/columns/x/", "https://blog.naver.com/someone/1");
  const { view } = ledgerViewFor(b.paymentAttribution());
  assert.equal(channelOf(view.first), "direct");
  assert.equal(channelOf(view.recent), "naver_blog", "the earlier direct visit no longer hides the new source");
  assert.equal(view.lastAd.channel, null, "known: no ad visit");
  assert.equal(model.basisChannel(view, "lastAd"), "naver_blog");
});

test("scenario: direct visit, then Google ad revisit, then payment", () => {
  const b = createBrowser();
  b.visit("/", "");
  b.closeBrowser();
  b.visit("/?gclid=Cj0new", "https://www.google.com/");
  const { view } = ledgerViewFor(b.paymentAttribution());
  assert.equal(channelOf(view.first), "direct");
  assert.equal(channelOf(view.recent), "google_ad");
  assert.equal(channelOf(view.lastAd), "google_ad");
});

test("scenario: Naver ad visit, then Google ad revisit, then payment", () => {
  const b = createBrowser();
  b.visit("/?n_media=27758&n_keyword=%EC%9D%8C%EC%A3%BC&n_query=%EC%9D%8C%EC%A3%BC%EC%9A%B4%EC%A0%84", "https://search.naver.com/");
  b.closeBrowser();
  b.visit("/?gclid=Cj0g", "https://www.google.com/");
  const { view } = ledgerViewFor(b.paymentAttribution());
  assert.equal(channelOf(view.first), "naver_ad");
  assert.equal(view.first.naver.keyword, "음주");
  assert.equal(view.first.naver.query, "음주운전", "actual search query only from n_query");
  assert.equal(channelOf(view.lastAd), "google_ad");
  assert.equal(model.basisChannel(view, "first"), "naver_ad");
  assert.equal(model.basisChannel(view, "lastAd"), "google_ad");
});

test("scenario: external site revisit without UTM is recorded with its domain", () => {
  const b = createBrowser();
  b.visit("/", "");
  b.closeBrowser();
  b.visit("/courses/", "https://lawfirm.example.co.kr/notice/1");
  const { view } = ledgerViewFor(b.paymentAttribution());
  assert.equal(channelOf(view.recent), "other_referral");
  assert.equal(view.recent.referrerHost, "lawfirm.example.co.kr");
  assert.match(view.recent.reason, /UTM 없음/);
});

test("scenario: visitor who declined Naver ad measurement can still pay; the choice is recorded", () => {
  const b = createBrowser();
  b.setConsent("denied");
  b.visit("/?NaPm=ct%3Da%7Cci%3Db%7Ctr%3Dsa", "https://search.naver.com/");
  const stored = b.paymentAttribution();
  assert.ok(stored && stored.trafficSource, "the legacy checkout still receives a valid object");
  const { view } = ledgerViewFor(stored);
  assert.equal(view.consent.naverMeasurement, "denied");
  assert.equal(channelOf(view.lastAd), "naver_ad");
  // A refusal made after the visit is what the payment reports.
  const later = createBrowser();
  later.visit("/?NaPm=ct%3Da%7Cci%3Db%7Ctr%3Dsa", "https://search.naver.com/");
  assert.equal(ledgerViewFor(later.paymentAttribution()).view.consent.naverMeasurement, "granted");
  later.setConsent("denied");
  assert.equal(ledgerViewFor(later.paymentAttribution()).view.consent.naverMeasurement, "denied");
  const blocked = createBrowser({ storageBlocked: true });
  assert.equal(blocked.visit("/?gclid=x", "https://www.google.com/"), null, "blocked storage never throws");
  assert.equal(blocked.paymentAttribution(), null);
});

test("scenario: payment with no visit information at all is reported as unknown", () => {
  const { view } = ledgerViewFor(null);
  assert.equal(view.model, "none");
  for (const basis of ["first", "recent", "lastAd"]) assert.equal(model.basisChannel(view, basis), "unknown");
  const workerDefault = ledgerViewFor({}, { traffic_source: "Other" });
  assert.equal(workerDefault.view.model, "none", "the Worker's default 'Other' label is not evidence");
});

test("old-build overwrite on checkout is folded in instead of losing the visit history", () => {
  const b = createBrowser();
  b.visit("/", "");
  b.closeBrowser();
  b.advance(day);
  b.legacyBuildOverwrite({ capturedAt: new Date(Date.parse("2026-12-03T00:00:00Z")).toISOString(), landingPage: SITE + "/prison-education/?gclid=Cj0p", referrer: "https://www.google.com/", trafficSource: "Google", googleGclid: "Cj0p", params: { gclid: "Cj0p" } });
  b.visit("/courses/", "https://resetedu.kr/prison-education/");
  const { view } = ledgerViewFor(b.paymentAttribution());
  assert.equal(channelOf(view.first), "direct");
  assert.equal(channelOf(view.lastAd), "google_ad");
});

test("existing visitors' old stored visit is carried over as their first visit", () => {
  const b = createBrowser();
  b.legacyBuildOverwrite({ capturedAt: "2026-11-20T00:00:00.000Z", landingPage: SITE + "/?n_media=27758&n_keyword=a", referrer: "https://search.naver.com/", trafficSource: "Naver", naverKeyword: "a", params: { n_media: "27758", n_keyword: "a" } });
  b.visit("/courses/", "https://resetedu.kr/");
  const stored = b.paymentAttribution();
  assert.equal(stored.attributionVersion, 2);
  const { view } = ledgerViewFor(stored);
  assert.equal(channelOf(view.lastAd), "naver_ad");
  assert.equal(view.lastAd.legacy, true);
});

test("the shared storage object stays compatible with the legacy checkout and travels compactly", () => {
  const b = createBrowser();
  const long = "x".repeat(400);
  b.visit(`/?utm_source=newsletter&utm_medium=${long}&utm_campaign=${long}&utm_term=${long}&utm_content=${long}`, "https://example.com/" + long);
  b.closeBrowser();
  b.visit(`/?n_media=1&n_keyword=${long}&n_query=${long}&n_ad_group=${long}&n_ad=${long}&n_campaign=${long}`, "https://search.naver.com/");
  b.closeBrowser();
  b.visit(`/?gclid=${long}&utm_source=google&utm_medium=cpc&utm_term=${long}`, "https://www.google.com/");
  b.closeBrowser();
  b.visit("/", "https://blog.naver.com/" + long);
  const stored = b.paymentAttribution();
  for (const key of ["capturedAt", "landingPage", "referrer", "trafficSource", "params"]) assert.ok(key in stored, key);
  assert.deepEqual(stored.params, {}, "no parameters to copy into internal URLs");
  assert.ok(JSON.stringify(stored.touches).length <= 1800, "touches stay within the PortOne customData budget");
  const unpacked = model.unpackState(stored.touches);
  assert.equal(channelOf(unpacked.lastAd), "google_ad");
  assert.equal(channelOf(unpacked.last), "naver_blog");
});

test("the Worker re-derives channels and ignores a client-supplied label", () => {
  const forged = { trafficSource: "Google", attributionVersion: 2, params: {}, touches: { v: 2, touches: [{ channel: "google_ad", at: "2026-12-01T00:00:00Z", landingPage: "/" }], first: 0, last: 0, lastAd: 0 } };
  const { view, meta } = ledgerViewFor(forged);
  assert.equal(channelOf(view.first), "direct");
  assert.equal(meta.touches.lastAd, undefined, "a non-ad visit cannot occupy the ad slot");
  assert.equal(view.lastAd.channel, null);
  assert.equal(normalizePaymentAttribution({ attributionVersion: 2, touches: { v: 99, touches: [] } }).attribution_touches, undefined);
});

test("historical ledger rows are re-read on screen without inventing missing data", () => {
  const legacy = (row) => model.buildPaymentAttributionView(row, null);
  const napmMissed = legacy({ traffic_source: "Referral", referrer: "https://search.naver.com/", landing_page: SITE + "/?NaPm=ct%3Da%7Ctr%3Dsa" });
  assert.equal(napmMissed.single.channel, "naver_ad", "NaPm kept in the landing URL is recovered");
  assert.equal(napmMissed.first, null, "an ad-parameter visit may have replaced the first visit");
  assert.equal(napmMissed.recent, null);
  const organic = legacy({ traffic_source: "Referral", referrer: "https://search.naver.com/", landing_page: SITE + "/" });
  assert.equal(organic.single.channel, "naver_organic");
  assert.equal(channelOf(organic.first), "naver_organic", "a parameter-free stored visit is the first visit");
  assert.equal(organic.lastAd.channel, null, "and proves there was no later ad visit in that browser");
  assert.equal(legacy({ traffic_source: "Google", google_gclid: "Cj0", landing_page: SITE + "/" }).single.channel, "google_ad");
  assert.equal(legacy({ traffic_source: "Direct", landing_page: SITE + "/" }).single.channel, "direct");
  assert.equal(legacy({ traffic_source: "Direct" }).single.channel, "direct");
  assert.equal(legacy({ traffic_source: "Other" }).model, "none");
  assert.equal(legacy({}).model, "none");
  assert.equal(legacy({ traffic_source: "Naver", naver_keyword: "음주" }).single.channel, "naver_ad");
  assert.equal(legacy({ traffic_source: "Naver" }).single.channel, "unknown", "a bare label without parameters is not proof of an ad");
  const internal = legacy({ traffic_source: "Google", referrer: "https://resetedu.kr/courses/", landing_page: SITE + "/checkout/?gclid=Cj0" });
  assert.equal(internal.single.channel, "google_ad");
});

test("each payment is counted exactly once per basis", () => {
  const views = [
    ledgerViewFor(null).view,
    model.buildPaymentAttributionView({ traffic_source: "Referral", referrer: "https://search.naver.com/", landing_page: SITE + "/?NaPm=tr%3Dsa" }, null),
  ];
  const b = createBrowser();
  b.visit("/?NaPm=ct%3Da%7Ctr%3Dsa", "https://search.naver.com/");
  b.closeBrowser();
  b.visit("/?gclid=x", "https://www.google.com/");
  views.push(ledgerViewFor(b.paymentAttribution()).view);
  const summary = model.summarizeAttributionViews(views.map((view, index) => ({ view, amount: (index + 1) * 1000 })));
  assert.equal(summary.total.count, 3);
  assert.equal(summary.total.revenue, 6000);
  for (const basis of ["first", "recent", "lastAd"]) {
    const channelCount = Object.values(summary.bases[basis].channels).reduce((sum, stat) => sum + stat.count, 0);
    const groupRevenue = Object.values(summary.bases[basis].groups).reduce((sum, stat) => sum + stat.revenue, 0);
    assert.equal(channelCount, 3, basis);
    assert.equal(groupRevenue, 6000, basis);
  }
  assert.equal(summary.bases.lastAd.channels.google_ad.count, 1);
  assert.equal(summary.bases.lastAd.channels.naver_ad.count, 1);
  assert.equal(summary.bases.first.channels.naver_ad.count, 1);
  assert.equal(summary.bases.first.channels.unknown.count, 2);
});

test("Worker stores visit history beside the original columns and never rewrites payments from the admin ledger", () => {
  assert.match(worker, /from "\.\/lib\/marketing\/attribution-model\.js"/);
  assert.match(worker, /attribution: getPaymentAttributionActivityMetadata\(paymentRecord\)/);
  assert.match(worker, /prefer: input\.event_key \? 'resolution=ignore-duplicates,return=minimal'/, "activity rows are insert-only");
  assert.equal((worker.match(/supabaseLedgerRecordPayment\(env, [^)]*\{ preserveExisting: true \}\)/g) || []).length, 3, "all payment ledger writes keep existing values");
  const start = worker.indexOf("async function handleAdminSupabasePaymentAttribution(");
  const handler = worker.slice(start, worker.indexOf("async function handleAdminSupabaseMemberDetail(", start));
  assert.ok(handler.includes("requireFirebaseAdmin(request, env)"), "admin authentication is kept");
  assert.ok(!/method:\s*'(POST|PATCH|DELETE|PUT)'/.test(handler), "read-only handler");
  assert.ok(handler.includes("attribution_summary"));
  const loader = worker.slice(worker.indexOf("async function loadPaymentAttributionActivityMetadata("), start);
  assert.ok(!/method:\s*'(POST|PATCH|DELETE|PUT)'/.test(loader));
  assert.deepEqual(Object.keys(normalizePaymentAttribution({})).sort(), ["google_gbraid", "google_gclid", "google_wbraid", "landing_page", "naver_ad", "naver_ad_group", "naver_campaign", "naver_keyword", "naver_media", "naver_query", "referrer", "traffic_campaign", "traffic_content", "traffic_keyword", "traffic_medium", "traffic_source"], "no new Supabase columns are written");
});

test("admin ledger shows the requested fields with details behind a button", () => {
  assert.ok(memberLedgerUi.includes("<PaymentAttributionLedger fetchAdminJson={fetchAdminJson} />"));
  for (const label of ["최초 유입", "최근 유입", "마지막 광고 유입", "유입 출처 도메인", "최초 진입 페이지", "UTM Source", "UTM Medium", "UTM Campaign", "UTM Term", "UTM Content", "광고 클릭 ID", "유입 시각", "결제 시각", "결제금액", "판정 근거", "상세보기", "실제 검색어", "광고 키워드(광고 설정값)"]) {
    assert.ok(ledgerUi.includes(label), label);
  }
  for (const label of ["자연검색", "외부유입", "출처 확인 불가", "전체 결제"]) assert.ok(ledgerUi.includes(label), label);
  assert.ok(ledgerUi.includes("광고 플랫폼(구글 애즈·네이버 검색광고)의 자체 전환 집계와는 별개"));
  assert.ok(ledgerUi.includes('key === "google_gclid" ? (row[key] ? "수집됨" : "-")'), "raw click IDs are not displayed");
  assert.ok(ledgerUi.includes('googleAd: "border-blue-300 bg-blue-100 text-blue-900"'), "Google search ads are shown in blue");
  assert.ok(ledgerUi.includes("...channels.google_ad, tone: channelTone.googleAd"));
});

test("checkout keeps its conversion code and application links no longer copy ad parameters", () => {
  assert.ok(!applicationPage.includes("appendAttributionParams"));
  assert.ok(applicationPage.includes("`/checkout/order?categoryId=${selectedCategory.id}&productId=${selectedProduct.id}`"));
  assert.ok(checkout.includes("attribution: paymentAttribution"), "checkout still sends the stored attribution");
});

test("router serves only the opted-in admin ledger page from the general release", () => {
  const env = {
    GENERAL_RELEASE_ID: "r2",
    GENERAL_PAGES_ORIGIN: "https://new.pages.dev",
    COURSE_GUIDE_PAGES_ORIGIN: "https://legacy.pages.dev",
    PRISON_PAGES_ORIGIN: "https://prison.pages.dev",
    GENERAL_ASSET_ORIGINS: JSON.stringify({ r2: "https://new.pages.dev" }),
    GENERAL_ADMIN_PAGES: JSON.stringify(["/admin/supabase-ledger/"]),
  };
  const prisonPages = new Set(["/prison-education/", "/admin/prison-education/", "/verify-document/"]);
  const route = (path, headers = {}, bindings = env) => generalReleaseRoute(new Request(SITE + path, { headers }), bindings, prisonPages);
  const ledger = route("/admin/supabase-ledger/");
  assert.equal(ledger.origin, env.GENERAL_PAGES_ORIGIN);
  assert.ok(ledger.admin, "keeps the admin branch (menu injection, no account bar)");
  assert.equal(route("/admin/supabase-ledger/index.txt", { RSC: "1", "x-deployment-id": "r2" }).origin, env.GENERAL_PAGES_ORIGIN);
  assert.equal(route("/admin/supabase-ledger/index.txt", { RSC: "1" }).redirect, SITE + "/admin/supabase-ledger/", "prison-build navigation loads the document");
  assert.equal(route("/admin/users/index.txt", { RSC: "1", "x-deployment-id": "r2" }).redirect, SITE + "/admin/users/", "general-build navigation to other admin pages loads their document");
  assert.equal(route("/admin/").origin, env.PRISON_PAGES_ORIGIN);
  assert.equal(route("/admin/payments/").origin, env.PRISON_PAGES_ORIGIN);
  assert.equal(route("/admin/prison-education/"), null);
  assert.equal(route("/admin/supabase-ledger/", {}, { ...env, GENERAL_ADMIN_PAGES: "not json" }).origin, env.PRISON_PAGES_ORIGIN);
  assert.equal(route("/admin/supabase-ledger/", {}, { ...env, GENERAL_ADMIN_PAGES: JSON.stringify(["/admin/prison-education/", "../x"]) }).origin, env.PRISON_PAGES_ORIGIN);
  assert.match(routerConfig, /PRISON_PAGES_ORIGIN = "https:\/\/4c92e156\.zzang1\.pages\.dev"/, "prison and admin original is unchanged");
});

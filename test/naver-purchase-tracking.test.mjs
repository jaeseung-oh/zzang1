import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../lib/analytics/naver.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

test("builds an opaque order ID from a verified PortOne live payment only", async () => {
  const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
  const start = worker.indexOf("async function getNaverVerifiedPurchase(");
  const end = worker.indexOf("async function handlePortOnePaymentConfirm(", start);
  const verify = vm.runInNewContext(`(${worker.slice(start, end).trim()})`, { crypto, TextEncoder });
  const paymentId = "order-a";
  const paid = { id: paymentId, status: "PAID", channel: { type: "LIVE" }, amount: { total: 150, paid: 123 } };
  const verified = await verify(paymentId, paid);
  assert.equal(verified.paymentId, paymentId);
  assert.equal(verified.amount, 123);
  assert.match(verified.orderId, /^[a-f0-9]{64}$/);
  assert.equal((await verify(paymentId, paid)).orderId, verified.orderId);
  assert.notEqual((await verify("order-b", { ...paid, id: "order-b" })).orderId, verified.orderId);
  for (const payment of [
    { ...paid, status: "VIRTUAL_ACCOUNT_ISSUED" },
    { ...paid, status: "CANCELLED" },
    { ...paid, channel: { type: "TEST" } },
    { ...paid, amount: { total: 150, paid: 0 } },
    { ...paid, amount: { total: 150 } },
    { ...paid, id: "wrong-order" },
  ]) assert.equal(await verify(paymentId, payment), null);
});

function browser(localStorage = storage(), refused = false) {
  if (refused) localStorage.setItem("resetedu:naver:consent:v2", "denied");
  const exports = {};
  const events = [];
  // What the SDK would put in each request: it reads these at the moment of the call.
  const seen = [];
  class History {
    state = { tree: "next" };
    replaceState(state, _title, path) { this.state = state; win.location = new URL(path, win.location); }
  }
  class Document {
    jar = new Map();
    get cookie() { return [...this.jar].map(([name, value]) => `${name}=${value}`).join("; "); }
    set cookie(text) {
      const [pair, ...attributes] = text.split(/;\s*/);
      const name = pair.slice(0, pair.indexOf("="));
      if (attributes.some((attribute) => /^Max-Age=0$/i.test(attribute))) this.jar.delete(name);
      else this.jar.set(name, pair.slice(pair.indexOf("=") + 1));
    }
    get referrer() { return "https://resetedu.kr/courses/private-referrer/"; }
    get title() { return "private-title"; }
    createElement() { return { remove() {} }; }
    head = { appendChild(script) { win.script = script; } };
  }
  const document = new Document();
  const record = () => seen.push({ u: win.location.href, e: document.referrer, tl: document.title });
  const win = {
    location: new URL("https://resetedu.kr/"), history: new History(), document, accepted: true, atob, btoa,
    dispatchEvent: () => true, setTimeout: () => 1,
    loadSdk() {
      win.wcs = {
        inflow(domain) { events.push({ domain, url: win.location.href }); },
        trans(event) { record(); events.push(structuredClone(event)); return win.accepted; },
      };
      win.wcs_do = () => { record(); events.push({ pageview: win.location.href }); return true; };
      win.script.onload();
    },
  };
  // Next.js replaces the instance method; tracking must not go through it.
  win.history.replaceState = () => { throw new Error("patched router method used"); };
  vm.runInNewContext(compiled, {
    exports, window: win, Event, History, document, navigator: { onLine: true }, URL, localStorage, sessionStorage: storage(),
  });
  return { ...exports, page: win, localStorage, events, seen,
    inflows: () => events.filter((event) => event.domain),
    pageviews: () => events.filter((event) => event.pageview).map((event) => event.pageview),
    purchases: () => events.filter((event) => event.type) };
}

test("measurement starts on a direct visit without any click, and a refusal stops it", () => {
  const site = browser();
  site.trackNaverPage();
  assert.equal(site.page.script.src, "https://wcs.naver.net/wcslog.js");
  site.page.loadSdk();
  assert.equal(site.page.wcs_add.wa, "s_282e28d6411b");
  assert.equal(site.pageviews().length, 1);
  site.localStorage.setItem(site.naverConsentKey, "denied");
  site.page.location = new URL("https://resetedu.kr/login/");
  site.trackNaverPage();
  assert.equal(site.pageviews().length, 1);
  assert.equal(site.page.wcs, undefined);
  assert.equal(site.page.wcs_do, undefined);
});

test("a refusal from the earlier opt-in box does not carry over", () => {
  const local = storage();
  local.setItem("resetedu:naver:consent:v1", "denied");
  const site = browser(local);
  assert.equal(site.readNaverConsent(), true);
  site.trackNaverPage();
  assert.equal(site.page.script.src, "https://wcs.naver.net/wcslog.js");
  assert.equal(browser(storage(), true).readNaverConsent(), false);
});

test("a script that finishes loading after consent is withdrawn is discarded", () => {
  const site = browser();
  site.trackNaverPage();
  site.saveNaverConsent("denied");
  site.page.loadSdk();
  assert.equal(site.events.length, 0);
  assert.equal(site.page.wcs, undefined);
});

test("older prison pages follow the current state through their v1 keys", () => {
  const local = storage();
  const site = browser(local);
  const legacy = () => ["v1", "signup:v1", "checkout:v1"].map((key) => local.getItem(`resetedu:naver:consent:${key}`));
  site.trackNaverPage();
  assert.deepEqual(legacy(), ["granted", "granted", "granted"]);
  site.saveNaverConsent("denied");
  assert.deepEqual(legacy(), ["denied", "denied", "denied"]);
  site.trackNaverPage();
  assert.deepEqual(legacy(), ["denied", "denied", "denied"]);
  site.saveNaverConsent("granted");
  assert.deepEqual(legacy(), ["granted", "granted", "granted"]);
  assert.equal(site.readNaverConsent(), true);
});

test("a refusal holds on the page even when storage rejects the write", () => {
  const full = storage();
  const site = browser(full);
  site.trackNaverPage();
  site.page.loadSdk();
  full.setItem = () => { throw new Error("quota"); };
  site.saveNaverConsent("denied");
  assert.equal(site.readNaverConsent(), false);
  assert.equal(site.page.wcs, undefined);
});

test("nothing is sent when storage is unavailable, since a refusal could not be kept", () => {
  const broken = storage();
  broken.getItem = () => { throw new Error("blocked"); };
  const site = browser(broken);
  site.trackNaverPage();
  assert.equal(site.page.script, undefined);
});

test("the SDK in the page never sees the real address, referrer or title, and they are restored", () => {
  const site = browser();
  site.saveNaverConsent("granted");
  const paymentId = "private-payment";
  for (const url of ["https://resetedu.kr/courses/private-course/?q=private#private",
    `https://resetedu.kr/payment/success/?paymentId=${paymentId}&productId=private`]) {
    site.page.location = new URL(url);
    if (url.includes("success")) {
      site.rememberNaverCheckout(paymentId);
      site.queueNaverPurchase({ paymentId, orderId: "c".repeat(64), amount: 5 });
    } else site.trackNaverPage();
    if (!site.page.wcs) site.page.loadSdk();
    assert.equal(site.page.location.href, url);
    assert.deepEqual(site.page.history.state, { tree: "next" });
    assert.equal(site.page.document.title, "private-title");
    assert.match(site.page.document.referrer, /private-referrer/);
  }
  assert.deepEqual(site.pageviews(), ["https://resetedu.kr/courses/detail/", "https://resetedu.kr/payment/success/"]);
  assert.equal(site.purchases().length, 1);
  assert.doesNotMatch(JSON.stringify(site.seen), /private/);
});

test("the real values are restored even when the SDK throws", () => {
  const site = browser();
  site.page.location = new URL("https://resetedu.kr/courses/private-course/");
  site.trackNaverPage();
  site.page.loadSdk();
  site.page.wcs.inflow = () => { throw new Error("sdk"); };
  site.page.location = new URL("https://resetedu.kr/courses/other-private/");
  site.trackNaverPage();
  assert.equal(site.page.location.pathname, "/courses/other-private/");
  assert.equal(site.page.document.title, "private-title");
});

test("begin_checkout is sent once per checkout by default, and not after a refusal", () => {
  const site = browser();
  site.page.location = new URL("https://resetedu.kr/checkout/?courseId=private");
  site.trackNaverPage();
  site.page.loadSdk();
  site.trackNaverBeginCheckout();
  site.trackNaverPage();
  assert.deepEqual(site.purchases(), [{ type: "begin_checkout" }]);
  assert.doesNotMatch(JSON.stringify(site.seen), /private/);
  site.saveNaverConsent("denied");
  site.trackNaverBeginCheckout();
  assert.equal(site.purchases().length, 1);
});

test("checkout reports begin_checkout to Google and Naver after the order is accepted", () => {
  const page = readFileSync(new URL("../app/checkout/checkout-content.tsx", import.meta.url), "utf8");
  assert.match(page, /ignoreErrors\(\(\) => rememberNaverCheckout\(activePaymentId\)\);[\s\S]{0,700}ignoreErrors\(\(\) => trackBeginCheckout\(\{[\s\S]{0,300}\}\)\);\n\s*ignoreErrors\(trackNaverBeginCheckout\);/);
});

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("preserves encoded SA parameters and strips private URL details", () => {
  const site = browser();
  const query = "ct%3Ddate%7Cci%3Dclick%7Ctr%3Dsa%7Cet%3Dexpiry%7Cba%3D1%2E0%7Caa%3D1%2E0%7Chk%3Dhash";
  site.page.location = new URL(`https://resetedu.kr/prison-education/?NaPm=${query}&name=private`);
  site.trackNaverPage();
  site.page.location = new URL("https://resetedu.kr/login/");
  site.trackNaverPage();
  site.page.loadSdk();
  assert.equal(site.page.wcs_add.wa, "s_282e28d6411b");
  assert.deepEqual(site.inflows(), [
    { domain: "resetedu.kr", url: `https://resetedu.kr/courses/detail/?NaPm=${query}` },
    { domain: "resetedu.kr", url: "https://resetedu.kr/login/" },
  ]);
});

test("queues verified orders on both routes, retries a rejected dispatch, and deduplicates across reload", () => {
  const localStorage = storage();
  const first = browser(localStorage);
  const order = { paymentId: "prison-order-a", orderId: "a".repeat(64), amount: 123 };
  first.page.location = new URL(`https://resetedu.kr/prison-education/payment/success/?paymentId=${order.paymentId}&productId=private`);
  first.queueNaverPurchase(order);
  assert.equal(first.purchases().length, 0);
  first.rememberNaverCheckout(order.paymentId);
  first.queueNaverPurchase(order);
  assert.equal(first.purchases().length, 0);
  first.page.accepted = false;
  first.page.loadSdk();
  assert.equal(localStorage.getItem(`resetedu:naver:purchase:${order.paymentId}`), null);
  first.page.accepted = true;
  first.trackNaverPage();
  first.queueNaverPurchase(order);
  assert.deepEqual(first.purchases(), Array(2).fill({ type: "purchase", value: "123", id: order.orderId }));
  assert.ok(first.seen.every((hit) => hit.u === "https://resetedu.kr/payment/success/"));

  const reloaded = browser(localStorage);
  reloaded.page.location = first.page.location;
  reloaded.queueNaverPurchase(order);
  assert.equal(reloaded.purchases().length, 0);
  reloaded.rememberNaverCheckout(order.paymentId);
  reloaded.queueNaverPurchase(order);
  reloaded.page.loadSdk();
  assert.equal(reloaded.purchases().length, 0);

  const second = { paymentId: "order-b", orderId: "b".repeat(64), amount: 234 };
  reloaded.page.location = new URL(`https://resetedu.kr/payment/success/?paymentId=${second.paymentId}`);
  reloaded.rememberNaverCheckout(second.paymentId);
  reloaded.queueNaverPurchase(second);
  assert.deepEqual(reloaded.purchases(), [{ type: "purchase", value: "234", id: second.orderId }]);
});

test("sends one sign_up without member details, on the email and Naver sign-up routes", () => {
  for (const path of ["/signup/", "/auth/naver/"]) {
    const site = browser();
    site.page.location = new URL(`https://resetedu.kr${path}?next=private`);
    site.trackNaverPage();
    site.trackNaverSignup();
    assert.equal(site.purchases().length, 0);
    site.page.accepted = false;
    site.page.loadSdk();
    site.page.accepted = true;
    site.page.location = new URL("https://resetedu.kr/");
    site.trackNaverPage();
    site.trackNaverPage();
    assert.deepEqual(site.purchases(), Array(2).fill({ type: "sign_up" }));
    assert.equal(site.page.wcs_add.wa, "s_282e28d6411b");
    assert.doesNotMatch(JSON.stringify(site.events), /private/);
  }
});

test("no sign_up is sent after a refusal", () => {
  const site = browser(storage(), true);
  site.page.location = new URL("https://resetedu.kr/signup/");
  site.trackNaverPage();
  site.trackNaverSignup();
  assert.equal(site.page.script, undefined);
  assert.equal(site.purchases().length, 0);
});

test("both sign-up completions report the Naver sign_up conversion", () => {
  for (const path of ["../app/components/auth-page.tsx", "../app/auth/naver/naver-login-complete.tsx"]) {
    const page = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(page, /trackEvent\("sign_up", [^\n]+\n\s*trackNaverSignup\(\);/);
  }
});

test("a direct visitor is measured at sign-up without ticking anything", () => {
  const site = browser();
  site.page.location = new URL("https://resetedu.kr/signup/");
  site.trackNaverPage();
  site.page.loadSdk();
  site.trackNaverSignup();
  assert.deepEqual(site.purchases(), [{ type: "sign_up" }]);
});

test("sign-up forms carry no Naver checkbox; the choice strip shows only on the privacy policy page", () => {
  for (const path of ["../app/components/auth-page.tsx", "../app/auth/naver/naver-login-complete.tsx"]) {
    assert.doesNotMatch(readFileSync(new URL(path, import.meta.url), "utf8"), /NaverSignupConsent/);
  }
  const tracker = readFileSync(new URL("../app/components/analytics/naver-analytics.tsx", import.meta.url), "utf8");
  assert.match(tracker, /if \(!ready \|\| !privacyPage\) return null;/);
  assert.match(tracker, /측정 거부/);
});

test("stops swapping the address long before the Safari history limit, and keeps the event queued", () => {
  const site = browser();
  site.saveNaverConsent("granted");
  site.page.loadSdk();
  let replaced = 0;
  const history = Object.getPrototypeOf(site.page.history);
  const original = history.replaceState;
  history.replaceState = function (...args) { replaced += 1; return original.apply(this, args); };
  for (let i = 0; i < 80; i += 1) {
    site.page.location = new URL(`https://resetedu.kr/courses/private-${i}/`);
    site.trackNaverPage();
    assert.equal(site.page.location.pathname, `/courses/private-${i}/`);
  }
  assert.ok(replaced <= 40, String(replaced));
});

test("an ignored history call sends nothing instead of the real address", () => {
  const site = browser();
  site.page.location = new URL("https://resetedu.kr/courses/private-course/");
  Object.getPrototypeOf(site.page.history).replaceState = () => {};
  site.trackNaverPage();
  site.page.loadSdk();
  assert.equal(site.seen.length, 0);
});

test("withdrawal also idles the SDK ad-ID helper, and a new consent enables it again", () => {
  const site = browser();
  site.trackNaverPage();
  site.saveNaverConsent("denied");
  assert.ok(site.page.namSynchronizer);
  site.saveNaverConsent("granted");
  assert.equal(site.page.namSynchronizer, undefined);
});

test("payment result pages are not interrupted by the Naver profile guard; checkout is guarded", () => {
  const guard = readFileSync(new URL("../app/components/naver-profile-guard.tsx", import.meta.url), "utf8");
  const exempt = guard.match(/EXEMPT_PATH_PREFIXES = \[([^\]]+)\]/)[1];
  assert.match(exempt, /"\/payment"/);
  assert.match(exempt, /"\/prison-education\/payment"/);
  assert.doesNotMatch(exempt, /checkout/);
});

test("a prison KCP payment reports begin_checkout as /checkout/ and one purchase on the prison success page", () => {
  const site = browser();
  site.page.location = new URL("https://resetedu.kr/prison-education/checkout/?productId=prison-education-basic");
  site.trackNaverPage();
  site.page.loadSdk();
  const paymentId = "prison-abc123";
  site.rememberNaverCheckout(paymentId);
  site.trackNaverBeginCheckout();
  site.page.location = new URL(`https://resetedu.kr/prison-education/payment/success/?paymentId=${paymentId}`);
  site.queueNaverPurchase({ paymentId, orderId: "d".repeat(64), amount: 99000 });
  site.trackNaverPage();
  assert.deepEqual(site.purchases(), [{ type: "begin_checkout" }, { type: "purchase", value: "99000", id: "d".repeat(64) }]);
  assert.ok(site.seen.every((entry) => !entry.u.includes("prison")), JSON.stringify(site.seen));
});

test("NaPm with fields added by Naver later (nacn) still creates the ad landing, in its original encoding", () => {
  const site = browser();
  const query = "ct%3Dm5abc%7Cci%3D0zW0000%7Ctr%3Dsa%7Chk%3Dabc123%7Cnacn%3DXyZ12";
  site.page.location = new URL(`https://resetedu.kr/courses/dui-prevention/?NaPm=${query}`);
  site.trackNaverPage();
  site.page.loadSdk();
  assert.deepEqual(site.inflows(), [{ domain: "resetedu.kr", url: `https://resetedu.kr/courses/detail/?NaPm=${query}` }]);
  for (const bad of ["ct%3Dx%7Ctr%3Dsa", "ci%3Dx%7Ctr%3Dsa%7Cu%3Dhttps%3A%2F%2Fevil",
    "ci%3Dfixture%7Ctr%3Dsa%7Ccourse%3Ddui-prevention", "ci%3Dfixture%7Ctr%3Dsa%7Cphone%3D01000000000"]) {
    const other = browser();
    other.page.location = new URL(`https://resetedu.kr/?NaPm=${bad}`);
    other.trackNaverPage();
    other.page.loadSdk();
    assert.deepEqual(other.inflows(), [{ domain: "resetedu.kr", url: "https://resetedu.kr/" }], bad);
  }
});

test("the common script runs on every page; topic pages share one address, admin pages are skipped", () => {
  const cases = [
    ["/about/", "/about/"], ["/reviews/", "/reviews/"], ["/columns/", "/columns/"],
    ["/columns/drug-relapse-prevention-plan/", "/columns/detail/"], ["/guides/prevention-plan/", "/guides/detail/"],
    ["/family-education/", "/family-education/"], ["/privacy-policy/", "/privacy-policy/"], ["/prison-education/", "/courses/detail/"],
    ["/classroom/dui-prevention/lesson/3/", "/"],
  ];
  for (const [path, reported] of cases) {
    const site = browser();
    site.page.location = new URL(`https://resetedu.kr${path}?name=private`);
    site.trackNaverPage();
    site.page.loadSdk();
    assert.deepEqual(site.pageviews(), [`https://resetedu.kr${reported}`], path);
  }
  const admin = browser();
  admin.page.location = new URL("https://resetedu.kr/admin/payments/");
  admin.trackNaverPage();
  assert.equal(admin.page.script, undefined);
});

test("an old NA_SA cookie holding a real course address is removed instead of blocking all measurement", () => {
  const site = browser();
  site.page.document.cookie = `NA_SA=${btoa("t=1|u=" + encodeURIComponent("https://resetedu.kr/courses/dui-prevention/") + "|r=")}`;
  site.page.document.cookie = "OTHER=1";
  site.trackNaverPage();
  site.page.loadSdk();
  assert.equal(site.pageviews().length, 1);
  assert.equal(site.page.document.cookie, "OTHER=1");
});

test("a failed ad landing is retried before other page views, so NA_SA is created from the original NaPm", () => {
  const site = browser();
  const query = "ct%3Da%7Cci%3Db%7Ctr%3Dsa";
  site.page.location = new URL(`https://resetedu.kr/?NaPm=${query}`);
  site.trackNaverPage();
  site.page.location = new URL("https://resetedu.kr/courses/");
  site.trackNaverPage();
  let fail = true;
  site.page.loadSdk();
  const inflow = site.page.wcs.inflow;
  site.page.wcs.inflow = (domain) => { if (fail) throw new Error("not ready"); inflow(domain); };
  site.trackNaverPage();
  fail = false;
  site.trackNaverPage();
  const urls = site.inflows().map((event) => event.url);
  assert.equal(urls[urls.length - 2], `https://resetedu.kr/?NaPm=${query}`, JSON.stringify(urls));
  assert.equal(urls[urls.length - 1], "https://resetedu.kr/courses/");
});

test("refusing and allowing again on the privacy page does not count a second page view", () => {
  const site = browser();
  site.page.location = new URL("https://resetedu.kr/privacy-policy/");
  site.trackNaverPage();
  site.page.loadSdk();
  site.saveNaverConsent("denied");
  site.saveNaverConsent("granted");
  if (site.page.script) site.page.loadSdk();
  assert.equal(site.pageviews().length, 1);
});

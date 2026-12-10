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

function browser(localStorage = storage(), consent = true) {
  if (consent) localStorage.setItem("resetedu:naver:consent:v1", "granted");
  const exports = {};
  const events = [];
  const parent = { location: new URL("https://resetedu.kr/") };
  const child = {
    location: new URL("https://resetedu.kr/naver-tracking/"),
    document: { referrer: "", cookie: "", createElement: () => ({}), head: {
      appendChild(script) { child.loadSdk = script.onload; },
    } },
    history: { replaceState(_state, _title, path) { child.location = new URL(path, child.location); } },
    wcs_add: {},
    wcs: {
      inflow(domain) { events.push({ domain, url: child.location.href }); },
      trans(event) { events.push(structuredClone(event)); return child.accepted; },
    },
    wcs_do: () => true,
    atob,
    btoa,
    accepted: true,
  };
  const document = {
    createElement() {
      return { contentWindow: child, remove() {}, addEventListener(_name, callback) { this.onload = callback; } };
    },
    body: { appendChild(frame) { frame.onload(); } },
  };
  vm.runInNewContext(compiled, {
    exports, window: parent, Event, document, navigator: { onLine: true }, URL, localStorage, sessionStorage: storage(),
  });
  return { ...exports, child, parent, localStorage, events, purchases: () => events.filter((event) => event.type) };
}

test("SDK waits for consent and stops collecting when consent is withdrawn", () => {
  const site = browser(storage(), false);
  site.trackNaverPage();
  assert.equal(site.child.loadSdk, undefined);
  site.localStorage.setItem(site.naverConsentKey, "granted");
  site.trackNaverPage();
  site.child.loadSdk();
  assert.equal(site.events.length, 1);
  site.localStorage.setItem(site.naverConsentKey, "denied");
  site.parent.location = new URL("https://resetedu.kr/login/");
  site.trackNaverPage();
  assert.equal(site.events.length, 1);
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
  site.parent.location = new URL(`https://resetedu.kr/prison-education/?NaPm=${query}&name=private`);
  site.trackNaverPage();
  site.parent.location = new URL("https://resetedu.kr/login/");
  site.trackNaverPage();
  site.child.loadSdk();
  assert.equal(site.child.wcs_add.wa, "s_282e28d6411b");
  assert.deepEqual(site.events, [
    { domain: "resetedu.kr", url: `https://resetedu.kr/?NaPm=${query}` },
    { domain: "resetedu.kr", url: "https://resetedu.kr/login/" },
  ]);
});

test("queues verified orders on both routes, retries a rejected dispatch, and deduplicates across reload", () => {
  const localStorage = storage();
  const first = browser(localStorage);
  const order = { paymentId: "prison-order-a", orderId: "a".repeat(64), amount: 123 };
  first.parent.location = new URL(`https://resetedu.kr/prison-education/payment/success/?paymentId=${order.paymentId}&productId=private`);
  first.queueNaverPurchase(order);
  assert.equal(first.purchases().length, 0);
  first.rememberNaverCheckout(order.paymentId);
  first.queueNaverPurchase(order);
  assert.equal(first.purchases().length, 0);
  first.child.accepted = false;
  first.child.loadSdk();
  assert.equal(localStorage.getItem(`resetedu:naver:purchase:${order.paymentId}`), null);
  first.child.accepted = true;
  first.trackNaverPage();
  first.queueNaverPurchase(order);
  assert.deepEqual(first.purchases(), Array(2).fill({ type: "purchase", value: "123", id: order.orderId }));
  assert.equal(first.child.location.href, "https://resetedu.kr/payment/success/");

  const reloaded = browser(localStorage);
  reloaded.parent.location = first.parent.location;
  reloaded.queueNaverPurchase(order);
  assert.equal(reloaded.purchases().length, 0);
  reloaded.rememberNaverCheckout(order.paymentId);
  reloaded.queueNaverPurchase(order);
  reloaded.child.loadSdk();
  assert.equal(reloaded.purchases().length, 0);

  const second = { paymentId: "order-b", orderId: "b".repeat(64), amount: 234 };
  reloaded.parent.location = new URL(`https://resetedu.kr/payment/success/?paymentId=${second.paymentId}`);
  reloaded.rememberNaverCheckout(second.paymentId);
  reloaded.queueNaverPurchase(second);
  assert.deepEqual(reloaded.purchases(), [{ type: "purchase", value: "234", id: second.orderId }]);
});

test("sends one sign_up without member details, on the email and Naver sign-up routes", () => {
  for (const path of ["/signup/", "/auth/naver/"]) {
    const site = browser();
    site.localStorage.setItem(site.naverSignupConsentKey, "granted");
    site.parent.location = new URL(`https://resetedu.kr${path}?next=private`);
    site.trackNaverPage();
    site.trackNaverSignup();
    assert.equal(site.purchases().length, 0);
    site.child.accepted = false;
    site.child.loadSdk();
    site.child.accepted = true;
    site.parent.location = new URL("https://resetedu.kr/");
    site.trackNaverPage();
    site.trackNaverPage();
    assert.deepEqual(site.purchases(), Array(2).fill({ type: "sign_up" }));
    assert.equal(site.child.wcs_add.wa, "s_282e28d6411b");
    assert.doesNotMatch(JSON.stringify(site.events), /private/);
  }
});

test("sign_up needs consent that lists sign-up; purchase consent alone is not enough", () => {
  for (const consent of [false, true]) {
    const site = browser(storage(), consent);
    site.parent.location = new URL("https://resetedu.kr/signup/");
    site.trackNaverPage();
    site.trackNaverSignup();
    site.child.loadSdk?.();
    site.trackNaverPage();
    assert.equal(site.purchases().length, 0);
  }
});

test("both sign-up completions report the Naver sign_up conversion", () => {
  for (const path of ["../app/components/auth-page.tsx", "../app/auth/naver/naver-login-complete.tsx"]) {
    const page = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(page, /trackEvent\("sign_up", [^\n]+\n\s*trackNaverSignup\(\);/);
  }
});

test("a direct visitor who ticks the sign-up consent is measured; unticking stops it", () => {
  for (const allow of [true, false]) {
    const site = browser(storage(), false);
    site.parent.dispatchEvent = () => true;
    site.parent.location = new URL("https://resetedu.kr/signup/");
    site.trackNaverPage();
    assert.equal(site.child.loadSdk, undefined);
    site.saveNaverConsent("granted");
    site.child.loadSdk();
    if (!allow) site.saveNaverConsent("denied");
    assert.equal(site.readNaverConsent(), allow);
    site.trackNaverSignup();
    assert.deepEqual(site.purchases(), allow ? [{ type: "sign_up" }] : []);
  }
});

test("both sign-up forms offer the optional Naver measurement consent", () => {
  for (const path of ["../app/components/auth-page.tsx", "../app/auth/naver/naver-login-complete.tsx"]) {
    assert.match(readFileSync(new URL(path, import.meta.url), "utf8"), /<NaverSignupConsent \/>/);
  }
  const consent = readFileSync(new URL("../app/components/analytics/naver-signup-consent.tsx", import.meta.url), "utf8");
  assert.match(consent, /useState\(false\)/);
  assert.match(consent, /addEventListener\("storage", sync\)/);
  assert.match(consent, /\[선택\]/);
});

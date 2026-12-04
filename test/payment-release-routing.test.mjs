import test from "node:test";
import assert from "node:assert/strict";
import { routePaymentRelease } from "../releases/payment-success/route.mjs";

const prefix = "/__payment-release-ga-20261204a";
const env = {
  PAYMENT_RELEASE_ENABLED: "true",
  PAYMENT_RELEASE_ORIGIN: "https://abcd1234.example-payment.pages.dev",
  PAYMENT_RELEASE_ASSET_PREFIX: prefix,
};
const host = "https://resetedu.kr";

test("unrelated documents, shared assets, mutations and prison returns delegate unchanged", async () => {
  for (const path of [
    "/", "/courses/", "/checkout/", "/login/", "/signup/", "/dashboard/", "/columns/",
    "/prison-education/", "/prison-education/payment/success/", "/admin/prison-education/",
    "/certificate/", "/prevention-documents/", "/api/payments/confirm", "/naver-tracking/",
    "/_next/static/chunks/runtime.js", "/__prison-release/_next/static/chunks/runtime.js",
    "/payment/success/?paymentId=prison-preserved", "/payment/success/?categoryId=prison-education", "/payment/success-history/",
    prefix + "/payment/success/",
  ]) {
    assert.equal(await routePaymentRelease(new Request(host + path), env, assert.fail), null, path);
  }
  assert.equal(await routePaymentRelease(new Request(host + "/payment/success/", {method: "POST"}), env, assert.fail), null);
});

test("document and RSC requests retain the browser query but send no query or credentials upstream", async () => {
  const query = "?paymentId=pay-example&categoryId=dui&_rsc=example";
  const redirect = await routePaymentRelease(new Request(host + "/payment/success/index.txt" + query), env, assert.fail);
  assert.equal(redirect.status, 307);
  assert.equal(redirect.headers.get("location"), host + "/payment/success/?paymentId=pay-example&categoryId=dui");
  for (const method of ["GET", "HEAD"]) {
    const response = await routePaymentRelease(new Request(host + "/payment/success/" + query, {
      method, headers: {Cookie: "test=fixture", Authorization: "Bearer fixture", RSC: "1"},
    }), env, async (upstream) => {
      assert.equal(upstream.url, env.PAYMENT_RELEASE_ORIGIN + "/payment/success/");
      assert.equal(upstream.method, method);
      assert.deepEqual([...upstream.headers], []);
      return new Response("document", {headers: {"Content-Type": "text/html", "Set-Cookie": "fixture=1"}});
    });
    assert.equal(response.headers.get("Set-Cookie"), null);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(await response.text(), method === "HEAD" ? "" : "document");
  }
});

test("only dedicated assets proxy, rollback stops new documents without breaking open tabs", async () => {
  const disabled = {...env, PAYMENT_RELEASE_ENABLED: "false"};
  assert.equal(await routePaymentRelease(new Request(host + "/payment/success/"), disabled, assert.fail), null);
  const path = prefix + "/_next/static/chunks/test.js";
  const asset = await routePaymentRelease(new Request(host + path), disabled, async (request) => {
    assert.equal(request.url, env.PAYMENT_RELEASE_ORIGIN + path);
    return new Response("chunk", {headers: {"Content-Type": "application/javascript"}});
  });
  assert.equal(await asset.text(), "chunk");
  const bad = async () => new Response(null, {status: 404});
  assert.equal((await routePaymentRelease(new Request(host + path), env, bad)).status, 404);
  assert.equal(await routePaymentRelease(new Request(host + "/payment/success/"), env, bad), null);
  assert.equal(await routePaymentRelease(new Request(host + "/payment/success/"), {...env, PAYMENT_RELEASE_ORIGIN: "https://zzang1.pages.dev"}, assert.fail), null);
});

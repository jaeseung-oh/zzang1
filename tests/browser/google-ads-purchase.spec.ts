import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { routePaymentRelease } from "../../releases/payment-success/route.mjs";

const exportDir = process.env.RESETEDU_ADS_TEST_EXPORT;
const legacyDir = process.env.RESETEDU_PAYMENT_TEST_LEGACY_EXPORT;
const prefix = "/__payment-release-ga-20261204a";
const paymentRouteEnv = {
  PAYMENT_RELEASE_ENABLED: "true",
  PAYMENT_RELEASE_ORIGIN: "https://abcd1234.payment-fixture.pages.dev",
  PAYMENT_RELEASE_ASSET_PREFIX: prefix,
};

function assetType(file: string) {
  if (file.endsWith(".js")) return "application/javascript";
  if (file.endsWith(".css")) return "text/css";
  if (file.endsWith(".html")) return "text/html";
  return "application/octet-stream";
}

const googleTag = process.env.RESETEDU_ADS_TEST_TAG;
const googleDestination = process.env.RESETEDU_ADS_TEST_DESTINATION;
const origin = "https://resetedu.kr";
const label = "8QAaCN7_lMUdENTr1slE";
const amount = 43210;
const firebaseUid = "privateU-fixture";
const mockEmail = "fixture@example.invalid";

test.use({ serviceWorkers: "block" });
test.skip(!exportDir || !legacyDir || !googleTag, "Requires an isolated static export and a local copy of Google tag JS.");

const scenarios = [
  "online",
  "failed",
  "cancelled",
  "non_paid_response",
  "awaiting_deposit",
  "missing_amount",
  "wrong_payment",
  "delayed_sdk",
  "delayed_bootstrap",
  "blocked_sdk",
  "login_required",
] as const;

for (const scenario of scenarios) {
  test(`Google Ads purchase: ${scenario}`, async ({ context, page }, testInfo) => {
    loadEnvConfig(path.resolve(__dirname, "../.."));
    const firebaseSource = fs.readFileSync(path.resolve(__dirname, "../../lib/firebase/client.ts"), "utf8");
    const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || firebaseSource.match(/apiKey: "([^"]+)"/)?.[1];
    expect(Boolean(firebaseApiKey)).toBe(true);

    const categoryId = "dui";
    const productId = "dui-cbt-basic";
    const paymentId = `pay-privateU-${scenario}`;
    const expectedId = createHash("sha256").update(paymentId).digest("hex");
    const returnPath = "/payment/success/";
    const params = new URLSearchParams({ paymentId, categoryId, productId, courseId: productId });
    if (scenario === "cancelled") {
      params.set("code", "FAILURE_TYPE_PG");
      params.set("message", mockEmail);
    }
    const url = `${origin}${returnPath}?${params}`;
    let confirms = 0;
    let blockTag = scenario === "blocked_sdk";
    let releaseDelayedTag!: () => void;
    const delayedTag = new Promise<void>((resolve) => { releaseDelayedTag = resolve; });
    const hits: URL[] = [];
    const badChunks: string[] = [];
    const sharedChunksDuringPayment: string[] = [];
    let onPayment = true;
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => {
      if (onPayment) pageErrors.push(error.message);
    });
    const naverValues: string[] = [];
    const sensitiveValues = [
      paymentId, productId, mockEmail, firebaseUid, "sensitive-fixture-title",
      createHash("sha256").update(mockEmail).digest("hex"),
    ];
    const privacyViolations: string[] = [];

    await context.addInitScript(({ apiKey, uid, email, fixtureLogin }) => {
      if (location.hostname !== "resetedu.kr") return;
      if (!fixtureLogin) return;
      if (!localStorage.getItem("resetedu:attribution")) {
        localStorage.setItem("resetedu:attribution", JSON.stringify({
          trafficSource: "Google", googleGclid: "gclid-fixture", params: { gclid: "gclid-fixture" },
        }));
      }
      localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
        uid, email, emailVerified: true, isAnonymous: false,
        providerData: [{ providerId: "password", uid: email, email }],
        stsTokenManager: {
          refreshToken: "fixture-refresh",
          accessToken: "fixture-access",
          expirationTime: Date.now() + 3_600_000,
        },
        apiKey, appName: "[DEFAULT]",
      }));
    }, { apiKey: firebaseApiKey, uid: firebaseUid, email: mockEmail, fixtureLogin: scenario !== "login_required" });

    // Every request is fulfilled locally or aborted. No fixture traffic reaches an external server.
    await context.route("**/*", async (route) => {
      const request = route.request();
      const target = new URL(request.url());
      const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "*" };
      if (target.hostname === "wcs.naver.net" && target.pathname === "/wcslog.js") {
        return route.fulfill({ contentType: "text/javascript", body: `
          window.wcs = { inflow() {}, cnv(type, value) { return { type, value }; } };
          window.wcs_do = (params) => {
            if (params?.cnv) navigator.sendBeacon("https://wcs.naver.net/fixture?value=" + params.cnv.value);
          };
        ` });
      }
      if (target.hostname === "wcs.naver.net" && target.pathname === "/fixture") {
        naverValues.push(target.searchParams.get("value") ?? "");
        return route.fulfill({ status: 204 });
      }
      if (target.hostname === "www.googletagmanager.com" && target.pathname === "/gtag/js") {
        if (blockTag) return route.abort();
        if (scenario === "delayed_sdk") await delayedTag;
        return route.fulfill({ path: googleTag!, contentType: "text/javascript" });
      }
      if (target.hostname === "www.googletagmanager.com" && target.pathname === "/gtag/destination" && googleDestination) {
        return route.fulfill({ path: googleDestination, contentType: "text/javascript" });
      }
      if (/(^|\.)google(adservices)?\.com$|(^|\.)doubleclick\.net$|(^|\.)google-analytics\.com$/.test(target.hostname)) {
        const requestFields = [
          ...target.searchParams.values(),
          request.postData() ?? "",
          request.headers().referer ?? "",
        ];
        if (requestFields.some((field) => sensitiveValues.some((value) => field.includes(value) || field.includes(encodeURIComponent(value))))) {
          privacyViolations.push(target.hostname + target.pathname);
        }
      }
      if (target.pathname.includes("/pagead/") && target.searchParams.get("label") === label) {
        hits.push(target);
        return route.fulfill({ status: 204, headers: cors });
      }
      if (target.pathname.endsWith("/api/payments/confirm")) {
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
        confirms += 1;
        expect(request.postDataJSON().paymentId).toBe(paymentId);
        expect(request.postDataJSON().attribution.googleGclid).toBe("gclid-fixture");
        if (scenario === "delayed_bootstrap" && confirms === 1) {
          await page.waitForFunction(() => typeof window.gtag === "function");
          await page.evaluate(() => {
            const ready = window.gtag;
            window.gtag = undefined;
            setTimeout(() => { window.gtag = ready; }, 750);
          });
        }
        if (scenario === "failed") return route.fulfill({ status: 400, json: { message: "Declined" }, headers: cors });
        return route.fulfill({
          headers: cors,
          json: {
            paymentId: scenario === "wrong_payment" ? "another-payment" : paymentId,
            totalAmount: scenario === "missing_amount" ? undefined : amount,
            paymentStatus: scenario === "awaiting_deposit" ? "awaiting_deposit"
              : scenario === "non_paid_response" ? "failed" : undefined,
            accessStatus: "active",
            courseId: productId,
            courseTitle: "sensitive-fixture-title",
          },
        });
      }
      if (target.hostname === "identitytoolkit.googleapis.com" && target.pathname.endsWith("accounts:lookup")) {
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
        return route.fulfill({
          headers: cors,
          json: { users: [{ localId: firebaseUid, email: mockEmail, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: mockEmail }] }] },
        });
      }
      if (target.origin === origin && request.method() === "GET") {
        const routed = await routePaymentRelease(new Request(target, { headers: request.headers() }), paymentRouteEnv,
          async (upstream) => {
            const assetPath = new URL(upstream.url).pathname;
            const file = path.join(exportDir!, assetPath, assetPath.endsWith("/") ? "index.html" : "");
            if (!file.startsWith(exportDir! + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
              badChunks.push(assetPath);
              return new Response(null, { status: 404 });
            }
            return new Response(fs.readFileSync(file), { headers: { "Content-Type": assetType(file) } });
          });
        if (routed) return route.fulfill({
          status: routed.status,
          headers: Object.fromEntries(routed.headers),
          body: Buffer.from(await routed.arrayBuffer()),
        });
        if (onPayment && target.pathname.startsWith("/_next/static/")) sharedChunksDuringPayment.push(target.pathname);
        const assetPath = decodeURIComponent(target.pathname);
        let file = path.join(legacyDir!, assetPath);
        if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
        if (file.startsWith(legacyDir! + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          return route.fulfill({ path: file });
        }
      }
      return route.abort();
    });

    const loginRequest = scenario === "login_required"
      ? page.waitForRequest((request) => new URL(request.url()).pathname.replace(/\/$/, "") === "/login")
      : undefined;
    await page.goto(url, {
      waitUntil: "domcontentloaded",
      referer: `${origin}/checkout/?buyerEmail=${encodeURIComponent(mockEmail)}`,
    });
    if (loginRequest) {
      const request = await loginRequest;
      expect(request.resourceType()).toBe("document");
      expect(new URL(request.url()).searchParams.get("next")).toContain(paymentId);
      expect(confirms).toBe(0);
      expect(hits).toEqual([]);
      return;
    }
    if (scenario !== "cancelled") {
      await expect.poll(() => confirms, { timeout: 12_000, message: `verified endpoint reached for ${scenario}` }).toBe(1);
    }
    const conversionEvents = () => page.evaluate(() => (window.dataLayer ?? []).filter((entry) => {
      const command = entry as IArguments;
      return command[0] === "event" && command[1] === "conversion";
    }).map((entry) => ({ ...(entry as IArguments)[2], event_callback: undefined })));

    if (["failed", "cancelled", "non_paid_response", "awaiting_deposit", "missing_amount", "wrong_payment"].includes(scenario)) {
      await expect(page.getByText(/결제 확인 중/)).toHaveCount(0);
      await page.waitForLoadState("load");
      expect(await conversionEvents()).toEqual([]);
      expect(hits).toEqual([]);
      expect(privacyViolations).toEqual([]);
      if (scenario === "cancelled") expect(confirms).toBe(0);
      return;
    }

    const marker = `resetedu:ga:ads_purchase_conversion:${paymentId}`;
    if (scenario === "delayed_sdk") {
      await expect.poll(async () => (await conversionEvents()).length).toBe(1);
      expect(hits).toEqual([]);
      releaseDelayedTag();
    }
    if (scenario === "blocked_sdk") {
      await expect.poll(async () => (await conversionEvents()).length).toBe(1);
      expect(await page.evaluate((key) => localStorage.getItem(key), marker)).toBeNull();
      expect(hits).toEqual([]);
      blockTag = false;
      await page.reload({ waitUntil: "domcontentloaded" });
    }

    await expect.poll(() => hits.length).toBeGreaterThan(0);
    expect(await conversionEvents()).toEqual([expect.objectContaining({
      send_to: `AW-18408125908/${label}`,
      transaction_id: expectedId,
      value: amount,
      currency: "KRW",
    })]);
    for (const hit of hits) {
      expect(hit.pathname).toContain("/18408125908/");
      expect(hit.searchParams.get("label")).toBe(label);
      expect(hit.searchParams.get("oid")).toBe(expectedId);
      expect(hit.searchParams.get("value")).toBe(String(amount));
      expect(hit.searchParams.get("currency_code")).toBe("KRW");
      expect(decodeURIComponent(hit.href)).not.toContain(paymentId);
      expect(decodeURIComponent(hit.href)).not.toContain(mockEmail);
      expect(decodeURIComponent(hit.href)).not.toContain(productId);
    }
    await testInfo.attach("intercepted-conversion", {
      body: JSON.stringify(hits.map(({ pathname, searchParams }) => ({
        pathname, label: searchParams.get("label"), oid: searchParams.get("oid"),
        value: searchParams.get("value"), currency: searchParams.get("currency_code"),
      }))),
      contentType: "application/json",
    });
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), marker)).toBe("1");
    if (scenario === "online") {
      await expect.poll(() => naverValues).toEqual([String(amount)]);
      const ga4 = await page.evaluate(() => (window.dataLayer ?? []).flatMap((entry) => {
        const args = entry as IArguments;
        return args[0] === "event" && args[1] === "purchase" ? [args[2]] : [];
      }));
      expect(ga4).toEqual([expect.objectContaining({
        send_to: expect.stringMatching(/^G-/), transaction_id: expectedId, currency: "KRW", value: amount,
      })]);
      for (const value of sensitiveValues) expect(JSON.stringify(ga4)).not.toContain(value);
    }
    const previousHits = hits.length;
    const previousConfirms = confirms;
    await page.reload({ waitUntil: "load" });
    await expect.poll(() => confirms).toBe(previousConfirms + 1);
    await expect(page.getByText(/결제 확인 중/)).toHaveCount(0);
    expect(await conversionEvents()).toEqual([]);
    expect(hits).toHaveLength(previousHits);
    if (scenario === "online") expect(naverValues).toEqual([String(amount)]);
    expect(privacyViolations).toEqual([]);
    expect(sharedChunksDuringPayment).toEqual([]);
    expect(badChunks).toEqual([]);
    expect(pageErrors).toEqual([]);
    if (scenario === "online") {
      const flight = await page.evaluate(async () => {
        const response = await fetch("/payment/success/index.txt?paymentId=pay-rsc-fixture&_rsc=fixture", {
          headers: { RSC: "1", "Next-Router-Prefetch": "1" },
        });
        return { url: response.url, type: response.headers.get("Content-Type")?.split(";")[0], success: response.ok };
      });
      expect(flight).toEqual({
        url: `${origin}/payment/success/?paymentId=pay-rsc-fixture`,
        type: "text/html",
        success: true,
      });
      expect(confirms).toBe(previousConfirms + 1);
      const navigation = page.waitForRequest((request) =>
        new URL(request.url()).pathname.replace(/\/$/, "") === "/course-room");
      const accountLink = page.getByRole("link", { name: "내 강의실로 이동" });
      onPayment = false;
      const [document] = await Promise.all([navigation, accountLink.click()]);
      expect(document.resourceType()).toBe("document");
    }

  });
}

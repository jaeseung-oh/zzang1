// Read-only live check of the Google Ads purchase conversion on https://resetedu.kr (docs/google-ads-conversion.md).
// Usage: FIREBASE_API_KEY=<public web key from lib/firebase/client.ts> RESETEDU_CHROMIUM=<chromium> node scripts/verify-live-ads-conversion.mjs
// HTML, JS and the real Google tag load from production. Firebase sign-in and the payment confirm API
// are mocked. Google conversion requests are captured and answered locally (never reach Google);
// every other Google, Naver or third-party request is aborted. No real payment or conversion is made.
import { chromium, devices } from "playwright";
import { createHash } from "node:crypto";

const origin = "https://resetedu.kr";
const label = "8QAaCN7_lMUdENTr1slE";
const apiKey = process.env.FIREBASE_API_KEY;
const amount = 43210;
const uid = "privateU-livecheck";
const email = "livecheck@example.invalid";

async function run(profile, scenario) {
  const browser = await chromium.launch({ executablePath: process.env.RESETEDU_CHROMIUM, args: ["--no-sandbox"] });
  const context = await browser.newContext({ ...(profile === "mobile" ? devices["Pixel 7"] : { viewport: { width: 1366, height: 900 } }), serviceWorkers: "block" });
  const page = await context.newPage();
  const prison = scenario.startsWith("prison");
  const paymentId = `${prison ? "prison-" : ""}livecheck-${profile}-${scenario}-${Date.now()}`;
  const expectedOid = createHash("sha256").update(paymentId).digest("hex");
  const returnPath = prison ? "/prison-education/payment/success/" : "/payment/success/";
  const productId = prison ? "prison-education-basic" : "dui-cbt-basic";
  const params = new URLSearchParams({ paymentId, categoryId: prison ? "prison-education" : "dui", productId, courseId: productId });
  const hits = [], naver = [], googleOther = [], consoleErrors = [], cspErrors = [];
  let confirms = 0;
  await context.addInitScript(({ apiKey, uid, email, paymentId }) => {
    if (location.hostname !== "resetedu.kr") return;
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture-refresh", accessToken: "fixture-access", expirationTime: Date.now() + 3_600_000 },
      apiKey, appName: "[DEFAULT]",
    }));
    localStorage.setItem("resetedu:naver:consent:v1", "granted");
    localStorage.setItem(`resetedu:naver:checkout:${paymentId}`, String(Date.now() + 86_400_000));
  }, { apiKey, uid, email, paymentId });
  const notFound = [];
  page.on("response", (r) => { if (r.status() === 404) notFound.push(r.url()); });
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await context.route("**/*", async (route) => {
    const request = route.request();
    const target = new URL(request.url());
    const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "*" };
    if (target.origin === origin && request.method() === "GET") return route.continue(); // live HTML and assets
    if (target.hostname === "www.googletagmanager.com" && target.pathname.startsWith("/gtag/")) return route.continue(); // real tag JS
    if (target.pathname.includes("/pagead/") && target.searchParams.get("label") === label) {
      hits.push(target); return route.fulfill({ status: 204, headers: cors });
    }
    if (target.hostname === "wcs.naver.net" && target.pathname === "/wcslog.js") return route.continue();
    if (/(^|\.)naver\.(com|net)$/.test(target.hostname)) { { const b = request.postData() || ""; const m = b.match(/purchase|cnv[^&"]{0,80}|"type"\s*:\s*"[^"]*"/g); naver.push(target.hostname + target.pathname + " len=" + b.length + " " + (m ? [...new Set(m)].join("|").slice(0,200) : "")); }; return route.abort(); }
    if (/(^|\.)google(adservices|-analytics|tagmanager|syndication)?\.com$|doubleclick\.net$/.test(target.hostname) && target.hostname !== "identitytoolkit.googleapis.com") {
      googleOther.push(target.hostname + target.pathname); return route.abort();
    }
    if (target.pathname.endsWith("/api/payments/confirm")) {
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      confirms += 1;
      const deposit = scenario.endsWith("deposit");
      return route.fulfill({ headers: cors, json: {
        paymentId, orderId: paymentId, totalAmount: amount,
        paymentStatus: deposit ? "awaiting_deposit" : prison ? "paid" : undefined,
        accessStatus: prison ? "correspondence" : deposit ? "pending" : "active",
        educationMode: prison ? "correspondence" : undefined, courseId: productId, courseTitle: "fixture",
        naverVerifiedPurchase: deposit ? null : { paymentId, orderId: createHash("sha256").update("o" + paymentId).digest("hex"), amount },
      } });
    }
    if (target.hostname === "identitytoolkit.googleapis.com") {
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      return route.fulfill({ headers: cors, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    }
    return route.abort();
  });
  page.on("console", (m) => { if (/Content Security Policy|CORS/i.test(m.text())) cspErrors.push(m.text()); });
  const url = `${origin}${returnPath}?${params}`;
  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  const html = await response.text();
  const deadline = Date.now() + 20000;
  const wantHit = !scenario.endsWith("deposit");
  while (Date.now() < deadline && (confirms < 1 || (wantHit && hits.length === 0))) await page.waitForTimeout(250);
  await page.waitForTimeout(4000);
  const conversions = await page.evaluate(() => (window.dataLayer || []).filter((e) => e[0] === "event" && e[1] === "conversion").map((e) => ({ ...e[2], event_callback: typeof e[2].event_callback })));
  const gtagJs = await page.evaluate(() => [...document.scripts].filter((s) => s.src.includes("googletagmanager.com/gtag/js")).map((s) => s.src));
  const configs = await page.evaluate(() => (window.dataLayer || []).filter((e) => e[0] === "config").map((e) => e[1]));
  const firstHits = hits.length;
  // Reload and a fresh visit to the same completion URL must not send the conversion again.
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(6000);
  const afterReload = hits.length;
  const page2 = await context.newPage();
  await page2.goto(url, { waitUntil: "domcontentloaded" });
  await page2.waitForTimeout(6000);
  const afterRevisit = hits.length;
  const marker = await page.evaluate((k) => localStorage.getItem(k), `resetedu:ga:ads_purchase_conversion:${paymentId}`);
  await browser.close();
  return {
    profile, scenario, status: response.status(), webpack: (html.match(/webpack-[a-f0-9]+/) || [""])[0], confirms,
    gtagJs, configs, conversions,
    hits: hits.slice(0, firstHits).map((h) => ({ path: h.hostname + h.pathname, label: h.searchParams.get("label"), value: h.searchParams.get("value"), currency: h.searchParams.get("currency_code"), oidMatches: h.searchParams.get("oid") === expectedOid })),
    firstHits, afterReload, afterRevisit, marker,
    naverList: naver, gtagSrcs: gtagJs, notFound,
    consoleErrors: consoleErrors.filter((e) => !/ERR_FAILED|net::/.test(e)).slice(0, 5), cspErrors,
  };
}

const results = [];
for (const profile of ["desktop", "mobile"]) {
  for (const scenario of ["online-paid", "online-deposit", "prison-paid"]) {
    try { results.push(await run(profile, scenario)); } catch (error) { results.push({ profile, scenario, error: String(error).slice(0, 300) }); }
  }
}
const summary = results.map((r) => r.error ? r : {
  profile: r.profile, scenario: r.scenario, status: r.status, webpack: r.webpack, adsTag: r.gtagSrcs.filter((src) => src.includes("AW-")).length,
  conversionEvents: r.conversions.length, conversionRequests: r.firstHits, afterReload: r.afterReload, afterRevisit: r.afterRevisit,
  requests: r.hits, naverPurchaseBeacons: r.naverList.filter((n) => n.includes("purchase")).length,
});
console.log(JSON.stringify(summary, null, 1));
const failed = summary.filter((r) => r.error || r.status !== 200 || r.adsTag !== 1 || r.afterReload !== r.conversionRequests || r.afterRevisit !== r.conversionRequests
  || (r.scenario.endsWith("deposit") ? r.conversionEvents !== 0 || r.conversionRequests !== 0 || r.naverPurchaseBeacons !== 0
    : r.conversionEvents !== 1 || r.conversionRequests < 1 || r.naverPurchaseBeacons !== 1 || r.requests.some((h) => h.label !== label || h.value !== String(amount) || h.currency !== "KRW" || !h.oidMatches)));
if (failed.length) { console.error("FAILED", failed.map((r) => r.profile + " " + r.scenario).join(", ")); process.exit(1); }

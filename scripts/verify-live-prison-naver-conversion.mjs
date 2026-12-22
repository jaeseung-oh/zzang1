// Prison education (수용자교육) Naver conversion check: prison checkout page view as /checkout/, begin_checkout on the real pay button, purchase on /prison-education/payment/success/.
// Covers: measurement on by default with no strip, window.wcs on a direct visit without a click, page view, begin_checkout by pressing
// the real pay button, purchase on the completion page, reload, refusal on the privacy page, Google begin_checkout kept, no private data sent.
// Sign-in, Firestore, the order/confirm API and PortOne are faked; Naver and Google collection requests are
// captured and answered locally. No order, payment or conversion is made.
// Usage: RESETEDU_CHROMIUM=<chromium> [OUT=<export dir>] node scripts/verify-live-naver-conversion.mjs
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto";
import { chromium, devices } from "playwright";

const OUT = process.env.OUT, origin = "https://resetedu.kr", account = "s_282e28d6411b", amount = 43210;
const client = fs.readFileSync(new URL("../lib/firebase/client.ts", import.meta.url), "utf8");
const apiKey = process.env.FIREBASE_API_KEY || client.match(/apiKey: "([^"]+)"/)[1];
const projectId = client.match(/projectId: "([^"]+)"/)[1];
const uid = "privateU-navercheck", email = "navercheck@example.invalid";
const mime = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".txt": "text/x-component", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".ttf": "font/ttf" };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const at = Math.floor(Date.now() / 1000);
const token = `${b64({ alg: "none" })}.${b64({ sub: uid, user_id: uid, exp: at + 3600, iat: at, firebase: { sign_in_provider: "password" } })}.x`;
const sha = (v) => createHash("sha256").update(v).digest("hex");

async function check(browser, profile) {
  const failures = [], errors = [], hits = [], notes = [];
  const expect = (name, value, detail = "") => { console.log(value ? "PASS" : "FAIL", profile, name, detail); if (!value) failures.push(name); };
  const context = await browser.newContext({ ...(profile === "mobile" ? devices["Pixel 7"] : { viewport: { width: 1366, height: 900 } }), serviceWorkers: "block" });
  const state = { orders: 0, confirms: 0 };
  const sessions = {}; let sid = 0;
  const cors = (r) => ({ "access-control-allow-origin": r.headers().origin || origin, "access-control-allow-headers": r.headers()["access-control-request-headers"] || "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-credentials": "true", "access-control-expose-headers": "*" });
  const userDoc = { realName: { stringValue: "비공개시험" }, name: { stringValue: "비공개시험" }, birthDate: { stringValue: "1990-01-01" }, dateOfBirth: { stringValue: "1990-01-01" }, phoneNumber: { stringValue: "01012345678" }, email: { stringValue: email },
    certificateIdentity: { mapValue: { fields: { realName: { stringValue: "비공개시험" }, dateOfBirth: { stringValue: "1990-01-01" } } } } };
  const push = (s, m) => { s.q.push([++s.id, [m]]); s.wake?.(); };
  const listen = (s, m) => {
    if (!m.addTarget) return;
    const t = m.addTarget.targetId, time = new Date().toISOString();
    push(s, { targetChange: { targetChangeType: "ADD", targetIds: [t] } });
    for (const name of m.addTarget.documents?.documents || []) push(s, name.endsWith(`/users/${uid}`)
      ? { documentChange: { document: { name, fields: userDoc, createTime: time, updateTime: time }, targetIds: [t] } }
      : { documentDelete: { document: name, readTime: time, removedTargetIds: [t] } });
    push(s, { targetChange: { targetChangeType: "CURRENT", targetIds: [t], resumeToken: "AA==", readTime: time } });
    push(s, { targetChange: { targetChangeType: "NO_CHANGE", targetIds: [], resumeToken: "AA==", readTime: time } });
  };
  await context.route("**/*", async (route) => {
    const r = route.request(), u = new URL(r.url());
    try {
      if (r.method() === "OPTIONS") return await route.fulfill({ status: 204, headers: cors(r) });
      if (u.origin === origin && r.method() === "GET") {
        if (!OUT) return await route.continue();
        const file = path.join(OUT, decodeURIComponent(u.pathname), u.pathname.endsWith("/") ? "index.html" : "");
        return fs.existsSync(file) && fs.statSync(file).isFile()
          ? await route.fulfill({ body: fs.readFileSync(file), contentType: mime[path.extname(file)] || "application/octet-stream" })
          : await route.fulfill({ status: 404, body: "" });
      }
      if (u.href === "https://wcs.naver.net/wcslog.js" || u.hostname === "ssl.pstatic.net") { notes.push(u.hostname); return await route.continue(); }
      if (u.hostname === "wcs.naver.com") { hits.push({ method: r.method(), path: u.pathname, ...JSON.parse(r.postData() || "{}") }); return await route.fulfill({ status: 204, headers: cors(r), body: "" }); }
      if (u.hostname.endsWith(".naver.com")) { notes.push(u.href + " " + (r.headers().referer || "")); return await route.fulfill({ status: 204, headers: cors(r), body: "" }); }
      if (u.hostname === "www.googletagmanager.com") return await route.continue();
      if (u.hostname === "cdn.portone.io") return await route.fulfill({ contentType: "application/javascript", body: "window.PortOne={requestPayment:(p)=>{window.__portone=p.paymentId;return new Promise(()=>{})}};" });
      if (u.hostname === "firestore.googleapis.com") {
        const H = { ...cors(r), "content-type": "text/plain" }, frame = (x) => { const t = JSON.stringify(x); return `${t.length}\n${t}`; };
        if (r.method() === "POST") {
          const msgs = [...new URLSearchParams(r.postData() || "")].filter(([k]) => k.endsWith("___data__")).map(([, v]) => JSON.parse(v));
          let s = sessions[u.searchParams.get("SID")]; const fresh = !s;
          if (fresh) { const id = "s" + (++sid); s = sessions[id] = { q: [], id: 0, sid: id }; }
          if (u.searchParams.get("TYPE") === "terminate") return await route.fulfill({ headers: H, body: "" });
          msgs.forEach((m) => listen(s, m));
          return await route.fulfill({ headers: H, body: fresh ? frame([[0, ["c", s.sid, "", 8, 12, 30000]]]) : frame([1, s.id, 0]) });
        }
        const s = sessions[u.searchParams.get("SID")]; if (!s) return await route.fulfill({ headers: H, body: "" });
        if (!s.q.length) await Promise.race([new Promise((k) => { s.wake = k; }), new Promise((k) => setTimeout(k, 20000))]);
        const q = s.q.splice(0); return await route.fulfill({ headers: H, body: frame(q.length ? q : [[++s.id, ["noop"]]]) });
      }
      if (u.hostname === "identitytoolkit.googleapis.com") return await route.fulfill({ headers: cors(r), json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email, email }] }] } });
      if (u.pathname.endsWith("/api/payments/portone-order")) { state.orders += 1; return await route.fulfill({ headers: cors(r), json: { ok: true } }); }
      if (u.pathname.endsWith("/api/payments/confirm")) {
        state.confirms += 1; const { paymentId } = JSON.parse(r.postData() || "{}");
        return await route.fulfill({ headers: cors(r), json: { paymentId, orderId: paymentId, savedPurchaseId: paymentId, totalAmount: amount, paymentStatus: "paid", educationMode: "correspondence", accessStatus: "correspondence", productId: "prison-education-basic", courseId: "prison-course", courseTitle: "fixture",
          naverVerifiedPurchase: { paymentId, orderId: sha("o" + paymentId), amount } } });
      }
      if (u.hostname.endsWith(".workers.dev")) return await route.fulfill({ headers: cors(r), json: { ok: true, enrollments: [] } });
      return await route.abort();
    } catch { /* the page closed while a request was open */ }
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const until = async (test, ms = 25000) => { const end = Date.now() + ms; for (;;) { if (await test()) return true; if (Date.now() > end) return false; await page.waitForTimeout(100); } };
  const settle = () => page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  const conversions = (from = 0) => hits.slice(from).filter((h) => h.trans).map((h) => ({ t: h.t, u: h.u, ...JSON.parse(h.trans) }));
  const sdk = () => page.evaluate(() => ({ wcs: typeof window.wcs, trans: typeof window.wcs?.trans, add: window.wcs_add?.wa, do: typeof window.wcs_do, tag: Boolean(document.querySelector('script[src="https://wcs.naver.net/wcslog.js"]')) }));
  try {
    await page.goto(origin + "/", { waitUntil: "load" });
    await until(() => page.evaluate(() => typeof window.gtag === "function"));
    await settle();
    // Measurement is on by default: no choice strip, wcs runs on a direct visit (no NaPm) without any click.
    const viewed = await until(() => hits.some((h) => h.path === "/b"));
    expect("no consent strip on ordinary pages", !(await page.getByRole("complementary", { name: "네이버 광고 측정 선택" }).isVisible()));
    const loaded = await sdk();
    expect("window.wcs runs in the page without any click", loaded.wcs === "object" && loaded.trans === "function" && loaded.add === account && loaded.do === "function", JSON.stringify(loaded));
    const first = hits.find((h) => h.path === "/b");
    expect("page view sent with the account key", viewed && first.method === "POST" && first.wa === account && first.u === origin + "/" && !first.trans);
    let from = hits.length;

    await page.evaluate(({ apiKey, uid, email, token }) => localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture", accessToken: token, expirationTime: Date.now() + 3_600_000 }, apiKey, appName: "[DEFAULT]" })), { apiKey, uid, email, token });
    from = hits.length;
    const checkoutUrl = origin + "/prison-education/checkout/?categoryId=prison-education&productId=prison-education-basic";
    await page.goto(checkoutUrl, { waitUntil: "load" });
    const pay = page.locator("button:visible").filter({ hasText: /결제하기$|^바로 결제$|필수동의 확인 후 결제/ }).last();
    await until(async () => await pay.count() > 0 && await pay.isEnabled());
    const fields = page.locator("#prison-application-fields");
    await fields.locator("select").first().selectOption({ index: 1 });
    for (const sel of await fields.locator("fieldset select").all()) await sel.selectOption({ index: 1 });
    const fill = { "신청자 성명": "비공개시험", "신청자 연락처": "01012345678", "신청자 이메일": email, "교육생 성명": "비공개교육생", "교육생 생년월일": "1990-01-01",
      "수용시설명": "비공개구치소", "수용번호": "1234", "재판 예정일": "2027-02-01", "자료 제출 희망일": "2027-01-20", "수령인 성명": "비공개시험", "수령 주소": "서울시 비공개로 1", "수령처 연락처": "01012345678",
      "수령인 이메일": email, "수령인 연락처": "01012345678" };
    for (const [label, value] of Object.entries(fill)) await fields.getByLabel(label, { exact: true }).fill(value);
    await fields.locator('input[type="checkbox"]').check();
    const pv = hits.slice(from).filter((h) => h.path === "/b" && !h.trans);
    expect("prison checkout page view reported as /checkout/", pv.some((h) => h.u === origin + "/checkout/"), JSON.stringify(pv.map((h) => h.u)));
    for (const box of await page.locator('[data-required-agreements="true"] input[type="checkbox"]').all()) if (!(await box.isChecked())) await box.check();
    expect("no begin_checkout before the pay button", conversions(from).length === 0);
    await pay.click();
    const close = page.getByRole("button", { name: "추천 안내를 닫고 기존 과정으로 결제하기" });
    await until(async () => state.orders > 0 || await close.isVisible());
    if (await close.isVisible()) {
      await close.click();
      if (!(await until(() => state.orders > 0, 3000))) await pay.click();
    }
    const opened = await until(() => page.evaluate(() => Boolean(window.__portone)));
    expect("payment window requested after one order", opened && state.orders === 1, opened ? "" : (await page.locator('[role="alert"]').allInnerTexts()).join(" ").slice(0, 200));
    await until(() => conversions(from).length > 0, 5000);
    const start = conversions(from);
    expect("begin_checkout sent once", start.length === 1 && start[0].type === "begin_checkout" && start[0].t === "conv" && start[0].u === origin + "/checkout/", JSON.stringify(start));
    expect("prison order created with a prison payment number", (await page.evaluate(() => window.__portone || "")).startsWith("prison-"));
    expect("Google begin_checkout kept", await page.evaluate(() => (window.dataLayer || []).filter((e) => e[0] === "event" && e[1] === "begin_checkout").length === 1));
    expect("checkout address restored", page.url().includes("/prison-education/checkout/"));

    const paymentId = await page.evaluate(() => window.__portone) || "missing";
    from = hits.length;
    await page.goto(`${origin}/prison-education/payment/success/?paymentId=${paymentId}&categoryId=prison-education&productId=prison-education-basic`, { waitUntil: "load" });
    await until(() => conversions(from).length > 0);
    await settle();
    const bought = conversions(from);
    expect("purchase sent once with the paid amount", bought.length === 1 && bought[0].type === "purchase" && bought[0].value === String(amount) && bought[0].id === sha("o" + paymentId) && bought[0].u === origin + "/payment/success/", JSON.stringify(bought));
    expect("Google Ads purchase conversion kept", await page.evaluate(() => (window.dataLayer || []).filter((e) => e[0] === "event" && e[1] === "conversion").length === 1));
    from = hits.length;
    const confirmed = state.confirms;
    await page.reload({ waitUntil: "load" });
    await until(() => state.confirms > confirmed && hits.length > from);
    await settle();
    expect("reload sends no second purchase", conversions(from).length === 0);

    await page.goto(origin + "/privacy-policy/", { waitUntil: "load" });
    await until(async () => (await sdk()).wcs === "object", 10000);
    await page.getByRole("button", { name: "측정 거부" }).click();
    from = hits.length;
    await page.goto(origin + "/", { waitUntil: "load" });
    await settle();
    expect("refusal on the privacy page stops all Naver requests", hits.length === from && (await sdk()).wcs === "undefined");
    const sent = decodeURIComponent(JSON.stringify(hits)) + notes.join(" ");
    expect("no course, payment or member details sent", !/prison|navercheck|privateU|비공개|01012345678|1990-01-01/.test(sent.replace(/wcslog|"tl":"[^"]*"/g, "")) && !(paymentId !== "missing" && sent.includes(paymentId)), `${hits.length} requests`);
    expect("no page errors", errors.length === 0, errors.join(" | ").slice(0, 400));
  } catch (error) { expect("run completed", false, String(error).slice(0, 600)); }
  if (failures.length && process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/naver-${profile}.png` }).catch(() => {});
  await context.close();
  return failures.length;
}

const browser = await chromium.launch({ executablePath: process.env.RESETEDU_CHROMIUM, args: ["--no-sandbox"] });
let failed = 0;
try { failed = (await Promise.all(["desktop", "mobile"].map((profile) => check(browser, profile)))).reduce((a, b) => a + b, 0); }
finally { await browser.close(); }
console.log(failed ? `FAILED ${failed}` : "ALL PASSED");
process.exit(failed ? 1 : 0);

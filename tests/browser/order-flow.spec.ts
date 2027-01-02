import { expect, test, type Page } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";

// Login, sign-up, order and payment result screens. The member, Firestore, the API and the payment window are all
// local fakes: no account is made, no payment is requested and nothing reaches production.
const uid = "order-flow-fixture";
const email = "order-flow@example.invalid";
const orderPath = "/checkout/order/?categoryId=dui&productId=dui-cbt-basic";
const shots = process.env.RESETEDU_FLOW_SHOTS;

type Fields = Record<string, unknown>;
type Options = {
  signedIn?: boolean;
  profile?: Fields | null;
  payment?: { code?: string; message?: string };
  confirm?: Fields;
  naverPrefill?: Fields;
  /** How the PortOne script answers: the first n downloads fail, or the window never opens. */
  sdkFailures?: number;
  windowHangs?: boolean;
  /** What the server says about an earlier payment. */
  earlier?: string;
  orderDelay?: number;
  profileFails?: boolean;
  /** The account is made, then the next step fails this many times. */
  failAfterAccount?: number;
};
const fullProfile = { fullName: "김시험", realName: "김시험", dateOfBirth: "1990-01-01", birthDate: "1990-01-01", phoneNumber: "010-1234-5678", email };

const encodeFields = (value: Fields): Fields => Object.fromEntries(Object.entries(value).map(([key, item]) => [key, item === null ? { nullValue: null } : typeof item === "object" ? { mapValue: { fields: encodeFields(item as Fields) } } : { stringValue: String(item) }]));

async function setup(page: Page, options: Options = {}) {
  loadEnvConfig(process.cwd());
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || readFileSync("lib/firebase/client.ts", "utf8").match(/apiKey: "([^"]+)"/)?.[1];
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const seconds = Math.floor(Date.now() / 1000);
  const token = [encode({ alg: "none", typ: "JWT" }), encode({ sub: uid, user_id: uid, email, email_verified: true, iat: seconds, exp: seconds + 3600, auth_time: seconds, firebase: { sign_in_provider: "password" } }), "fixture"].join(".");
  if (options.signedIn) {
    await page.addInitScript(({ apiKey, uid, email, token }) => {
      localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
        uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
        stsTokenManager: { refreshToken: "fixture", accessToken: token, expirationTime: Date.now() + 3600000 }, apiKey, appName: "[DEFAULT]",
      }));
    }, { apiKey, uid, email, token });
  }

  const log = { orders: [] as Fields[], ledger: [] as Fields[], writes: [] as Fields[], signUps: 0, sdk: 0, statusChecks: 0, attempts: [] as Fields[], payments: async () => page.evaluate(() => JSON.parse(sessionStorage.getItem("fixture:payments") || "[]")) };
  // Minimal Firestore: answers document reads from memory and accepts writes.
  const documents: Record<string, Fields> = {};
  type Session = { kind: string; queue: unknown[]; id: number; sid: string; wake?: () => void };
  const sessions: Record<string, Session> = {};
  let sessionCount = 0;
  let failures = 0;
  const push = (session: Session, message: unknown) => { session.queue.push([++session.id, [message]]); session.wake?.(); };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handle = (session: Session, message: any) => {
    const time = new Date().toISOString();
    if (session.kind === "Listen") {
      if (message.removeTarget) push(session, { targetChange: { targetChangeType: "REMOVE", targetIds: [message.removeTarget] } });
      if (!message.addTarget) return;
      const target = message.addTarget.targetId;
      push(session, { targetChange: { targetChangeType: "ADD", targetIds: [target] } });
      for (const name of message.addTarget.documents?.documents || []) {
        if (!documents[name] && options.profile && name.endsWith("/users/" + uid)) documents[name] = encodeFields(options.profile);
        push(session, documents[name]
          ? { documentChange: { document: { name, fields: documents[name], createTime: time, updateTime: time }, targetIds: [target] } }
          : { documentDelete: { document: name, readTime: time, removedTargetIds: [target] } });
      }
      push(session, { targetChange: { targetChangeType: "CURRENT", targetIds: [target], resumeToken: "AA==", readTime: time } });
      push(session, { targetChange: { targetChangeType: "NO_CHANGE", targetIds: [], resumeToken: "AA==", readTime: time } });
    } else if (!message.writes) push(session, { streamId: "1", streamToken: "AA==" });
    else {
      for (const write of message.writes) {
        if (!write.update) continue;
        documents[write.update.name] = { ...documents[write.update.name], ...write.update.fields };
        if (write.update.name.endsWith("/users/" + uid)) log.writes.push(write.update.fields || {});
      }
      push(session, { streamId: "1", streamToken: "AA==", writeResults: message.writes.map((write: { updateTransforms?: unknown[] }) => ({ updateTime: time, transformResults: (write.updateTransforms || []).map(() => ({ timestampValue: time })) })), commitTime: time });
    }
  };

  await page.route((url) => url.hostname !== "localhost", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { "access-control-allow-origin": request.headers().origin || "*", "access-control-allow-headers": request.headers()["access-control-request-headers"] || "*", "access-control-allow-credentials": "true", "access-control-expose-headers": "*", "access-control-allow-methods": "*" };
    try {
      if (request.method() === "OPTIONS") return await route.fulfill({ status: 204, headers });
      if (url.hostname === "cdn.portone.io") {
        log.sdk += 1;
        if (log.sdk <= (options.sdkFailures || 0)) return await route.abort();
        if (options.windowHangs) return await route.fulfill({ headers, contentType: "text/javascript", body: `window.PortOne={requestPayment:(o)=>{const k="fixture:payments";sessionStorage.setItem(k,JSON.stringify([...JSON.parse(sessionStorage.getItem(k)||"[]"),o]));return new Promise(()=>{})}}` });
        return await route.fulfill({ headers, contentType: "text/javascript", body: `window.PortOne={requestPayment:async(o)=>{const k="fixture:payments";sessionStorage.setItem(k,JSON.stringify([...JSON.parse(sessionStorage.getItem(k)||"[]"),o]));return {paymentId:o.paymentId,...${JSON.stringify(options.payment || {})}}}};` });
      }
      if (url.hostname === "firestore.googleapis.com") {
        if (options.profileFails) return await route.fulfill({ status: 403, headers, json: { error: { code: 403, status: "PERMISSION_DENIED" } } });
        const text = { ...headers, "content-type": "text/plain" };
        const frame = (value: unknown) => { const body = JSON.stringify(value); return `${body.length}\n${body}`; };
        if (request.method() === "POST") {
          const messages = [...new URLSearchParams(request.postData() || "")].filter(([key]) => key.endsWith("___data__")).map(([, value]) => JSON.parse(value));
          let session = sessions[url.searchParams.get("SID") || ""];
          const fresh = !session;
          if (fresh) { const sid = "s" + ++sessionCount; session = sessions[sid] = { kind: url.pathname.includes("/Listen/") ? "Listen" : "Write", queue: [], id: 0, sid }; }
          if (url.searchParams.get("TYPE") === "terminate") return await route.fulfill({ headers: text, body: "" });
          messages.forEach((message) => handle(session, message));
          return await route.fulfill({ headers: text, body: fresh ? frame([[0, ["c", session.sid, "", 8, 12, 30000]]]) : frame([1, session.id, 0]) });
        }
        const session = sessions[url.searchParams.get("SID") || ""];
        if (!session) return await route.fulfill({ headers: text, body: "" });
        // As the real service does: whatever the page has not confirmed (AID) is sent again.
        session.queue = session.queue.filter((item) => (item as [number])[0] > Number(url.searchParams.get("AID") || 0));
        if (!session.queue.length) await Promise.race([new Promise<void>((resolve) => { session.wake = resolve; }), new Promise((resolve) => setTimeout(resolve, 15000))]);
        const queued = session.queue.slice();
        return await route.fulfill({ headers: text, body: frame(queued.length ? queued : [[++session.id, ["noop"]]]) });
      }
      if (url.pathname.endsWith("accounts:lookup")) return await route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
      if (/accounts:update/.test(url.pathname) && failures < (options.failAfterAccount || 0)) { failures += 1; return await route.fulfill({ status: 400, headers, json: { error: { code: 400, message: "INTERNAL" } } }); }
      if (/accounts:(sign|update)/.test(url.pathname)) {
        if (/signUp|CustomToken/.test(url.pathname)) log.signUps += 1;
        return await route.fulfill({ headers, json: { idToken: token, refreshToken: "fixture", expiresIn: "3600", localId: uid, email } });
      }
      if (url.pathname === "/api/enrollments/me") return await route.fulfill({ headers, json: { enrollments: [], access: false } });
      if (url.pathname.endsWith("/api/payments/portone-order")) { log.orders.push(request.postDataJSON()); if (options.orderDelay) await new Promise((resolve) => setTimeout(resolve, options.orderDelay)); return await route.fulfill({ headers, json: { ok: true } }); }
      if (url.pathname.endsWith("/api/payments/portone-status")) { log.statusChecks += 1; return await route.fulfill({ headers, json: { state: options.earlier || "none" } }); }
      if (url.pathname.endsWith("/api/payments/attempt-event")) { log.attempts.push(request.postDataJSON()); return await route.fulfill({ headers, json: { ok: true } }); }
      if (url.pathname.endsWith("/api/payments/confirm")) return await route.fulfill({ headers, json: { paymentId: request.postDataJSON().paymentId, courseId: "dui-cbt-basic", productId: "dui-cbt-basic", courseTitle: "음주운전 재범방지교육 기본 수료과정", totalAmount: 49000, paymentStatus: "paid", accessStatus: "active", method: "CARD", ...options.confirm } });
      if (url.pathname.endsWith("/api/ledger/member-event")) { log.ledger.push(request.postDataJSON()); return await route.fulfill({ headers, json: { ok: true } }); }
      if (/naver/i.test(url.pathname) && url.pathname.startsWith("/api/")) return await route.fulfill({ headers, json: { ok: true, complete: false, prefill: options.naverPrefill || {} } });
      return await route.abort();
    } catch { /* the page moved on while a long poll was open */ }
  });
  return log;
}

async function check(page: Page, name: string) {
  const problems = await page.evaluate(() => {
    const visible = (element: Element) => (element as HTMLElement).offsetParent !== null;
    const main = document.querySelector("main")!;
    const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize);
    return [
      ...(document.documentElement.scrollWidth > innerWidth ? [`overflow ${document.documentElement.scrollWidth - innerWidth}`] : []),
      ...[...main.querySelectorAll("*")].filter((element) => visible(element) && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()) && size(element) < 14.95).map((element) => `small ${size(element)} ${element.textContent!.slice(0, 20)}`),
      ...[...main.querySelectorAll("input:not([type=checkbox]):not([type=radio]), select")].filter((element) => visible(element) && (element.getBoundingClientRect().height < 57.5 || size(element) < 17.95)).map((element) => `input ${element.id} ${element.getBoundingClientRect().height} ${size(element)}`),
      ...[...main.querySelectorAll("button")].filter((element) => visible(element) && element.getBoundingClientRect().height < 47.5).map((element) => `button ${element.textContent} ${element.getBoundingClientRect().height}`),
      ...(main.querySelectorAll("h1").length === 1 ? [] : [`h1 ${main.querySelectorAll("h1").length}`]),
    ];
  });
  if (shots) await page.screenshot({ path: `${shots}/${name}-${page.viewportSize()!.width}.png`, fullPage: true });
  expect(problems).toEqual([]);
}

async function readyOrder(page: Page) {
  await page.goto(orderPath, { waitUntil: "domcontentloaded" });
  await expect(page.getByText("김시험").first()).toBeVisible({ timeout: 30_000 });
}
/** The first press may offer the next course; keeping the chosen one goes straight on to the payment. */
async function pay(page: Page, label: string) {
  const button = page.getByRole("button", { name: label });
  await button.click();
  const dialog = page.getByRole("dialog");
  if (await dialog.count()) { await dialog.getByRole("button").last().click(); }
}

test("a visitor who chose a course signs up and lands on that order", async ({ page }) => {
  const log = await setup(page);
  await page.goto(orderPath, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("이제 결제만 남았어요", { timeout: 30_000 });
  await expect(page.getByLabel("선택하신 교육과정")).toContainText("49,000원");
  await expect(page.getByRole("tab", { name: "처음이에요" })).toHaveAttribute("aria-selected", "true");
  for (const box of await page.getByRole("checkbox").all()) await expect(box).not.toBeChecked();
  await check(page, "signup");
  await page.getByRole("button", { name: "가입하고 결제하러 가기" }).click();
  for (const field of ["realName", "dateOfBirth", "phoneNumber", "email", "password", "agreements"]) await expect(page.locator(`#auth-${field}-error`)).toBeVisible();
  await expect(page.locator("#auth-realName")).toBeFocused();
  await check(page, "signup-errors");
  await page.getByLabel("이름", { exact: true }).fill("김시험");
  await page.getByLabel("생년월일 8자리").fill("19901332");
  await page.getByLabel("휴대폰 번호").fill("01012345678");
  await page.getByLabel("이메일", { exact: true }).fill(email);
  await page.locator("#auth-password").fill("test-pass-123");
  await page.getByRole("button", { name: "비밀번호 보기" }).click();
  await expect(page.locator("#auth-password")).toHaveAttribute("type", "text");
  await page.getByLabel("필수 약관 전체 동의").check();
  await page.getByRole("button", { name: "가입하고 결제하러 가기" }).click();
  await expect(page.locator("#auth-dateOfBirth-error")).toHaveText("숫자 8자리로 적어 주세요. 예: 19900101");
  expect(log.signUps).toBe(0);
  await page.getByLabel("생년월일 8자리").fill("19900101");
  await page.getByRole("button", { name: "가입하고 결제하러 가기" }).click();
  await expect(page).toHaveURL(/\/checkout\/order\/\?categoryId=dui&productId=dui-cbt-basic/, { timeout: 30_000 });
  await expect(page.getByText("김시험").first()).toBeVisible({ timeout: 30_000 });
  expect(log.signUps).toBe(1);
});

test("a sign-up cut off after the account was made finishes the same account", async ({ page }) => {
  const log = await setup(page, { failAfterAccount: 1 });
  await page.goto("/signup/?next=" + encodeURIComponent(orderPath), { waitUntil: "domcontentloaded" });
  await page.getByLabel("이름", { exact: true }).fill("김시험");
  await page.getByLabel("생년월일 8자리").fill("19900101");
  await page.getByLabel("휴대폰 번호").fill("01012345678");
  await page.getByLabel("이메일", { exact: true }).fill(email);
  await page.locator("#auth-password").fill("test-pass-123");
  await page.getByLabel("필수 약관 전체 동의").check();
  const submit = page.getByRole("button", { name: "가입하고 결제하러 가기" });
  await submit.click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(submit).toBeEnabled();
  await expect(page.getByLabel("필수 약관 전체 동의")).toBeChecked();
  await submit.click();
  await expect(page).toHaveURL(/\/checkout\/order\//, { timeout: 30_000 });
  await expect(page.getByText("김시험").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#checkout-birth-date")).toHaveValue("1990-01-01");
  expect(log.signUps).toBe(1);
  expect(log.writes.some((fields) => JSON.stringify(fields.termsAccepted) === '{"booleanValue":true}')).toBe(true);
});

test("a next address that leaves the site is ignored", async ({ page }) => {
  await setup(page, { signedIn: true, profile: fullProfile });
  await page.goto("/login/?next=" + encodeURIComponent("/\t/evil.example/"), { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("회원정보", { timeout: 30_000 });
  expect(new URL(page.url()).hostname).toBe("localhost");
});

test("an existing member logs in and lands on the chosen order", async ({ page }) => {
  await setup(page, { profile: fullProfile });
  await page.goto("/login/?next=" + encodeURIComponent(orderPath), { waitUntil: "domcontentloaded" });
  await page.getByRole("tab", { name: "가입했어요" }).click();
  await check(page, "login");
  await page.getByLabel("이메일", { exact: true }).fill(email);
  await page.locator("#auth-password").fill("test-pass-123");
  await page.getByRole("button", { name: "로그인하고 결제하러 가기" }).click();
  await expect(page).toHaveURL(/\/checkout\/order\//, { timeout: 30_000 });
  await expect(page.getByText("김시험").first()).toBeVisible({ timeout: 30_000 });
});

test("login without a chosen course shows only 로그인", async ({ page }) => {
  await setup(page);
  await page.goto("/login/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("로그인");
  await expect(page.getByLabel("선택하신 교육과정")).toHaveCount(0);
});

test("Naver sign-up asks only for what Naver did not give, then opens the order", async ({ page }) => {
  await setup(page, { naverPrefill: { name: "김시험", birthDate: "", phone: "010-1234-5678", email } });
  await page.addInitScript((next) => {
    if (location.pathname !== "/auth/naver/" || sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("resetedu:naver-login-nonce", JSON.stringify({ nonce: "n1", at: Date.now() }));
    sessionStorage.setItem("resetedu:naver-login", "nonce=n1&token=t&profile=p&next=" + encodeURIComponent(next));
  }, orderPath);
  await page.goto("/auth/naver/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#naver-birthDate")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#naver-name")).toHaveCount(0);
  await expect(page.locator("#naver-phone")).toHaveCount(0);
  await check(page, "naver");
  await page.locator("#naver-birthDate").fill("19900101");
  await page.getByLabel("필수 약관 전체 동의").check();
  await page.getByRole("button", { name: "가입하고 결제하러 가기" }).click();
  await expect(page).toHaveURL(/\/checkout\/order\/\?categoryId=dui&productId=dui-cbt-basic/, { timeout: 30_000 });
});

for (const [method, label, code] of [["신용/체크카드", "49,000원 결제하기", "CARD"], ["무통장 입금", "49,000원 입금 계좌 받기", "VIRTUAL_ACCOUNT"], ["실시간 계좌이체", "49,000원 결제하기", "TRANSFER"]]) {
  test(`order by ${method}: one order, one payment window, the right result`, async ({ page }) => {
    const deposit = code === "VIRTUAL_ACCOUNT";
    const log = await setup(page, { signedIn: true, profile: fullProfile, confirm: deposit ? { paymentStatus: "awaiting_deposit", accessStatus: "pending", method: "VIRTUAL_ACCOUNT", virtualAccount: { bank: "SHINHAN", accountNumber: "56212345678901", remitteeName: "시험예금주", remitterName: "김시험", expiredAt: "2099-01-01T00:00:00.000Z" } } : {} });
    await readyOrder(page);
    await expect(page.getByRole("radio", { name: /신용\/체크카드/ })).toBeChecked();
    await expect(page.locator("#checkout-agree-all")).not.toBeChecked();
    await page.getByRole("radio", { name: new RegExp(method) }).check();
    if (!deposit) await check(page, "order-" + code);
    await pay(page, label);
    await expect(page.getByText("필수 동의 항목을 체크해 주세요.")).toBeVisible();
    expect(log.orders).toHaveLength(0);
    await page.getByLabel("모두 확인하고 동의합니다").check();
    await page.getByRole("button", { name: label }).dblclick();
    await expect(page).toHaveURL(/\/payment\/success/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(deposit ? "입금할 계좌가 나왔습니다" : "결제가 끝났습니다", { timeout: 30_000 });
    expect(log.orders).toHaveLength(1);
    expect(log.writes.some((fields) => "dateOfBirth" in fields)).toBe(false);
    expect(log.orders[0]).toMatchObject({ amount: 49000, productId: "dui-cbt-basic", certificateName: "김시험", certificateBirthDate: "1990-01-01", paymentMethod: code });
    const payments = await log.payments();
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({ totalAmount: 49000, payMethod: code });
    if (deposit) {
      for (const text of ["신한은행", "56212345678901", "시험예금주", "49,000원"]) await expect(page.locator("main")).toContainText(text);
      await expect(page.getByRole("button", { name: "계좌번호 복사하기" })).toBeVisible();
      await expect(page.getByRole("link", { name: "첫 강의 듣기" })).toHaveCount(0);
    } else {
      await expect(page.getByRole("link", { name: "첫 강의 듣기" })).toHaveAttribute("href", /course-room/);
      await expect(page.getByRole("link", { name: "내 강의실로 가기" })).toBeVisible();
    }
    await check(page, "result-" + code);
  });
}

test("a cancelled payment keeps the order and method on the page and frees the button", async ({ page }) => {
  const log = await setup(page, { signedIn: true, profile: fullProfile, payment: { code: "FAILURE_TYPE_PG", message: "사용자가 결제를 취소했습니다." } });
  await readyOrder(page);
  await page.getByRole("radio", { name: /무통장 입금/ }).check();
  await page.getByLabel("모두 확인하고 동의합니다").check();
  await pay(page, "49,000원 입금 계좌 받기");
  await expect(page.locator("main")).toContainText("결제를 취소했어요. 고른 교육은 그대로 있어요.", { timeout: 30_000 });
  await expect(page).toHaveURL(/\/checkout\/order\/\?categoryId=dui&productId=dui-cbt-basic/);
  await expect(page.getByRole("radio", { name: /무통장 입금/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "49,000원 입금 계좌 받기" })).toBeEnabled();
  await check(page, "cancelled");
  // The next try uses a new payment number and does not need the state of the cancelled one.
  await page.getByRole("button", { name: "49,000원 입금 계좌 받기" }).click();
  await expect.poll(async () => new Set((await log.payments()).map((payment: Fields) => payment.paymentId)).size).toBe(2);
  expect(log.statusChecks).toBe(0);
  expect(JSON.stringify(log.attempts)).toContain("cancelled");
});

test("missing name and birth date are asked once and saved before the payment", async ({ page }) => {
  const log = await setup(page, { signedIn: true, profile: { email, phoneNumber: null } });
  await page.goto(orderPath, { waitUntil: "domcontentloaded" });
  await page.locator("#checkout-name").fill("김시험", { timeout: 30_000 });
  await page.getByLabel("모두 확인하고 동의합니다").check();
  await pay(page, "49,000원 결제하기");
  await expect(page.locator("#checkout-birth-date-error")).toBeVisible();
  await page.locator("#checkout-birth-date").fill("19900101");
  await check(page, "order-missing");
  await page.getByRole("button", { name: "49,000원 결제하기" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("결제가 끝났습니다", { timeout: 30_000 });
  expect(log.orders).toHaveLength(1);
  expect(log.orders[0]).toMatchObject({ certificateName: "김시험", certificateBirthDate: "1990-01-01" });
});

test("the sign-up birth date is filled in; a correction in that field is saved and used by the payment", async ({ page }) => {
  const log = await setup(page, { signedIn: true, profile: { ...fullProfile, certificateIdentity: { realName: "김시험", dateOfBirth: "1990-01-01" } } });
  await readyOrder(page);
  const field = page.locator("#checkout-birth-date");
  await expect(field).toHaveValue("1990-01-01");
  await expect(page.getByRole("button", { name: /고치기/ })).toHaveCount(0);
  await check(page, "order-birth");
  await page.getByLabel("모두 확인하고 동의합니다").check();
  await field.fill("19910230");
  await pay(page, "49,000원 결제하기");
  await expect(page.locator("#checkout-birth-date-error")).toBeVisible();
  expect(log.orders).toHaveLength(0);
  await field.fill("19910203");
  const before = log.writes.length;
  await page.getByRole("button", { name: "49,000원 결제하기" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("결제가 끝났습니다", { timeout: 30_000 });
  const saved = log.writes.slice(before).find((fields) => "dateOfBirth" in fields)!;
  expect(Object.keys(saved).sort()).toEqual(["birthDate", "certificateIdentity", "dateOfBirth"]);
  expect(JSON.stringify(saved)).toContain("1991-02-03");
  expect(JSON.stringify(saved)).not.toContain("김시험");
  expect(log.orders).toHaveLength(1);
  expect(log.orders[0]).toMatchObject({ certificateName: "김시험", certificateBirthDate: "1991-02-03" });
  await expect.poll(() => log.ledger.length).toBeGreaterThan(0);
});

test("family course lists every plan and asks for the family details", async ({ page }) => {
  const log = await setup(page, { signedIn: true, profile: fullProfile });
  await readyOrder(page);
  await page.getByRole("radio", { name: /255,000원/ }).check();
  await expect(page.locator("#family-fields")).toBeVisible();
  await check(page, "order-family");
  await page.getByLabel("모두 확인하고 동의합니다").check();
  await page.getByRole("button", { name: "255,000원 결제하기" }).click();
  await expect(page.getByText("교육을 들을 가족 정보를 모두 적어 주세요.")).toBeVisible();
  expect(log.orders).toHaveLength(0);
});

test("the order screen fits every width, also with the text at 200%", async ({ page }) => {
  await setup(page, { signedIn: true, profile: fullProfile });
  await readyOrder(page);
  for (const zoom of [100, 200]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = size + "%"; }, zoom);
    for (const width of [360, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px at ${zoom}%`).toBeLessThanOrEqual(0);
    }
  }
});

test("the pay button says it is preparing, and the script download is tried again by itself", async ({ page }) => {
  const log = await setup(page, { signedIn: true, profile: fullProfile, sdkFailures: 1 });
  await readyOrder(page);
  await expect(page.getByRole("button", { name: "49,000원 결제하기" })).toBeEnabled({ timeout: 30_000 });
  expect(log.sdk).toBe(2);
});

test("a blocked payment script shows a retry that works, without reloading", async ({ page }) => {
  await setup(page, { signedIn: true, profile: fullProfile, sdkFailures: 2 });
  await readyOrder(page);
  await expect(page.locator("main")).toContainText("결제 준비를 하지 못했어요", { timeout: 30_000 });
  await check(page, "sdk-blocked");
  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect(page.getByRole("button", { name: "49,000원 결제하기" })).toBeEnabled({ timeout: 30_000 });
});

test("a profile that cannot be read offers a retry and never sends the member to the login page", async ({ page }) => {
  await setup(page, { signedIn: true, profileFails: true });
  await page.goto(orderPath, { waitUntil: "domcontentloaded" });
  await expect(page.locator("main")).toContainText("회원정보를 불러오지 못했어요", { timeout: 40_000 });
  await expect(page).toHaveURL(/\/checkout\/order/);
});

for (const [earlier, expected] of [["none", 2], ["paid", 1], ["processing", 1]] as const) {
  test(`a window that never opens: guidance after 8 seconds, and the retry when the earlier payment is ${earlier}`, async ({ page }) => {
    const log = await setup(page, { signedIn: true, profile: fullProfile, windowHangs: true, earlier });
    await readyOrder(page);
    await page.getByLabel("모두 확인하고 동의합니다").check();
    await pay(page, "49,000원 결제하기");
    await expect(page.getByRole("button", { name: "결제창 여는 중" })).toBeDisabled();
    const panel = page.locator("#payment-stalled");
    await expect(panel).toContainText("결제창을 열지 못했어요. 다시 시도해 주세요.", { timeout: 12_000 });
    await expect(panel.getByRole("button", { name: "다른 결제수단" })).toBeVisible();
    await expect(panel.getByRole("link", { name: /010-7727-8619/ })).toBeVisible();
    await check(page, "stalled");
    await panel.getByRole("button", { name: "다시 시도" }).click();
    if (earlier === "paid") await expect(page).toHaveURL(/\/payment\/success\/\?paymentId=pay/, { timeout: 30_000 });
    else if (earlier === "processing") await expect(panel).toContainText("아직 처리되고 있어요");
    else await expect.poll(async () => (await log.payments()).length).toBe(2);
    expect(log.statusChecks).toBe(1);
    expect(log.orders).toHaveLength(expected);
    expect(JSON.stringify(log.attempts)).not.toMatch(/김시험|010-?1234|1990|order-flow@/);
  });
}

test("the payment window is requested soon after the press", async ({ page }) => {
  const log = await setup(page, { signedIn: true, profile: fullProfile, windowHangs: true, orderDelay: 400 });
  await readyOrder(page);
  await page.getByLabel("모두 확인하고 동의합니다").check();
  await pay(page, "49,000원 결제하기");
  await expect.poll(() => log.attempts.length).toBeGreaterThan(0);
  const { stages } = log.attempts[0] as { stages: Record<string, number> };
  expect(stages.window_requested - stages.click).toBeLessThan(1000);
});

test("the support number is right under the pay button and the login page is not blank before it is ready", async ({ page, browser }) => {
  await setup(page, { signedIn: true, profile: fullProfile });
  await readyOrder(page);
  await expect(page.getByRole("button", { name: "49,000원 결제하기" }).locator("xpath=following-sibling::p[1]")).toHaveText("결제창이 안 뜨거나 오류가 있으면 고객센터 010-7727-8619로 연락해 주세요.");
  const context = await browser.newContext({ javaScriptEnabled: false });
  const login = await context.newPage();
  await login.goto("http://localhost:4321/login/");
  await expect(login.locator("main")).toContainText("로그인 화면을 준비하고 있습니다");
  await context.close();
});

for (const earlier of ["paid", "none"]) {
  test(`coming back to the order page after an unseen payment that is ${earlier}`, async ({ page }) => {
    const log = await setup(page, { signedIn: true, profile: fullProfile, earlier });
    await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("resetedu:pending-portone-order", JSON.stringify({ paymentId: "payearlier1", categoryId: "dui", productId: "dui-cbt-basic", courseId: "dui-prevention-basic", amount: 49000 })); } });
    await page.goto(orderPath, { waitUntil: "domcontentloaded" });
    if (earlier === "paid") await expect(page).toHaveURL(/\/payment\/success\/\?paymentId=payearlier1/, { timeout: 30_000 });
    else {
      await expect.poll(() => page.evaluate(() => localStorage.getItem("resetedu:pending-portone-order")), { timeout: 30_000 }).toBeNull();
      await expect(page).toHaveURL(/\/checkout\/order/);
    }
    expect(log.orders).toHaveLength(0);
  });
}

for (const [name, price, productId] of [["심화이수과정", 99000, "dui-cbt-advanced"], ["심리상담 종합과정", 219000, "dui-cbt-counseling"], ["기본 수료과정", 49000, "dui-cbt-basic"]] as const) {
  test(`the plan chosen on the home page is the one ordered and paid: ${name}`, async ({ page }) => {
    const won = `${price.toLocaleString("ko-KR")}원`;
    // The fake payment window stays open, so the page does not move on while its request is read.
    const log = await setup(page, { signedIn: true, profile: fullProfile, windowHangs: true });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.locator("#pick").getByRole("radio", { name: "음주운전", exact: true }).check();
    await page.locator("#pick").getByRole("radio", { name: `${name} ${won}` }).check();
    await page.locator("#pick").getByRole("link", { name: `${name} ${won} 신청하기` }).click();
    await expect(page).toHaveURL(new RegExp(`/checkout/order/\\?categoryId=dui&productId=${productId}$`), { timeout: 30_000 });
    await expect(page.getByText("김시험").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("main")).toContainText(name);
    await expect(page.locator("main")).toContainText(won);
    for (const box of await page.locator("main").getByRole("checkbox").all()) await box.check();
    await pay(page, `${won} 결제하기`);
    await expect.poll(async () => (await log.payments()).length).toBe(1);
    const [request] = await log.payments();
    expect(request.totalAmount).toBe(price);
    expect(log.orders[0]).toMatchObject({ productId });
  });
}

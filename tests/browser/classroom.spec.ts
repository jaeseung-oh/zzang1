import { expect, test, type Page } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";
import { getCourseModules } from "../../lib/course/catalog";
import { preventionDocumentApplyInfo, preventionDocumentCategoryLabels, preventionDocuments, type PreventionDocumentCategory } from "../../lib/course/prevention-documents";
import { getSubmissionBody } from "../../lib/documents/submission-body";

// My classroom, lesson, certificate and written-document screens with a fictional member.
// Firestore, sign-in, the API and the video are local fakes; nothing reaches production.
const uid = "classroom-fixture";
const email = "classroom@example.invalid";
const shots = process.env.RESETEDU_FLOW_SHOTS;
type Fields = Record<string, unknown>;
const profile = { fullName: "김시험", realName: "김시험", dateOfBirth: "1990-01-01", birthDate: "1990-01-01", phoneNumber: "010-1234-5678", email };
const paid = (courseId: string, productTitle: string, purchasedAt: string, extra: Fields = {}) => ({
  id: `${uid}_${courseId}`, userId: uid, uid, courseId, canonicalCourseId: courseId, productId: courseId, courseTitle: productTitle, productTitle, amount: 99000,
  status: "active", enrollmentStatus: "active", accessStatus: "active", paymentStatus: "paid", isActive: true, sourceType: "PAYMENT",
  paymentId: `pay-${courseId}`, purchasedAt, expiresAt: "2099-01-30T00:00:00.000Z", ...extra,
});
const fraud = getCourseModules("fraud-advanced");
const progressOf = (done: number, partial = 0) => ({
  uid, userId: uid, courseId: "fraud-advanced", isCompleted: done >= fraud.length, completedModuleCount: done, totalModuleCount: fraud.length,
  completionRate: Math.floor((done * 100 + partial) / fraud.length), lastLessonId: fraud[Math.min(done, fraud.length - 1)].id,
  moduleProgress: Object.fromEntries(fraud.map((module, index) => {
    const rate = index < done ? 100 : index === done ? partial : 0;
    return [module.id, { watchedSeconds: rate * 6, durationSeconds: 600, completionRate: rate, lastPlaybackPositionSeconds: rate * 6, isCompleted: rate >= 80 }];
  })),
});

const encodeValue = (item: unknown): Fields => item === null ? { nullValue: null } : typeof item === "boolean" ? { booleanValue: item } : typeof item === "number" ? { integerValue: String(item) }
  : typeof item === "object" ? { mapValue: { fields: encodeFields(item as Fields) } } : { stringValue: String(item) };
const encodeFields = (value: Fields): Fields => Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encodeValue(item)]));

type Options = { failRecord?: boolean; slowSaves?: boolean;  enrollments: ReturnType<typeof paid>[]; progress?: Fields[]; issued?: string[]; issue?: { status: number; json: Fields }; share?: boolean };

async function open(page: Page, path: string, options: Options) {
  loadEnvConfig(process.cwd());
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || readFileSync("lib/firebase/client.ts", "utf8").match(/apiKey: "([^"]+)"/)?.[1];
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const token = [encode({ alg: "none", typ: "JWT" }), encode({ sub: uid, user_id: uid, email, email_verified: true, iat: now, exp: now + 30 * 86400, auth_time: now, firebase: { sign_in_provider: "password", identities: {} } }), "x"].join(".");
  await page.addInitScript(({ apiKey, uid, email, token, share, ahead }) => {
    // The rule for certificates starts with purchases from 2026-12-28; a purchase in the future is not active, so the page's clock is after it.
    const RealDate = Date;
    window.Date = new Proxy(RealDate, {
      construct: (target, args) => args.length ? Reflect.construct(target, args) : new target(target.now() + ahead),
      get: (target, key) => key === "now" ? () => target.now() + ahead : Reflect.get(target, key),
    });
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }], createdAt: String(Date.parse("2026-12-20")),
      stsTokenManager: { refreshToken: "fixture", accessToken: token, expirationTime: Date.now() + 3600000 }, apiKey, appName: "[DEFAULT]",
    }));
    const record = window as unknown as { printed: number; shared: string[]; streamPlayer: unknown };
    record.printed = 0; record.shared = [];
    window.print = () => { record.printed += 1; };
    Object.defineProperty(navigator, "canShare", { configurable: true, value: share ? () => true : undefined });
    if (share) Object.defineProperty(navigator, "share", { configurable: true, value: async (data: { files: File[] }) => { record.shared.push(data.files[0].name + ":" + data.files[0].size); } });
    else { delete (Navigator.prototype as unknown as Fields).share; delete (Navigator.prototype as unknown as Fields).canShare; delete (navigator as unknown as Fields).canShare; }
    // The video player: the test moves the time, the page listens as it does to the real one.
    const listeners: Record<string, (() => void)[]> = {};
    const player = { currentTime: 0, duration: 600, paused: true, ended: false, play() { this.paused = false; this.fire("play"); }, addEventListener(name: string, run: () => void) { (listeners[name] ||= []).push(run); }, removeEventListener(name: string, run: () => void) { listeners[name] = (listeners[name] || []).filter((item) => item !== run); }, fire(name: string) { (listeners[name] || []).forEach((run) => run()); } };
    record.streamPlayer = player;
    (window as unknown as { Stream: unknown }).Stream = () => { setTimeout(() => player.fire("loadedmetadata"), 0); return player; };
  }, { apiKey, uid, email, token, share: options.share ?? false, ahead: Math.max(0, Date.parse("2026-12-29T12:00:00+09:00") - Date.now()) });

  const root = "projects/jaeseung-try-2-34973152-e44aa/databases/(default)/documents";
  const documents: Record<string, Fields> = { [`${root}/users/${uid}`]: encodeFields(profile) };
  for (const row of options.progress || []) documents[`${root}/courseProgress/${uid}_${row.courseId}`] = encodeFields(row);
  for (const id of options.issued || []) documents[`${root}/certificates/${id}`] = encodeFields({ uid, userId: uid, courseId: id.replace(uid + "_", "").replace(/_cbt.*/, ""), certificateNo: "20261201-0000000001", documentType: "completion" });
  const log = { records: documents, saves: [] as string[], names: [] as unknown[], outputs: [] as Fields[] };
  type Session = { kind: string; queue: unknown[]; id: number; sid: string; wake?: () => void };
  const sessions: Record<string, Session> = {};
  let count = 0;
  const push = (session: Session, message: unknown) => { session.queue.push([++session.id, [message]]); session.wake?.(); };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handle = (session: Session, message: any) => {
    const time = new Date().toISOString();
    if (session.kind === "Listen") {
      if (message.removeTarget) push(session, { targetChange: { targetChangeType: "REMOVE", targetIds: [message.removeTarget] } });
      if (!message.addTarget) return;
      const target = message.addTarget.targetId;
      push(session, { targetChange: { targetChangeType: "ADD", targetIds: [target] } });
      const query = message.addTarget.query?.structuredQuery;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const filters: any[] = !query?.where ? [] : query.where.fieldFilter ? [query.where.fieldFilter] : query.where.compositeFilter.filters.map((item: any) => item.fieldFilter);
      const wanted = (path: string) => filters.filter((item) => item.field.fieldPath === path).flatMap((item) => item.op === "IN" ? item.value.arrayValue.values : [item.value]).map((value) => value.stringValue);
      // As in firestore.rules: a list of certificates is refused unless the query names the owner and only readable document types.
      const types = wanted("documentType");
      const refusedList = query?.from[0].collectionId === "certificates" && !(wanted("uid").join() === uid && types.length && types.every((type) => ["completion", "course-certificate", "cbt-completion", "cbt-detail", "attendance"].includes(type)));
      // As in firestore.rules: a lesson record or certificate that does not exist cannot be read by its id, only looked for in a list.
      const missing = message.addTarget.documents?.documents.some((name: string) => /\/(courseProgress|certificates)\//.test(name) && !documents[name]);
      if (missing || refusedList || (options.failRecord && query?.from[0].collectionId === "courseProgress")) {
        push(session, { targetChange: { targetChangeType: "REMOVE", targetIds: [target], cause: { code: 7, message: "refused" } } });
        return;
      }
      const names = query
        ? Object.keys(documents).filter((name) => name.includes(`/${query.from[0].collectionId}/`) && filters.every((item) => wanted(item.field.fieldPath).includes((documents[name][item.field.fieldPath] as Fields | undefined)?.stringValue)))
        : message.addTarget.documents?.documents || [];
      for (const name of names) push(session, documents[name]
        ? { documentChange: { document: { name, fields: documents[name], createTime: time, updateTime: time }, targetIds: [target] } }
        : { documentDelete: { document: name, readTime: time, removedTargetIds: [target] } });
      push(session, { targetChange: { targetChangeType: "CURRENT", targetIds: [target], resumeToken: "AA==", readTime: time } });
      push(session, { targetChange: { targetChangeType: "NO_CHANGE", targetIds: [], resumeToken: "AA==", readTime: time } });
    } else if (!message.writes) push(session, { streamId: "1", streamToken: "AA==" });
    else {
      for (const write of message.writes) {
        if (!write.update) continue;
        log.saves.push(write.update.name.split("/documents/")[1]);
        if (write.update.name.endsWith("/users/" + uid)) log.names.push(write.update.fields?.realName, write.update.fields?.fullName);
        documents[write.update.name] = { ...documents[write.update.name], ...write.update.fields };
      }
      const acknowledge = () => push(session, { streamId: "1", streamToken: "AA==", writeResults: message.writes.map((write: { updateTransforms?: unknown[] }) => ({ updateTime: time, transformResults: (write.updateTransforms || []).map(() => ({ timestampValue: time })) })), commitTime: time });
      if (options.slowSaves) setTimeout(acknowledge, 20_000);
      else acknowledge();
    }
  };
  await page.route((url) => url.hostname !== "localhost", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { "access-control-allow-origin": request.headers().origin || "*", "access-control-allow-headers": request.headers()["access-control-request-headers"] || "*", "access-control-allow-methods": "GET,POST,PATCH", "access-control-allow-credentials": "true" };
    try {
      if (request.method() === "OPTIONS") return await route.fulfill({ status: 204, headers });
      if (url.hostname === "firestore.googleapis.com") {
        const text = { ...headers, "content-type": "text/plain" };
        const frame = (value: unknown) => { const body = JSON.stringify(value); return `${body.length}\n${body}`; };
        if (request.method() === "POST") {
          const messages = [...new URLSearchParams(request.postData() || "")].filter(([key]) => key.endsWith("___data__")).map(([, value]) => JSON.parse(value));
          let session = sessions[url.searchParams.get("SID") || ""];
          const fresh = !session;
          if (fresh) { const sid = "s" + ++count; session = sessions[sid] = { kind: url.pathname.includes("/Listen/") ? "Listen" : "Write", queue: [], id: 0, sid }; }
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
      if (url.hostname === "securetoken.googleapis.com") return await route.fulfill({ headers, json: { access_token: token, id_token: token, refresh_token: "fixture", expires_in: "3600", token_type: "Bearer", user_id: uid, project_id: "fixture" } });
      if (url.pathname.endsWith("accounts:lookup")) return await route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, createdAt: String(Date.parse("2026-12-20")), providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
      if (url.pathname === "/api/enrollments/me") {
        const courseId = url.searchParams.get("courseId");
        const rows = courseId ? options.enrollments.filter((row) => row.courseId === courseId) : options.enrollments;
        return await route.fulfill({ headers, json: { enrollments: rows, access: rows.length > 0 } });
      }
      if (url.pathname === "/api/certificates/issue") return await route.fulfill({ status: options.issue?.status || 200, headers, json: options.issue?.json || {} });
      if (url.pathname === "/api/document-output-log") { log.outputs.push(request.postDataJSON()); return await route.fulfill({ headers, json: { ok: true, firstDocumentOutputAt: "2026-12-26T00:00:00.000Z" } }); }
      if (/stream/i.test(url.pathname) && url.pathname.startsWith("/api/")) return await route.fulfill({ headers, json: { videoUrl: "https://customer.example.invalid/video/iframe" } });
      if (url.hostname === "customer.example.invalid") return await route.fulfill({ contentType: "text/html", body: "<body style='background:#000'></body>" });
      if (url.pathname.endsWith("sdk.latest.js")) return await route.fulfill({ contentType: "text/javascript", body: "" });
      if (url.pathname.startsWith("/api/")) return await route.fulfill({ headers, json: { ok: true } });
      return await route.abort();
    } catch { /* the page moved on while a long poll was open */ }
  });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  return log;
}

async function check(page: Page, name: string) {
  const problems = await page.evaluate(() => {
    const visible = (element: Element) => (element as HTMLElement).offsetParent !== null && !element.closest(".certificate-print-root, .document-print-area, .certificate-multipage, svg");
    const main = document.querySelector("main")!;
    const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize);
    return [
      ...(document.documentElement.scrollWidth > innerWidth ? [`overflow ${document.documentElement.scrollWidth - innerWidth}`] : []),
      ...[...main.querySelectorAll("*")].filter((element) => visible(element) && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()) && size(element) < 14.95).map((element) => `small ${size(element)} ${element.textContent!.slice(0, 30)}`),
      ...[...main.querySelectorAll("button, a[class*=utton], a[class*=row]")].filter((element) => visible(element) && element.getBoundingClientRect().height < 47.5).map((element) => `target ${element.textContent} ${element.getBoundingClientRect().height}`),
      ...([...main.querySelectorAll("[class*=yellowButton]")].filter(visible).length > 1 ? ["more than one yellow button"] : []),
      ...([...main.querySelectorAll("h1")].filter(visible).length === 1 ? [] : ["h1"]),
    ];
  });
  expect(problems, name).toEqual([]);
  if (shots) await page.screenshot({ path: `${shots}/${name}-${page.viewportSize()!.width}.png`, fullPage: true });
}

const later = "2026-12-28T10:00:00+09:00";
const certificate = (extra: Fields = {}) => ({ certificateId: `${uid}_fraud-advanced`, certificateNo: "20261228-1234567890", userId: uid, uid, userName: "김시험", birthDate: "1990-01-01", courseId: "fraud-advanced", courseTitle: "사기 재범방지교육", totalLessons: fraud.length, completedLessons: fraud.length, issuedAt: "2026-12-28T00:00:00.000Z", documentType: "completion", ...extra });

test("classroom: progress, next lesson and locked certificates before the last lesson", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(2, 40)] });
  const main = page.locator("main");
  await expect(main.getByText(`${fraud.length}강 중 2강을 들었어요. ${fraud.length - 2}강 남았습니다.`)).toBeVisible({ timeout: 30_000 });
  await expect(main.getByRole("link", { name: "3강 이어서 듣기" })).toHaveAttribute("href", new RegExp("lesson=" + fraud[2].id));
  await expect(main.getByText("40% 들었어요")).toBeVisible();
  for (const name of ["인지행동기반 재발방지교육 이수증", "준법의식 교육 수료증"]) await expect(main.getByRole("listitem").filter({ hasText: name })).toContainText(`${fraud.length - 2}강 남음`);
  await expect(main.getByRole("link", { name: /인쇄하기$/ })).toHaveCount(0);
  await expect(main.getByRole("link", { name: /방지계획서 쓰기$/ })).toBeVisible();
  await check(page, "room-progress");
});

test("classroom: every certificate opens after the last lesson", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(fraud.length)] });
  const main = page.locator("main");
  await expect(main.getByText(`${fraud.length}강을 모두 들었어요.`, { exact: false })).toBeVisible({ timeout: 30_000 });
  await expect(main.getByText(/강 남음/)).toHaveCount(0);
  await expect(main.getByRole("link", { name: /(수료증|이수증|상세 내역서) 인쇄하기$/ })).toHaveCount(4);
  await check(page, "room-done");
});

test("classroom: earlier purchases and issued certificates stay printable", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", "2026-11-01T00:00:00Z"), paid("violence-advanced", "폭력범죄 재범방지교육 심화이수과정", later)], progress: [progressOf(1)], issued: [`${uid}_violence-advanced`] });
  const main = page.locator("main");
  await expect(main.getByRole("article").filter({ hasText: "사기" }).getByRole("link", { name: /수료증 인쇄하기$/ }).first()).toBeVisible({ timeout: 30_000 });
  const violence = main.getByRole("article").filter({ hasText: "폭력범죄" });
  await expect(violence.getByRole("link", { name: /폭력.*수료증 인쇄하기$/ })).toBeVisible();
  await expect(violence.getByRole("listitem").filter({ hasText: "이수증" })).toContainText("강 남음");
  await check(page, "room-two");
});

test("classroom: the list of issued documents is read, and one of no shown course is still offered", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(1)], issued: [`${uid}_dui-prevention-basic`] });
  const others = page.locator("main section").filter({ hasText: "이미 나온 다른 서류" }).last();
  await expect(others).toContainText("20261201-0000000001", { timeout: 30_000 });
});

// As the API returns a course given by hand in the admin: no payment behind it.
const given = (courseId: string, title: string) => paid(courseId, title, later, { sourceType: "MANUAL", paymentStatus: "", paymentId: null, orderId: null });

test("course given by hand: lessons open and the written documents print before any lesson", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [given("fraud-advanced", "사기 재범방지교육 심화이수과정")] });
  const main = page.locator("main");
  await expect(main.getByRole("link", { name: /강.*듣기$/ }).first()).toBeVisible({ timeout: 30_000 });
  await expect(main.getByRole("link", { name: /인쇄하기$/ })).toHaveCount(0);
  await main.getByRole("link", { name: /방지계획서 쓰기$/ }).click();
  const print = main.getByRole("button", { name: "인쇄하기" });
  for (const type of ["prevention-plan", "action-plan", "pledge"]) {
    if (type !== "prevention-plan") await page.goto(`/prevention-documents/?type=fraud-${type}&courseId=fraud-advanced`, { waitUntil: "domcontentloaded" });
    await expect(print).toBeEnabled({ timeout: 30_000 });
    await print.click();
    const notice = page.getByRole("dialog").getByRole("button", { name: "이 서식으로 출력할게요" });
    await notice.click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
    const [download] = await Promise.all([page.waitForEvent("download"), main.getByRole("button", { name: "PDF로 저장" }).click()]);
    expect(readFileSync((await download.path())!).subarray(0, 5).toString()).toBe("%PDF-");
  }
});

test("course given by hand: a lesson counts", async ({ page }) => {
  const enrollments = [given("fraud-advanced", "사기 재범방지교육 심화이수과정")];
  const log = await enterLesson(page, { enrollments, progress: [progressOf(0)] }, fraud[0].id);
  await watch(page, 500);
  await expect.poll(() => log.saves.some((name) => name.startsWith("courseProgress/")), { timeout: 30_000 }).toBe(true);
});

test("course given by hand: every certificate opens after the last lesson", async ({ page }) => {
  const enrollments = [given("fraud-advanced", "사기 재범방지교육 심화이수과정")];
  await open(page, "/dashboard/", { enrollments, progress: [progressOf(fraud.length)] });
  await expect(page.locator("main").getByRole("link", { name: /(수료증|이수증|상세 내역서) 인쇄하기$/ })).toHaveCount(4, { timeout: 30_000 });
});

test("classroom: a member without a course is sent to choose one", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [] });
  await expect(page.locator("main").getByRole("link", { name: "교육 고르기" })).toBeVisible({ timeout: 30_000 });
  await check(page, "room-empty");
});

async function enterLesson(page: Page, options: Options, lesson: string) {
  const log = await open(page, `/course-room/?courseId=fraud-advanced&lesson=${lesson}`, options);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible({ timeout: 30_000 });
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "강의 시작하기" }).click();
  await expect(dialog).toHaveCount(0);
  return log;
}
const watch = (page: Page, seconds: number) => page.evaluate((time) => { const player = (window as unknown as { streamPlayer: { currentTime: number; fire: (name: string) => void } }).streamPlayer; player.currentTime = time; player.fire("timeupdate"); player.fire("pause"); }, seconds);

test("lesson: 80% completes it, the record is saved and the next lesson opens", async ({ page }) => {
  const log = await enterLesson(page, { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(2, 60)] }, fraud[2].id);
  const main = page.locator("main");
  await expect(main.getByText("이 강의를 60% 봤어요")).toBeVisible({ timeout: 30_000 });
  await expect(main.getByText("20% 더 보면 완료")).toBeVisible();
  await expect(page.locator("header a")).toHaveCount(2);
  await check(page, "lesson-60");
  await watch(page, 474);
  await expect(main.getByText("이 강의를 79% 봤어요")).toBeVisible();
  await expect(main.getByRole("button", { name: /^다음 4강 듣기/ })).toHaveCount(0);
  await watch(page, 480);
  await expect(main.getByText("이 강의를 다 들었어요")).toBeVisible();
  await expect.poll(() => log.saves.filter((name) => name === `courseProgress/${uid}_fraud-advanced`).length).toBeGreaterThan(1);
  await check(page, "lesson-done");
  await main.getByRole("button", { name: "다음 4강 듣기" }).click();
  await expect(main.getByRole("heading", { level: 2, name: /^4강/ })).toBeVisible();
});

test("lesson: a lesson out of order does not open, and the last one leads to the certificate", async ({ page }) => {
  await enterLesson(page, { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(fraud.length - 1, 70)] }, fraud[fraud.length - 1].id);
  const main = page.locator("main");
  await expect(main.getByText("이 강의를 70% 봤어요")).toBeVisible({ timeout: 30_000 });
  await watch(page, 590);
  await expect(main.getByRole("link", { name: "수료증 뽑으러 가기" })).toHaveAttribute("href", /certificate\/\?courseId=fraud-advanced/);
  await check(page, "lesson-last");
});

test("lesson: locked lessons stay locked and a lost connection is announced", async ({ page, context }) => {
  await enterLesson(page, { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(1, 10)] }, fraud[3].id);
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2, name: /^2강/ })).toBeVisible({ timeout: 30_000 });
  await expect(main.getByRole("button", { name: /^4강.*앞 강의 먼저/ })).toBeDisabled();
  await context.setOffline(true);
  await expect(main.getByRole("alert")).toContainText("인터넷이 끊겼습니다");
  await watch(page, 300);
  await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "{}").moduleProgress, `course-room-progress:${uid}:fraud-advanced`)).toMatchObject({ [fraud[1].id]: { watchedSeconds: 300 } });
  // What this device kept while offline is still there after the page is opened again.
  await context.setOffline(false);
  await expect(main.getByText("인터넷이 끊겼습니다")).toHaveCount(0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(main.getByText("이 강의를 50% 봤어요")).toBeVisible({ timeout: 30_000 });
});

test("classroom: the education bought last comes first and opens its own lesson, also a basic one after an advanced one", async ({ page }) => {
  await open(page, "/dashboard/", { enrollments: [
    paid("prostitution-advanced", "성매매 재범방지교육 심화이수과정", "2026-12-01T00:00:00Z"),
    paid("unlicensed-driving-basic", "무면허운전 재범방지교육 기본 수료과정", later),
    paid("violence-advanced", "폭력범죄 재범방지교육 심화이수과정", "2026-12-10T00:00:00Z"),
  ] });
  const cards = page.locator("main article");
  await expect(cards).toHaveCount(3, { timeout: 30_000 });
  expect(await cards.getByRole("heading", { level: 2 }).allTextContents()).toEqual([expect.stringContaining("무면허운전"), expect.stringContaining("폭력범죄"), expect.stringContaining("성매매")]);
  const start = cards.first().locator("[class*=yellowButton]");
  await expect(start).toHaveAttribute("href", /courseId=unlicensed-driving-basic&/);
  await start.click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("main")).toContainText("무면허운전");
  await expect(page.locator("main")).not.toContainText("성매매");
});

test("lesson: a member who has just paid and has no record yet can start", async ({ page }) => {
  const log = await open(page, "/dashboard/", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)] });
  const main = page.locator("main");
  await main.locator('a[href*="/course-room/"]').first().click({ timeout: 30_000 });
  const dialog = page.getByRole("dialog");
  await expect(dialog.or(main.getByText("강의를 열 수 없습니다"))).toBeVisible({ timeout: 20_000 });
  await expect(main.getByText("강의를 열 수 없습니다")).toHaveCount(0);
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "강의 시작하기" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => log.saves).toContain(`courseProgress/${uid}_fraud-advanced`);
});

test("lesson: a record that cannot be read is never replaced by an empty one", async ({ page }) => {
  const log = await open(page, `/course-room/?courseId=fraud-advanced`, { enrollments: [paid("fraud-advanced", "사기", later)], progress: [progressOf(3)], failRecord: true });
  await expect(page.locator("main").getByRole("button", { name: "다시 열기" })).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await page.waitForTimeout(500);
  expect(log.saves).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => /progress/.test(key)))).toEqual([]);
});

test("certificate: print, PDF, and birth date correction", async ({ page }) => {
  const log = await open(page, "/certificate/?courseId=fraud-advanced&documentType=completion", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], issue: { status: 200, json: { certificate: certificate() } } });
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1, name: "수료했습니다. 서류를 뽑으세요" })).toBeVisible({ timeout: 30_000 });
  await expect(main.getByRole("button", { name: "다른 곳에 보내기" })).toHaveCount(0);
  await check(page, "certificate");
  const print = main.getByRole("button", { name: "인쇄하기" });
  await print.click();
  await expect(main.getByText("환불")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await print.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(2);
  await main.getByRole("button", { name: "생년월일 고치기" }).click();
  await main.getByLabel("생년월일 8자리").fill("19850230");
  await main.getByRole("button", { name: "다음", exact: true }).click();
  await expect(main.getByRole("alert")).toBeVisible();
  await main.getByLabel("생년월일 8자리").fill("19850228");
  await main.getByRole("button", { name: "다음", exact: true }).click();
  await main.getByRole("button", { name: "맞아요, 저장하기" }).click();
  await expect(page.locator(".certificate-paper")).toContainText("1985년 02월 28일");
  expect(log.names.filter(Boolean)).toEqual([]);
  expect(log.outputs.length).toBe(2);
});

test("certificate: prints on one A4 page without the menu", async ({ page }) => {
  await open(page, "/certificate/?courseId=fraud-advanced&documentType=completion", { enrollments: [paid("fraud-advanced", "사기", later)], issue: { status: 200, json: { certificate: certificate() } } });
  await expect(page.locator(".certificate-paper")).toBeVisible({ timeout: 30_000 });
  await page.emulateMedia({ media: "print" });
  const layout = await page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const paper = box(".certificate-paper");
    const inside = (selector: string) => { const item = box(selector); return item.height > 0 && item.top >= paper.top && item.bottom <= paper.bottom && item.left >= paper.left && item.right <= paper.right; };
    return { seal: inside(".seal-stamp, .certificate-seal"), number: inside(".certificate-no"), title: getComputedStyle(document.querySelector(".certificate-title")!).fontSize, controls: [...document.querySelectorAll("header, footer, .no-print")].filter((element) => element.getBoundingClientRect().height > 0).length };
  });
  expect(layout).toEqual({ seal: true, number: true, title: "46px", controls: 0 });
  if (test.info().project.name === "chromium" || !test.info().project.use.isMobile) {
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
  }
});

test("certificate: before the last lesson it says what is left", async ({ page }) => {
  await open(page, "/certificate/?courseId=fraud-advanced&documentType=completion", { enrollments: [paid("fraud-advanced", "사기", later)], issue: { status: 409, json: { code: "DOCUMENT_PROGRESS_REQUIRED", message: "강의를 모두 들으면 이 서류가 나옵니다. 남은 강의를 이어서 들어 주세요." } } });
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1, name: "강의를 모두 들으면 나옵니다" })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".certificate-paper")).toHaveCount(0);
  await check(page, "certificate-locked");
});

test("certificate: another member's document does not open", async ({ page }) => {
  await open(page, "/certificate/?certificateId=other-member_fraud-advanced", { enrollments: [paid("fraud-advanced", "사기", later)] });
  await expect(page.locator("main").getByRole("alert")).toContainText("다른 사용자의 수료증은 조회할 수 없습니다", { timeout: 30_000 });
  await expect(page.locator(".certificate-paper")).toHaveCount(0);
});

test("written document: opens before any lesson, fills in the member and can be sent from a phone", async ({ page }) => {
  const log = await open(page, "/dashboard/", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], share: true });
  const main = page.locator("main");
  await main.getByRole("link", { name: /방지계획서 쓰기$/ }).click({ timeout: 30_000 });
  await expect(main.getByRole("heading", { level: 1, name: /방지계획서/ })).toBeVisible({ timeout: 30_000 });
  await expect(main.getByRole("button", { name: "인쇄하기" })).toBeEnabled({ timeout: 30_000 });
  // The name on this paper can be changed; the member's profile is not.
  await expect(main.getByLabel("이름")).toHaveValue("김시험");
  await expect(main.getByLabel("생년월일")).toHaveValue("1990년 1월 1일");
  await main.getByLabel("이름").fill("김바꿈");
  await check(page, "written");
  await main.getByRole("button", { name: "다른 곳에 보내기" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "자필로 쓸게요" }).click();
  const shared = () => page.evaluate(() => (window as unknown as { shared: string[] }).shared);
  await expect.poll(shared, { timeout: 60_000 }).toEqual([expect.stringMatching(/^재발방지계획서_자필용\.pdf:\d{5,}$/)]);
  await main.getByRole("radio", { name: /제출용 서식/ }).check();
  await main.getByRole("button", { name: "다른 곳에 보내기" }).click();
  await expect.poll(shared, { timeout: 60_000 }).toEqual([expect.anything(), expect.stringMatching(/^재발방지계획서_제출용\.pdf:\d{5,}$/)]);
  expect(log.saves.filter((name) => name.startsWith("users/"))).toEqual([]);
});

const printed = (page: Page) => page.evaluate(() => [...document.querySelectorAll(".a4-print svg")].map((sheet) => [...sheet.querySelectorAll("text")].map((text) => text.textContent).join("\n")));
const helpText = /참고용|작성 ?(요령|코멘트|예시|메모)|중요 작성내용|리셋|센터|resetedu|제출하지|주세요/;

test("written document: the blanks of the action plan and the pledge are filled in on the screen", async ({ page }) => {
  await open(page, "/prevention-documents/?type=drinking-action-plan&courseId=dui-prevention-basic", { enrollments: [paid("dui-prevention-basic", "음주운전 재범방지교육", later)] });
  const main = page.locator("main");
  await expect(main.getByRole("button", { name: "인쇄하기" })).toBeEnabled({ timeout: 30_000 });
  // The guidance for this case stands at the place to write, and stays off the paper.
  await expect(main.getByText("술자리를 줄일 방법이나 귀가를 도와줄 사람을 쓰세요.")).toBeVisible();
  expect((await printed(page)).join()).not.toContain("이렇게 쓰세요");
  await main.getByLabel("음주 빈도 주 회").fill("2");
  await main.getByRole("checkbox", { name: "회식" }).check();
  await main.getByLabel("평균 음주량 소주 병").fill("1");
  await main.getByLabel("평균 음주량 기타").fill("막걸리 한 병");
  await main.getByRole("checkbox", { name: "대리운전" }).check();
  await expect.poll(async () => (await printed(page)).join()).toMatch(/음주 빈도: 주 2회\n[^]*주된 음주 상황: 회식\n[^]*평균 음주량: 소주 1병 \/ 막걸리 한 병\n[^]*음주 후 귀가 방법: 대리운전\n/);
  await check(page, "blanks");
  for (const width of [320, 360, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0);
    expect(await main.locator("fieldset input").evaluateAll((items) => items.filter((item) => { const box = item.closest("fieldset")!.getBoundingClientRect(), own = item.getBoundingClientRect(); return own.right > box.right || own.left < box.left; }).length), String(width)).toBe(0);
  }
  await open(page, "/prevention-documents/?type=pledge&courseId=dui-prevention-basic", { enrollments: [paid("dui-prevention-basic", "음주운전 재범방지교육", later)] });
  await main.getByLabel("나의 다짐 (선택)").fill("차 열쇠를 집에 두고 나가겠습니다.", { timeout: 30_000 });
  await expect.poll(async () => (await printed(page)).join(), { timeout: 30_000 }).toContain("나의 다짐\n차 열쇠를 집에 두고 나가겠습니다.");
});

test("written document: the notice comes once, never blocks, and what the member wrote is not sent", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(decodeURIComponent(request.url()) + (request.postData() || "")));
  const log = await open(page, "/prevention-documents/?type=fraud-prevention-plan&courseId=fraud-advanced", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)] });
  const main = page.locator("main");
  const print = main.getByRole("button", { name: "인쇄하기" });
  const count = () => page.evaluate(() => (window as unknown as { printed: number }).printed);
  await expect(print).toBeEnabled({ timeout: 30_000 });
  await expect(main.getByText("창을 닫거나 새로고침하면 쓴 내용이 사라집니다.", { exact: false })).toBeVisible();
  // The existing text is filled in without its notes, and a sentence can be changed or removed.
  expect((await printed(page)).join()).not.toMatch(helpText);
  expect((await printed(page)).join()).toContain("허위의 설명이나 기망적인 방법을 사용하지 않겠습니다.");
  await main.getByRole("button", { name: "본문 고치기", exact: true }).click();
  const paragraph = main.getByRole("textbox", { name: /^본문 / }).first();
  await paragraph.fill("비밀답변 고친 문장입니다.");
  await expect.poll(async () => (await printed(page)).join()).toContain("비밀답변 고친 문장입니다.");
  await main.getByRole("button", { name: "원래 본문으로 되돌리기" }).click();
  await expect.poll(async () => (await printed(page)).join()).not.toContain("비밀답변");
  await main.getByLabel(/^1\. 이번 일이/).fill("비밀답변 " + "마음이 급해 확인하지 않았습니다. ".repeat(80));
  const dialog = page.getByRole("dialog");
  await print.click();
  await expect(dialog.getByRole("heading", { name: "서명만 해서 내기 전에, 잠깐만요" })).toBeVisible();
  const fit = await dialog.evaluate((element) => {
    const buttons = [...element.querySelectorAll("div > button")].map((button) => button.getBoundingClientRect());
    return { scroll: element.scrollHeight - element.clientHeight, same: Math.abs(buttons[0].width - buttons[1].width) + Math.abs(buttons[0].height - buttons[1].height), bottom: innerHeight - buttons[1].bottom };
  });
  expect(fit.scroll).toBeLessThanOrEqual(0);
  expect(fit.same).toBeLessThan(1);
  expect(fit.bottom).toBeGreaterThan(0);
  if (shots) await page.screenshot({ path: `${shots}/notice-${page.viewportSize()!.width}.png` });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(await count()).toBe(0);
  await print.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  for (let step = 0; step < 4 && !(await dialog.getByRole("button", { name: "이 서식으로 출력할게요" }).evaluate((button) => button === document.activeElement)); step += 1) await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect.poll(count).toBe(1);
  await expect(dialog).toHaveCount(0);
  await expect(main.getByText("가능하면 A4용지에 자필로, 내 말로 옮겨 쓰세요.", { exact: false })).toBeVisible();
  await print.click();
  await expect.poll(count).toBe(2);
  const pages = await printed(page);
  expect(pages.length).toBeGreaterThan(1);
  pages.forEach((text, index) => expect(text).toContain(`${index + 1} / ${pages.length}`));
  const last = pages.findIndex((text) => text.includes("작성일:"));
  expect(pages[last]).toContain("(서명)");
  // Saving the file: its name says neither who nor what case.
  const [download] = await Promise.all([page.waitForEvent("download"), main.getByRole("button", { name: "PDF로 저장" }).click()]);
  expect(download.suggestedFilename()).toBe("재발방지계획서_제출용.pdf");
  const file = readFileSync((await download.path())!);
  expect(file.subarray(0, 5).toString()).toBe("%PDF-");
  expect(file.includes("/FontFile2")).toBe(true);
  await expect.poll(() => log.outputs.length).toBe(3);
  expect(sent.filter((request) => request.includes("비밀답변"))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain("비밀답변");
  // Only the paper is on the printed page.
  await page.emulateMedia({ media: "print" });
  expect(await page.evaluate(() => [...document.body.children].filter((element) => element.getBoundingClientRect().height > 0).map((element) => element.className))).toEqual(["a4-print"]);
  if (page.viewportSize()!.width > 1000) {
    const sheet = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
    expect((sheet.match(/\/Type\s*\/Page\b/g) || []).length).toBe(pages.length);
  }
});

const categories = Object.keys(preventionDocumentCategoryLabels) as PreventionDocumentCategory[];
for (let group = 0; group < 7; group += 1) test(`written documents of every case type, part ${group + 1}: form, ruled sheet and example`, async ({ browser }, info) => {
  test.setTimeout(120_000);
  const mine = categories.filter((_, index) => index % 7 === group);
  const course = (category: PreventionDocumentCategory) => preventionDocumentApplyInfo[category].productId.replace("dui-cbt-basic", "dui-prevention-basic");
  const errors: string[] = [];
  const documents = preventionDocuments.filter((item) => mine.includes(item.category) && ["prevention-plan", "action-plan", "pledge"].includes(item.kind));
  expect(documents).toHaveLength(9);
  const file = { "prevention-plan": "재발방지계획서", "action-plan": "실천계획서", pledge: "재발방지서약서" } as Record<string, string>;
  for (const category of mine) {
    // One visit per case type, moving between its documents by their links as a member does.
    const context = await browser.newContext(info.project.use);
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    const main = page.locator("main");
    for (const [index, item] of documents.filter((entry) => entry.category === category).entries()) {
    if (index) await main.getByRole("listitem").getByRole("link", { name: item.title }).click();
    else await open(page, `/prevention-documents/?type=${item.id}&courseId=${course(category)}`, { enrollments: [paid(course(category), preventionDocumentCategoryLabels[category] + " 기본 수료과정", later)] });
    await expect(main.getByRole("heading", { level: 1, name: item.title, exact: true })).toBeVisible({ timeout: 30_000 });
    const save = main.getByRole("button", { name: "PDF로 저장" });
    await expect(save).toBeEnabled({ timeout: 30_000 });
    // The form: one press after the notice, the existing text without its notes.
    const [form] = await Promise.all([page.waitForEvent("download"), save.click().then(() => page.getByRole("dialog").getByRole("button", { name: "이 서식으로 출력할게요" }).click())]);
    expect(form.suggestedFilename(), item.id).toBe(file[item.kind] + "_제출용.pdf");
    const [text, ...more] = await printed(page);
    expect([text, ...more].join(), item.id).not.toMatch(helpText);
    for (const part of [item.title, "김시험", "1990년 1월 1일", "작성일: 20      년      월      일", "(서명)"]) expect([text, ...more].join("\n"), item.id).toContain(part);
    const flat = [text, ...more].map((sheet) => sheet.replace(/\n\d+ \/ \d+$/, "")).join("").replace(/\s/g, "");
    // The existing text is all there; the member adds only a few lines.
    for (const block of getSubmissionBody(item.category, item.kind as "pledge").blocks) if ("text" in block) expect(flat, item.id).toContain(block.text.replace(/\s/g, ""));
    // The example: marked on every page. By hand: the example and one unmarked ruled sheet.
    await main.getByRole("radio", { name: /^참고용 예시/ }).check();
    const example = await printed(page);
    expect(example.length, item.id).toBeGreaterThan(0);
    for (const sheet of example) expect(sheet, item.id).toContain("참고용 · 제출하지 마세요");
    expect(example.join(), item.id).toContain("리셋재범방지교육센터");
    await main.getByRole("radio", { name: /자필로 쓰기/ }).check();
    const [byHand] = await Promise.all([page.waitForEvent("download"), save.click()]);
    expect(byHand.suggestedFilename()).toBe(file[item.kind] + "_자필용.pdf");
    const hand = await printed(page);
    expect(hand.length, item.id).toBe(example.length + 1);
    expect(hand.at(-1), item.id).not.toMatch(helpText);
    expect(hand.at(-1), item.id).toContain("(서명)");
    }
    await context.close();
  }
  expect(errors).toEqual([]);
});

test("written document: inside another app it says how to open the browser", async ({ browser }) => {
  const context = await browser.newContext({ userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 KAKAOTALK 10.5.0", viewport: { width: 360, height: 640 }, baseURL: "http://localhost:4321" });
  const page = await context.newPage();
  await open(page, "/prevention-documents/?type=fraud-pledge&courseId=fraud-advanced", { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)] });
  await expect(page.getByText("카카오톡 안에서는 인쇄나 저장이 안 될 수 있습니다.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("link", { name: "인터넷 앱으로 열기" })).toHaveAttribute("href", /^kakaotalk:\/\/web\/openExternal/);
  // The notice and both buttons fit a small phone.
  await page.getByRole("button", { name: "인쇄하기" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "자필로 쓸게요" })).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole("button", { name: "이 서식으로 출력할게요" })).toBeInViewport({ ratio: 1 });
  expect(await dialog.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(0);
  await context.close();
});

for (const [name, path, ready] of [
  ["classroom", "/dashboard/", "내 서류"],
  ["lesson", "/course-room/?courseId=fraud-advanced", "강의 목록"],
  ["certificate", "/certificate/?courseId=fraud-advanced&documentType=completion", "미리보기"],
  ["written document", "/prevention-documents/?type=fraud-prevention-plan&courseId=fraud-advanced", "완성본"],
]) test(`${name} fits every width, also with the text at 200%`, async ({ page }) => {
  await open(page, path, { enrollments: [paid("fraud-advanced", "사기 재범방지교육 심화이수과정", later)], progress: [progressOf(2, 40)], issue: { status: 200, json: { certificate: certificate() } } });
  await expect(page.locator("main").getByText(ready, { exact: true }).first()).toBeAttached({ timeout: 30_000 });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const width of [360, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await overflow(), `${width}px`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  expect(await overflow(), "200%").toBeLessThanOrEqual(0);
});

// A member who joined after the course update has 4 drink-driving lessons; earlier members have 7.
const dui = getCourseModules("dui-prevention-basic");
const duiRecord = (done: number, total: number, extra: Fields = {}) => ({
  uid, userId: uid, courseId: "dui-prevention-basic", isCompleted: false, completedModuleCount: done, totalModuleCount: total, completionRate: 90, lastLessonId: dui[3].id,
  moduleProgress: Object.fromEntries(dui.map((module, index) => [module.id, { watchedSeconds: index < done ? 540 : 60, durationSeconds: 600, completionRate: index < done ? 90 : 10, lastPlaybackPositionSeconds: index < done ? 540 : 60, isCompleted: index < done }])), ...extra,
});
const duiGrant = () => paid("dui-prevention-basic", "음주운전 재범방지교육 기본 수료과정", later, { productId: "dui-cbt-basic", sourceType: "MANUAL", paymentStatus: null, paymentId: null });
const duiPath = `/courseProgress/${uid}_dui-prevention-basic`;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const savedDui = (log: { records: Record<string, Fields> }) => { const fields = Object.entries(log.records).find(([name]) => name.endsWith(duiPath))![1] as any; return { done: fields.completedModuleCount?.integerValue, total: fields.totalModuleCount?.integerValue, completed: fields.isCompleted?.booleanValue }; };

test("lesson: leaving the page after the last lesson keeps the course completed for a member with the current lessons", async ({ page }) => {
  const log = await open(page, `/course-room/?courseId=dui-prevention-basic&lesson=${dui[3].id}`, { enrollments: [duiGrant()], progress: [duiRecord(3, 4)] });
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").check({ timeout: 30_000 });
  await dialog.getByRole("button", { name: "강의 시작하기" }).click();
  await expect(page.locator("main").getByText("이 강의를 10% 봤어요")).toBeVisible({ timeout: 30_000 });
  await watch(page, 540);
  await expect(page.locator("main").getByRole("link", { name: "수료증 뽑으러 가기" })).toBeVisible();
  await expect.poll(() => savedDui(log)).toEqual({ done: "4", total: "4", completed: true });
  const before = log.saves.length;
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect.poll(() => log.saves.length).toBeGreaterThan(before);
  expect(savedDui(log)).toEqual({ done: "4", total: "4", completed: true });
});

test("classroom: a record saved against the earlier lesson list is corrected and the certificate opens", async ({ page }) => {
  const log = await open(page, "/dashboard/", { enrollments: [duiGrant()], progress: [duiRecord(4, 7)] });
  await expect(page.locator("main").getByRole("link", { name: /수료증 인쇄하기$/ })).toBeVisible({ timeout: 30_000 });
  expect(savedDui(log)).toEqual({ done: "4", total: "4", completed: true });
  const record = Object.entries(log.records).find(([name]) => name.endsWith(duiPath))![1];
  expect(record.moduleProgress).toEqual(encodeValue(duiRecord(4, 7).moduleProgress));
});

test("classroom: a record with a lesson left is not corrected", async ({ page }) => {
  const log = await open(page, "/dashboard/", { enrollments: [duiGrant()], progress: [duiRecord(3, 7)] });
  await expect(page.locator("main").getByText("4강 중 3강을 들었어요. 1강 남았습니다.")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("main").getByRole("link", { name: /수료증 인쇄하기$/ })).toHaveCount(0);
  expect(log.saves).toEqual([]);
});

test("lesson: a lesson finished while an earlier save waits for its answer is saved too", async ({ page }) => {
  const log = await open(page, `/course-room/?courseId=dui-prevention-basic&lesson=${dui[3].id}`, { enrollments: [duiGrant()], progress: [duiRecord(3, 4)], slowSaves: true });
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").check({ timeout: 30_000 });
  await dialog.getByRole("button", { name: "강의 시작하기" }).click();
  await expect(page.locator("main").getByText("이 강의를 10% 봤어요")).toBeVisible({ timeout: 30_000 });
  await watch(page, 300);
  await expect.poll(() => log.saves.length).toBeGreaterThan(1);
  await watch(page, 540);
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect.poll(() => savedDui(log)).toEqual({ done: "4", total: "4", completed: true });
});

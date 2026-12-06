import { expect, test, type Page, type BrowserContext } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { buildPrisonCourseTemplate } from "../../lib/prison/course-templates.js";
import { PRISON_DEFAULT_COURSES } from "../../lib/prison/workflow.js";

// Opens a fictional application whose course has no registered workbook template and issues both
// documents without typing anything: the text comes from the course's official online documents.
// The same admin session renders the online course's certificate and detail (admin preview) so the
// two designs can be compared. Every API call is answered locally; nothing reaches production.
test.describe.configure({ mode: "serial" });

function fakeIdToken(uid: string, email: string) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return [encode({ alg: "none", typ: "JWT" }), encode({ sub: uid, user_id: uid, email, email_verified: true, iat: now, exp: now + 3600, auth_time: now,
    firebase: { sign_in_provider: "password", identities: { email: [email] } } }), "fixture"].join(".");
}

async function signIn(context: BrowserContext) {
  loadEnvConfig(process.cwd());
  const source = readFileSync("lib/firebase/client.ts", "utf8");
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || source.match(/apiKey: "([^"]+)"/)?.[1];
  const email = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")[0]?.trim() || "cfv47@naver.com";
  expect(apiKey).toBeTruthy();
  const uid = "prison-course-auto-fixture";
  const token = fakeIdToken(uid, email);
  await context.addInitScript(({ apiKey, uid, email, token }) => {
    if (location.hostname !== "localhost") return;
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture-refresh", accessToken: token, expirationTime: Date.now() + 3600000 },
      apiKey, appName: "[DEFAULT]",
    }));
  }, { apiKey, uid, email, token });
  return { uid, email };
}

for (const course of [
  { id: "property-crime-prevention", title: "재산범죄 재범방지교육" },
  { id: "drug-addiction-relapse-prevention", title: "마약중독 재범방지교육" },
]) {
  test(`${course.id}: 반복 입력 없이 과정 공식 문서로 수료증과 상세내역서를 발급한다`, async ({ page, context }, info) => {
    test.setTimeout(180_000);
    const { uid, email } = await signIn(context);
    const template = buildPrisonCourseTemplate(course)!;
    expect(template).toBeTruthy();
    const direct = course.id === "property-crime-prevention";
    const application = {
      source: direct ? "계좌이체" : "온라인", paymentId: direct ? "" : "pay-online-fixture",
      id: "fixture", studentName: "김가상교육생이름긴경우", applicantName: "가상 신청인", studentBirthDate: "1989-02-01",
      studyCourseId: course.id, studyCourseTitle: course.title, facility: "가상지방교정청 소속 가상구치소 미결수용동", prisonerNumber: "2026-A-000123",
      deliveryType: "교정시설", productId: "prison-education-basic", productTitle: "기본과정", appliedAt: "2026-11-01",
      educationStart: "2026-11-01", educationEnd: "2026-11-21", approvedAt: "2026-11-22", stage: "교육 이수 승인", paymentStatus: "paid",
      paidAmount: 299000, listPrice: 299000, workbookVersion: "", documents: {} as Record<string, Record<string, unknown>>, requiredTypes: ["반성문"],
      materials: [{ id: "fixture-file", name: "반성문.pdf", mime: "application/pdf", type: "반성문", title: "반성문", active: true, reviewStatus: "reviewed" }],
    };
    const stored = new Map<string, Buffer>();
    const versions: Record<string, unknown>[] = [];
    const prepared: Record<string, unknown>[] = [];
    let sequence = 0;
    await context.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      if (url.pathname.startsWith("/api/admin/prison/")) {
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        const action = url.pathname.split("/").at(-1);
        if (request.method() === "GET") {
          const results: Record<string, unknown> = {
            applications: { applications: [application] },
            courses: { courses: [{ ...course, active: true, basic: true, advanced: true }] },
            application: { application, history: [], versions, api: { officialDrafts: "reset-correspondence-2" } },
            workbooks: { versions: [] },
          };
          return route.fulfill({ headers, json: results[action || ""] ?? {} });
        }
        if (action === "prepare") {
          const body = request.postDataJSON();
          const snapshot = {
            number: `20261206-${String(++sequence).padStart(12, "0")}`, issuedAt: "2026-12-06", kind: body.kind,
            title: body.kind === "completion" ? "재범방지교육 수료증" : "교육이수상세내역서",
            studentName: application.studentName, studentBirthDate: application.studentBirthDate, course: application.studyCourseTitle,
            educationStart: application.educationStart, educationEnd: application.educationEnd, productId: application.productId,
            workbookVersion: "", templateVersion: "reset-correspondence-2", content: template.content, contentSource: template.source,
            prisonerNumber: application.prisonerNumber, facility: application.facility, confirmed: true, requiredMaterialsReviewed: true,
            submittedMaterials: ["반성문"],
          };
          prepared.push(snapshot);
          return route.fulfill({ headers, json: { snapshot } });
        }
        if (action === "file") {
          const raw = request.postDataBuffer() || Buffer.alloc(0);
          const text = raw.toString("latin1");
          const field = (name: string) => text.match(new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)`))?.[1] || "";
          const pdf = raw.subarray(raw.indexOf("%PDF"), raw.lastIndexOf("%%EOF") + 5);
          const kind = field("kind");
          stored.set(kind, pdf);
          versions.push({ id: `issued-${kind}`, kind, number: field("number"), issuedAt: "2026-12-06T00:00:00.000Z", name: `${kind}.pdf`, mime: "application/pdf", reviewStatus: "issued" });
          application.documents[kind] = { content: template.content, draftStatus: "ready", automatic: true, currentVersion: `issued-${kind}`, currentNumber: field("number"), issuedAt: "2026-12-06T00:00:00.000Z" };
          return route.fulfill({ headers, json: { ok: true } });
        }
        return route.fulfill({ status: 405, headers, json: { message: "unexpected" } });
      }
      if (url.hostname === "localhost") return route.continue();
      if (url.hostname === "identitytoolkit.googleapis.com" && url.pathname.endsWith("/accounts:lookup")) {
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
      }
      return route.abort();
    });

    await page.goto("/admin/prison-education/");
    await page.getByRole("button", { name: "열기", exact: true }).click();
    await page.getByRole("tab", { name: "문서 발급" }).click();
    await expect(page.getByText(`자동 생성 문구 · ${template.source}`).first()).toBeVisible();
    await expect(page.getByText("자동 생성 문구 없음")).toHaveCount(0);
    const issueButton = page.getByRole("button", { name: "선택 문서 발급" });

    // Preview before issuance: SAMPLE number and a seal position marker, no real seal.
    for (const [heading, name] of [["재범방지교육 수료증", "certificate"], ["교육이수상세내역서", "detail"]]) {
      const card = page.locator("details").filter({ hasText: heading }).first();
      await card.getByRole("button", { name: "A4 미리보기" }).click();
      const dialog = page.getByRole("dialog", { name: "자료 미리보기" });
      await expect(dialog).toBeVisible({ timeout: 60_000 });
      const src = await dialog.locator("iframe").getAttribute("src");
      const bytes = await page.evaluate(async (url) => Array.from(new Uint8Array(await (await fetch(url!)).arrayBuffer())), src);
      const path = info.outputPath(`${course.id}-preview-${name}.pdf`);
      writeFileSync(path, Buffer.from(bytes));
      await info.attach(`${course.id}-preview-${name}.pdf`, { path, contentType: "application/pdf" });
      await dialog.getByRole("button", { name: "닫기" }).click();
    }

    // The deadline applies to online applications. Direct registrations can issue before it.
    const end = application.educationEnd;
    application.educationEnd = "2999-12-31";
    await page.reload();
    await page.getByRole("button", { name: "열기", exact: true }).click();
    await page.getByRole("tab", { name: "문서 발급" }).click();
    if (direct) {
      application.paymentStatus = "pending";
      await page.reload();
      await page.getByRole("button", { name: "열기", exact: true }).click();
      await page.getByRole("tab", { name: "문서 발급" }).click();
    } else {
      await expect(page.getByText(/이 끝난 뒤에 정식 발급할 수 있습니다/)).toBeVisible();
      await expect(issueButton).toBeDisabled();
      application.educationEnd = end;
      await page.reload();
      await page.getByRole("button", { name: "열기", exact: true }).click();
      await page.getByRole("tab", { name: "문서 발급" }).click();
    }
    await expect(issueButton).toBeEnabled();
    await issueButton.click();
    await expect(page.getByRole("status")).toContainText("발급 PDF와 발급이력을 저장했습니다.", { timeout: 90_000 });
    expect(prepared.map((snapshot) => snapshot.kind)).toEqual(["completion", "detail"]);
    for (const [kind, name] of [["completion", "certificate"], ["detail", "detail"]]) {
      const pdf = await PDFDocument.load(stored.get(kind)!);
      if (kind === "completion") expect(pdf.getPageCount()).toBe(1);
      else expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2);
      const path = info.outputPath(`${course.id}-prison-${name}.pdf`);
      writeFileSync(path, stored.get(kind)!);
      await info.attach(`${course.id}-prison-${name}.pdf`, { path, contentType: "application/pdf" });
    }
  });
}

async function onlinePaper(page: Page, query: string, name: string, info: import("@playwright/test").TestInfo) {
  await page.goto("/certificate/?" + query);
  const paper = page.locator(".certificate-print-root").first();
  await expect(paper).toBeVisible({ timeout: 60_000 });
  // The fixed site header would cover the paper in a screenshot; hide it for the comparison image only.
  await page.addStyleTag({ content: "header, [data-site-header], .site-header, .account-bar { display: none !important; }" });
  await page.waitForTimeout(1500);
  const path = info.outputPath(name);
  await paper.screenshot({ path });
  await info.attach(name, { path, contentType: "image/png" });
}

test("기존 온라인 과정 수료증과 상세내역서 관리자 미리보기를 비교용으로 출력한다", async ({ page, context }, info) => {
  test.setTimeout(120_000);
  const { uid, email } = await signIn(context);
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "localhost") return route.continue();
    if (url.hostname === "identitytoolkit.googleapis.com" && url.pathname.endsWith("/accounts:lookup")) {
      return route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    }
    return route.abort();
  });
  for (const id of ["property-crime-prevention", "drug-addiction-relapse-prevention"]) {
    await onlinePaper(page, `courseId=${id}&documentType=completion`, `online-${id}-certificate.png`, info);
    await onlinePaper(page, `courseId=${id}&documentType=cbt-detail`, `online-${id}-detail.png`, info);
  }
});

// Every course's generated certificate must fit one A4 page with no clipped block: the renderer
// refuses to build the PDF otherwise, and the preview dialog only opens on success.
test("21개 과정 수료증 자동 문구가 모두 A4 한 페이지에 잘림 없이 들어간다", async ({ page, context }, info) => {
  test.setTimeout(300_000);
  const { uid, email } = await signIn(context);
  let current = PRISON_DEFAULT_COURSES[0];
  const application = () => ({
    id: "fixture", studentName: "김가상교육생이름긴경우", applicantName: "가상 신청인", studentBirthDate: "1989-02-01",
    studyCourseId: current.id, studyCourseTitle: current.title, facility: "가상지방교정청 소속 가상구치소 미결수용동", prisonerNumber: "2026-A-000123",
    deliveryType: "교정시설", productId: "prison-education-basic", productTitle: "기본과정", appliedAt: "2026-11-01",
    educationStart: "2026-11-01", educationEnd: "2026-11-21", approvedAt: "2026-11-22", stage: "교육 이수 승인", paymentStatus: "paid",
    paidAmount: 299000, listPrice: 299000, workbookVersion: "", documents: {}, requiredTypes: ["반성문"],
    materials: [{ id: "fixture-file", name: "반성문.pdf", mime: "application/pdf", type: "반성문", title: "반성문", active: true, reviewStatus: "reviewed" }],
  });
  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (url.pathname.startsWith("/api/admin/prison/")) {
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      const action = url.pathname.split("/").at(-1);
      const results: Record<string, unknown> = {
        applications: { applications: [application()] },
        courses: { courses: PRISON_DEFAULT_COURSES.map((course) => ({ ...course, active: true, basic: true, advanced: true })) },
        application: { application: application(), history: [], versions: [], api: { officialDrafts: "reset-correspondence-2" } },
        workbooks: { versions: [] },
      };
      return route.fulfill({ headers, json: results[action || ""] ?? {} });
    }
    if (url.hostname === "localhost") return route.continue();
    if (url.hostname === "identitytoolkit.googleapis.com" && url.pathname.endsWith("/accounts:lookup")) {
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    }
    return route.abort();
  });
  for (const course of PRISON_DEFAULT_COURSES) {
    current = course;
    await page.goto("/admin/prison-education/");
    await page.getByRole("button", { name: "열기", exact: true }).click();
    await page.getByRole("tab", { name: "문서 발급" }).click();
    const card = page.locator("details").filter({ hasText: "재범방지교육 수료증" }).first();
    await card.getByRole("button", { name: "A4 미리보기" }).click();
    await expect(page.getByRole("dialog", { name: "자료 미리보기" }), course.id).toBeVisible({ timeout: 60_000 });
  }
});

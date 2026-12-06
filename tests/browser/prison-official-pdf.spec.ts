import { expect, test } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";

test("generates real A4 certificate and multipage detail PDFs from an assigned workbook", async ({ page, context }, info) => {
  test.setTimeout(120_000);
  loadEnvConfig(process.cwd());
  const source = readFileSync("lib/firebase/client.ts", "utf8");
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || source.match(/apiKey: "([^"]+)"/)?.[1];
  const email = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")[0]?.trim() || "cfv47@naver.com";
  expect(apiKey).toBeTruthy();
  const content = {
    purpose: "가상 교재로 발급 화면과 교육이수 문서를 검증하는 목적으로 구성하였음.",
    curriculum: Array.from({ length: 24 }, (_, index) =>
      `가상 단원 ${index + 1}. 교육대상자가 자료에 제시된 구체적인 상황에서 행동의 결과와 타인에게 미치는 영향을 확인하고, 위험요인과 보호요인을 구분한 뒤 실천계획을 작성하도록 구성하였음. 이 문서는 격리된 품질 검증용이며 실제 교육내용이 아님.`,
    ).join("\n"),
    reflection: "가상 활동지 검토",
    certificateBody: "위 교육생은 아래 전문교재 기반 서면교육에 참여하여 확인된 교육 이수기준을 충족하였으므로 수료를 확인합니다.",
    certificateSummary: "가상 교재의 행동 점검과 실천계획 작성",
    criteria: "가상 활동지 제출, 자료 검토 및 교육 이수 승인",
  };
  const course = { id: "property-crime-prevention", title: "가상 재산범죄 재범방지교육 과정과 책임 있는 사회복귀 준비", active: true, basic: true, advanced: true };
  const application = {
    id: "fixture", studentName: "가상 교육생 긴 이름 검증", applicantName: "가상 신청인", studentBirthDate: "1989-02-01",
    studyCourseId: course.id, studyCourseTitle: course.title, facility: "가상 수용기관 긴 기관명과 수용동 표기 줄바꿈 검증",
    prisonerNumber: "A-000123", deliveryType: "교정시설", productId: "prison-education-basic", productTitle: "기본과정",
    appliedAt: "2024-11-01", educationStart: "2024-11-01", educationEnd: "2024-11-11", approvedAt: "2024-11-12",
    stage: "교육 이수 승인", paymentStatus: "paid", paidAmount: 299000, listPrice: 299000, workbookVersion: "workbook-v1",
    documents: {}, requiredTypes: ["반성문"], materials: [{ id: "fixture-file", type: "반성문", active: true, reviewStatus: "reviewed" }],
  };
  const uid = "prison-official-pdf-fixture";
  await context.addInitScript(({ apiKey, uid, email }) => {
    if (location.hostname !== "localhost") return;
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false,
      providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture-refresh", accessToken: "fixture-access", expirationTime: Date.now() + 3600000 },
      apiKey, appName: "[DEFAULT]",
    }));
  }, { apiKey, uid, email });
  let writes = 0;
  await context.route("**/*", (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (pathname.startsWith("/api/admin/prison/")) {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      if (route.request().method() !== "GET") {
        writes++;
        return route.fulfill({ status: 405, headers, json: {} });
      }
      const results: Record<string, unknown> = {
        applications: { applications: [application] },
        courses: { courses: [course] },
        application: { application, history: [], versions: [] },
        workbooks: { versions: [{ id: "workbook-v1", courseId: course.id, title: "가상 교재", versionLabel: "가상 v1", published: true, files: [],
          documentTemplate: { version: "reset-correspondence-2", source: "가상 교재 1–24쪽", content } }] },
      };
      return route.fulfill({ headers, json: results[pathname.split("/").at(-1) || ""] ?? {} });
    }
    if (hostname === "localhost") return route.continue();
    if (hostname === "identitytoolkit.googleapis.com" && pathname.endsWith("/accounts:lookup")) {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    }
    return route.abort();
  });
  await page.goto("/admin/prison-education/");
  await page.getByRole("button", { name: "열기", exact: true }).click();
  await page.getByRole("tab", { name: "문서 발급" }).click();
  await expect(page.getByText("가상 교재 1–24쪽", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("A-000123", { exact: false }).first()).toBeVisible();
  const cards = page.locator('details').filter({ has: page.getByRole("button", { name: "A4 미리보기" }) });
  for (const [index, name] of ["certificate", "detail"].entries()) {
    await cards.nth(index).getByRole("button", { name: "A4 미리보기" }).click();
    const dialog = page.getByRole("dialog", { name: "자료 미리보기" });
    await expect(dialog).toBeVisible({ timeout: 45_000 });
    const data = await dialog.locator("iframe").evaluate(async (frame) =>
      Array.from(new Uint8Array(await (await fetch((frame as HTMLIFrameElement).src)).arrayBuffer())));
    const bytes = Uint8Array.from(data);
    const pdf = await PDFDocument.load(bytes);
    if (index === 0) expect(pdf.getPageCount()).toBe(1);
    else expect(pdf.getPageCount()).toBeGreaterThanOrEqual(3);
    for (const paper of pdf.getPages()) {
      expect(paper.getWidth()).toBeCloseTo(595.28, 1);
      expect(paper.getHeight()).toBeCloseTo(841.89, 1);
    }
    const path = info.outputPath(name + ".pdf");
    writeFileSync(path, bytes);
    await info.attach(name, { path, contentType: "application/pdf" });
    await dialog.getByRole("button", { name: "닫기", exact: true }).click();
  }
  expect(writes).toBe(0);
});

import { expect, test, type Download } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync, writeFileSync } from "node:fs";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";

// Drives the real admin issuance flow against an in-memory mock of the prison admin API.
// No request leaves the browser: every /api/admin/prison/ call is answered locally.
test("issues selected official documents with numbers and seals, then bundles PDF and ZIP", async ({ page, context }, info) => {
  test.setTimeout(180_000);
  loadEnvConfig(process.cwd());
  const source = readFileSync("lib/firebase/client.ts", "utf8");
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || source.match(/apiKey: "([^"]+)"/)?.[1];
  const email = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")[0]?.trim() || "cfv47@naver.com";
  expect(apiKey).toBeTruthy();
  const content = {
    purpose: "가상 교재로 공식 발급 흐름을 검증하는 목적으로 구성하였음.",
    curriculum: Array.from({ length: 14 }, (_, index) =>
      `가상 단원 ${index + 1}. 교육대상자가 자료에 제시된 상황에서 행동의 결과를 확인하고 실천계획을 작성하도록 구성하였음. 격리된 품질 검증용이며 실제 교육내용이 아님.`).join("\n"),
    reflection: "가상 활동지 검토",
    certificateBody: "위 교육생은 아래 전문교재 기반 서면교육에 참여하여 확인된 교육 이수기준을 충족하였으므로 수료를 확인합니다.",
    certificateSummary: "가상 교재의 행동 점검과 실천계획 작성",
    criteria: "가상 활동지 제출, 자료 검토 및 교육 이수 승인",
  };
  const course = { id: "property-crime-prevention", title: "가상 재산범죄 재범방지교육", active: true, basic: true, advanced: true };
  const application = {
    id: "fixture", studentName: "가상교육생", applicantName: "가상 신청인", studentBirthDate: "1989-02-01",
    studyCourseId: course.id, studyCourseTitle: course.title, facility: "가상 수용기관", prisonerNumber: "A-000123", deliveryType: "교정시설",
    productId: "prison-education-basic", productTitle: "기본과정", appliedAt: "2024-11-01", educationStart: "2024-11-01", educationEnd: "2024-11-11",
    approvedAt: "2024-11-12", stage: "교육 이수 승인", paymentStatus: "paid", paidAmount: 299000, listPrice: 299000, workbookVersion: "workbook-v1",
    documents: {} as Record<string, Record<string, unknown>>, requiredTypes: ["반성문"],
    materials: [{ id: "fixture-file", name: "반성문.pdf", mime: "application/pdf", type: "반성문", title: "반성문", active: true, reviewStatus: "reviewed" }],
  };
  const versions: Record<string, unknown>[] = [];
  const stored = new Map<string, Buffer>();
  const prepared: Record<string, unknown>[] = [];
  let sequence = 0;
  const material = await PDFDocument.create();
  material.addPage([595.28, 841.89]);
  stored.set("fixture-file", Buffer.from(await material.save()));

  const uid = "prison-official-issue-fixture";
  await context.addInitScript(({ apiKey, uid, email }) => {
    if (location.hostname !== "localhost") return;
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture-refresh", accessToken: "fixture-access", expirationTime: Date.now() + 3600000 },
      apiKey, appName: "[DEFAULT]",
    }));
  }, { apiKey, uid, email });

  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (url.pathname.startsWith("/api/admin/prison/")) {
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      const action = url.pathname.split("/").at(-1);
      if (request.method() === "GET") {
        if (action === "file") {
          const body = stored.get(url.searchParams.get("fileId") || "");
          return body ? route.fulfill({ headers: { ...headers, "content-type": "application/pdf" }, body }) : route.fulfill({ status: 404, headers, json: {} });
        }
        const results: Record<string, unknown> = {
          applications: { applications: [application] },
          courses: { courses: [course] },
          application: { application, history: [], versions },
          workbooks: { versions: [{ id: "workbook-v1", courseId: course.id, title: "가상 교재", versionLabel: "가상 v1", published: true, files: [],
            documentTemplate: { version: "reset-correspondence-2", source: "가상 교재 1–14쪽", content } }] },
        };
        return route.fulfill({ headers, json: results[action || ""] ?? {} });
      }
      if (action === "prepare") {
        const body = request.postDataJSON();
        expect(body.templateVersion).toBe("reset-correspondence-2");
        const number = `RESET-PRISON-20261206-${String(++sequence).padStart(12, "0")}`;
        const snapshot = {
          number, issuedAt: "2026-12-06", title: body.kind === "completion" ? "재범방지교육 수료증" : "교육이수 상세내역서", kind: body.kind,
          studentName: application.studentName, studentBirthDate: application.studentBirthDate, course: application.studyCourseTitle,
          educationStart: application.educationStart, educationEnd: application.educationEnd, productId: application.productId,
          workbookVersion: application.workbookVersion, templateVersion: "reset-correspondence-2", content,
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
        const start = raw.indexOf("%PDF");
        const end = raw.lastIndexOf("%%EOF");
        expect(start).toBeGreaterThan(0);
        const pdf = raw.subarray(start, end + 5);
        const kind = field("kind");
        const number = field("number");
        const id = `issued-${kind}`;
        stored.set(id, pdf);
        versions.push({ id, kind, number, issuedAt: "2026-12-06T00:00:00.000Z", name: `${kind}.pdf`, mime: "application/pdf", reviewStatus: "issued" });
        application.documents[kind] = { content, draftStatus: "ready", currentVersion: id, currentNumber: number, issuedAt: "2026-12-06T00:00:00.000Z" };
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
  const issueButton = page.getByRole("button", { name: "선택 문서 발급" });
  await expect(issueButton).toBeEnabled();
  await issueButton.click();
  await expect(page.getByRole("status")).toContainText("발급 PDF와 발급이력을 저장했습니다.", { timeout: 90_000 });
  expect(prepared.map((snapshot) => snapshot.kind)).toEqual(["completion", "detail"]);
  await expect(page.getByText("RESET-PRISON-20261206-000000000001").first()).toBeVisible();
  await expect(page.getByText("대상 문서가 모두 발급되었습니다.")).toBeVisible();
  await expect(issueButton).toBeDisabled();

  const checkPdf = async (bytes: Buffer, pages: number | "multi", name: string) => {
    const pdf = await PDFDocument.load(bytes);
    if (pages === "multi") expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2);
    else expect(pdf.getPageCount()).toBe(pages);
    for (const paper of pdf.getPages()) {
      expect(paper.getWidth()).toBeCloseTo(595.28, 1);
      expect(paper.getHeight()).toBeCloseTo(841.89, 1);
    }
    const path = info.outputPath(name);
    writeFileSync(path, bytes);
    await info.attach(name, { path, contentType: "application/pdf" });
    return pdf.getPageCount();
  };
  const certificatePages = await checkPdf(stored.get("issued-completion")!, 1, "issued-certificate.pdf");
  const detailPages = await checkPdf(stored.get("issued-detail")!, "multi", "issued-detail.pdf");

  const download = async (name: string) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name, exact: true }).click()]);
    return readFileSync(await (file as Download).path());
  };
  const merged = await download("전체 발급문서 통합 PDF");
  expect(await checkPdf(merged, certificatePages + detailPages === 1 ? 1 : "multi", "merged.pdf")).toBe(certificatePages + detailPages);
  const zip = await JSZip.loadAsync(await download("전체 발급문서 ZIP"));
  expect(Object.keys(zip.files).length).toBe(2);
  const withMaterials = await JSZip.loadAsync(await download("자필 작성자료 포함 ZIP"));
  expect(Object.keys(withMaterials.files).length).toBe(3);
  for (const entry of Object.values(zip.files)) expect((await entry.async("nodebuffer")).subarray(0, 4).toString()).toBe("%PDF");
});

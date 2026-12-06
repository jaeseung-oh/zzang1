import { expect, test } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";

// Production crash 2026-12-06: an application record without documents/materials fields broke the
// prison education admin list ("Cannot read properties of undefined (reading 'completion')").
test("수용자교육 관리자 목록과 상세는 문서·자료 항목이 없는 기존 신청 기록도 열린다", async ({ page, context }) => {
  loadEnvConfig(process.cwd());
  const source = readFileSync("lib/firebase/client.ts", "utf8");
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || source.match(/apiKey: "([^"]+)"/)?.[1];
  const email = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")[0]?.trim() || "cfv47@naver.com";
  const uid = "prison-legacy-record-fixture";
  await context.addInitScript(({ apiKey, uid, email }) => {
    if (location.hostname !== "localhost") return;
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture-refresh", accessToken: "fixture-access", expirationTime: Date.now() + 3600000 }, apiKey, appName: "[DEFAULT]",
    }));
  }, { apiKey, uid, email });
  const legacy = { id: "legacy", studentName: "가상 기존교육생", studyCourseTitle: "가상 재산범죄 재범방지교육", studyCourseId: "property-crime-prevention",
    paymentStatus: "paid", source: "계좌이체", stage: "신청 접수", paidAmount: 299000 };
  const current = { id: "current", studentName: "가상 신규교육생", studyCourseTitle: "가상 마약중독 재범방지교육", studyCourseId: "drug-addiction-relapse-prevention",
    productId: "prison-education-advanced", paymentStatus: "paid", source: "온라인", paymentId: "current", stage: "교육 이수 승인", appliedAt: "2026-12-01",
    documents: {}, materials: [], requiredTypes: [] };
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (url.pathname.startsWith("/api/admin/prison/")) {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      const action = url.pathname.split("/").at(-1);
      const results: Record<string, unknown> = {
        applications: { applications: [current, legacy] }, courses: { courses: [] }, workbooks: { versions: [] },
        application: { application: legacy, history: [], versions: [], api: { officialDrafts: "reset-correspondence-2" } },
      };
      return route.fulfill({ headers, json: results[action || ""] ?? {} });
    }
    if (url.hostname === "localhost") return route.continue();
    if (url.hostname === "identitytoolkit.googleapis.com" && url.pathname.endsWith("/accounts:lookup")) {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    }
    return route.abort();
  });
  await page.goto("/admin/prison-education/");
  await expect(page.getByText("가상 기존교육생").first()).toBeVisible();
  await expect(page.getByText("가상 신규교육생").first()).toBeVisible();
  await page.getByRole("button", { name: "열기", exact: true }).last().click();
  await expect(page.getByRole("tab", { name: "문서 발급" })).toBeVisible();
  await page.getByRole("tab", { name: "문서 발급" }).click();
  await page.getByRole("tab", { name: "작성자료 및 교육 검토" }).click();
  expect(errors).toEqual([]);
});

import { expect, test, type Page } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";

// An existing member's paid courses must stay visible and open after any design change.
// The member, the enrollments and every API answer are fictional and local; nothing reaches production.
const uid = "member-access-fixture";
const email = "member-access@example.invalid";

const paid = (courseId: string, productId: string, productTitle: string, amount: number) => ({
  id: `${uid}_${productId}`, userId: uid, uid, courseId, canonicalCourseId: courseId, productId, courseTitle: productTitle, productTitle, amount,
  status: "active", enrollmentStatus: "active", accessStatus: "active", paymentStatus: "paid", isActive: true, sourceType: "PAYMENT",
  paymentId: `pay-${productId}`, purchasedAt: "2026-11-01T00:00:00.000Z", expiresAt: "2099-01-30T00:00:00.000Z",
});
const enrollments = [
  paid("dui-cbt-basic", "dui-cbt-basic", "음주운전 재범방지교육 기본 수료과정", 49000),
  paid("fraud-advanced", "fraud-advanced", "사기 재범방지교육 심화이수과정", 99000),
];

async function openAsMember(page: Page, path: string) {
  loadEnvConfig(process.cwd());
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || readFileSync("lib/firebase/client.ts", "utf8").match(/apiKey: "([^"]+)"/)?.[1];
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const token = [encode({ alg: "none", typ: "JWT" }), encode({ sub: uid, user_id: uid, email, email_verified: true, iat: now, exp: now + 3600, auth_time: now }), "fixture"].join(".");
  await page.addInitScript(({ apiKey, uid, email, token }) => {
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture", accessToken: token, expirationTime: Date.now() + 3600000 }, apiKey, appName: "[DEFAULT]",
    }));
  }, { apiKey, uid, email, token });
  const writes: string[] = [];
  await page.route((url) => url.hostname !== "localhost", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (url.pathname.endsWith("accounts:lookup")) return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    if (url.pathname === "/api/enrollments/me") {
      const courseId = url.searchParams.get("courseId");
      const rows = courseId ? enrollments.filter((row) => row.courseId === courseId) : enrollments;
      return route.fulfill({ headers, json: { enrollments: rows, access: rows.length > 0 } });
    }
    if (request.method() !== "GET" && url.pathname.startsWith("/api/")) writes.push(url.pathname);
    return route.abort();
  });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  return writes;
}

test("existing member: 마이페이지 shows every paid course", async ({ page }) => {
  await openAsMember(page, "/dashboard/");
  const main = page.locator("main");
  await expect(main.getByText("음주운전 재범방지교육").first()).toBeVisible({ timeout: 30_000 });
  await expect(main.getByText("사기 재범방지교육").first()).toBeVisible();
});

// Firestore is unreachable here, so the lesson record cannot be read. The course opening with its record is in classroom.spec.ts.
test("existing member: without a connection to the record, 강의실 says so and saves nothing over it", async ({ page }) => {
  const writes = await openAsMember(page, "/course-room/?courseId=fraud-advanced");
  await expect(page.locator("main").getByRole("alert")).toContainText("기록은 그대로 있으니", { timeout: 30_000 });
  await expect(page.locator("main").getByRole("button", { name: "다시 열기" })).toBeVisible();
  await expect(page).toHaveURL(/\/course-room\//);
  expect(writes.filter((path) => !/visit|analytics/.test(path))).toEqual([]);
});

test("existing member: visiting the new pages keeps the login and changes nothing", async ({ page }) => {
  const writes = await openAsMember(page, "/");
  for (const path of ["/", "/courses/", "/courses/dui-prevention/"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page.locator("header a[href='/dashboard/']").first()).toBeVisible({ timeout: 30_000 });
  }
  expect(writes.filter((path) => !/visit|analytics/.test(path))).toEqual([]);
});

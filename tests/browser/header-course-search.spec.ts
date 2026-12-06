import { expect, test, type Page } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { readFileSync } from "node:fs";

const queries = [
  ["재", "property-crime-prevention"], ["재산", "property-crime-prevention"],
  ["재산 범죄", "property-crime-prevention"], ["절도", "property-crime-prevention"],
  ["절도죄", "property-crime-prevention"], ["재물손괴", "property-crime-prevention"],
  ["재물 손괴", "property-crime-prevention"], ["장물", "property-crime-prevention"],
  ["사기", "fraud-prevention", "property-crime-prevention"],
  ["횡령", "property-crime-prevention", "corporate-crime-prevention"],
  ["배임", "property-crime-prevention", "corporate-crime-prevention"],
  ["음주", "dui-prevention"], ["숙취", "hangover-driving-prevention"], ["무면허", "unlicensed-driving-prevention"],
  ["강제추행", "sexual-offense-prevention"], ["불법촬영", "digital-sexual-crime-prevention"],
  ["카촬죄", "digital-sexual-crime-prevention"], ["학폭", "school-violence-prevention"],
  ["폭행", "violence-prevention"], ["공무 집행 방해", "obstruction-public-duty-prevention"],
  ["보이스 피싱", "voice-phishing-prevention"], ["도박", "gambling-relapse-prevention", "gambling-venue-prevention"],
  ["마약", "drug-addiction-relapse-prevention"], ["수감자", "/prison-education/"],
  ["구치소", "/prison-education/"], ["가족참여", "/family-education/"],
];

async function openSearch(page: Page) {
  const input = page.getByRole("combobox", { name: "교육과정 검색", exact: true });
  if (!await input.isVisible()) await page.getByRole("button", { name: "교육과정 검색 열기" }).click();
  return input;
}

test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => {
    const { hostname } = new URL(route.request().url());
    return hostname === "localhost" ? route.continue() : route.abort();
  });
});

test("matches published course names and case terms, and supports IME and keyboard selection", async ({ page }) => {
  await page.goto("/");
  const input = await openSearch(page);
  const list = page.getByRole("listbox", { name: "관련 추천 교육과정" });
  await expect(list).toHaveCount(0);
  for (const [query, ...slugs] of queries) {
    await input.fill(query);
    for (const slug of slugs) {
      const href = slug.startsWith("/") ? slug : `/courses/${slug}/`;
      await expect(list.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
  }
  await input.fill("관련없는문자열xyz");
  await expect(page.getByText("일치하는 교육과정이 없습니다.")).toBeVisible();
  await input.fill("아동학대");
  await expect(list.getByRole("option")).toHaveCount(0);
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await expect(input).toHaveValue("");
  await expect(list).toHaveCount(0);
  await input.dispatchEvent("compositionstart");
  await input.fill("절");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/$/);
  await expect(list).toHaveCount(0);
  await input.dispatchEvent("compositionend");
  await expect(list.locator('a[href="/courses/property-crime-prevention/"]')).toBeVisible();
  await input.press("Escape");
  await expect(list).toHaveCount(0);
  const reopened = await openSearch(page);
  await reopened.click();
  await reopened.fill("절도죄");
  await reopened.press("ArrowDown");
  await expect(list.getByRole("option", { selected: true })).toHaveCount(1);
  await reopened.press("Enter");
  await expect(page).toHaveURL(/\/courses\/property-crime-prevention\/$/);
});

test("search results overlay the existing header and page at desktop and mobile widths", async ({ page }) => {
  test.setTimeout(90_000);
  for (const width of [2560, 1920, 1440, 1280, 1024, 768, 430, 390, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    const account = page.locator(".site-account-bar");
    await expect(account.getByRole("link", { name: "로그인", exact: true })).toBeVisible();
    await expect(account.getByRole("link", { name: "회원가입", exact: true })).toBeVisible();
    const geometry = () => page.evaluate(() => ({
      header: document.querySelector(".global-site-header")?.getBoundingClientRect().height,
      hero: document.querySelector("#home-premium-title")?.getBoundingClientRect().top,
      main: document.querySelector("main")?.getBoundingClientRect().top,
      height: document.documentElement.scrollHeight,
      width: document.documentElement.scrollWidth,
    }));
    const before = await geometry();
    const input = await openSearch(page);
    await input.fill("횡령");
    const list = page.getByRole("listbox", { name: "관련 추천 교육과정" });
    await expect(list).toBeVisible();
    const box = await list.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(await geometry()).toEqual(before);
    await expect(account.getByRole("link", { name: "로그인", exact: true })).toBeVisible();
    await expect(account.getByRole("link", { name: "회원가입", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "검색어 지우기" }).click();
    await expect(list).toHaveCount(0);
    await input.fill("재산");
    await list.locator('a[href="/courses/property-crime-prevention/"]').click();
    await expect(page).toHaveURL(/\/courses\/property-crime-prevention\/$/);
    await page.waitForLoadState();
  }
});

test("signed-in account controls remain visible and the query stays in the input", async ({ page, context }) => {
  loadEnvConfig(process.cwd());
  const source = readFileSync("lib/firebase/client.ts", "utf8");
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || source.match(/apiKey: "([^"]+)"/)?.[1];
  expect(apiKey).toBeTruthy();
  const uid = "header-course-search-fixture";
  const email = "header-course-search@example.invalid";
  await context.addInitScript(({ apiKey, uid, email }) => {
    if (location.hostname !== "localhost") return;
    localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
      uid, email, emailVerified: true, isAnonymous: false,
      providerData: [{ providerId: "password", uid: email, email }],
      stsTokenManager: { refreshToken: "fixture-refresh", accessToken: "fixture-access", expirationTime: Date.now() + 3600000 },
      apiKey, appName: "[DEFAULT]",
    }));
  }, { apiKey, uid, email });
  await context.route("**/*", (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (hostname === "localhost") return route.continue();
    if (hostname === "identitytoolkit.googleapis.com" && pathname.endsWith("/accounts:lookup")) {
      const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
    }
    return route.abort();
  });
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url() + (request.postData() || "")));
  await page.goto("/");
  const account = page.locator(".site-account-bar");
  await expect(account.getByRole("link", { name: "마이페이지" })).toBeVisible();
  await expect(account.getByRole("button", { name: "로그아웃" })).toBeVisible();
  const input = await openSearch(page);
  const query = "송신금지91x";
  await input.fill(query);
  await expect(page.getByText("일치하는 교육과정이 없습니다.")).toBeVisible();
  await expect(account.getByRole("link", { name: "마이페이지" })).toBeVisible();
  expect(requests.some((request) => request.includes(query) || request.includes(encodeURIComponent(query)))).toBe(false);
  expect(await page.evaluate((text) => {
    const values = [location.href, document.cookie, ...Object.values(localStorage), ...Object.values(sessionStorage)];
    return values.some((value) => value.includes(text));
  }, query)).toBe(false);
});

test("search is visibly offered at every width, even with the router's legacy header CSS", async ({ page }) => {
  test.setTimeout(90_000);
  // Production pages also carry the routing Worker's legacy account-bar CSS.
  const legacyCss = readFileSync("releases/home-cards/account-bar-legacy.txt", "utf8");
  for (const width of [1920, 1440, 1366, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await page.addStyleTag({ content: legacyCss });
    const input = page.getByRole("combobox", { name: "교육과정 검색", exact: true });
    if (width >= 1280) {
      await expect(input).toBeVisible();
      await expect(page.getByRole("button", { name: "교육과정 검색 열기" })).toBeHidden();
      await input.fill("절도");
      await expect(page.getByRole("button", { name: "검색어 지우기" })).toBeVisible();
    } else {
      const toggle = page.getByRole("button", { name: "교육과정 검색 열기" });
      await expect(toggle).toBeVisible();
      await expect(toggle).toContainText("교육 검색");
      const box = await toggle.boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      await toggle.click();
      await expect(input).toBeVisible();
      await expect(page.getByRole("button", { name: "교육과정 검색 닫기" })).toContainText("닫기");
    }
  }
});

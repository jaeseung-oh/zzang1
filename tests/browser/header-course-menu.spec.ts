import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort());
});

test("the course menu opens under the mouse, lists every course and leads to the chosen one", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("/");
  const menu = page.locator("#site-course-menu");
  await expect(menu).toHaveCount(0);
  await page.locator('nav[aria-label="주요 메뉴"]').getByRole("link", { name: "교육과정", exact: true }).hover();
  await expect(menu.getByRole("link")).toHaveCount(21);
  await menu.getByRole("link", { name: "디지털성범죄 재범방지교육" }).hover();
  await page.waitForTimeout(400);
  await menu.getByRole("link", { name: "디지털성범죄 재범방지교육" }).click();
  await expect(page).toHaveURL(/\/courses\/digital-sexual-crime-prevention\/$/);
  await expect(page.locator("h1")).toContainText("디지털성범죄 재범방지교육");
  await expect(menu).toHaveCount(0);
});

test("the course menu also works by keyboard, closes with Escape and when the mouse leaves", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("/");
  const menu = page.locator("#site-course-menu");
  const button = page.getByRole("button", { name: "사건유형별 교육과정 열기" });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await page.locator('nav[aria-label="주요 메뉴"]').getByRole("link", { name: "교육과정", exact: true }).hover();
  await expect(menu).toBeVisible();
  await page.mouse.move(640, 800);
  await expect(menu).toHaveCount(0);
});

for (const width of [360, 820, 959, 960, 1024, 1280]) {
  test(`the header stays on one line at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    const layout = await page.evaluate(() => {
      const header = document.querySelector(".global-site-header")!;
      return { overflow: document.documentElement.scrollWidth - innerWidth, height: header.getBoundingClientRect().height, nameEnd: header.querySelector('a[aria-label$="홈"] span')!.getBoundingClientRect().right, navStart: header.querySelector('nav[aria-label="주요 메뉴"] a')!.getBoundingClientRect().left, right: Math.max(...[...header.querySelectorAll("a, button")].map((item) => item.getBoundingClientRect().right)) };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.height).toBeLessThanOrEqual(75);
    expect(layout.right).toBeLessThanOrEqual(width);
    if (width >= 820) expect(layout.navStart - layout.nameEnd).toBeGreaterThanOrEqual(8);
    await expect(page.locator('nav[aria-label="주요 메뉴"]')).toBeVisible({ visible: width >= 820 });
  });
}

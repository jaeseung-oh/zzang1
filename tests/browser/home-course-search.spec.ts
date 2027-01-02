import { expect, test, type Page } from "@playwright/test";

const shots = process.env.RESETEDU_FLOW_SHOTS;
const box = (page: Page) => page.getByRole("combobox", { name: "죄명이나 사건으로 교육 찾기" });
const rows = (page: Page) => page.getByRole("grid", { name: "추천 교육" }).getByRole("row");

test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort());
});

test("finds a course while typing, with the keyboard, and Enter never leaves the page", async ({ page }) => {
  await page.goto("/");
  const input = box(page);
  await input.fill("강");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText("성범죄 재범방지교육");
  await expect(rows(page).first()).toContainText(/‘강제추행’ 관련 교육 · [\d,]+원부터/);
  await input.fill("성");
  await expect(rows(page)).toHaveCount(5);
  await expect(page.getByRole("status").filter({ hasText: "추천 교육 5개" })).toHaveCount(1);
  // Enter marks the first result and keeps the list.
  await input.press("Enter");
  await expect(rows(page).first()).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/\/$/);
  await input.press("ArrowDown");
  await expect(rows(page).nth(1)).toHaveAttribute("aria-selected", "true");
  await input.press("Escape");
  await expect(rows(page)).toHaveCount(0);
  // Enter that ends a Korean syllable does nothing.
  await input.fill("음주");
  await input.dispatchEvent("compositionstart");
  await input.press("Enter");
  await expect(page.locator('[role="row"][aria-selected="true"]')).toHaveCount(0);
  await input.dispatchEvent("compositionend");
  await page.getByRole("button", { name: "찾기", exact: true }).click();
  await expect(rows(page).first()).toHaveAttribute("aria-selected", "true");
  await page.mouse.click(5, page.viewportSize()!.height - 5);
  await expect(rows(page)).toHaveCount(0);
  await input.click();
  await page.getByRole("button", { name: "검색어 지우기" }).click();
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
});

test("신청하기 chooses the course in the picker and the choice reaches the order page", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => { sent.push(decodeURIComponent(request.url()) + (request.postData() || "")); });
  await page.goto("/");
  // One of the first eight, and one that is behind "다른 사건 더 보기".
  for (const [query, title, category] of [["강제추행", "성범죄 재범방지교육", "sexual-offense-prevention"], ["학폭", "학교폭력 재발방지교육", "school-violence-prevention"]]) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await box(page).fill(query);
    await page.getByRole("button", { name: `${title} 신청하기` }).click();
    await expect(rows(page)).toHaveCount(0);
    const chosen = page.locator('#pick input[name="home-pick-case"]:checked');
    await expect(chosen).toHaveValue(category);
    await expect(page.locator("#pick label:has(input:checked)").first()).toBeInViewport();
    await expect(page.locator("#pick dl")).toContainText(title);
    await expect(box(page)).toHaveValue("");
  }
  const plan = page.locator('#pick input[name="home-pick-plan"][value="advanced"]');
  await plan.check();
  await page.locator("#pick").getByRole("link", { name: "심화이수과정 99,000원 신청하기", exact: true }).click();
  await expect(page).toHaveURL(/\/checkout\/order\/\?categoryId=school-violence-prevention&productId=school-violence-advanced/);
  await expect(page.locator("main")).toContainText("학교폭력", { timeout: 30_000 });
  expect(sent.filter((request) => /학폭|강제추행/.test(request))).toEqual([]);
  // Nothing of the search is left in the browser.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toMatch(/학폭|강제추행/);
  await page.goBack();
  await expect(box(page)).toHaveValue("");
});

test("자세히 보기 opens the course, and a case without a course gets the general one and the phone", async ({ page }) => {
  await page.goto("/");
  await box(page).fill("스토킹");
  await expect(page.getByText("딱 맞는 전용 교육을 찾지 못했어요. 준법의식 교육을 보거나 전화로 문의해 주세요.")).toBeVisible();
  await expect(page.getByRole("link", { name: "준법의식 교육 보기" })).toHaveAttribute("href", "/courses/legal-compliance-awareness/");
  await expect(page.getByRole("search").getByRole("link", { name: "전체 교육 보기" })).toHaveAttribute("href", "/courses/");
  await expect(page.getByRole("link", { name: "전화 010-7727-8619" })).toHaveAttribute("href", /^tel:/);
  await box(page).fill("아청법");
  await expect(page.getByText("행위에 맞는 교육을 고르세요", { exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(3);
  await box(page).fill("토토");
  await expect(rows(page).nth(1)).toContainText("운영, 총판, 환전을 한 경우");
  await page.getByRole("link", { name: "도박중독 재발방지교육 자세히 보기" }).click();
  await expect(page).toHaveURL(/\/courses\/gambling-relapse-prevention\/$/);
});

for (const [width, height] of [[320, 568], [360, 640], [390, 664], [768, 1024], [820, 1180], [1280, 720]]) {
  test(`search box fits ${width}px and opening it moves nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const input = box(page);
    const layout = () => page.evaluate(() => ({ title: document.querySelector("h1")!.getBoundingClientRect().top, scroll: scrollY, page: document.documentElement.scrollHeight, overflow: document.documentElement.scrollWidth - innerWidth }));
    const before = await layout();
    expect(before.overflow).toBe(0);
    const field = await input.evaluate((element) => ({ height: element.parentElement!.getBoundingClientRect().height, font: parseFloat(getComputedStyle(element).fontSize), top: element.parentElement!.getBoundingClientRect().top, header: document.querySelector("header")!.getBoundingClientRect().bottom }));
    expect(field.height).toBeGreaterThanOrEqual(48);
    expect(field.height).toBeLessThanOrEqual(52);
    expect(field.font).toBeGreaterThanOrEqual(16);
    expect(field.top).toBeGreaterThan(field.header);
    if (width >= 360) await expect(page.locator('[class*="heroActions"] > a')).toBeInViewport({ ratio: 1 });
    if (shots) {
      await page.screenshot({ path: `${shots}/search-${width}-empty.png` });
      await page.locator('section[aria-labelledby="home-change"]').screenshot({ path: `${shots}/change-${width}.png`, style: 'header, [class*="stickyBar"] { visibility: hidden !important; }' });
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    }
    await input.fill("성");
    await expect(rows(page)).toHaveCount(5);
    if (shots) await page.screenshot({ path: `${shots}/search-${width}-list.png` });
    expect(await layout()).toEqual(before);
    const list = await page.getByRole("grid", { name: "추천 교육" }).evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { bottom: rect.bottom - innerHeight, left: rect.left, right: rect.right - innerWidth, small: [...document.querySelectorAll('[role="search"] :is(button, a)')].filter((item) => item.getBoundingClientRect().height < 44).length };
    });
    expect(list.bottom).toBeLessThanOrEqual(0);
    expect(list.left).toBeGreaterThanOrEqual(0);
    expect(list.right).toBeLessThanOrEqual(0);
    expect(list.small).toBe(0);
    // The last result can be reached inside the list.
    await input.press("ArrowUp");
    await expect(rows(page).last()).toBeInViewport({ ratio: 0.95 });
    // Nothing, such as the phone's bottom bar, lies over its buttons.
    await rows(page).last().getByRole("link").click({ trial: true });
    // A phone keyboard leaves about half of the screen.
    await page.setViewportSize({ width, height: Math.round(height * 0.6) });
    await expect.poll(() => page.getByRole("grid", { name: "추천 교육" }).evaluate((element) => element.getBoundingClientRect().bottom - innerHeight)).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width, height });
    await input.fill("스토킹");
    if (shots) await page.screenshot({ path: `${shots}/search-${width}-none.png` });
  });
}

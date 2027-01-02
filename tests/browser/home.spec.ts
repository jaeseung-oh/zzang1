import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort());
});

test("choosing a case and a plan updates the price and materials and leads to that order", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => { if (!request.url().startsWith("http://localhost")) requests.push(decodeURIComponent(request.url()) + (request.postData() || "")); });
  await page.goto("/");
  const pick = page.locator("#pick");
  await expect(pick.locator("input:checked")).toHaveCount(0);
  await expect(pick.getByRole("button", { name: "과정을 선택해 주세요" })).toBeDisabled();
  await expect(pick.locator('a[href*="/checkout/"]')).toHaveCount(0);
  await pick.getByRole("button", { name: /다른 사건 13개 더 보기/ }).click();
  await pick.getByRole("radio", { name: "학교폭력" }).check();
  // A case alone does not lead to payment.
  await expect(pick.getByRole("button", { name: "과정을 선택해 주세요" })).toBeDisabled();
  await expect(pick.locator('a[href*="/checkout/"]')).toHaveCount(0);
  await pick.getByRole("radio", { name: "심리상담 종합과정 219,000원" }).check();
  await expect(pick.getByText("상담의견서와 기관탄원서는 상담과 검토가 끝난 뒤 받습니다.")).toBeVisible();
  await pick.getByRole("radio", { name: /심화이수과정/ }).check();
  const pay = pick.getByRole("link", { name: "심화이수과정 99,000원 신청하기", exact: true });
  await expect(pay).toHaveAttribute("href", "/checkout/order/?categoryId=school-violence-prevention&productId=school-violence-advanced");
  await expect(pick.locator('[class*="total"] strong')).toHaveText("99,000원");
  // Leaving and coming back keeps the choice; it is not sent anywhere.
  await page.goto("/about/");
  await page.goBack();
  await expect(pay).toHaveAttribute("href", /school-violence-advanced/);
  expect(requests.filter((request) => /school-violence|학교폭력/.test(request))).toEqual([]);
});

test("plan cards: order, keyboard choice, the note on the basic plan, and a case change keeps the plan", async ({ page }) => {
  await page.goto("/");
  const pick = page.locator("#pick");
  const plans = pick.locator('input[name="home-pick-plan"]');
  expect(await plans.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value))).toEqual(["advanced", "counseling", "basic"]);
  await expect(pick.getByRole("button", { name: "심화로 바꾸기" })).toHaveCount(0);
  await plans.first().focus();
  await page.keyboard.press("Space");
  await expect(plans.first()).toBeChecked();
  // A plan without a case leads back to the first step, not to payment.
  await pick.getByRole("button", { name: "사건을 골라 주세요" }).click();
  await expect(pick.locator('input[name="home-pick-case"]').first()).toBeFocused();
  await plans.first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(pick.getByRole("radio", { name: "기본 수료과정 49,000원" })).toBeChecked();
  await expect(pick.getByText("50,000원을 더하면 추가 교육 2개와 상세내역서까지 받을 수 있어요.")).toBeVisible();
  await pick.getByRole("radio", { name: "준법의식 교육" }).check();
  await expect(plans.last()).toBeChecked();
  await expect(pick.getByText("50,000원을 더하면 추가 교육 1개와 상세내역서까지 받을 수 있어요.")).toBeVisible();
  await expect(pick.getByRole("link", { name: "기본 수료과정 49,000원 신청하기" })).toHaveAttribute("href", /legal-compliance-awareness-basic/);
  await pick.getByRole("button", { name: "심화로 바꾸기" }).click();
  await expect(plans.first()).toBeChecked();
  await expect(plans.first()).toBeFocused();
  await expect(pick.getByRole("button", { name: "심화로 바꾸기" })).toHaveCount(0);
});

test("the two samples open in a dialog marked as an example", async ({ page }) => {
  await page.goto("/");
  for (const [button, title] of [["상세내역서 예시 보기", "교육이수 상세내역서 예시"], ["의견서 예시 보기", "심리상담 의견서 예시"]]) {
    await page.getByRole("button", { name: button, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: title });
    await expect(dialog.getByText("예시", { exact: true })).toBeVisible();
    await expect.poll(() => dialog.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(400);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  await expect(page.locator('#pick input:checked')).toHaveCount(0);
});

test("the course list page keeps its short plan list", async ({ page }) => {
  await page.goto("/courses/");
  await expect(page.locator("#pick")).toContainText("어디까지 준비할까요?");
  await expect(page.locator('#pick input[name="home-pick-plan"]').first()).toHaveValue("basic");
  await expect(page.getByText("센터 추천")).toHaveCount(0);
});

for (const width of [320, 360, 390, 768, 820, 1024, 1280, 1440]) {
  test(`home slogan is exactly two lines and the change section fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const result = await page.evaluate(() => {
      const rect = (element: Element) => element.getBoundingClientRect();
      const lines = (element: Element) => { const range = document.createRange(); range.selectNodeContents(element); return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size; };
      const slogan = [...document.querySelectorAll('h1 [class*="heroLine"]')];
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        slogan: slogan.map(lines),
        inColumn: slogan.every((line) => line.scrollWidth <= line.clientWidth + 1),
        button: rect(document.querySelector('[class*="heroActions"] > a')!).bottom < innerHeight,
        heading: [...document.querySelectorAll("#home-change > span")].map(lines),
        words: document.querySelector('section[aria-labelledby="home-change"]')!.textContent!.includes("직접 씁니다"),
      };
    });
    expect(result).toEqual({ overflow: 0, slogan: [1, 1], inColumn: true, button: true, heading: [1, 1], words: false });
    await page.locator('section[aria-labelledby="home-change"]').getByRole("link", { name: "내 사건 고르고 시작하기" }).click();
    await expect(page).toHaveURL(/#pick$/);
  });
}

test("without JavaScript the page still has its text, prices, reviews, answers and 21 course links", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://localhost:4321/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toContainText("온라인 재범방지교육 및 양형자료 준비");
  await expect(page.locator("#courses li a[href^='/courses/']")).toHaveCount(21);
  // Fails when the public reviews could not be loaded during the build: build again before a release.
  await expect(page.locator('section[aria-labelledby="home-reviews"] li:visible')).toHaveCount(3);
  await expect(page.locator('section[aria-labelledby="home-faq"] details p').first()).toBeAttached();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  await context.close();
});

for (const width of [360, 1280]) {
  test(`more reviews open below the first three, newest first, at ${width}px`, async ({ page }) => {
    const reviews = Array.from({ length: 20 }, (_, index) => ({ id: `r${index}`, courseId: "dui", courseName: "음주운전 재범방지교육", publicNickname: "", title: `후기 ${index}`, content: "자료가 좋았어요", rating: null, createdAt: `2027-01-${String(index + 1).padStart(2, "0")}T00:00:00Z`, updatedAt: "" }));
    await page.route("**/api/reviews?*", (route) => route.fulfill({ json: { reviews }, headers: { "Access-Control-Allow-Origin": "*" } }));
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    const section = page.locator('section[aria-labelledby="home-reviews"]');
    await expect(section.locator("li h3:visible")).toHaveText(["후기 19", "후기 18", "후기 17"]);
    await section.getByText("후기 더보기").click();
    await expect(section.locator("li:visible")).toHaveCount(16);
    await expect(section.locator("li h3").last()).toHaveText("후기 4");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await section.getByText("후기 더보기").click();
    await expect(section.locator("li:visible")).toHaveCount(3);
  });
}

for (const width of [360, 390, 768, 834, 1024, 1280]) {
  test(`home layout holds at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await page.locator('input[name="home-pick-case"][value="dui"]').check();
    for (const tier of ["basic", "advanced", "counseling"]) {
      await page.locator(`input[name="home-pick-plan"][value="${tier}"]`).check();
      const layout = await page.evaluate(() => {
        const rect = (element: Element) => element.getBoundingClientRect();
        const first = document.querySelector("h1 span")!;
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          firstLineFits: first.scrollWidth <= first.clientWidth + 1 && rect(first).height < 40,
          heroButtons: [...document.querySelectorAll('[class*="heroActions"] > *')].map((element) => Math.round(rect(element).top)),
          columnEnds: [...document.querySelectorAll('[class*="pickGrid"] > div')].map((element) => rect(element.lastElementChild!).bottom),
          planLines: [...document.querySelectorAll('[class*="plan-cards_head"]')].map((element) => Math.round(rect(element.children[0]).top - rect(element.children[1]).top)),
        };
      });
      expect(layout.overflow).toBeLessThanOrEqual(0);
      expect(layout.firstLineFits).toBe(true);
      expect(new Set(layout.heroButtons).size).toBe(1);
      expect(layout.planLines).toEqual([0, 0, 0]);
      if (width >= 820) expect(Math.abs(layout.columnEnds[0] - layout.columnEnds[1])).toBeLessThan(1);
    }
  });
}

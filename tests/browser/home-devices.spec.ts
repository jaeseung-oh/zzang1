import { expect, test } from "@playwright/test";

// Screen sizes of phones and tablets in use, upright and on their side. The engine is Chromium: Safari itself is not checked here.
const devices: [string, number, number, number][] = [
  ["iPhone SE", 375, 667, 2], ["iPhone 15", 393, 852, 3], ["iPhone 15 Pro Max", 430, 932, 3],
  ["Galaxy S24", 360, 780, 3], ["Galaxy S24 Ultra", 412, 915, 3], ["Galaxy Z Flip cover side", 344, 882, 3], ["Galaxy Z Fold open", 690, 829, 2.6],
  ["iPad mini", 744, 1133, 2], ["iPad", 820, 1180, 2], ["iPad Pro 13", 1032, 1376, 2], ["Galaxy Tab S9", 800, 1280, 2],
];

test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort());
});

for (const [name, short, long, deviceScaleFactor] of devices) {
  test(`home page and search on ${name}, upright and on its side`, async ({ browser }, info) => {
    if (info.project.name !== "mobile-chrome") return; // the sizes are set here, one run is enough
    for (const [width, height] of [[short, long], [long, short]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: true, isMobile: true, baseURL: info.project.use.baseURL });
      await context.route("**/*", (route) => new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort());
      const page = await context.newPage();
      const label = `${name} ${width}x${height}`;
      await page.goto("/");
      const layout = await page.evaluate(() => {
        const lines = (element: Element) => { const range = document.createRange(); range.selectNodeContents(element); return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size; };
        const change = document.querySelector('section[aria-labelledby="home-change"]')!;
        // Text that runs out of the screen, including inside boxes that hide it.
        const outside = [...document.querySelectorAll("main :is(h1, h2, h3, p, a, button, dd, dt, label, strong)")].filter((element) => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && !element.closest('[class*="heroSamples"], [class*="srOnly"]') && (box.right > innerWidth + 1 || box.left < -1) && !element.closest('[class*="scroll"], [class*="Scroll"], [class*="track"], [class*="cards"]');
        }).map((element) => element.textContent!.slice(0, 30));
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          slogan: [...document.querySelectorAll('h1 [class*="heroLine"]')].map(lines),
          rows: [...change.querySelectorAll("li")].map((row) => row.children.length),
          words: /직접 씁니다|들어갈 내용/.test(change.textContent!),
          outside,
        };
      });
      expect(layout, label).toEqual({ overflow: 0, slogan: [1, 1], rows: [2, 2, 2], words: false, outside: [] });
      const input = page.getByRole("combobox", { name: "죄명이나 사건으로 교육 찾기" });
      await input.tap();
      await input.fill("성");
      const rows = page.getByRole("grid", { name: "추천 교육" }).getByRole("row");
      await expect(rows).toHaveCount(5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), label).toBe(0);
      // The last result can be scrolled to and pressed.
      await rows.last().getByRole("button", { name: /신청하기/ }).tap();
      await expect(page.locator('#pick input[name="home-pick-case"]:checked')).toHaveCount(1);
      await expect(page.locator("#pick label:has(input:checked)").first()).toBeInViewport();
      await context.close();
    }
  });
}

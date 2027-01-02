import { expect, test } from "@playwright/test";

const path = "/columns/dui-relapse-prevention-plan/";

test("음주운전 재발방지계획서 칼럼: 정적 HTML·SEO·목차·시각자료·과정 링크", async ({ page, request }) => {
  const response = await request.get(path);
  expect(response.status()).toBe(200);
  const html = await response.text();
  for (const text of ["음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요?", "인지왜곡(Cognitive Distortion)", "실행의도(Implementation Intention)", "법령에 따른 의무교육을 대체하지 않습니다."]) {
    expect(html).toContain(text);
  }
  expect(html).not.toMatch(/\[\[(?:figure|button|source|sign)|이 위치에/);

  await page.goto(path);
  await expect(page).toHaveTitle("음주운전 재발방지계획서 작성 방법 및 예시 | 리셋재범방지교육센터");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://resetedu.kr/columns/dui-relapse-prevention-plan/");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://resetedu.kr/images/brand/og-logo-v2.png");
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  const article = schemas.flatMap((text) => JSON.parse(text)).find((entry) => entry["@type"] === "Article");
  expect(article).toMatchObject({ headline: "음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요?", inLanguage: "ko-KR", datePublished: "2026-12-06", mainEntityOfPage: "https://resetedu.kr" + path });

  await expect(page.locator('nav[aria-label="목차"] a')).toHaveCount(7);
  await expect(page.locator("article table")).toHaveCount(3);
  const bars = await page.locator("[data-chart] [data-value]").evaluateAll((elements) => elements.map((element) => {
    const bar = element.getBoundingClientRect().width;
    const track = element.parentElement!.getBoundingClientRect().width;
    return Math.abs(bar / track - Number(element.getAttribute("data-value")) / 25);
  }));
  expect(bars).toHaveLength(3);
  for (const error of bars) expect(error).toBeLessThan(0.01);
  await expect(page.locator(".plan-steps li")).toHaveCount(5);

  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  await page.locator('nav[aria-label="목차"] a').nth(5).click();
  await expect(page).toHaveURL(/#section-06$/);
  await expect.poll(() => page.locator("#section-06").evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBeLessThan(200);

  for (const slug of ["dui-prevention", "hangover-driving-prevention"]) {
    await expect(page.locator(`main a[href="/courses/${slug}/"]`)).toHaveCount(2);
    expect((await request.get(`/courses/${slug}/`)).status()).toBe(200);
  }
  await page.locator('main a[href="/courses/hangover-driving-prevention/"]').last().click();
  await expect(page).toHaveURL(/\/courses\/hangover-driving-prevention\/$/);
});

test("전문가 칼럼 목록은 새 칼럼을 먼저, 기존 칼럼을 함께 보여 준다", async ({ page }) => {
  await page.goto("/columns/");
  const titles = await page.locator(".column-listing-title").allTextContents();
  const dates = await page.locator(".column-listing time").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime") || ""));
  expect(dates.length).toBe(titles.length);
  expect(dates).toEqual([...dates].sort().reverse());
  // Older columns stay listed after newer ones.
  const dui = titles.indexOf("음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요?");
  const first = titles.indexOf("형사사건 재범방지교육, 어떤 교육을 받느냐가 중요한 이유");
  expect(dui).toBeGreaterThanOrEqual(0);
  expect(first).toBeGreaterThan(dui);
  await expect(page.getByText("재발방지계획서 작성 가이드").first()).toBeVisible();
});

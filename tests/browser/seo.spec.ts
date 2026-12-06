import { expect, test } from "@playwright/test";
import { platformCourseCategories } from "../../lib/course/platform-courses";

test("public SEO artifacts match the exported pages", async ({ page, request }) => {
  const sitemap = await request.get("/sitemap.xml");
  const rss = await request.get("/rss.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(rss.ok()).toBeTruthy();

  await page.goto("/columns/");
  await expect(page.locator('head link[type="application/rss+xml"]')).toHaveAttribute("href", "https://resetedu.kr/rss.xml");

  const artifacts = await page.evaluate(({ sitemapXml, rssXml }) => {
    const parser = new DOMParser();
    const sitemapDocument = parser.parseFromString(sitemapXml, "application/xml");
    const rssDocument = parser.parseFromString(rssXml, "application/xml");
    return {
      errors: sitemapDocument.querySelectorAll("parsererror").length + rssDocument.querySelectorAll("parsererror").length,
      urls: Array.from(sitemapDocument.querySelectorAll("url > loc"), (node) => node.textContent ?? ""),
      columns: Array.from(rssDocument.querySelectorAll("item > link"), (node) => node.textContent ?? ""),
    };
  }, { sitemapXml: await sitemap.text(), rssXml: await rss.text() });

  expect(artifacts.errors).toBe(0);
  expect(artifacts.columns).not.toHaveLength(0);
  expect(artifacts.columns.sort()).toEqual(artifacts.urls.filter((url) => /\/columns\/[^/]+\/$/.test(url)).sort());
  const courseUrls = platformCourseCategories.map(({ slug }) => `https://resetedu.kr/courses/${slug}/`);
  expect(artifacts.urls.filter((url) => /\/courses\/[^/]+\/$/.test(url)).sort()).toEqual(courseUrls.sort());

  for (const canonical of [...courseUrls, ...artifacts.columns]) {
    const response = await request.get(new URL(canonical).pathname);
    expect(response.status(), canonical).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<link rel="canonical" href="${canonical}"`);
    expect(html).not.toMatch(/<meta name="robots" content="[^"]*noindex/);
  }
});

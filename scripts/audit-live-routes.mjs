import { chromium } from "playwright";

const origin = "https://resetedu.kr";
const routes = [
  "/", "/courses/", "/login/", "/signup/", "/dashboard/", "/checkout/",
  "/payment/success/", "/prison-education/", "/prison-education/checkout/",
  "/admin/", "/admin/prison-education/", "/verify-document/",
];
const profiles = [
  { name: "desktop", viewport: { width: 1280, height: 900 } },
  { name: "mobile", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
const browser = await chromium.launch({
  executablePath: process.env.RESETEDU_CHROMIUM || undefined,
  args: ["--disable-dev-shm-usage"],
});
const results = [];

try {
  for (const { name, ...profile } of profiles) {
    const context = await browser.newContext({ ...profile, serviceWorkers: "block" });
    await context.route("**/*", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin || !["GET", "HEAD"].includes(request.method()) ||
          /^\/(?:api|naver-tracking)(?:\/|$)/.test(url.pathname)) {
        return route.abort();
      }
      return route.continue();
    });
    for (const path of routes) {
      const page = await context.newPage();
      const result = { profile: name, path, status: null, assets: 0, errors: [], consoleErrors: [] };
      const onResponse = (response) => {
        const { pathname } = new URL(response.url());
        if (!/\/_next\/static\/.*\.(?:js|css)$/.test(pathname)) return;
        result.assets += 1;
        const mime = response.headers()["content-type"] ?? "";
        const expectedMime = pathname.endsWith(".css") ? /text\/css/i : /javascript/i;
        if (response.status() >= 400 || !expectedMime.test(mime)) {
          result.errors.push(`${pathname} HTTP ${response.status()} ${mime}`);
        }
      };
      const onRequestFailed = (request) => {
        const { pathname, origin: requestOrigin } = new URL(request.url());
        if (requestOrigin === origin && /\/_next\/static\/.*\.(?:js|css)$/.test(pathname) &&
            request.failure()?.errorText !== "net::ERR_ABORTED") {
          result.errors.push(`${pathname} ${request.failure()?.errorText}`);
        }
      };
      const onPageError = (error) => result.errors.push(error.message);
      const onConsole = (message) => {
        if (message.type() === "error") result.consoleErrors.push(message.text());
      };
      page.on("response", onResponse);
      page.on("requestfailed", onRequestFailed);
      page.on("pageerror", onPageError);
      page.on("console", onConsole);
      try {
        const response = await page.goto(origin + path, { waitUntil: "load", timeout: 25_000 });
        result.status = response?.status() ?? null;
        result.webpack = await page.evaluate(() =>
          document.querySelector('script[src*="/webpack-"]')?.getAttribute("src") ?? null);
        result.accountBar = await page.locator(".site-account-bar").count();
        if (path === "/") {
          result.mobileProcessNotice = await page.getByText("약 1시간 이내 교육 수료 및 즉시 발급", { exact: true }).first().isVisible();
        }
      } catch (error) {
        result.errors.push(error.message);
      } finally {
        page.off("response", onResponse);
        page.off("requestfailed", onRequestFailed);
        page.off("pageerror", onPageError);
        page.off("console", onConsole);
      }
      results.push(result);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify(results, null, 2));
if (results.length !== profiles.length * routes.length ||
    results.some(({ status, assets, errors }) => status !== 200 || !assets || errors.length)) {
  process.exitCode = 1;
}

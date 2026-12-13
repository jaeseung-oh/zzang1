#!/usr/bin/env node
// Read-only check of every sitemap URL after JavaScript runs, PC and mobile, compared with the
// first HTTP response a crawler receives. Finds: title/description/canonical/robots that change
// after hydration, missing or repeated H1, images without alt, duplicate rendered titles and
// descriptions. Usage: node scripts/seo-render-audit.mjs [origin] [extra,paths]
// Needs Playwright's Chromium (RESETEDU_CHROMIUM may point to a system binary). Ads and analytics
// requests are blocked so no conversion or page view is recorded.
import fs from "node:fs";
import { chromium } from "playwright";

const origin = (process.argv[2] || "https://resetedu.kr").replace(/\/$/, "");
const extra = (process.argv[3] || "").split(",").filter(Boolean);
const crawler = "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)";
const systemChromium = "/nix/store/lpdrfl6n16q5zdf8acp4bni7yczzcx3h-idx-builtins/bin/chromium";
const executablePath = process.env.RESETEDU_CHROMIUM || (fs.existsSync(systemChromium) ? systemChromium : undefined);

const decode = (value) => value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const sitemap = await (await fetch(origin + "/sitemap.xml", { headers: { "User-Agent": crawler } })).text();
const paths = [...new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(decode(match[1])).pathname).concat(extra))];

async function initial(path) {
  const html = await (await fetch(origin + path, { headers: { "User-Agent": crawler } })).text();
  const head = html.slice(0, Math.max(0, html.indexOf("</head>")));
  const pick = (pattern) => decode(head.match(pattern)?.[1] || "");
  return {
    title: pick(/<title>([^<]*)<\/title>/),
    description: pick(/<meta name="description" content="([^"]*)"/),
    canonical: pick(/<link rel="canonical" href="([^"]*)"/),
    robots: pick(/<meta name="robots" content="([^"]*)"/),
  };
}

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const findings = [];
const rendered = new Map();
const devices = {
  pc: { viewport: { width: 1366, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148" },
};
for (const [device, options] of Object.entries(devices)) {
  const context = await browser.newContext(options);
  await context.route(/googletagmanager|google-analytics|googleadservices|doubleclick|wcs\.naver|wcs\.pstatic|nlog\.naver/, (route) => route.abort());
  for (let index = 0; index < paths.length; index += 4) {
    await Promise.all(paths.slice(index, index + 4).map(async (path) => {
      const page = await context.newPage();
      try {
        const first = device === "pc" ? await initial(path) : null;
        await page.goto(origin + path, { waitUntil: "load", timeout: 45000 });
        await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
        const after = await page.evaluate(() => ({
          title: document.title,
          titles: document.querySelectorAll("head title").length,
          description: document.querySelector('meta[name="description"]')?.getAttribute("content") || "",
          descriptions: document.querySelectorAll('meta[name="description"]').length,
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") || "",
          robots: [...document.querySelectorAll('meta[name="robots"]')].map((meta) => meta.getAttribute("content")).join(" | "),
          h1: [...document.querySelectorAll("h1")].map((heading) => heading.textContent.trim().slice(0, 40)),
          noAlt: [...document.querySelectorAll("img:not([alt])")].map((image) => image.getAttribute("src")),
        }));
        const notes = [];
        if (after.h1.length !== 1) notes.push(`H1 ${after.h1.length}개 ${JSON.stringify(after.h1)}`);
        if (after.noAlt.length) notes.push(`alt 누락 ${after.noAlt.join(", ")}`);
        if (after.titles !== 1 || after.descriptions !== 1) notes.push(`title ${after.titles}개, description ${after.descriptions}개`);
        if (/noindex|none/i.test(after.robots)) notes.push(`robots ${after.robots}`);
        if (first) {
          for (const key of ["title", "description", "canonical", "robots"]) {
            if ((first[key] || "") !== (after[key] || "")) notes.push(`${key} 변경: 최초 "${first[key]}" → 렌더링 "${after[key]}"`);
          }
          rendered.set(path, after);
        }
        if (notes.length) findings.push(`${device} ${path}: ${notes.join("; ")}`);
      } catch (error) {
        findings.push(`${device} ${path}: ${String(error).split("\n")[0]}`);
      }
      await page.close();
    }));
  }
  await context.close();
}
await browser.close();

for (const key of ["title", "description"]) {
  const seen = new Map();
  for (const [path, page] of rendered) if (page[key]) seen.set(page[key], [...(seen.get(page[key]) || []), path]);
  for (const [value, list] of seen) if (list.length > 1) findings.push(`중복 ${key} "${value.slice(0, 50)}": ${list.join(", ")}`);
}
console.log(`seo-render-audit: ${paths.length} URLs x ${Object.keys(devices).length} devices, ${findings.length} findings`);
for (const finding of findings) console.log(" - " + finding);
if (findings.length) process.exitCode = 1;

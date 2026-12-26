// Guards for the Naver Search Advisor findings of 2026-12-13: pages outside the sitemap
// must stay out of search with their own titles, and PC/mobile copies must not add a second H1.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

const privateLayouts = [
  "app/admin/layout.tsx",
  "app/certificate/layout.tsx",
  "app/checkout/layout.tsx",
  "app/course-room/layout.tsx",
  "app/dashboard/layout.tsx",
  "app/docs/layout.tsx",
  "app/payment/layout.tsx",
  "app/payment/success/layout.tsx",
  "app/prevention-documents/layout.tsx",
  "app/education-documents/layout.tsx",
  "app/family-education/documents/layout.tsx",
  "app/print/layout.tsx",
  "app/prison-education/checkout/layout.tsx",
  "app/prison-education/payment/layout.tsx",
];

test("private and utility routes stay noindex and carry their own title and description", () => {
  const titles = new Set();
  for (const file of privateLayouts) {
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${file} missing`);
    const source = read(file);
    assert.match(source, /robots: \{ index: false, follow: false, nocache: true \}/, file);
    const title = source.match(/title: "([^"]+)"/)?.[1];
    assert.ok(title && title.endsWith(" | 리셋 재범방지교육센터"), `${file} needs a title`);
    assert.notEqual(title, "리셋 재범방지교육센터 | 온라인 재범방지교육", file);
    assert.ok(!titles.has(title), `${file} repeats ${title}`);
    titles.add(title);
    assert.match(source, /description: "[^"]{20,}"/, file);
  }
});

test("the two order pages no longer share a title and description", () => {
  const apply = read("app/courses/apply/page.tsx");
  const checkout = read("app/checkout/page.tsx");
  assert.notEqual(apply.match(/title: "([^"]+)"/)[1], checkout.match(/title: "([^"]+)"/)[1]);
  assert.notEqual(apply.match(/description: "([^"]+)"/)[1], checkout.match(/description: "([^"]+)"/)[1]);
});

test("login and signup render one H1 per state: account view, or login and signup view", () => {
  const auth = read("app/components/auth-page.tsx");
  const split = auth.indexOf("{accountScreen && authUser ? (");
  const other = auth.indexOf("selectedProductIntent ? <FlowSteps", split);
  assert.ok(split > 0 && other > split);
  assert.equal((auth.slice(split, other).match(/<h1\b/g) || []).length, 1);
  assert.equal((auth.slice(other).match(/<h1\b/g) || []).length, 1);
  assert.equal((auth.match(/<h1\b/g) || []).length, 2);
});

test("course application keeps the mobile course name as H2 under the single page H1", () => {
  const page = read("app/course-application/CourseApplicationPage.tsx");
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.match(page, /<h2 className="break-keep text-lg font-black text-\[#16243A\]">\{selectedCategory\.title\}<\/h2>/);
});

test("legacy certificate.html redirect page is not indexed", () => {
  const html = read("public/certificate.html");
  assert.match(html, /<meta name="robots" content="noindex, follow">/);
  assert.match(html, /location\.replace\('\/certificate\/' \+ location\.search\)/);
});

test("prison payment return without a payment number is refused with noindex", () => {
  const worker = read("releases/home-cards/worker.js");
  const start = worker.indexOf('pagePath === "/prison-education/payment/success/"');
  assert.ok(start > 0);
  const block = worker.slice(start, start + 600);
  assert.match(block, /status: 400/);
  assert.match(block, /"X-Robots-Tag": "noindex, nofollow"/);
});

test("prepare-pages runs the SEO audit on the fresh build", () => {
  const deploy = read("scripts/cloudflare-deploy.py");
  const ads = deploy.indexOf("verify_ads_bundle(out, settings)\n    # Search metadata");
  assert.ok(ads > 0);
  assert.ok(deploy.indexOf('"scripts/seo-audit.mjs", str(out)', ads) > ads);
  const audit = read("scripts/seo-audit.mjs");
  assert.match(audit, /uses the site default title/);
  assert.match(audit, /not in the sitemap but indexable/);
  assert.match(audit, /errors\.push\(`\$\{url\}: \$\{h1\} <h1> elements`\)/);
});

test("account view main button is navy text on yellow over the global link colour", () => {
  const auth = read("app/components/auth-page.tsx");
  assert.match(auth, /href="\/dashboard\/" className=\{styles\.yellowButton\}>내 강의실로 가기/);
  assert.match(read("app/components/flow/flow.module.css"), /\.yellowButton \{[^}]*background: var\(--yellow\); color: var\(--navy\)/);
});

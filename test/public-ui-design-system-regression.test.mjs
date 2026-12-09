import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const routeScope = fs.readFileSync(new URL("../app/components/readability-route-class.tsx", import.meta.url), "utf8");
const tiers = fs.readFileSync(new URL("../app/components/product-tier-styles.ts", import.meta.url), "utf8");
const courseRoom = fs.readFileSync(new URL("../app/course-room/page.tsx", import.meta.url), "utf8");
const dashboard = fs.readFileSync(new URL("../app/dashboard/page.tsx", import.meta.url), "utf8");

test("public UI exposes the approved trust-and-calm color tokens", () => {
  assert.match(css, /--ui-primary-dark:\s*#172c46/i);
  assert.match(css, /--ui-primary-action:\s*#2563eb/i);
  assert.match(css, /--ui-main-background:\s*#f5f7fa/i);
  assert.match(css, /--ui-card-background:\s*#ffffff/i);
  assert.match(css, /--ui-secondary-accent:\s*#24746f/i);
  assert.match(css, /--ui-selected-background:\s*#dce7f5/i);
  assert.match(css, /--ui-main-text:\s*#253247/i);
  assert.match(css, /--ui-secondary-text:\s*#52657a/i);
});

test("public design rules are route-scoped and admin routes retain their original tokens", () => {
  // The rule lives in lib/readability-route.ts (pre-paint script + client effect).
  const routeRule = fs.readFileSync(new URL("../lib/readability-route.ts", import.meta.url), "utf8");
  assert.match(routeScope, /readabilityBodyClasses\(pathname\)/);
  assert.match(routeRule, /isAdminRoute/);
  assert.match(routeRule, /"reset-user-ui": !isAdminRoute/);
  assert.match(routeRule, /"reset-admin-route": isAdminRoute/);
  assert.match(css, /body\.reset-user-ui/);
  assert.match(css, /body\.reset-admin-route\s*\{/);
});

test("public theme preserves explicit light text and translucent dark cards", () => {
  assert.match(css, /:where\(h1, h2, h3, h4, h5, h6\):not\(\[class\*="text-"\]\)/);
  assert.match(css, /\[class~="text-white"\][\s\S]{0,160}:not\(\[class\*="text-"\]\)/);
  assert.match(css, /:where\(article, aside, details\)\[class~="bg-white"\]/);
  assert.doesNotMatch(css, /:where\(article, aside, details\)\[class\*="bg-white"\]/);
});

test("checkout choices keep high-contrast text when they are not hovered", () => {
  const checkout = fs.readFileSync(new URL("../app/checkout/checkout-content.tsx", import.meta.url), "utf8");
  assert.match(checkout, /data-checkout-course-choice="true"/);
  assert.match(checkout, /data-checkout-product-choice="true"/);
  assert.match(checkout, /checkout-choice-title/);
  assert.match(css, /data-checkout-course-choice="true"\]\[aria-pressed="false"\]/);
  assert.match(css, /data-checkout-product-choice="true"\]\[aria-pressed="false"\]/);
  assert.match(css, /background-color: #ffffff !important;/);
  assert.match(css, /color: #0f172a !important;/);
});

test("all product tiers use light cards and selected cards use the existing state", () => {
  assert.doesNotMatch(tiers, /counseling:[\s\S]{0,120}bg-\[#173758\]/);
  assert.match(tiers, /selectedTierClass\(selected: boolean\)/);
  assert.match(tiers, /!border-\[#2563EB\] !bg-\[#DCE7F5\]/);
});

test("course room preserves white headings on its navy surfaces", () => {
  assert.match(courseRoom, /<main className="course-room-dark/);
  assert.match(css, /main\.course-room-dark[\s\S]*\.text-white\s*\{\s*color:\s*#ffffff\s*!important/i);
  assert.match(courseRoom, /href="\/"[\s\S]{0,500}!text-white[\s\S]{0,300}hover:!text-white/);
  assert.match(courseRoom, /href="\/dashboard"[\s\S]{0,500}!text-white[\s\S]{0,300}hover:!text-white/);
  assert.equal((courseRoom.match(/!text-\[#facc15\][^>]*>수강권 정보를 먼저 확인하고 있습니다\./g) || []).length, 2);
});

test("dashboard current course title stays white on the navy card", () => {
  assert.match(dashboard, /현재 코스[\s\S]{0,250}<h2 className="[^"]*!text-white/);
});

test("dashboard certificate heading and description stay white", () => {
  assert.match(dashboard, /<p className="text-sm font-semibold !text-white">수료증<\/p>/);
  assert.match(dashboard, /<h2 className="mt-3 text-3xl font-semibold !text-white">[\s\S]*수강증\/수료증 확인 및 온라인 인쇄/);
});

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const css = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const routeScope = fs.readFileSync(new URL("../app/components/readability-route-class.tsx", import.meta.url), "utf8");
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
  const flowCss = fs.readFileSync(new URL("../app/components/flow/flow.module.css", import.meta.url), "utf8");
  assert.match(flowCss, /--navy: #0B1731;/);
  assert.match(flowCss, /\.card \{[^}]*background: #fff;/);
  assert.match(flowCss, /\.input \{[^}]*background: #fff; color: var\(--navy\)/);
});

test("classroom, lesson and document screens share the light design and lead back to the classroom", () => {
  for (const page of [courseRoom, dashboard]) assert.match(page, /className=\{styles\.flow\}/);
  assert.match(courseRoom, /href="\/dashboard\/" className=\{styles\.link\}>← 내 강의실/);
  // The paper stays outside the screen styles, so they never change what is printed.
  for (const path of ["certificate", "prevention-documents"]) {
    const page = fs.readFileSync(new URL(`../app/${path}/page.tsx`, import.meta.url), "utf8");
    assert.match(page, /"no-print " \+ styles\.flow/);
    assert.doesNotMatch(page, /<main className=\{styles\.flow\}>\s*<style/);
  }
});

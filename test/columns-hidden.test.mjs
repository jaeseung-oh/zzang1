import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

// User request 2026-12-09: columns stay published but are not linked from the site.
// User request 2026-12-26: only the home page band links to them (test/home-column-guide.test.mjs).
test("expert column links are switched off everywhere except the home page band", () => {
    assert.match(read("lib/columns/visibility.ts"), /export const COLUMNS_LINKED = false;/);
    const header = read("app/components/global-site-header.tsx");
    assert.doesNotMatch(header, /^\s*\{ href: "\/columns", label: "전문가 칼럼" \},$/m);
    assert.match(header, /\{isHome && COLUMNS_LINKED && <Link href="\/columns"/);
    assert.match(read("app/page.tsx"), /columns=\{<><HomeColumnGuide \/><HomeCourtCases \/><\/>\}/);
    assert.match(read("app/courses/page.tsx"), /\{COLUMNS_LINKED \? \(\s*<div[^>]*>\s*<Link href="\/columns\/"/);
    assert.match(read("app/courses/[slug]/page.tsx"), /COLUMNS_LINKED \? await getColumnsForCourse/);
    assert.match(read("app/components/faq-accordion.tsx"), /links\?\.filter\(\(link\) => !isColumnHref\(link\.href\)\)/);
    assert.match(read("app/components/prison-education-redesign.tsx"), /\{COLUMNS_LINKED \? <a href="\/columns\//);
    // Pages, sitemap and RSS stay published.
    assert.match(read("app/sitemap.ts"), /"\/columns\/"/);
});

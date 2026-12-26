import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

// User request 2026-12-09: columns stay published but are not linked from the site.
// User request 2026-12-26: the home page band, the site header and the footer link to them.
test("expert columns are linked from the header, footer and home page, not from course, FAQ or prison pages", () => {
    assert.match(read("lib/columns/visibility.ts"), /export const COLUMNS_LINKED = false;/);
    const header = read("app/components/global-site-header.tsx");
    assert.match(header, /\{ href: "\/columns\/", label: "칼럼" \}/);
    assert.match(read("app/components/legal-footer.tsx"), /\["전문가 칼럼", "\/columns\/"\]/);
    assert.match(read("app/page.tsx"), /<HomeColumnGuide \/>/);
    assert.match(read("app/courses/page.tsx"), /\{COLUMNS_LINKED \? \(\s*<div[^>]*>\s*<Link href="\/columns\/"/);
    assert.match(read("app/courses/[slug]/page.tsx"), /COLUMNS_LINKED \? await getColumnsForCourse/);
    assert.match(read("app/components/faq-accordion.tsx"), /links\?\.filter\(\(link\) => !isColumnHref\(link\.href\)\)/);
    assert.match(read("app/components/prison-education-redesign.tsx"), /\{COLUMNS_LINKED \? <a href="\/columns\//);
    // Pages, sitemap and RSS stay published.
    assert.match(read("app/sitemap.ts"), /"\/columns\/"/);
});

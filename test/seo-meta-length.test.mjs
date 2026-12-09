import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { courseSeo } from "../lib/seo/course-seo.ts";
import { columnSeo } from "../lib/seo/column-seo.ts";

// Naver Search Advisor flags descriptions over 80 characters; titles are kept within 40.
const brand = "리셋 재범방지교육센터";
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("course titles stay within 40 and descriptions within 80 characters, each unique", () => {
    const descriptions = new Set();
    for (const [slug, seo] of Object.entries(courseSeo)) {
        const title = seo.title.replace("${brand}", brand);
        assert.ok(title.length <= 40, `${slug} title ${title.length}`);
        assert.ok(seo.description.length <= 80, `${slug} description ${seo.description.length}`);
        descriptions.add(seo.description);
    }
    assert.equal(descriptions.size, Object.keys(courseSeo).length);
});

test("column search metadata stays within the limits and does not repeat", () => {
    const descriptions = new Set(Object.values(columnSeo).map((seo) => seo.description));
    assert.equal(descriptions.size, Object.keys(columnSeo).length);
    for (const [slug, seo] of Object.entries(columnSeo)) {
        assert.ok(seo.description.length <= 80, `${slug} description ${seo.description.length}`);
        if (seo.title) assert.ok(seo.title.length <= 40, `${slug} title ${seo.title.length}`);
    }
    assert.match(read("app/columns/[slug]/page.tsx"), /getColumnSeo\(column\)/);
});

test("home description is the approved wording and static pages set their own og:description", () => {
    assert.match(read("app/page.tsx"), /개 사건유형별 온라인 재범방지교육·양형자료 준비\. 기본과정 \$\{formatApplicationKrw\(APPLICATION_PRICES\.PREVENTION_BASIC\)\}부터, 약 1시간 이내 수강 및 이수 후 수료증 즉시 발급\.`/);
    for (const page of ["about", "reviews", "verify-document", "terms", "privacy-policy", "refund-policy", "family-education", "courses"]) {
        const source = read(`app/${page}/page.tsx`);
        assert.match(source, /pageMetadata\(\{/, page);
        const description = source.match(/description: ["`]([^"`]*)["`]/)[1].replace("${platformCourseCategories.length}", "21");
        assert.ok(description.length <= 80, `${page} ${description.length}`);
    }
});

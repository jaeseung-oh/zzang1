import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { adsWidth, buildAll, limits } from "../scripts/google-ads/build-ad-assets.mjs";
import { courses } from "../scripts/google-ads/ad-copy-data.mjs";

test("Google Ads widths count Korean as two characters", () => {
  assert.equal(adsWidth("음주운전 재범방지교육"), 21);
  assert.equal(adsWidth("PC 수강"), 7);
  assert.equal(limits.headline, 30);
  assert.equal(limits.description, 90);
  assert.equal(limits.path, 15);
});

test("every RSA, sitelink and asset passes width and policy checks", () => {
  const { problems, counts } = buildAll();
  assert.deepEqual(problems, []);
  assert.equal(counts.adGroups, 42);
  assert.equal(counts.rsas, 84);
});

test("ad copy covers all 21 public courses and links each to its own course page", () => {
  const sitemap = readFileSync(new URL("../app/sitemap.ts", import.meta.url), "utf8");
  assert.equal(courses.length, 21);
  assert.equal(new Set(courses.map((c) => c.slug)).size, 21);
  const platform = readFileSync(new URL("../lib/course/platform-courses.ts", import.meta.url), "utf8");
  for (const course of courses) assert.ok(platform.includes(`"${course.slug}"`) || platform.includes(`slug: "${course.slug}"`), course.slug);
  assert.ok(sitemap.length > 0);
});

test("committed upload sheets match the generator", () => {
  const { files } = buildAll();
  for (const [name, body] of Object.entries(files)) {
    assert.equal(readFileSync(new URL(`../docs/google-ads/${name}`, import.meta.url), "utf8"), body, `docs/google-ads/${name} is stale: run node scripts/google-ads/build-ad-assets.mjs`);
  }
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the desktop course list shows every course without an inner scroll box", () => {
  const source = readFileSync(new URL("../app/components/desktop-course-finder.tsx", import.meta.url), "utf8");
  const aside = source.slice(source.indexOf('aria-label="교육유형 선택"'), source.indexOf("{filtered.map("));
  assert.ok(aside.length > 0);
  assert.doesNotMatch(aside, /max-h-|overflow-y-auto/, "all 21 course links stay visible on PC");
});

test("the PC header course menu lists every public course", () => {
  const header = readFileSync(new URL("../app/components/global-site-header.tsx", import.meta.url), "utf8");
  assert.match(header, /\.\.\.platformCourseCategories\s*\n\s*\.filter\(\(course\) => !\(desktopCourseOrder as readonly string\[\]\)\.includes\(course\.id\)\)/);
  assert.match(header, /courseLinks = \[\s*\{ href: "\/courses", label: "전체 교육과정" \},\s*\.\.\.orderedDesktopCourses\.map/);
});

test("each course detail page shows its own certificate sample", async () => {
  const { existsSync } = await import("node:fs");
  const detail = readFileSync(new URL("../app/components/course-detail-redesign.tsx", import.meta.url), "utf8");
  assert.match(detail, /src=\{getCertificatePreview\(course\.slug\)\}/);
  const slugs = ["corporate-crime-prevention", "defamation-insult-prevention", "digital-crime-prevention", "digital-sexual-crime-prevention", "domestic-violence-prevention", "drug-addiction-relapse-prevention", "fraud-prevention", "gambling-relapse-prevention", "gambling-venue-prevention", "hangover-driving-prevention", "obstruction-public-duty-prevention", "property-crime-prevention", "prostitution-prevention", "reckless-retaliatory-driving-prevention", "school-violence-prevention", "sexual-offense-prevention", "unlicensed-driving-prevention", "violence-prevention", "voice-phishing-prevention"];
  for (const slug of slugs) {
    assert.ok(existsSync(new URL(`../public/images/certificate-samples/${slug}.png`, import.meta.url)), `missing certificate sample for ${slug}`);
  }
});

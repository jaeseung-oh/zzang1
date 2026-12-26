import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the course list shows every course as a link under the shared picker", () => {
  const source = readFileSync(new URL("../app/courses/page.tsx", import.meta.url), "utf8");
  assert.match(source, /<HomePicker courses=\{homePickCourses\} pageTitle="[^"]+" \/>/);
  assert.match(source, /homePickCourses\.map\(\(\{ id \}\) => platformCourseCategories\.find/);
  assert.match(source, /href=\{`\/courses\/\$\{course\.slug\}\/`\}/);
  assert.ok(source.indexOf("<HomePicker") < source.indexOf("<CoursePremiumContent"), "the long introduction comes last");
});

test("the full menu lists every public course and the full course list", () => {
  const header = readFileSync(new URL("../app/components/global-site-header.tsx", import.meta.url), "utf8");
  assert.match(header, /const courseLinks = \[\.\.\.platformCourseCategories\]\s*\n\s*\.sort\(/);
  assert.match(header, /\{ href: "\/courses\/", label: "전체 교육과정" \}/);
  assert.match(header, /courseLinks\.map/);
});

test("each course detail page shows its own certificate sample", async () => {
  const { existsSync } = await import("node:fs");
  const detail = readFileSync(new URL("../app/components/course-detail-redesign.tsx", import.meta.url), "utf8");
  assert.match(detail, /`\/images\/certificate-samples\/\$\{course\.slug\}\.png`/);
  const slugs = ["corporate-crime-prevention", "defamation-insult-prevention", "digital-crime-prevention", "digital-sexual-crime-prevention", "domestic-violence-prevention", "drug-addiction-relapse-prevention", "fraud-prevention", "gambling-relapse-prevention", "gambling-venue-prevention", "hangover-driving-prevention", "obstruction-public-duty-prevention", "property-crime-prevention", "prostitution-prevention", "reckless-retaliatory-driving-prevention", "school-violence-prevention", "sexual-offense-prevention", "unlicensed-driving-prevention", "violence-prevention", "voice-phishing-prevention"];
  for (const slug of slugs) {
    assert.ok(existsSync(new URL(`../public/images/certificate-samples/${slug}.png`, import.meta.url)), `missing certificate sample for ${slug}`);
  }
});

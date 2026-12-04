import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const catalog = read("lib/course/catalog.ts");
const worker = read("worker.js");
const certificates = read("app/certificate/page.tsx");
const products = read("lib/course/application-products.ts");

const expectedRenewedCategories = [
  "violence-prevention",
  "gambling-relapse-prevention",
  "sexual-offense-prevention",
  "prostitution-prevention",
  "drug-rehab-prevention",
  "fraud-prevention",
  "unlicensed-driving-prevention",
  "reckless-retaliatory-driving-prevention",
  "defamation-insult-prevention",
  "voice-phishing-prevention",
  "digital-sexual-crime-prevention",
  "legal-compliance-awareness",
  "property-crime-prevention",
  "school-violence-prevention",
  "domestic-violence-prevention",
];

const dedicatedUids = [
  "18e5e8580ae0f6fab571db2d5193bb6d", "7a574f444f3b34eb603494501a9ed21e", "5771bda4237604069dd86e86913a7029", "7a35985c171706e94c26829f56f962fe",
  "638dad183f865cbd3eb1088719dd0e65", "c95ba0f18b791797d853a4eb38f4df98", "4a15f40ea2b9ad36dd04793db21bfd3c",
  "481343cb43d6314ca14c4a01d81e47ce", "620513c6cf298425ab9f14163b6d14b9", "796374135e9ea8f03d482bb09a4473c6", "9805d05942533748ab59626f19018af2",
  "d42c1e53cd4a52c5a6b0f89562897aca", "1fe55d4dab67829701c1705d645ca7e6",
  "2d0da5e5928aefb95d676e5071a0e6f2", "7628afd495b479d76331f78c27ce3de5", "251515823d3c29f113255d2f19345fcb",
];

test("renewed course videos are present in both the web catalog and Worker allowlist", () => {
  for (const uid of dedicatedUids) {
    assert.ok(catalog.includes(uid), `catalog missing ${uid}`);
    assert.ok(worker.includes(uid), `worker missing ${uid}`);
  }
  for (const uid of ["69078c2f07f46678408c443910dd90fb", "0a1ea4e993bf77150188b4f1d2b50b07", "14f0ca5fabcf5327c42a22a78c1d5183"]) {
    assert.ok(catalog.includes(uid));
    assert.ok(worker.includes(uid));
  }
});

test("all categories use renewed videos", () => {
  const mapSource = catalog.slice(
    catalog.indexOf("const renewedCourseStreamUids"),
    catalog.indexOf("export const renewedCourseCurricula"),
  );
  for (const category of expectedRenewedCategories) {
    assert.match(mapSource, new RegExp(`(?:"${category}"|${category}):\\s*(?:\\[|LEGAL_)`), category);
  }
  assert.match(mapSource, /"digital-crime"\s*:/);
  assert.match(mapSource, /"hangover-driving-prevention"\s*:/);

  const renewedVideoUids = [...mapSource.matchAll(/"([a-f0-9]{32})"/g)].map((match) => match[1]);
  assert.ok(renewedVideoUids.length >= 40, `expected all renewed videos, found ${renewedVideoUids.length}`);
  for (const uid of renewedVideoUids) assert.ok(worker.includes(uid), `worker missing renewed video ${uid}`);
  assert.match(catalog, /const renewedModules = buildRenewedPreventionModules\(seed\)/);
});

test("new property, school, and domestic violence courses include all product tiers", () => {
  for (const prefix of ["property-crime", "school-violence", "domestic-violence"]) {
    assert.ok(catalog.includes(`productPrefix: "${prefix}"`));
    assert.ok(products.includes(`prefix: "${prefix}"`));
    assert.ok(worker.includes(`'${prefix}-advanced-counseling'`));
  }
});

test("every advanced course, including counseling aliases, includes legal-compliance education", () => {
  assert.match(catalog, /const advancedModules = withLegalComplianceAddonModules\(/);
  assert.match(catalog, /modules: advancedModules/);
  assert.match(catalog, /courseId === DUI_CBT_ADVANCED_COURSE_ID\) return \[\.\.\.duiBasicModules, \.\.\.duiCbtAdvancedModules, \.\.\.legalComplianceAwarenessModules\]/);
  assert.match(products, /function buildCounselingProduct[\s\S]*\.\.\.advancedProduct/);
  for (const lesson of [1, 2, 3]) {
    assert.ok(catalog.includes(`legal-compliance-awareness-addon-lesson-${lesson}`));
    assert.ok(catalog.includes(`준법의식 교육 ${lesson}강`));
  }
});

test("renewed advanced lectures visibly separate case, CBT, and legal-compliance groups", () => {
  assert.match(catalog, /title: `\$\{seed\.title\} \$\{index \+ 1\}강/);
  assert.match(catalog, /title: `인지행동기반 재발방지교육 \$\{index \+ 1\}강/);
  assert.ok(catalog.includes("준법의식 교육 1강:"));
  assert.ok(catalog.includes("준법의식 교육 2강:"));
  assert.ok(catalog.includes("준법의식 교육 3강:"));
  for (const [index, uid] of [
    "03e146cde3a00b1660abf2be6cb14557",
    "81b65f0dd5768938de2211905593c24f",
    "91df3554ec34a36a1908ef6c4528383b",
  ].entries()) {
    assert.ok(catalog.includes(`cloudflareStreamUid: LEGAL_COMPLIANCE_RENEWED_STREAM_UIDS[${index}]`));
    assert.ok(worker.includes(uid), `worker missing renewed legal-compliance video ${uid}`);
  }
});

test("detail certificates use the eight-item renewed curriculum", () => {
  assert.ok(catalog.includes("renewedCourseCurricula"));
  assert.ok(certificates.includes("getRenewedCourseCurriculum"));
  assert.ok(catalog.includes("학교폭력 재발방지 실천계획 수립"));
  assert.ok(catalog.includes("LAWFUL 점검과 재범방지 실천계획"));
});

test("the updated curriculum uses account creation time and does not infer completion from enrollment age", () => {
  assert.match(catalog, /Date\.parse\(accountCreatedAt\) >= COURSE_UPDATE_SIGNUP_AT/);
  assert.match(read("app/course-room/page.tsx"), /getMemberCourseModules\(effectiveCourseId, user\.metadata\.creationTime\)/);
  assert.doesNotMatch(worker, /legacyRenewalCompleted/);
  assert.doesNotMatch(read("app/course-room/page.tsx"), /legacyRenewalCompletionRef/);
  assert.doesNotMatch(worker, /bulk.*courseProgress/i);
});

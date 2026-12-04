import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const enrollmentSource = fs.readFileSync(new URL('../lib/course/enrollment-service.ts', import.meta.url), 'utf8');
const certificateSource = fs.readFileSync(new URL('../app/certificate/page.tsx', import.meta.url), 'utf8');
const workerSource = fs.readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
const dashboardSource = fs.readFileSync(new URL('../app/dashboard/page.tsx', import.meta.url), 'utf8');
const courseRoomSource = fs.readFileSync(new URL('../app/course-room/page.tsx', import.meta.url), 'utf8');

const criticalAliases = [
  '"dui-cbt-basic": defaultCourse.id',
  '"dui-documents": defaultCourse.id',
  '"dui-prevention-basic": defaultCourse.id',
  '"dui-cbt-advanced": DUI_CBT_ADVANCED_COURSE_ID'
];

test('DUI payment product aliases resolve to certificate course ids', () => {
  criticalAliases.forEach((alias) => {
    assert.ok(enrollmentSource.includes(alias), alias);
  });
});

test('certificate access compares canonical course ids instead of raw product ids', () => {
  assert.ok(certificateSource.includes('resolveCourseId, type EnrollmentRecord'));
  assert.ok(certificateSource.includes('const requested = resolveCourseId(courseId);'));
  assert.ok(certificateSource.includes('const documentCourseId = resolveCourseId(getEnrollmentDocumentCourseId(enrollment));'));
});
test("certificate issue worker recovers missing paid enrollments without rewriting legal add-on purchases", () => {
  const issueStart = workerSource.indexOf("async function handleCertificateIssue");
  const issueEnd = workerSource.indexOf("async function handleDocumentOutputLog", issueStart);
  const issueSource = workerSource.slice(issueStart, issueEnd);
  assert.ok(issueSource.includes("const certificateEnrollmentLookup = canonicalCourseId === 'legal-compliance-awareness-basic'"));
  assert.ok(issueSource.includes("getWorkerEnrollmentRecord;"));
  assert.ok(issueSource.includes("certificateEnrollmentLookup(env, uid, canonicalCourseId, firebaseUser.email || '')"));
  assert.ok(issueSource.includes("getActiveManualEnrollmentForCertificate(env, uid, canonicalCourseId, firebaseUser.email || '')"));
  assert.ok(issueSource.includes("? getIncludedLegalComplianceEnrollmentRecord"));
  assert.ok(issueSource.includes("canonicalCourseId !== 'legal-compliance-awareness-basic'"));
  assert.equal(issueSource.includes("getActiveAdvancedEquivalentEnrollment(env, uid, firebaseUser.email || null)"), false);
  assert.equal(issueSource.includes("getPaidPurchaseForCertificate(env, uid, canonicalCourseId"), false);
  assert.equal(issueSource.includes("findRecentPortOneEntitlementForUser(env, firebaseUser, canonicalCourseId"), false);
});

test("legal-compliance certificate entitlement follows product metadata and trusted paid records", () => {
  const lookupStart = workerSource.indexOf("async function getIncludedLegalComplianceEnrollmentRecord");
  const lookupEnd = workerSource.indexOf("async function checkCourseEntitlement", lookupStart);
  const lookupSource = workerSource.slice(lookupStart, lookupEnd);
  assert.ok(lookupSource.includes("getWorkerDirectEnrollmentRecordsForUser(env, uid)"));
  assert.ok(lookupSource.includes("isCourseEntitlementEquivalent(row, courseId)"));
  assert.ok(lookupSource.includes("getValidCompletedPaymentsForCourse(env, uid, courseId, email)"));
  assert.ok(lookupSource.includes("recordSource: 'trusted_payment_record'"));
  assert.equal(lookupSource.includes("for (const courseId of courseIds)"), false);
});

test("included legal-compliance documents use the verified course for the 60% policy", async () => {
  const start = workerSource.indexOf("    const progressCourseId =", workerSource.indexOf("async function handleCertificateIssue"));
  const end = workerSource.indexOf("    const locked =", start);
  const checkProgress = vm.runInNewContext(
    `async (canonicalCourseId, enrollment) => {
      const courseId = canonicalCourseId;
      ${workerSource.slice(start, end)}
      return { progressRate };
    }`,
    {
      env: {}, uid: "member", product: { totalLessons: 1 }, corsHeaders: {},
      user: { documentEligibilityPolicy: "progress-60-v1" },
      requestedDocumentType: "completion",
      DOCUMENT_PROGRESS_POLICY_V1: "progress-60-v1",
      DOCUMENT_PROGRESS_THRESHOLD_V1: 60,
      isProgressRestrictedDocumentType: (type) => type === "completion",
      parseTime: () => null,
      getRenewedCourseTotalLessons: () => 0,
      getAuthoritativePaymentCourseId: (row) => row.courseId,
      resolveCanonicalCourseId: (row) => row.courseId,
      getWorkerCourseProgressRecord: async (_env, _uid, id) => ({
        completionRate: ({ "digital-sexual-crime-advanced": 100, "violence-advanced": 59 })[id] ?? 0
      }),
      json: (body, status) => ({ ...body, status })
    }
  );
  const legal = "legal-compliance-awareness-basic";
  assert.equal((await checkProgress(legal, { courseId: "digital-sexual-crime-advanced" })).progressRate, 100);
  assert.equal((await checkProgress(legal, { courseId: "violence-advanced" })).status, 409);
  assert.equal((await checkProgress(legal, { courseId: legal })).status, 409);
  assert.equal((await checkProgress("digital-sexual-crime-advanced", { courseId: "violence-advanced" })).progressRate, 100);
});

test("legal-compliance certificate issuance does not infer course completion from entitlement", () => {
  const issueStart = workerSource.indexOf("async function handleCertificateIssue");
  const issueEnd = workerSource.indexOf("async function handleDocumentOutputLog", issueStart);
  const issueSource = workerSource.slice(issueStart, issueEnd);
  assert.ok(issueSource.includes("const isCompleted = Boolean(progressRecord?.isCompleted)"));
  assert.ok(issueSource.includes("updateCertificateFlags(env, uid, courseId, certificateNo, certificateId, issuedAt, isCompleted)"));
  assert.doesNotMatch(issueSource, /legacyRenewalCompleted|isLegalComplianceIncludedCertificate/);
});
test("certificate flag updates avoid purchases fallback reads", () => {
  const updateStart = workerSource.indexOf("async function updateCertificateFlags");
  const updateEnd = workerSource.indexOf("async function handleAdminCertificateIssue", updateStart);
  const updateSource = workerSource.slice(updateStart, updateEnd);
  assert.ok(updateSource.includes("getCanonicalWorkerEnrollmentRecord(env, uid, courseId)"));
  assert.equal(updateSource.includes("getPaidPurchaseForCertificate"), false);
});


test("frontend enrollment aliases include all legal-compliance add-on course families", () => {
  [
    "\"voice-phishing-prevention\": \"voice-phishing-basic\"",
    "\"voice-phishing-advanced\": \"voice-phishing-advanced\"",
    "\"digital-sexual-crime-prevention\": \"digital-sexual-crime-basic\"",
    "\"digital-sexual-crime-advanced\": \"digital-sexual-crime-advanced\"",
    "\"legal-compliance-awareness-advanced\": \"legal-compliance-awareness-advanced\""
  ].forEach((alias) => {
    assert.ok(enrollmentSource.includes(alias), alias);
  });
});

test("dashboard advanced certificate links follow the purchased course id", () => {
  assert.ok(dashboardSource.includes("const advancedCertificateCourseId = advancedEnrollmentRecord ? getEnrollmentCertificateCourseId(advancedEnrollmentRecord) : DUI_CBT_ADVANCED_COURSE_ID;"));
  assert.ok(dashboardSource.includes("const advancedCbtDocumentCourseId = advancedCertificateCourseId === defaultCourse.id ? DUI_CBT_ADVANCED_COURSE_ID : advancedCertificateCourseId;"));
  assert.ok(dashboardSource.includes("courseId: \"legal-compliance-awareness-basic\""));
  assert.equal(dashboardSource.includes("const advancedCertificateCourseId = DUI_CBT_ADVANCED_COURSE_ID;"), false);
});

test("DUI advanced and counseling dashboards route the basic certificate to the basic course", () => {
  assert.ok(dashboardSource.includes("certificateCourseId === DUI_CBT_ADVANCED_COURSE_ID"));
  assert.ok(dashboardSource.includes("title: (defaultCourse.certificateTitle || defaultCourse.title) + \" 수료증\", courseId: defaultCourse.id"));
  assert.ok(dashboardSource.includes('type: "cbt-completion", title: "인지행동기반 재발방지교육 이수증"'));
  assert.ok(dashboardSource.includes('type: "cbt-detail", title: "재범방지 교육 이수 상세 내역서"'));
});

test("detail certificates show the actual generated lesson count in the completion condition", () => {
  assert.ok(certificateSource.includes("const detailTotalLessons = getCourseModules(effectiveCourseId).length;"));
  assert.ok(certificateSource.includes("전체 교육과정 수강 완료 (${detailTotalLessons}강 모두 수료)"));
  assert.ok(certificateSource.includes('["수료조건", detailCompletionCondition]'));
});

test("an inactive legacy target enrollment cannot hide an active equivalent paid entitlement", () => {
  const lookupStart = workerSource.indexOf("async function getWorkerEnrollmentRecord");
  const lookupEnd = workerSource.indexOf("async function getActiveAdvancedEquivalentEnrollment", lookupStart);
  const lookupSource = workerSource.slice(lookupStart, lookupEnd);
  assert.ok(lookupSource.includes("const explicitlyBlockedEnrollment"));
  assert.equal(lookupSource.includes("if (explicitlyBlockedEnrollment) return explicitlyBlockedEnrollment"), false);
  assert.ok(lookupSource.includes("candidates.find(isFirestoreEnrollmentActiveRecord)"));
  assert.ok(lookupSource.includes("paidRecords.find(isFirestoreEnrollmentActiveRecord)"));
  assert.ok(lookupSource.includes("candidates[0] || explicitlyBlockedEnrollment || null"));
});

test("all basic, advanced, and counseling product families have document entitlement mappings", () => {
  const families = [
    ["dui-cbt-basic", "dui-cbt-advanced", "dui-cbt-counseling"],
    ["violence-basic", "violence-advanced", "violence-advanced-counseling"],
    ["gambling-basic", "gambling-advanced", "gambling-advanced-counseling"],
    ["sexual-offense-basic", "sexual-offense-advanced", "sexual-offense-advanced-counseling"],
    ["prostitution-basic", "prostitution-advanced", "prostitution-advanced-counseling"],
    ["drug-basic", "drug-advanced", "drug-advanced-counseling"],
    ["drug-addiction-basic", "drug-addiction-premium", "drug-addiction-premium-counseling"],
    ["digital-crime-basic", "digital-crime-advanced", "digital-crime-advanced-counseling"],
    ["fraud-basic", "fraud-advanced", "fraud-advanced-counseling"],
    ["unlicensed-driving-basic", "unlicensed-driving-advanced", "unlicensed-driving-advanced-counseling"],
    ["hangover-driving-basic", "hangover-driving-advanced", "hangover-driving-advanced-counseling"],
    ["reckless-retaliatory-driving-basic", "reckless-retaliatory-driving-advanced", "reckless-retaliatory-driving-advanced-counseling"],
    ["defamation-insult-basic", "defamation-insult-advanced", "defamation-insult-advanced-counseling"],
    ["voice-phishing-basic", "voice-phishing-advanced", "voice-phishing-advanced-counseling"],
    ["digital-sexual-crime-basic", "digital-sexual-crime-advanced", "digital-sexual-crime-advanced-counseling"],
    ["legal-compliance-awareness-basic", "legal-compliance-awareness-advanced", "legal-compliance-awareness-advanced-counseling"],
  ];
  families.flat().forEach((productId) => assert.ok(workerSource.includes("'" + productId + "'"), productId));
  families.forEach(([, advanced, counseling]) => {
    assert.ok(workerSource.includes("'" + counseling + "'"), counseling);
    assert.ok(workerSource.includes("'" + advanced + "'"), advanced);
  });
  assert.ok(workerSource.includes("productId.endsWith('-counseling')"));
  assert.ok(workerSource.includes("product?.includesCbtCourse"));
});


test("course room keeps course modules stable for DUI counseling access checks", () => {
  assert.ok(courseRoomSource.includes("const courseModules = useMemo(() => getMemberCourseModules(effectiveCourseId, accountCreatedAt), [effectiveCourseId, accountCreatedAt]);"));
  assert.ok(courseRoomSource.includes("[courseModules, selectedModuleId]"));
  assert.equal(courseRoomSource.includes("const courseModules = getCourseModules(effectiveCourseId);"), false);
});

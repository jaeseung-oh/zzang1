import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const worker = await readFile(new URL("../worker.js", import.meta.url), "utf8");
const certificateBody = await readFile(new URL("../lib/course/certificate-body.ts", import.meta.url), "utf8");
const dashboard = await readFile(new URL("../app/dashboard/page.tsx", import.meta.url), "utf8");
const familyDocuments = await readFile(new URL("../app/family-education/documents/page.tsx", import.meta.url), "utf8");
const certificatePage = await readFile(new URL("../app/certificate/page.tsx", import.meta.url), "utf8");
const familyEducation = await readFile(new URL("../lib/course/family-education.ts", import.meta.url), "utf8");
const applicationProducts = await readFile(new URL("../lib/course/application-products.ts", import.meta.url), "utf8");
const familyInfoEditor = await readFile(new URL("../app/components/family-info-editor.tsx", import.meta.url), "utf8");
const approvedPetitions = await readFile(new URL("../lib/course/family-petition-examples.ts", import.meta.url), "utf8");
const checkout = await readFile(new URL("../app/checkout/checkout-content.tsx", import.meta.url), "utf8");

test("255000 family packages grant the existing course plus the exact family course", () => {
  const expected = [
    ["dui-family-counseling-comprehensive", "dui-cbt-advanced", "family-dui-prevention"],
    ["sexual-offense-family-counseling-comprehensive", "sexual-offense-advanced", "family-sexual-offense-prevention"],
    ["digital-sexual-crime-family-counseling-comprehensive", "digital-sexual-crime-advanced", "family-sexual-offense-prevention"],
    ["violence-family-counseling-comprehensive", "violence-advanced", "family-violence-prevention"],
  ];
  for (const [productId, ...included] of expected) {
    const line = worker.split("\n").find((value) => value.includes(`'${productId}':`) && value.includes("includedCourseIds"));
    assert.ok(line, `${productId} must exist`);
    assert.match(line, /amount: 255000/);
    for (const courseId of included) assert.ok(line.includes(`'${courseId}'`), `${productId} must include ${courseId}`);
  }
});

test("255000 packages reuse counseling and family-practice products", () => {
  const expected = [
    ["dui-family-counseling-comprehensive", "dui-cbt-counseling", "family-dui-prevention-practice"],
    ["sexual-offense-family-counseling-comprehensive", "sexual-offense-advanced-counseling", "family-sexual-offense-prevention-practice"],
    ["digital-sexual-crime-family-counseling-comprehensive", "digital-sexual-crime-advanced-counseling", "family-sexual-offense-prevention-practice"],
    ["violence-family-counseling-comprehensive", "violence-advanced-counseling", "family-violence-prevention-practice"],
  ];
  for (const [packageId, ...includedProducts] of expected) {
    const line = worker.split("\n").find((value) => value.includes(`'${packageId}':`) && value.includes("includedProductIds"));
    assert.ok(line, packageId);
    for (const productId of includedProducts) assert.ok(line.includes(`'${productId}'`), `${packageId} includes ${productId}`);
  }
  assert.match(worker, /planId: includedProduct\?\.planId \|\| \(isFamilyIncludedCourse \? 'family-practice'/);
  assert.match(dashboard, /courseId === "alcohol-relapse-prevention" && enrollment\.includedByProductId === "dui-family-counseling-comprehensive"/);
  assert.match(worker, /includedByProductId: enrollment\.includedByProductId \|\| null/);
  assert.match(worker, /verifiedIncludedCourseIds/);
  assert.match(worker, /parentProduct\.includedProductIds/);
  const duiPackageLine = worker.split("\n").find((value) => value.includes("'dui-family-counseling-comprehensive':") && value.includes("includedProductIds"));
  assert.ok(duiPackageLine);
  assert.ok(!duiPackageLine.includes("alcohol-relapse-prevention"));
});

test("family package itself cannot issue a misleading package certificate", () => {
  assert.match(worker, /PACKAGE_CERTIFICATE_NOT_AVAILABLE/);
  assert.match(dashboard, /nonDisplayFamilyPackageCourseIds/);
});

test("family certificates are available after payment while still requiring complete family identity", () => {
  assert.doesNotMatch(worker, /isFamilyCertificate && !isCompleted/);
  assert.doesNotMatch(worker, /가족교육 수료조건을 충족한 후 수료증을 발급할 수 있습니다/);
  assert.match(worker, /FAMILY_INFO_REQUIRED/);
  assert.match(worker, /relationshipDisplay: isFamilyCertificate \? `교육대상자/);
});

test("checkout family identity is retained for dashboard and certificate issuance", () => {
  for (const field of ["familyStudentName", "familyStudentBirthDate", "educationTargetName", "familyRelation"]) {
    assert.match(worker, new RegExp(`existingEnrollment\\.${field} \\|\\| enrollmentRecord\\.${field}`));
  }
  assert.match(familyInfoEditor, /!enrollment\.familyStudentBirthDate/);
  assert.match(worker, /isFamilyCertificate \? enrollment\.familyStudentName/);
  assert.match(worker, /isFamilyCertificate\) rawBirthDate = String\(enrollment\.familyStudentBirthDate/);
});

test("direct family basic and practice enrollments expose their certificate in dashboard", () => {
  assert.match(dashboard, /familyPlanId === "family-basic"/);
  assert.match(dashboard, /familyPlanId === "family-practice"/);
  assert.match(dashboard, /familyProductId\.endsWith\("-basic"\)/);
  assert.match(dashboard, /familyProductId\.endsWith\("-practice"\)/);
  assert.match(dashboard, /!isFamilyEducation \|\| completed \|\| isDirectFamilyCertificatePlan/);
});

test("four family certificate bodies use course-specific family education copy", () => {
  for (const courseId of ["family-dui-prevention", "family-sexual-offense-prevention", "family-violence-prevention", "family-property-crime-prevention"]) {
    assert.ok(certificateBody.includes(`"${courseId}"`));
  }
  assert.match(certificateBody, /음주관리·차량 이용·숙취운전 예방/);
  assert.match(certificateBody, /타인의 의사와 경계를 존중하는 태도/);
  assert.match(certificateBody, /비폭력적인 문제해결과 감정조절/);
  assert.match(certificateBody, /책임 있는 판단과 건전한 경제생활/);
});

test("family certificate PDF source uses family identity, dotted birth date and unmasked relationship", () => {
  assert.match(certificatePage, /certificate\.familyEducation \? formatFamilyBirthDate/);
  assert.match(certificatePage, /certificate\.relationshipDisplay/);
  assert.match(certificatePage, /`\$\{matched\[1\]\}\. \$\{matched\[2\]\}\. \$\{matched\[3\]\}\.`/);
  assert.match(worker, /userName = String\(isFamilyCertificate \? enrollment\.familyStudentName/);
  assert.match(worker, /educationTargetName: isFamilyCertificate \? String\(enrollment\.educationTargetName/);
  assert.doesNotMatch(worker, /educationTargetName[^\n]*(mask|OO|○○)/);
});

test("family materials require direct family enrollment and expose plan and petition", () => {
  assert.match(familyDocuments, /lookup:\s*"direct"/);
  assert.match(familyDocuments, /탄원서 작성·예시/);
  assert.match(familyDocuments, /실천계획서/);
});

test("ordinary 219000 counseling products are not granted family entitlements", () => {
  for (const productId of ["dui-cbt-counseling", "sexual-offense-advanced-counseling", "digital-sexual-crime-advanced-counseling", "violence-advanced-counseling"]) {
    const line = worker.split("\n").find((value) => value.includes(`'${productId}':`));
    if (line) assert.ok(!line.includes("family-"), `${productId} must not include a family course`);
  }
});

test("dashboard identifies included courses without inheriting advanced documents from the package title", () => {
  assert.match(dashboard, /enrollment\.includedByProductId/);
  assert.match(dashboard, /String\(enrollment\.planId \|\| ""\)\.startsWith\("included-"\)/);
  assert.match(dashboard, /!isIncludedCourse && \(/);
  assert.match(dashboard, /종합과정 포함 강의/);
  assert.doesNotMatch(dashboard, /가족참여 종합과정 포함 구성/);
});

test("temporary entitlement lookup failures never become an empty successful dashboard", () => {
  assert.match(worker, /directLookupFailed/);
  assert.match(worker, /paymentLookupFailed/);
  assert.match(worker, /ENROLLMENT_LOOKUP_TEMPORARY_FAILURE/);
  assert.match(dashboard, /initial lookup failed; retrying once/);
});

test("an existing active package enrollment repairs missing child cards without waiting for payment lookup", () => {
  assert.match(worker, /Existing paid package enrollments are also a trusted recovery source/);
  assert.match(worker, /included_enrollment_recovery_from_parent_failed/);
  assert.match(worker, /grantMissingIncludedCourseAccess\(env, packageProduct/);
});

test("approved full family petition examples are used in step 4", () => {
  assert.match(familyDocuments, /approvedFamilyPetitionExamples\[key\] \|\| petitionExamplesV2\[key\]/);
  for (const phrase of [
    "아무런 잘못이 없는 다른 사람의 생명과 안전까지 위협",
    "상대방의 의사와 경계를 존중하지 않는 행동",
    "촬영·저장·전송·공유와 같은 각각의 행동",
    "갈등과 분노가 생기는 순간마다 폭력이 아닌 다른 행동",
  ]) assert.ok(approvedPetitions.includes(phrase), phrase);
});

test("255000 family product cards use the top-tier positioning without changing entitlements", () => {
  assert.match(applicationProducts, /badge: "리셋재범방지교육센터 최상위 과정 · PREMIUM"/);
  assert.match(applicationProducts, /subtitle: "당사자의 변화에 가족의 실천까지"/);
  assert.match(applicationProducts, /includes: \[\.\.\.bundle\.cardIncludes\]/);
  assert.equal((familyEducation.match(/심리상담 종합과정 전체에 가족참여형 재범방지교육을 더한 과정입니다/g) || []).length, 4);
  assert.match(familyEducation, /가족은 디지털 환경의 위험요인을 이해하고 올바른 기기 이용/);
  assert.match(familyEducation, /가족참여형 재범방지교육·가족 명의 수료증/);
  assert.match(familyEducation, /familyCourseId: "family-sexual-offense-prevention"/);
});

test("family checkout remains clickable for validation and long premium names keep usable width", () => {
  assert.match(checkout, /const paymentButtonDisabled = !checkoutSelectionValid/);
  assert.doesNotMatch(checkout, /disabled=\{!canSubmit\}/);
  assert.match(checkout, /!familyInfoReady \? "가족정보 확인 후 결제"/);
  assert.match(checkout, /isFamilyCounselingProduct \? "flex min-w-0 flex-col gap-2"/);
  assert.match(checkout, /selectedProduct\.planId === "family-counseling" \? selectedProduct\.title/);
});

test("payment preflight reuses loaded identity, starts enrollment verification, and reuses the authenticated user", () => {
  assert.match(checkout, /const profilePromise = profileReady/);
  assert.match(checkout, /getUserProfile\(user\.uid\)/);
  assert.match(checkout, /const enrollmentPromise = prisonOnly \? Promise\.resolve\(\[\]\) : getVerifiedUserEnrollments/);
  assert.match(checkout, /void enrollmentPromise\.then/);
  assert.match(checkout, /const paymentUser = authenticatedPaymentUser/);
});

test("checkout agreements stay compact until the member opens their details", () => {
  assert.match(checkout, /<summary[^>]*>내용 펼쳐보기<\/summary>/);
  assert.doesNotMatch(checkout, /rounded-xl border border-slate-200 bg-slate-50 px-4 py-4[^>]*md:flex/);
  assert.doesNotMatch(checkout, /rounded-xl border border-\[#d3b271\] bg-\[#fffaf0\] px-4 py-4[^>]*md:flex/);
  assert.match(checkout, /title="\[필수\] 민감정보 수집·이용 동의"/);
});

test("alcohol and drug family participation education is labeled explicitly", () => {
  assert.doesNotMatch(familyEducation, /알코올·약물 문제 가족교육/);
  assert.match(familyEducation, /title: "알코올·약물중독 가족참여형 재범방지교육"/);
  assert.match(familyEducation, /가족이 알코올·약물중독과 재발 위험요인을 이해하고/);
  assert.match(worker, /courseTitle: '알코올·약물중독 가족참여형 재범방지교육'/);
});

test("checkout support and counseling notices are rendered after the payment button", () => {
  const buttonIndex = checkout.indexOf('disabled={paymentButtonDisabled} className={buttonClass("primary", "lg"');
  const supportIndex = checkout.indexOf("결제에 어려움이 있으신 경우");
  const counselingIndex = checkout.indexOf("{counselingNoticeText}", supportIndex);
  assert.ok(buttonIndex >= 0 && supportIndex > buttonIndex);
  assert.ok(counselingIndex > supportIndex);
});

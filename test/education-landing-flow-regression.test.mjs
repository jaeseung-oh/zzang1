import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const family = fs.readFileSync(
  new URL("../app/family-education/page.tsx", import.meta.url),
  "utf8",
);
const prisonPage = fs.readFileSync(
  new URL("../app/prison-education/page.tsx", import.meta.url),
  "utf8",
);
const prison = fs.readFileSync(
  new URL("../app/components/prison-education-redesign.tsx", import.meta.url),
  "utf8",
);

test("prison education uses the original two products and confines the opinion to the advanced offer", () => {
  const applicationCatalog = fs.readFileSync(
    new URL("../lib/course/application-products.ts", import.meta.url),
    "utf8",
  );
  assert.match(applicationCatalog, /PRISON_BASIC: 299000/);
  assert.match(applicationCatalog, /PRISON_ADVANCED: 399000/);
  assert.match(applicationCatalog, /products: prisonEducationProducts/);
  assert.match(prison, /prisonEducationOpinionDescription/);
  assert.doesNotMatch(prison, /심리상담의견서/);
});
const globalSiteHeader = fs.readFileSync(
  new URL("../app/components/global-site-header.tsx", import.meta.url),
  "utf8",
);
const platformCourses = fs.readFileSync(
  new URL("../lib/course/platform-courses.ts", import.meta.url),
  "utf8",
);
const paymentSuccess = fs.readFileSync(
  new URL("../app/payment/success/page.tsx", import.meta.url),
  "utf8",
);
const counselingPage = fs.readFileSync(
  new URL("../app/counseling/page.tsx", import.meta.url),
  "utf8",
);
const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const dashboard = fs.readFileSync(
  new URL("../app/dashboard/page.tsx", import.meta.url),
  "utf8",
);
const adminCounseling = fs.readFileSync(
  new URL("../app/admin/counseling/page.tsx", import.meta.url),
  "utf8",
);

test("family education explains purpose and materials before purchase products", () => {
  const purpose = family.indexOf(
    "가족의 재범방지 노력도 선처 자료로 준비하세요.",
  );
  const products = family.indexOf('id="family-products"');
  assert.ok(purpose >= 0 && products > purpose);
  assert.match(family, /familyMaterials\.map/);
  assert.match(family, /가족이 교육을 실제 이수한 뒤 발급/);
  assert.match(family, /기관이 대신 작성·발급하는 문서가 아니라/);
  assert.match(family, /productId=\$\{course\.courseId\}-\$\{plan\.suffix\}/);
  assert.match(family, /productId=\$\{product\.id\}/);
});

test("prison education places the product comparison before the method and carries the study course to checkout", () => {
  assert.match(prisonPage, /<PrisonEducationRedesign/);
  const purpose = prison.indexOf("수용 중에도 시작하는 변화");
  const workbook = prison.indexOf("수용자교육 워크북 표지");
  const products = prison.indexOf('id="courses"');
  const method = prison.indexOf('id="prison-method"');
  const studyCourse = prison.indexOf('id="study-course"');
  assert.ok(purpose >= 0 && workbook > purpose && products > workbook && method > products && studyCourse > method);
  assert.match(prison, /query.set\("studyCourseId", courseId\)/);
  assert.match(prison, /formatApplicationKrw\(product.price\)/);
  assert.match(prison, /env\(safe-area-inset-bottom\)/);
});
test("a verified counseling payment explains the required application flow", () => {
  assert.match(paymentSuccess, /const isVerifiedPaid =/);
  assert.match(paymentSuccess, /verifiedPaymentStatus === "paid"/);
  assert.match(paymentSuccess, /result\?\.accessStatus === "active"/);
  assert.match(paymentSuccess, /isCounselingResult && isVerifiedPaid/);
  assert.doesNotMatch(
    paymentSuccess,
    /isCounselingResult && !isAwaitingDeposit \?/,
  );
  assert.match(paymentSuccess, /심리상담 요청 및 현황/);
  assert.match(paymentSuccess, /서면 또는 유선 심리상담 중 원하는 방식을 반드시 신청/);
});

test("verified counseling payments continue directly into the owned counseling request", () => {
  assert.match(paymentSuccess, /!isCounselingResult/);
  assert.match(paymentSuccess, /router\.replace\(`\/counseling\/\?\$\{counselingParams\.toString\(\)\}`\)/);
  assert.match(paymentSuccess, /isAwaitingDeposit/);
  assert.match(counselingPage, /결제가 완료되었습니다/);
  assert.match(counselingPage, /이제 심리상담 신청을 진행해 주세요/);
  assert.match(counselingPage, /서면상담 신청하기 →/);
  assert.match(counselingPage, /유선상담 신청하기 →/);
  assert.match(counselingPage, /나중에 신청하고 강의실로 이동/);
  assert.match(counselingPage, /orderId: requestedOrderId \|\| undefined/);
  assert.match(worker, /getCounselingEligibility\(env, user, requestedOrderId\)/);
  assert.match(worker, /getCounselingEligibility\(env, user, body\.orderId \|\| ''\)/);
  assert.match(worker, /isFirestoreEnrollmentActiveRecord\(row\)/);
});

test("member and admin surfaces distinguish paid counseling from completed requests", () => {
  assert.match(dashboard, /심리상담 신청이 아직 완료되지 않았습니다/);
  assert.match(dashboard, /심리상담 신청하기 →/);
  assert.match(worker, /pendingPurchases/);
  assert.match(worker, /counselingRequest\.status !== 'written_draft'/);
  assert.match(worker, /overdue24h/);
  assert.match(worker, /counselingOutreachLogs/);
  assert.match(worker, /requireFirebaseAdmin\(request, env\)/);
  assert.match(adminCounseling, /24시간 이상 미신청/);
  assert.match(adminCounseling, /3일 이상/);
  assert.match(adminCounseling, /안내문 복사/);
  assert.match(adminCounseling, /안내 기록/);
});

test("the full menu follows the requested popular-course order", () => {
  const order = fs.readFileSync(new URL("../lib/course/home-course-order.ts", import.meta.url), "utf8");
  const ids = ["dui", "sexual-offense-prevention", "digital-sexual-crime-prevention", "violence-prevention"];
  let previous = -1;
  for (const id of ids) {
    const current = order.indexOf(`"${id}"`);
    assert.ok(current > previous, id);
    previous = current;
  }
  assert.match(globalSiteHeader, /homeCourseRank\(a\.id\) - homeCourseRank\(b\.id\)/);
});


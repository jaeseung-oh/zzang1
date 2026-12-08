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
const coursePage = fs.readFileSync(
  new URL("../app/courses/[slug]/page.tsx", import.meta.url),
  "utf8",
);
const courseDetail = fs.readFileSync(
  new URL("../app/components/course-detail-redesign.tsx", import.meta.url),
  "utf8",
);
const homePremiumIntro = fs.readFileSync(
  new URL("../app/components/home-premium-intro.tsx", import.meta.url),
  "utf8",
);

test("desktop home primary CTA jumps to the incident-specific course guide", () => {
  assert.match(homePremiumIntro, /href="#courses"[^>]*desktopRecommendation[^>]*>내 사건에 맞는 교육 시작하기/);
  assert.match(homePremiumIntro, /triggerLabel="나에게 필요한 과정 원스톱 찾기"/);
  assert.match(homePremiumIntro, /\/images\/home\/justice-scales-hero\.webp/);
  assert.ok(fs.existsSync(new URL("../public/images/home/justice-scales-hero.webp", import.meta.url)), "hero image is committed");
});
const courseTopNavigator = fs.readFileSync(
  new URL("../app/components/course-top-navigator.tsx", import.meta.url),
  "utf8",
);
const documentGallery = fs.readFileSync(
  new URL("../app/components/course-document-gallery.tsx", import.meta.url),
  "utf8",
);
const mobileCourses = fs.readFileSync(
  new URL("../app/components/mobile-courses-purchase.tsx", import.meta.url),
  "utf8",
);
const desktopHomeExperience = fs.readFileSync(
  new URL("../app/components/desktop-home-experience.tsx", import.meta.url),
  "utf8",
);
const mobileHomeLowerContent = fs.readFileSync(
  new URL("../app/components/mobile-home-lower-content.tsx", import.meta.url),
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
test("counseling summaries consistently advertise all three additional materials", () => {
  assert.match(desktopHomeExperience, /심화 전체 \+ 추가자료 3종/);
  assert.match(mobileHomeLowerContent, /심화이수과정 전체 포함 \+ 추가자료 3종/);
  assert.match(courseDetail, /추가자료 3종\(재범방지 실천기록 1종 · 맞춤형 상담문서 2종\)/);
  assert.doesNotMatch(desktopHomeExperience, /심화 전체 \+ 2종/);
});
const desktopCourses = fs.readFileSync(
  new URL("../app/components/desktop-course-finder.tsx", import.meta.url),
  "utf8",
);
const homePage = fs.readFileSync(
  new URL("../app/page.tsx", import.meta.url),
  "utf8",
);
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
test("all general course routes use one purpose-first detail template", () => {
  const courseFaqSource = fs.readFileSync(new URL("../lib/faq/faq-content.ts", import.meta.url), "utf8");
  assert.match(coursePage, /<CourseDetailRedesign course=\{course\}/);
  const purpose = courseDetail.indexOf("이런 분들이 신청합니다");
  const documents = courseDetail.indexOf('id="course-documents"');
  const products = courseDetail.indexOf('id="course-products"');
  assert.ok(purpose >= 0 && documents > purpose && products > documents);
  for (const id of [
    "dui",
    "sexual-offense-prevention",
    "prostitution-prevention",
    "digital-sexual-crime-prevention",
    "violence-prevention",
    "fraud-prevention",
    "voice-phishing-prevention",
    "drug-rehab-prevention",
    "gambling-relapse-prevention",
    "digital-crime",
    "unlicensed-driving-prevention",
    "reckless-retaliatory-driving-prevention",
    "defamation-insult-prevention",
    "hangover-driving-prevention",
    "legal-compliance-awareness",
  ])
    assert.ok(
      courseDetail.includes(`${id}:`) || courseDetail.includes(`"${id}":`),
      id,
    );
  assert.match(courseDetail, /getApplyHref\(course, product!\.id\)/);
  assert.match(courseDetail, /aria-label=\{`\$\{product!\.title\} \$\{formatApplicationKrw\(product!\.price\)\} 신청하기`\}/);
  assert.doesNotMatch(courseDetail, /<article\s+key=\{product!\.id\}/);
  assert.match(courseDetail, /인지행동기반 재발방지교육 이수증/);
  assert.match(courseDetail, /준법의식 교육 수료증/);
  assert.match(courseDetail, /ProductDocumentSection/);
  assert.match(courseDetail, /제공자료 \{includedDocuments\.length\}종/);
  assert.match(courseDetail, /기본 제공자료/);
  assert.match(courseDetail, /심화교육 추가자료/);
  assert.match(courseDetail, /전문 심리상담 추가자료/);
  assert.match(courseDetail, /작성 서식&예시문을 참고/);
  assert.doesNotMatch(courseDetail, /수료를 넘어, 무엇을 배우고 실천할지까지/);
  assert.match(courseDetail, /재범방지 교육 이수 상세 내역서/);
  assert.match(courseDetail, /실제 교육과정의 수강 강의 수와 구체적인 학습내용을 증빙할 수 있는 서류입니다/);
  assert.doesNotMatch(
    courseDetail,
    /인지행동기반 재발방지교육 수료증|준법의식교육 이수증/,
  );
  assert.doesNotMatch(courseDetail, /추가 이수증/);
  assert.match(
    platformCourses,
    /return "\/checkout\/order\?" \+ query\.toString\(\)/,
  );
  assert.match(platformCourses, /categoryId: course\.id/);
  assert.match(courseFaqSource, /실제 상담과 내용 검토가 완료된 뒤/);
  assert.match(courseDetail, /심리상담 종합과정 전용자료 안내/);
  assert.match(courseDetail, /수사기관·법원 등에 재범방지 노력과 상담 경과를 설명하는 양형자료로 제출/);
  assert.match(courseDetail, /재범방지 실천·성찰 일일기록지/);
  assert.match(courseDetail, /맞춤형 심리상담의견서/);
  assert.match(courseDetail, /기관탄원서/);
  assert.doesNotMatch(
    courseDetail,
    /본인이 직접 작성|기본 실천자료 3종|추가 교육이수 및 작성자료 5종/,
  );
  assert.match(courseDetail, /제공되는 예시문을 참고해 본인 상황에 맞게 작성/);
  assert.match(courseFaqSource, /양형자료를 제출하면 특정한 법적 결과가 보장되나요/);
  assert.match(courseDetail, /양형자료는/);
  assert.match(courseDetail, /개수보다 내용/);
  assert.match(courseDetail, /text-\[#B91C1C\].*진지한 반성과 재범방지를 위한 구체적인 노력이 중요/);
  assert.match(courseDetail, /text-\[#173968\].*자료 하나하나의 구성과 내용을 세심하게 설계/);
  assert.match(courseDetail, /text-\[#173968\].*충실한 양형자료와 작성 예시문/);
  assert.doesNotMatch(courseDetail, /실제 재범방지교육을 수강·이수했다는 사실을 확인/);
  assert.doesNotMatch(courseDetail, /재범 위험요인과 향후 예방·실천계획을 본인이 작성/);
  assert.doesNotMatch(courseDetail, /실제 상담에서 확인된 상황과 노력을 전문가와 기관 관점에서 정리/);
  assert.doesNotMatch(courseDetail, /심리상담 종합과정 추가 서비스/);
  assert.doesNotMatch(courseDetail, /수료증은 교육이수를, 일일기록은 실천과정을 보여줍니다/);
  assert.match(courseDetail, /heroDocumentNames/);
  assert.doesNotMatch(courseDetail, /제출할 참고자료|조사·재판 제출자료/);
});

test("all course details expose accessible course and product navigation", () => {
  assert.match(courseDetail, /<CourseTopNavigator/);
  assert.ok(
    courseDetail.indexOf("<CourseTopNavigator") > courseDetail.indexOf('id="course-products"'),
  );
  assert.match(courseDetail, /platformCourseCategories\.map/);
  assert.match(courseTopNavigator, /교육과정 변경/);
  assert.match(courseTopNavigator, /전체 \{courses\.length\}개 과정/);
  assert.match(courseTopNavigator, /aria-current="page"/);
  assert.match(courseTopNavigator, /course-product-\$\{productId\}/);
  assert.match(courseTopNavigator, /scrollIntoView/);
  assert.match(courseTopNavigator, /prefers-reduced-motion: reduce/);
  assert.match(courseTopNavigator, /grid grid-cols-3/);
  assert.match(courseTopNavigator, /lg:hidden/);
  assert.match(courseDetail, /scroll-mt-24/);
  assert.match(courseDetail, /className="order-first scroll-mt-20/);
  assert.match(courseDetail, /item\.description/);
  assert.match(courseDetail, /showDescriptions \? \(/);
  assert.match(courseDetail, /items=\{docs\.counseling\} tone=\{tier\} showDescriptions/);
  assert.match(
    courseDetail,
    /누적된 내용을 양형자료로 정리할 수 있습니다/,
  );
  assert.equal(
    (courseDetail.match(/누적된 내용을 양형자료로 정리할 수 있습니다/g) || []).length,
    1,
  );
  assert.doesNotMatch(courseTopNavigator, /getApplyHref|checkout|결제/);
});

test("all general counseling product cards explain the required application flow", () => {
  assert.match(courseDetail, /isCounseling \? \(/);
  assert.match(courseDetail, />\s*추천\s*<\/span>/);
  assert.doesNotMatch(courseDetail, /getDocumentKindLabel/);
  assert.match(courseDetail, /서면 또는 유선 중 원하는 방식을 선택/);
  assert.match(courseDetail, /결제 후 마이페이지에서 상담을 신청해 주세요/);
  assert.match(courseDetail, /실제 상담 및 검토 후 제공/);
  assert.match(courseDetail, /결제 즉시 자동 발급되지 않습니다/);
  assert.doesNotMatch(courseDetail, /<details className="group/);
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

test("course directory cards link directly to the current detail routes", () => {
  assert.match(mobileCourses, /href=\{`\/courses\/\$\{course\.slug\}\/`\}/);
  assert.match(desktopCourses, /href=\{`\/courses\/\$\{course\.slug\}\/`\}/);
  assert.match(
    mobileCourses,
    /window\.location\.replace\(`\/courses\/\$\{course\.slug\}\/`\)/,
  );
  assert.match(
    desktopCourses,
    /window\.location\.replace\(`\/courses\/\$\{linkedCourse\.slug\}\/`\)/,
  );
});

test("desktop course dropdown follows the requested popular-course order", () => {
  const ids = [
    '"dui"',
    '"sexual-offense-prevention"',
    '"digital-sexual-crime-prevention"',
    '"prostitution-prevention"',
    '"violence-prevention"',
    '"digital-crime"',
    '"unlicensed-driving-prevention"',
    '"voice-phishing-prevention"',
    '"reckless-retaliatory-driving-prevention"',
  ];
  let previous = globalSiteHeader.indexOf('"dui"');
  for (const id of ids.slice(1)) {
    const current = globalSiteHeader.indexOf(id);
    assert.ok(current > previous, id);
    previous = current;
  }
  assert.ok(globalSiteHeader.indexOf("전체 교육과정") < globalSiteHeader.indexOf("...orderedDesktopCourses"));
  assert.ok(globalSiteHeader.indexOf("...orderedDesktopCourses") < globalSiteHeader.indexOf("가족교육"));
});

test("mobile document gallery uses accessible tabs and native scroll snap", () => {
  assert.match(documentGallery, /role="tablist"/);
  assert.match(documentGallery, /role="tabpanel"/);
  assert.match(documentGallery, /snap-mandatory/);
  assert.match(documentGallery, /onScroll=\{syncIndex\}/);
  assert.match(documentGallery, /currentIndex \+ 1/);
  assert.doesNotMatch(
    documentGallery,
    /<img|role="dialog"|onPreview|preview\.image/,
  );
  assert.match(documentGallery, /active\.footer/);
  assert.match(courseDetail, /교육과정별 제공 양형자료와 활용 목적/);
  assert.match(courseDetail, /제공자료 이미지 자세히 보기 →/);
  assert.match(courseDetail, /href="\/#mobile-documents"/);
  assert.match(courseDetail, /href="\/#desktop-document-gallery"/);
  assert.match(mobileHomeLowerContent, /id="mobile-documents"/);
  assert.match(desktopHomeExperience, /id="desktop-document-gallery"/);
});

import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const questions = fs.readFileSync("lib/counseling/questions.ts", "utf8");
const memberPage = fs.readFileSync("app/counseling/page.tsx", "utf8");
const adminPage = fs.readFileSync("app/admin/counseling/page.tsx", "utf8");
const worker = fs.readFileSync("worker.js", "utf8");

test("new written counseling uses five stages and sixteen versioned questions", () => {
  assert.match(
    questions,
    /COUNSELING_QUESTION_VERSION\s*=\s*"written_counseling_v2"/,
  );
  for (const title of [
    "현재 상황과 사건",
    "사건에 대한 현재 생각",
    "사건의 원인과 반복 위험",
    "사건 이후의 변화와 재발방지",
    "현재 상태와 상담사에게 전달할 내용",
  ]) {
    assert.match(questions, new RegExp(title));
  }
  const v2Block = questions.slice(
    questions.indexOf("export const counselingQuestions"),
    questions.indexOf("export const counselingQuestionSets"),
  );
  assert.equal((v2Block.match(/\bv2\(/g) || []).length, 16);
  for (const key of [
    "current_life",
    "case_type",
    "case_narrative",
    "current_view",
    "impact_awareness",
    "responsibility",
    "cause_factors",
    "cause_understanding",
    "similar_history",
    "risk_situations",
    "change_actions",
    "change_details",
    "prevention_plan",
    "prevention_commitments",
    "current_concerns",
    "additional_message",
  ]) {
    assert.match(v2Block, new RegExp(`"${key}"`));
  }
});

test("legacy 42-question definition remains available without destructive replacement", () => {
  assert.match(
    questions,
    /LEGACY_COUNSELING_QUESTION_VERSION\s*=\s*"2026-10-08\.v1"/,
  );
  const legacyBlock = questions.slice(
    questions.indexOf("export const legacyCounselingQuestions"),
    questions.indexOf("export const COUNSELING_QUESTION_VERSION"),
  );
  assert.equal((legacyBlock.match(/\bq\(/g) || []).length, 42);
  assert.match(
    memberPage,
    /storedQuestionVersion === LEGACY_COUNSELING_QUESTION_VERSION/,
  );
});

test("server isolates v1 and v2 drafts and validates v2 submission", () => {
  assert.match(
    worker,
    /existingVersion && requestedVersion && existingVersion !== requestedVersion/,
  );
  assert.match(worker, /COUNSELING_V2_REQUIRED_KEYS/);
  assert.match(worker, /prevention_commitments/);
  assert.match(worker, /confirmations\.length !== confirmationCount/);
  assert.match(worker, /firebase_uid=eq\.' \+ encodeURIComponent\(uid\)/);
  assert.match(worker, /requireFirebaseAdmin\(request, env\)/);
});

test("member and admin UIs expose the reduced workflow", () => {
  assert.match(memberPage, /작성내용 확인/);
  assert.match(memberPage, /Array\(isLegacy \? 4 : 2\)/);
  assert.match(memberPage, /question\.key\.startsWith\("q"\) \? 5 : 3/);
  assert.match(memberPage, /아직 특별히 실천한 것은 없음/);
  assert.match(adminPage, /written_counseling_v2/);
  for (const title of [
    "현재 상황과 사건",
    "사건에 대한 현재 생각",
    "사건의 원인과 반복 위험",
    "사건 이후의 변화와 재발방지",
    "현재 상태와 상담사에게 전달할 내용",
  ])
    assert.match(adminPage, new RegExp(`"${title}"`));
});

test("written counseling moves to and focuses the first unanswered required question", () => {
  assert.match(memberPage, /moveToFirstIncomplete/);
  assert.match(memberPage, /questions\.find/);
  assert.match(memberPage, /setStep\(question\.step\)/);
  assert.match(memberPage, /scrollIntoView\(\{ behavior: "smooth", block: "center" \}\)/);
  assert.match(memberPage, /input\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(memberPage, /작성하지 않은 필수 질문이 있습니다\. 해당 질문을 작성해 주세요\./);
  assert.match(memberPage, /이 질문을 작성해 주세요\./);
  assert.match(memberPage, /border-\[#DC2626\] bg-\[#FFF7F7\]/);
});

test("successful written submission shows the approved review and document delivery guidance", () => {
  assert.match(memberPage, /data\.request\.counseling_type === "written" && submitted/);
  assert.match(memberPage, /서면상담 질문지 제출이 완료되었습니다/);
  assert.match(memberPage, /영업일 기준 1~2일 이내/);
  assert.match(memberPage, /심리상담의견서·기관탄원서 이메일 발송/);
  assert.match(memberPage, /tel:01077278619/);
  assert.match(memberPage, /href=\{siteInfo\.supportEmailHref\}>이메일: \{siteInfo\.supportEmail\}/);
  assert.match(memberPage, /\/dashboard#counseling-status/);
  assert.match(memberPage, /발송 예정 이메일/);
  assert.match(worker, /memberEmail: cleanCounselingText\(user\.email, 320\)/);
});

test("both counseling methods require and store only a coarse address", () => {
  assert.match(memberPage, /address-level1/);
  assert.match(memberPage, /address-level2/);
  assert.match(memberPage, /상세주소는 입력하지 않아도 됩니다/);
  assert.match(memberPage, /addressProvince: address\.province/);
  assert.match(memberPage, /addressCity: address\.city/);
  assert.match(worker, /address_province: cleanCounselingText\(body\.addressProvince, 20\)/);
  assert.match(worker, /address_city: cleanCounselingText\(body\.addressCity, 20\)/);
  assert.match(worker, /!payload\.address_province \|\| !payload\.address_city/);
  assert.match(worker, /owned\.address_province/);
  assert.match(worker, /owned\.address_city/);
  assert.match(adminPage, /detail\.request\.address_province/);
  assert.match(adminPage, /r\.address_province/);
  assert.match(adminPage, /거주 지역/);
  const schema = fs.readFileSync("supabase-counseling-system.sql", "utf8");
  assert.match(schema, /add column if not exists address_province text/);
  assert.match(schema, /add column if not exists address_city text/);
});

test("obsolete one-business-day contact promise is removed", () => {
  const files = [
    questions,
    memberPage,
    adminPage,
    fs.readFileSync("lib/course/application-products.ts", "utf8"),
    fs.readFileSync("app/course-application/CourseApplicationPage.tsx", "utf8"),
    fs.readFileSync("app/payment/success/page.tsx", "utf8"),
    fs.readFileSync("app/page.tsx", "utf8"),
  ];
  for (const source of files) assert.doesNotMatch(source, /1영업일/);
});

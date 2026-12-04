import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const worker = fs.readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const page = fs.readFileSync(new URL("../app/dashboard/daily-checkin/page.tsx", import.meta.url), "utf8");
const config = fs.readFileSync(new URL("../lib/course/daily-checkin-config.ts", import.meta.url), "utf8");
const rules = fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");

test("daily check-ins use server verified counseling entitlement and owner UID", () => {
  assert.match(worker, /getCounselingEligibility\(env, user\)/);
  assert.match(worker, /uid: user\.uid/);
  assert.match(worker, /existing\.uid !== user\.uid/);
  assert.match(worker, /COUNSELING_ENTITLEMENT_REQUIRED/);
  assert.match(rules, /match \/dailyPracticeCheckins\/\{recordId\}/);
  assert.match(rules, /allow read, create, update, delete: if false/);
});

test("daily check-ins are not limited to 30 days or one record per day", () => {
  assert.match(worker, /crypto\.randomUUID|recordId/);
  assert.match(worker, /unbounded: true/);
  assert.doesNotMatch(worker, /DAILY_CHECKIN.*30|dailyPracticeCheckins.*30/);
  assert.match(page, /하루 여러 건을 기간 제한 없이 작성/);
  assert.match(page, /최근 7일/);
  assert.match(page, /전체 기록/);
});

test("all current prevention categories have data driven practice questions", () => {
  for (const key of ["dui", "hangover", "unlicensed", "reckless", "sexual", "digitalSexual", "violence", "fraud", "voicePhishing", "property", "prostitution", "drug", "gambling", "defamation", "digital", "compliance"]) assert.match(config, new RegExp(`${key}:`));
  assert.match(page, /STEP \{String\(step\)\.padStart/);
  assert.match(page, /저장 실패 · 입력내용 유지됨/);
  assert.doesNotMatch(page, /localStorage|sessionStorage/);
});

test("PDF view contains provenance disclaimer and server timestamps", () => {
  assert.match(page, /재범방지 실천 자가점검 기록집/);
  assert.match(page, /교육기관이 개별 실천사실을 검증하거나 전문가의 임상적 평가/);
  assert.match(page, /최초 작성/);
  assert.match(worker, /createdAt: existing\?\.createdAt \|\| now/);
});

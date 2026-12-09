import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const worker = read("worker.js");
const section = worker.slice(worker.indexOf("const WITHDRAW_REAUTH_MS"), worker.indexOf("function normalizeProviderUser("));

test("withdrawal needs a typed confirmation and a recent login, and refuses admin accounts", () => {
  assert.match(worker, /'\/api\/account\/withdraw' && request\.method === 'POST'/);
  assert.match(section, /body\?\.confirm !== '회원탈퇴'/);
  assert.match(section, /Date\.now\(\) - user\.lastLoginAt > WITHDRAW_REAUTH_MS/);
  assert.match(section, /getAdminEmailsFromEnv\(env\)\.includes/);
});

test("withdrawal clears personal fields and the login account but never deletes records", () => {
  assert.match(section, /status: 'withdrawn', memberStatus: '탈퇴'/);
  for (const field of ["fullName", "realName", "dateOfBirth", "phoneNumber", "email"]) assert.match(section, new RegExp(`'${field}'`));
  assert.match(section, /accounts:delete/);
  assert.doesNotMatch(section, /firestoreDeleteDocument|method: 'DELETE'/);
  assert.doesNotMatch(section, /enrollments|certificates'|payments/);
});

test("a withdrawn Naver member re-joins as a new member", () => {
  assert.match(worker, /const rejoining = member\?\.status === 'withdrawn';/);
  assert.match(worker, /if \(rejoining\) Object\.assign\(data, \{ status: 'active', memberStatus: '정상', rejoinedAt: now \}\);/);
});

test("member page offers withdrawal and the privacy policy explains it", () => {
  assert.match(read("app/components/auth-page.tsx"), /<AccountWithdrawal user=\{authUser\} \/>/);
  assert.match(read("app/components/account-withdrawal.tsx"), /confirmText\.trim\(\) !== "회원탈퇴"/);
  assert.match(read("app/privacy-policy/page.tsx"), /회원정보 화면의 “회원탈퇴”에서 직접 탈퇴할 수 있습니다/);
});

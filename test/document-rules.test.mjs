import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { ALL_LESSONS_REQUIRED_FROM, getCertificateLock } from "../lib/course/document-rules.ts";

const worker = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const slice = (from, to) => { const start = worker.indexOf(from); return worker.slice(start, worker.indexOf(to, start)); };

test("the screen and the server start the all-lessons rule at the same moment", () => {
  assert.equal(Date.parse(worker.match(/const ALL_LESSONS_REQUIRED_FROM = Date\.parse\('([^']+)'\)/)[1]), ALL_LESSONS_REQUIRED_FROM);
});

test("new purchases wait for every lesson; earlier purchases keep their rule", () => {
  const base = { completed: false, remainingLessons: 3, progressRate: 50 };
  const later = new Date(ALL_LESSONS_REQUIRED_FROM), earlier = new Date(ALL_LESSONS_REQUIRED_FROM - 1);
  assert.equal(getCertificateLock({ ...base, purchasedAt: later }), "3강 남음");
  assert.equal(getCertificateLock({ ...base, purchasedAt: later, completed: true }), null);
  assert.equal(getCertificateLock({ ...base, purchasedAt: earlier }), null);
  assert.equal(getCertificateLock({ ...base, purchasedAt: earlier, policy: "progress-60-v1" }), "3강 남음");
  assert.equal(getCertificateLock({ ...base, purchasedAt: earlier, policy: "progress-60-v1", progressRate: 60 }), null);
  assert.equal(getCertificateLock({ ...base, purchasedAt: null }), null);
});

const issue = vm.runInNewContext(`async ({ course, enrollment, records = {}, policy = null, type = 'completion' }) => {
  const canonicalCourseId = course, courseId = course, requestedDocumentType = type, user = { documentEligibilityPolicy: policy };
  const getWorkerCourseProgressRecord = async (_env, _uid, id) => records[id] || null;
  ${slice("    const progressCourseId =", "    const locked =")}
  return { status: 200, isCompleted };
}`, {
  env: {}, uid: "member", product: { totalLessons: 6 }, corsHeaders: {}, console,
  DOCUMENT_PROGRESS_POLICY_V1: "progress-60-v1", DOCUMENT_PROGRESS_THRESHOLD_V1: 60, ALL_LESSONS_REQUIRED_FROM,
  isProgressRestrictedDocumentType: vm.runInNewContext(`(${slice("function isProgressRestrictedDocumentType", "\n}\n")}\n})`),
  parseTime: (value) => value ? Date.parse(value) : null, isFirestoreQuotaError: () => false, maskLogIdentifier: String,
  getAuthoritativePaymentCourseId: (row) => row.courseId, resolveCanonicalCourseId: (row) => row.courseId,
  json: (body, status) => ({ ...body, status }),
});
const bought = (courseId, purchasedAt = "2026-12-28T10:00:00+09:00") => ({ courseId, purchasedAt });

test("the server refuses a certificate before the last lesson and opens it after", async () => {
  const half = { completionRate: 95, completedModuleCount: 5, totalModuleCount: 6, isCompleted: false };
  const done = { completionRate: 85, completedModuleCount: 6, totalModuleCount: 6, isCompleted: true };
  for (const type of ["completion", "cbt-completion", "cbt-detail"]) {
    assert.equal((await issue({ course: "fraud-advanced", type, enrollment: bought("fraud-advanced"), records: { "fraud-advanced": half } })).status, 409, type);
    assert.equal((await issue({ course: "fraud-advanced", type, enrollment: bought("fraud-advanced"), records: { "fraud-advanced": done } })).status, 200, type);
  }
  const legal = "legal-compliance-awareness-basic";
  assert.equal((await issue({ course: legal, enrollment: bought("fraud-advanced"), records: { "fraud-advanced": half } })).status, 409);
  assert.equal((await issue({ course: legal, enrollment: bought("fraud-advanced"), records: { "fraud-advanced": done } })).status, 200);
  assert.equal((await issue({ course: "fraud-advanced", enrollment: bought("fraud-advanced", "2026-12-27T10:00:00+09:00"), records: { "fraud-advanced": half } })).status, 200);
});

test("the drug course opens its included certificate with the lessons studied under its product ID", async () => {
  const legal = "legal-compliance-awareness-basic", studied = "drug-addiction-premium", paidAs = "drug-addiction-relapse-prevention";
  const half = { completionRate: 50, completedModuleCount: 5, totalModuleCount: 10, isCompleted: false };
  const done = { completionRate: 100, completedModuleCount: 10, totalModuleCount: 10, isCompleted: true };
  for (const at of ["2026-12-20T10:00:00+09:00", "2026-12-28T10:00:00+09:00"]) {
    const request = { course: legal, enrollment: bought(paidAs, at), policy: "progress-60-v1" };
    assert.equal((await issue({ ...request, records: { [studied]: done } })).status, 200, at);
    assert.equal((await issue({ ...request, records: { [studied]: done, [paidAs]: half } })).status, 200, at);
    assert.equal((await issue({ ...request, records: { [studied]: half } })).status, 409, at);
    assert.equal((await issue(request)).status, 409, at);
  }
  // Another course is never opened by the drug lessons.
  assert.equal((await issue({ course: legal, enrollment: bought("fraud-advanced"), records: { [studied]: done } })).status, 409);
});

test("the classroom asks for certificates exactly as the security rule allows", () => {
  const page = readFileSync(new URL("../app/dashboard/page.tsx", import.meta.url), "utf8");
  const list = (text) => JSON.parse(text);
  const allowed = list(rules.match(/resource\.data\.documentType in (\[[^\]]+\])/)[1]);
  assert.deepEqual(list(page.match(/READABLE_CERTIFICATE_TYPES = (\[[^\]]+\])/)[1]), allowed);
  const queries = page.match(/collection\(db, "certificates"\)[^\n]*/g);
  assert.equal(queries.length, 1);
  assert.match(queries[0], /where\("uid", "==", user\.uid\), where\("documentType", "in", READABLE_CERTIFICATE_TYPES\)/);
});

test("an unknown document type cannot pass around the rule, and a course marked completed is accepted", async () => {
  const handler = slice("async function handleCertificateIssue", "\n}\n");
  assert.match(handler, /\['completion', 'course-certificate', 'cbt-completion', 'cbt-detail', 'attendance'\]\.includes\(requestedDocumentType\)/);
  assert.match(handler, /resolveCanonicalCourseId\(\{ courseId: body\.productId \}\) === canonicalCourseId/);
  assert.equal((await issue({ course: "fraud-advanced", policy: "progress-60-v1", enrollment: { ...bought("fraud-advanced"), completionStatus: "completed" } })).status, 200);
});

test("lessons of the advanced drink-driving course count for its basic certificate", async () => {
  const done = { completionRate: 100, completedModuleCount: 8, totalModuleCount: 8, isCompleted: true };
  const started = { completionRate: 10, completedModuleCount: 0, totalModuleCount: 4, isCompleted: false };
  const run = (records, policy) => issue({ course: "dui-prevention-basic", policy, enrollment: bought("dui-prevention-basic"), records });
  assert.equal((await run({ "dui-cbt-advanced": done })).status, 200);
  assert.equal((await run({ "dui-cbt-advanced": done, "dui-prevention-basic": started }, "progress-60-v1")).status, 200);
  assert.equal((await run({ "dui-cbt-advanced": started, "dui-prevention-basic": done })).status, 200);
  assert.equal((await run({ "dui-cbt-advanced": started })).status, 409);
});

test("a member cannot change a stored name through the server or the database rules", async () => {
  const repair = (stored, body) => vm.runInNewContext(`(${slice("async function repairFirestoreUserProfileFromMemberEvent", "\n}\n")}\n})`, {
    firestoreGetDataOrNull: async () => stored, isValidBirthDateValue: Boolean, normalizeBirthDateValue: String, normalizePhoneNumberValue: String, firestoreDocumentPath: () => "users/x",
    firestorePatch: async (_env, _path, data) => { patched = data; }, console,
  })({}, { uid: "x", email: "x@example.invalid" }, body);
  let patched;
  await repair({ realName: "김하나", fullName: "김하나" }, { eventType: "profile_updated", name: "박둘", birthDate: "1990-01-01" });
  assert.ok(patched);
  assert.equal(patched.realName, undefined);
  assert.equal(patched.fullName, undefined);
  assert.notEqual(patched.certificateIdentity?.realName, "박둘");
  await repair({ email: "x@example.invalid" }, { eventType: "profile_updated", name: "박둘", birthDate: "1990-01-01" });
  assert.equal(patched.realName, "박둘");
  assert.match(rules, /hasOnly\(allowedUserProfileKeys\(\)\)\s*&& keepsStoredName\(resource\.data, request\.resource\.data\)/);
});

test("a corrected birth date is logged with the value before and after", () => {
  const sync = slice("async function syncStoredMemberToLedger", "\n}\n");
  assert.match(sync, /before: birthDateBefore, after: birthDateAfter, changed_by: 'member'/);
});

test("no screen says that documents come regardless of the lessons", () => {
  for (const path of ["app/dashboard/page.tsx", "app/course-room/page.tsx", "app/certificate/page.tsx", "app/prevention-documents/page.tsx", "app/about/page.tsx"]) {
    assert.doesNotMatch(readFileSync(new URL("../" + path, import.meta.url), "utf8"), /(수강 ?여부|수료율|진도)[와과] ?관계없이/, path);
  }
});

test("the lesson page never reads a lesson record by its id: the rules refuse a record that does not exist yet", () => {
  const room = readFileSync(new URL("../app/course-room/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(room, /\bgetDoc(FromServer)?\(/);
  assert.match(room, /getDocsFromServer\(query\(collection\(db, "courseProgress"\), where\("uid", "==", user\.uid\)\)\)/);
  assert.match(rules, /match \/courseProgress\/\{progressId\} \{\s*allow read: if isAdmin\(\) \|\| \(isSignedIn\(\) && resource\.data\.uid == request\.auth\.uid\);/);
});

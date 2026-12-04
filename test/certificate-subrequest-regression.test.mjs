import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workerSource = readFileSync(new URL("../worker.js", import.meta.url), "utf8");
const courseRoomSource = readFileSync(new URL("../app/course-room/page.tsx", import.meta.url), "utf8");

function functionBody(name) {
  const start = workerSource.indexOf(`async function ${name}`);
  assert.notEqual(start, -1, `${name} must exist`);
  const nextFunction = workerSource.indexOf("\nasync function ", start + 1);
  return workerSource.slice(start, nextFunction === -1 ? workerSource.length : nextFunction);
}

test("legal-compliance certificate entitlement uses a bounded member lookup", () => {
  const body = functionBody("getIncludedLegalComplianceEnrollmentRecord");
  assert.match(body, /getWorkerDirectEnrollmentRecordsForUser\(env, uid\)/);
  assert.doesNotMatch(body, /for \(const courseId of courseIds\)/);
  assert.doesNotMatch(body, /getCanonicalWorkerEnrollmentRecord\(env, uid, courseId\)/);
});

test("Google access tokens are shared across Firestore calls", () => {
  const body = functionBody("getGoogleAccessToken");
  assert.match(body, /googleAccessTokenCache\.get\(cacheKey\)/);
  assert.match(body, /env\[pendingGoogleAccessTokens\]/);
  assert.match(body, /googleAccessTokenCache\.set\(cacheKey, \{\s*token,/);
  assert.match(body, /cached\?\.token/);
});

test("opening an issued certificate does not rewrite issuance state", () => {
  const handler = functionBody("handleCertificateIssue");
  const existingBranch = handler.slice(handler.indexOf("if (existing?.certificateNo"), handler.indexOf("// Use the durable entitlement lookup"));
  assert.doesNotMatch(existingBranch, /updateCertificateFlags\(/);
  assert.doesNotMatch(existingBranch, /certificate-reissued/);
});

test("new-member official documents require 60 percent progress without restricting materials", () => {
  const handler = functionBody("handleCertificateIssue");
  assert.match(handler, /documentEligibilityPolicy === DOCUMENT_PROGRESS_POLICY_V1/);
  assert.match(handler, /progressRate < DOCUMENT_PROGRESS_THRESHOLD_V1/);
  assert.match(handler, /DOCUMENT_PROGRESS_REQUIRED/);

  const outputHandler = functionBody("handleDocumentOutputLog");
  assert.match(outputHandler, /documentKind === 'material'/);
  assert.doesNotMatch(outputHandler, /DOCUMENT_PROGRESS_REQUIRED/);
});

test("a completed lesson saves progress and automatically starts the next lesson", () => {
  assert.match(courseRoomSource, /await syncCurrentLessonBackup\(\{ force: true \}\)/);
  assert.match(courseRoomSource, /autoPlayNextLessonRef\.current = true/);
  assert.match(courseRoomSource, /setSelectedModuleId\(followingModule\.id\)/);
  assert.match(courseRoomSource, /Promise\.resolve\(player\.play\(\)\)/);
  assert.match(courseRoomSource, /void player\.play\(\)\.catch/);
});

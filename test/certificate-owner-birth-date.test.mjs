import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("lib/user-identity.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const loaded = { exports: {} };
new Function("module", "exports", outputText)(loaded, loaded.exports);
const { getCertificateBirthDate } = loaded.exports;

const admin = { dateOfBirth: "1990-01-01" };
const member = { dateOfBirth: "19751123" };
const certificate = { uid: "member", birthDate: "1975-11-23" };

test("an admin's own birth date is never printed on a member's certificate", () => {
  assert.equal(getCertificateBirthDate(certificate, admin, "admin"), "1975-11-23");
  assert.equal(getCertificateBirthDate({ uid: "member" }, admin, "admin"), "");
  assert.equal(getCertificateBirthDate({ birthDate: "1975-11-23" }, admin, "admin"), "1975-11-23");
  assert.equal(getCertificateBirthDate({ userId: "member" }, member, "member"), "1975-11-23");
});

test("the owner's current profile still takes precedence, and the certificate fills a missing profile", () => {
  assert.equal(getCertificateBirthDate({ uid: "member", birthDate: "1975-01-01" }, member, "member"), "1975-11-23");
  assert.equal(getCertificateBirthDate(certificate, null, "member"), "1975-11-23");
});

test("a family certificate prints the family student's birth date, not the account holder's", () => {
  assert.equal(getCertificateBirthDate({ ...certificate, birthDate: "1950-05-05", familyEducation: true }, member, "member"), "1950-05-05");
});

test("the certificate page reads the owner's profile before showing a member's document", () => {
  const page = readFileSync("app/certificate/page.tsx", "utf8");
  const swap = page.indexOf("await readProfile(ownerUid)");
  assert.ok(swap > 0 && swap < page.indexOf("setCertificate(existing)"));
});

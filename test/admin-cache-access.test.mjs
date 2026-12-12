import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/admin/_components/admin-page.tsx", import.meta.url), "utf8");
const sharedGuard = readFileSync(new URL("../app/components/auth/AdminGuard.tsx", import.meta.url), "utf8");
const lectures = readFileSync(new URL("../app/admin/lectures/page.tsx", import.meta.url), "utf8");

test("admin dataset cache is read only after the signed-in account matches the confirmed admin UID", () => {
  const load = page.match(/const load = async \(options\?: \{ force\?: boolean \}\) => \{[\s\S]*?\n  \};/)?.[0] || "";
  const accountCheck = load.indexOf("user.uid !== accessUid");
  const cacheRead = load.indexOf("readAdminDatasetCache(");
  assert.ok(accountCheck > 0 && cacheRead > accountCheck, "account check must come before the cache read");
  assert.match(load, /readAdminDatasetCache\(user\.uid, view\)/);
  assert.match(load, /writeAdminDatasetCache\(user\.uid, view, next\)/);
});

test("admin dataset cache keys are scoped by UID and cleared on denial, sign-out and account change", () => {
  assert.match(page, /function getAdminDatasetCacheKey\(uid: string, view: AdminView\)/);
  assert.match(page, /adminDatasetCachePrefix \+ "v17"/);
  const guard = page.match(/function AdminGuard\([\s\S]*?\n}\n/)?.[0] || "";
  assert.match(guard, /hasVerifiedAdminEmail\(user\) \|\| adminRoles\.includes\(role\)/);
  assert.match(guard, /onAuthStateChanged\(auth, \(user\) => \{[\s\S]*?clearAdminDatasetCache\(\)/);
  assert.match(guard, /AdminAccessContext\.Provider value=\{allowedUid\}/);
  assert.match(page, /onClick=\{\(\) => \{ clearAdminDatasetCache\(\); void signOut\(auth\); \}\}/);
});

test("client admin guards require a verified admin email, like the API Worker", () => {
  assert.match(page, /return user\.emailVerified === true && isAdminEmail\(user\.email\);/);
  assert.match(sharedGuard, /user\.emailVerified === true && isSuperAdmin\(user\)/);
  assert.match(lectures, /setAdminAllowed\(user\.emailVerified === true && isAdminEmail\(email\)\)/);
});

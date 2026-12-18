import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const worker = read("worker.js");

test("an order for a Naver member without a saved sign-up profile is refused on the server", () => {
  const handler = worker.slice(worker.indexOf("async function handlePortOneOrderCreate("), worker.indexOf("let prisonApplication = null;", worker.indexOf("async function handlePortOneOrderCreate(")));
  assert.match(handler, /if \(String\(uid\)\.startsWith\(NAVER_FIREBASE_UID_PREFIX\)\) \{/);
  assert.match(handler, /const naverMember = await firestoreGetDataOrNull\(env, 'users', uid\);/);
  assert.match(handler, /if \(!hasCertificateIdentity\(naverMember\)\) \{/);
  assert.match(worker, /function hasCertificateIdentity\(member\) \{/);
  assert.match(handler, /code: 'NAVER_PROFILE_INCOMPLETE'/);
  // Checked after the token and user match, before any order is written.
  assert.ok(handler.indexOf("USER_MISMATCH") < handler.indexOf("NAVER_PROFILE_INCOMPLETE"));
  assert.doesNotMatch(handler, /firestorePatch|firestoreCreate|firestoreSet/);
});

test("checkout refuses payment when the certificate name is empty", () => {
  const checkout = read("app/checkout/checkout-content.tsx");
  assert.match(checkout, /import \{ isNaverMemberUid \} from "@\/lib\/auth\/naver-login";/);
  const guard = checkout.indexOf("if (!verifiedName.trim()) {");
  assert.ok(guard > 0);
  assert.ok(guard < checkout.indexOf("const orderCreateUrl"));
  assert.ok(guard < checkout.indexOf("await PortOne.requestPayment("));
});

test("the site-wide guard sends a signed-in Naver member with no saved profile back to Naver login", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /<IdleSessionGuard \/><NaverProfileGuard \/><GlobalSiteHeader \/>/);
  const guard = read("app/components/naver-profile-guard.tsx");
  assert.match(guard, /isNaverMemberUid\(user\.uid\)/);
  assert.match(guard, /hasNaverCertificateIdentity\(profile\)/);
  // A sign-up form open in another tab is not interrupted.
  assert.match(guard, /isExemptPath\(pathname\) \|\| isNaverSignupInProgress\(user\.uid\)/);
  assert.match(guard, /auth\.currentUser\?\.uid !== user\.uid \|\| isNaverSignupInProgress\(user\.uid\)/);
  const complete = read("app/auth/naver/naver-login-complete.tsx");
  assert.match(complete, /markNaverSignupInProgress\(credential\.user\.uid\)/);
  assert.ok((complete.match(/clearNaverSignupInProgress\(\)/g) || []).length >= 5);
  assert.match(guard, /"\/auth\/naver"/);
  assert.match(guard, /"\/terms", "\/privacy-policy"/);
  assert.match(guard, /target\.searchParams\.set\("auth_error", "naver_incomplete"\)/);
  // A failed read never signs a member out.
  assert.match(guard, /catch \(error\) \{\s*console\.error\("\[naver-profile-guard:read-failed\]"[^]*?return;\s*\}/);
  const helper = read("lib/auth/naver-login.ts");
  assert.match(helper, /naver_incomplete: "/);
  assert.match(helper, /export function hasNaverCertificateIdentity/);
});

test("a profile edit keeps the stored consent flags and the Naver member's email", () => {
  const profile = read("lib/firebase/user-profile.ts");
  assert.match(profile, /for \(const field of \["termsAccepted", "privacyAccepted", "sensitiveInfoAccepted"\] as const\) \{\s*if \(input\[field\] === undefined\) payload\[field\] = existing\[field\] === true;/);
  assert.match(profile, /if \(!normalizedEmail && typeof existing\.email === "string" && existing\.email\) \{/);
});

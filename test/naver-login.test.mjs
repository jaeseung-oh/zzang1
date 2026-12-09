import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const worker = read("worker.js");
const section = worker.slice(worker.indexOf("const NAVER_FIREBASE_UID_PREFIX"), worker.indexOf("function normalizeProviderUser("));

test("Naver login signs in to the existing Firebase Authentication with a custom token", () => {
  assert.match(worker, /if \(provider === 'naver'\) return handleNaverFirebaseCallback\(request, env\);/);
  assert.match(section, /aud: FIREBASE_CUSTOM_TOKEN_AUDIENCE/);
  assert.match(section, /const NAVER_FIREBASE_UID_PREFIX = 'naver_';/);
  assert.match(worker, /'\/api\/auth\/naver\/session' && request\.method === 'POST'/);
  assert.match(worker, /'\/api\/auth\/naver\/complete' && request\.method === 'POST'/);
});

test("Naver login never merges accounts by email and keeps the profile out of logs and clear URLs", () => {
  assert.doesNotMatch(section, /firestoreQuery\([^)]*email/);
  assert.doesNotMatch(section, /console\.(log|error)\([^)]*(customToken|sealedProfile|naverUser|rawUser)/);
  assert.match(section, /target\.hash = new URLSearchParams\(\{ token: customToken, profile: sealedProfile/);
  assert.match(section, /name: 'AES-GCM'/);
  assert.match(section, /profile\.uid === user\.uid && Number\(profile\.exp\) > Date\.now\(\)/);
  assert.match(section, /startsWith\(NAVER_FIREBASE_UID_PREFIX\)/);
  assert.match(section, /state !== oauthContext\.state/);
});

test("Naver signup requires consent and never overwrites a complete member profile", () => {
  assert.match(section, /body\?\.termsAccepted !== true \|\| body\?\.privacyAccepted !== true/);
  assert.match(section, /if \(isCompleteMemberProfile\(member\)\) return json\(\{ ok: true, complete: true, alreadyComplete: true \}/);
  assert.match(section, /if \(!member \|\| rejoining\) Object\.assign\(data, \{ documentEligibilityPolicy: 'progress-60-v1'/);
});

test("Naver button is on with a build kill switch and the completion page clears the token from history", () => {
  assert.match(read("lib/auth/naver-login.ts"), /NEXT_PUBLIC_NAVER_LOGIN_ENABLED !== "false"/);
  assert.match(read("app/components/auth-page.tsx"), /<NaverLoginButton nextPath=\{nextPath\} mode=\{isSignup \? "signup" : "login"\} \/>/);
  const complete = read("app/auth/naver/naver-login-complete.tsx");
  assert.match(complete, /consumeNaverLoginNonce\(params\.get\("nonce"\)\)/);
  const bridge = read("public/auth/naver-callback/index.html");
  assert.match(bridge, /history\.replaceState\(null, "", location\.pathname\)/);
  assert.doesNotMatch(bridge, /googletagmanager|gtag|wcs|<script src/);
  assert.match(section, /const NAVER_COMPLETE_PATH = '\/auth\/naver-callback\/';/);
  assert.match(worker, /Binds the login to the browser tab that pressed the button/);
  assert.match(complete, /signInWithCustomToken\(auth, token\)/);
  assert.match(read("app/auth/naver/page.tsx"), /robots: \{ index: false/);
  assert.match(read("wrangler.worker.toml"), /NAVER_REDIRECT_URI = "https:\/\/reset-edu-kakao-auth\.cfv47\.workers\.dev\/api\/auth\/naver\/callback"/);
});

test("privacy policy lists the items received through Naver login", () => {
  assert.match(read("app/privacy-policy/page.tsx"), /네이버 로그인 이용 시:.*네이버 회원 고유식별자, 이름, 이메일주소, 생일, 출생연도, 휴대전화번호/);
});

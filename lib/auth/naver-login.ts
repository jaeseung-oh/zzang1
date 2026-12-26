// Naver login (Worker OAuth → Firebase custom token). On since 2026-12-09, when the Worker received
// its Naver secrets. A build with NEXT_PUBLIC_NAVER_LOGIN_ENABLED=false hides the button again.
export const NAVER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_NAVER_LOGIN_ENABLED !== "false";

export function getAuthApiBaseUrl() {
  return process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "") || "";
}

export function safeNaverNextPath(value: string | null | undefined) {
  if (!value) return null;
  return value.startsWith("/") && !value.startsWith("//") && !/[\u0000-\u001f\\]/.test(value) ? value : null;
}

export const NAVER_LOGIN_NONCE_KEY = "resetedu:naver-login-nonce";
export const NAVER_LOGIN_RESULT_KEY = "resetedu:naver-login";
const NONCE_TTL_MS = 15 * 60 * 1000;

export function getNaverLoginStartUrl(nextPath: string | null, mode: "login" | "signup", nonce?: string) {
  const base = getAuthApiBaseUrl();
  if (!base) return null;
  const url = new URL(base + "/api/auth/naver/start");
  url.searchParams.set("next", "https://resetedu.kr" + (safeNaverNextPath(nextPath) || "/"));
  url.searchParams.set("mode", mode);
  if (nonce) url.searchParams.set("nonce", nonce);
  return url.toString();
}

// The login finishes only in the browser that pressed the Naver button (login CSRF protection).
export function createNaverLoginNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const nonce = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(NAVER_LOGIN_NONCE_KEY, JSON.stringify({ nonce, at: Date.now() }));
  return nonce;
}

export function consumeNaverLoginNonce(nonce: string | null) {
  try {
    const stored = JSON.parse(localStorage.getItem(NAVER_LOGIN_NONCE_KEY) || "null");
    localStorage.removeItem(NAVER_LOGIN_NONCE_KEY);
    return Boolean(nonce && stored?.nonce === nonce && Date.now() - Number(stored.at) < NONCE_TTL_MS);
  } catch {
    return false;
  }
}

export const naverLoginErrorMessages: Record<string, string> = {
  naver_cancelled: "네이버 로그인이 취소되었습니다. 다시 시도하거나 이메일로 로그인해 주세요.",
  naver_expired: "네이버 로그인 시간이 지났습니다. 네이버 로그인 버튼을 다시 눌러 주세요.",
  naver_failed: "네이버 로그인 중 오류가 발생했습니다. 잠시 후 다시 시도하거나 이메일로 로그인해 주세요.",
  naver_email_member: "이 네이버 계정의 이메일은 이미 이메일 회원가입으로 가입되어 있습니다. 같은 아이디로 계정이 두 개 생기지 않도록 기존 이메일과 비밀번호로 로그인해 주세요.",
  naver_incomplete: "네이버 회원가입이 아직 끝나지 않았습니다. 네이버 로그인 버튼을 다시 눌러 수료증에 들어갈 실명·생년월일·연락처를 입력하고 약관에 동의해 주세요.",
};

// Naver members are signed in (uid naver_<Naver id>) before they fill in the sign-up form, so a
// member who leaves the form stays signed in without users/{uid}. Blocking checks only what a
// certificate needs (실명·생년월일), like the Worker's hasCertificateIdentity: consent flags can be
// missing on older profiles and must not lock out a member who finished sign-up.
export function isNaverMemberUid(uid: string | null | undefined) {
  return String(uid || "").startsWith("naver_");
}

type NaverProfileFields = {
  fullName?: string | null;
  realName?: string | null;
  dateOfBirth?: string | null;
  birthDate?: string | null;
  certificateIdentity?: { realName?: string | null; dateOfBirth?: string | null } | null;
};

export function hasNaverCertificateIdentity(profile: NaverProfileFields | null | undefined) {
  return Boolean(
    profile
      && String(profile.fullName || profile.realName || profile.certificateIdentity?.realName || "").trim()
      && String(profile.dateOfBirth || profile.birthDate || profile.certificateIdentity?.dateOfBirth || "").trim(),
  );
}

// The sign-up form marks itself while open, so a guard in another tab of the same browser
// (Firebase shares the session between tabs) does not end the session mid-form.
export const NAVER_SIGNUP_IN_PROGRESS_KEY = "resetedu:naver-signup-in-progress";
const SIGNUP_IN_PROGRESS_TTL_MS = 30 * 60 * 1000;

export function markNaverSignupInProgress(uid: string) {
  try {
    localStorage.setItem(NAVER_SIGNUP_IN_PROGRESS_KEY, JSON.stringify({ uid, at: Date.now() }));
  } catch {
    // Storage unavailable: the guard then treats the session as abandoned only on this tab's next page.
  }
}

export function clearNaverSignupInProgress() {
  try {
    localStorage.removeItem(NAVER_SIGNUP_IN_PROGRESS_KEY);
  } catch {
    // ignore
  }
}

export function isNaverSignupInProgress(uid: string) {
  try {
    const stored = JSON.parse(localStorage.getItem(NAVER_SIGNUP_IN_PROGRESS_KEY) || "null");
    return Boolean(stored && stored.uid === uid && Date.now() - Number(stored.at) < SIGNUP_IN_PROGRESS_TTL_MS);
  } catch {
    return false;
  }
}

// Naver login (Worker OAuth → Firebase custom token). On since 2026-12-09, when the Worker received
// its Naver secrets. A build with NEXT_PUBLIC_NAVER_LOGIN_ENABLED=false hides the button again.
export const NAVER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_NAVER_LOGIN_ENABLED !== "false";

export function getAuthApiBaseUrl() {
  return process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "") || "";
}

export function safeNaverNextPath(value: string | null | undefined) {
  if (!value) return null;
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : null;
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
};

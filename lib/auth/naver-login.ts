// Naver login (Worker OAuth → Firebase custom token). The button appears only when the build sets
// NEXT_PUBLIC_NAVER_LOGIN_ENABLED=true, after the Worker has its Naver secrets.
export const NAVER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_NAVER_LOGIN_ENABLED === "true";

export function getAuthApiBaseUrl() {
  return process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "") || "";
}

export function safeNaverNextPath(value: string | null | undefined) {
  if (!value) return null;
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : null;
}

export function getNaverLoginStartUrl(nextPath: string | null, mode: "login" | "signup") {
  const base = getAuthApiBaseUrl();
  if (!base) return null;
  const url = new URL(base + "/api/auth/naver/start");
  url.searchParams.set("next", "https://resetedu.kr" + (safeNaverNextPath(nextPath) || "/"));
  url.searchParams.set("mode", mode);
  return url.toString();
}

export const naverLoginErrorMessages: Record<string, string> = {
  naver_cancelled: "네이버 로그인이 취소되었습니다. 다시 시도하거나 이메일로 로그인해 주세요.",
  naver_expired: "네이버 로그인 시간이 지났습니다. 네이버 로그인 버튼을 다시 눌러 주세요.",
  naver_failed: "네이버 로그인 중 오류가 발생했습니다. 잠시 후 다시 시도하거나 이메일로 로그인해 주세요.",
};

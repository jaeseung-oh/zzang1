"use client";

import { createNaverLoginNonce, getNaverLoginStartUrl, NAVER_LOGIN_ENABLED } from "@/lib/auth/naver-login";
import { trackEvent } from "@/lib/analytics/ga";

// Naver brand button: Naver green (#03C75A), white N symbol, white label.
export default function NaverLoginButton({ nextPath, mode }: { nextPath: string | null; mode: "login" | "signup" }) {
  if (!NAVER_LOGIN_ENABLED) return null;
  const href = getNaverLoginStartUrl(nextPath, mode);
  if (!href) return null;
  return (
    <div className="space-y-3">
      <a
        href={href}
        onClick={(event) => {
          event.preventDefault();
          trackEvent("login_start", { method: "naver", mode });
          const target = getNaverLoginStartUrl(nextPath, mode, createNaverLoginNonce());
          if (target) window.location.assign(target);
        }}
        className="naver-login-button flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-[#03C75A] px-5 text-[16px] font-bold text-white transition hover:bg-[#02b350] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#03C75A]"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-[18px] w-[18px] shrink-0" fill="#fff">
          <path d="M13.56 10.7 6.17 0H0v20h6.44V9.3L13.83 20H20V0h-6.44z" />
        </svg>
        <span>{mode === "signup" ? "네이버로 간편 가입하기" : "네이버로 로그인"}</span>
      </a>
      <div className="flex items-center gap-3 text-xs font-semibold text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        <span>또는 이메일로 {mode === "signup" ? "가입" : "로그인"}</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}

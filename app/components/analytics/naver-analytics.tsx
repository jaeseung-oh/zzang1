"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { naverConsentEvent, naverConsentKey, saveNaverConsent, trackNaverPage } from "@/lib/analytics/naver";

// Naver measurement runs on every page by default. Visitors are not asked; the only control is the
// refusal choice shown on the privacy policy page.
export default function NaverAnalyticsPageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [refused, setRefused] = useState(false);
  const [ready, setReady] = useState(false);
  const privacyPage = pathname.replace(/\/$/, "") === "/privacy-policy";

  useEffect(() => {
    try {
      setRefused(localStorage.getItem(naverConsentKey) === "denied");
      setReady(true);
    } catch {
      setReady(false);
    }
    trackNaverPage();
  }, [pathname, searchParams]);

  useEffect(() => {
    const syncChoice = () => {
      try {
        setRefused(localStorage.getItem(naverConsentKey) === "denied");
      } catch {
        // Keep the box as it is when storage is unavailable.
      }
    };
    window.addEventListener(naverConsentEvent, syncChoice);
    window.addEventListener("online", trackNaverPage);
    window.addEventListener("pageshow", trackNaverPage);
    window.addEventListener("storage", trackNaverPage);
    return () => {
      window.removeEventListener(naverConsentEvent, syncChoice);
      window.removeEventListener("online", trackNaverPage);
      window.removeEventListener("pageshow", trackNaverPage);
      window.removeEventListener("storage", trackNaverPage);
    };
  }, []);

  if (!ready || !privacyPage) return null;
  return (
    <aside aria-label="네이버 광고 측정 선택" className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-700 sm:text-[13px]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="keep-korean min-w-0 flex-1 basis-60">
          <span className="font-semibold text-slate-900">네이버 광고 측정</span>{" "}
          {refused ? "현재 거부 상태입니다. 네이버로 측정 정보를 보내지 않습니다." : "광고 성과 측정을 위해 광고 유입 정보와 회원가입·결제 시작·구매 여부, 실결제액, 변환된 주문 식별자를 네이버에 보냅니다."}{" "}
          <a href="/privacy-policy/#naver-measurement" className="underline">자세히</a>
        </p>
        <div className="ml-auto flex shrink-0 gap-1.5">
          <button type="button" aria-pressed={refused} onClick={() => saveNaverConsent("denied")} className="min-h-8 rounded border border-slate-400 bg-white px-2.5">측정 거부</button>
          <button type="button" aria-pressed={!refused} onClick={() => saveNaverConsent("granted")} className="min-h-8 rounded bg-slate-900 px-2.5 text-white">측정 허용</button>
        </div>
      </div>
    </aside>
  );
}

"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { naverConsentKey, trackNaverPage } from "@/lib/analytics/naver";

export default function NaverAnalyticsPageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [choice, setChoice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const privacyPage = pathname.replace(/\/$/, "") === "/privacy-policy";
  const adLanding = searchParams.has("NaPm");

  function updateChoice(value: "granted" | "denied") {
    try {
      localStorage.setItem(naverConsentKey, value);
      setChoice(value);
    } finally {
      trackNaverPage();
    }
  }

  useEffect(() => {
    try {
      setChoice(localStorage.getItem(naverConsentKey));
      setReady(true);
    } catch {
      setReady(false);
    }
    trackNaverPage();
  }, [pathname, searchParams]);

  useEffect(() => {
    window.addEventListener("online", trackNaverPage);
    window.addEventListener("pageshow", trackNaverPage);
    window.addEventListener("storage", trackNaverPage);
    return () => {
      window.removeEventListener("online", trackNaverPage);
      window.removeEventListener("pageshow", trackNaverPage);
      window.removeEventListener("storage", trackNaverPage);
    };
  }, []);

  if (!ready || (!privacyPage && (!adLanding || choice))) return null;
  return (
    <aside aria-label="네이버 광고 측정 선택" className="fixed bottom-20 right-4 z-50 max-w-sm rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900 shadow-lg">
      <p className="font-semibold">네이버 광고 측정 (선택)</p>
      <p className="mt-1">동의하면 광고 유입 정보와 구매 여부, 실결제액, 변환된 주문 식별자를 네이버에 전달해 광고 성과를 측정합니다. 거부해도 결제나 수강에 영향이 없습니다.</p>
      <a href="/privacy-policy/#naver-measurement" className="mt-2 inline-block underline">개인정보처리방침</a>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={choice === "denied"} onClick={() => updateChoice("denied")} className="rounded border border-slate-400 px-3 py-2">허용 안 함</button>
        <button type="button" aria-pressed={choice === "granted"} onClick={() => updateChoice("granted")} className="rounded bg-slate-900 px-3 py-2 text-white">허용</button>
      </div>
    </aside>
  );
}

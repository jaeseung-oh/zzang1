"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { naverCheckoutConsentKey, naverConsentEvent, naverConsentKey, naverSignupConsentKey, saveNaverConsent, trackNaverPage } from "@/lib/analytics/naver";

export default function NaverAnalyticsPageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [choice, setChoice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [askAgain, setAskAgain] = useState(false);
  const privacyPage = pathname.replace(/\/$/, "") === "/privacy-policy";

  function updateChoice(value: "granted" | "denied") {
    saveNaverConsent(value);
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(naverConsentKey);
      setChoice(saved);
      // Visitors who allowed measurement before sign-up or checkout start was listed are asked again.
      setAskAgain(saved === "granted"
        && (!localStorage.getItem(naverSignupConsentKey) || !localStorage.getItem(naverCheckoutConsentKey)));
      setReady(true);
    } catch {
      setReady(false);
    }
    trackNaverPage();
  }, [pathname, searchParams]);

  useEffect(() => {
    const syncChoice = () => {
      try {
        setChoice(localStorage.getItem(naverConsentKey));
        setAskAgain(false);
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

  // Shown on every page until a choice is made, not only on ad visits, so visitors who type the address
  // can also allow measurement. It sits in the page flow above the sticky header instead of floating,
  // so it never covers the mobile pay bars or the header, and it scrolls away with the page.
  if (!ready || (!privacyPage && choice && !askAgain)) return null;
  return (
    <aside aria-label="네이버 광고 측정 선택" className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-700 sm:text-[13px]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="keep-korean min-w-0 flex-1 basis-60">
          <span className="font-semibold text-slate-900">[선택] 네이버 광고 측정</span>{" "}
          허용하면 광고 유입 정보와 회원가입·결제 시작·구매 여부, 실결제액, 변환된 주문 식별자를 네이버에 보냅니다. 거부해도 이용에 영향이 없습니다.{" "}
          <a href="/privacy-policy/#naver-measurement" className="underline">자세히</a>
        </p>
        <div className="ml-auto flex shrink-0 gap-1.5">
          <button type="button" aria-pressed={choice === "denied"} onClick={() => updateChoice("denied")} className="min-h-8 rounded border border-slate-400 bg-white px-2.5">허용 안 함</button>
          <button type="button" aria-pressed={choice === "granted"} onClick={() => updateChoice("granted")} className="min-h-8 rounded bg-slate-900 px-2.5 text-white">허용</button>
        </div>
      </div>
    </aside>
  );
}

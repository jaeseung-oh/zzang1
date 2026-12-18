"use client";

import { useEffect, useState } from "react";
import { naverConsentEvent, readNaverConsent, saveNaverConsent } from "@/lib/analytics/naver";

// Visitors who did not arrive from an ad never see the ad-visit box, so sign-up asks here.
export default function NaverSignupConsent() {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const sync = () => setChecked(readNaverConsent());
    sync();
    window.addEventListener(naverConsentEvent, sync);
    // The choice can also change in another tab, such as the privacy policy page.
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(naverConsentEvent, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <div className="mt-2 border-t border-slate-200 pt-2">
      <label className="flex min-h-9 cursor-pointer items-center gap-3 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => {
            try {
              saveNaverConsent(event.target.checked ? "granted" : "denied");
            } catch {
              // Measurement is optional and must not affect sign-up.
            }
          }}
          className="h-5 w-5 shrink-0 accent-[#1f4b8f]"
        />
        <span>[선택] 네이버 광고 측정 동의</span>
      </label>
      <p className="keep-korean pl-8 text-xs leading-5 text-slate-500">
        광고 유입 정보와 회원가입 여부, 결제 시작 여부, 구매 여부, 실결제액, 변환된 주문 식별자를 네이버에 전달해 광고 성과를 측정합니다. 동의하지 않아도 가입할 수 있습니다.{" "}
        <a href="/privacy-policy/#naver-measurement" target="_blank" rel="noopener noreferrer" className="underline">자세히</a>
      </p>
    </div>
  );
}

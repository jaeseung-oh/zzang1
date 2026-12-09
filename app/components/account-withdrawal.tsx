"use client";

import { useState } from "react";
import { signOut, type User } from "firebase/auth";
import { getFirebaseServices } from "@/lib/firebase/client";
import { getAuthApiBaseUrl } from "@/lib/auth/naver-login";

// 회원탈퇴: personal profile fields are erased and the login account is deleted by the Worker.
// Payment, enrollment and issued-document records stay as required by law.
export default function AccountWithdrawal({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const isNaver = user.uid.startsWith("naver_");

  const handleWithdraw = () => {
    setError("");
    setBusy(true);
    void (async () => {
      try {
        const base = getAuthApiBaseUrl();
        if (!base) throw new Error("서버 주소가 설정되지 않았습니다.");
        const response = await fetch(base + "/api/account/withdraw", {
          method: "POST",
          headers: { Authorization: "Bearer " + (await user.getIdToken(true)), "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: confirmText.trim() }),
          cache: "no-store",
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload?.ok !== true) throw new Error(payload?.message || "회원탈퇴 처리 중 오류가 발생했습니다.");
        // Show the result first; signing out right away would unmount this page section.
        setDone(true);
        window.setTimeout(() => {
          void signOut(getFirebaseServices().auth).catch(() => undefined).finally(() => window.location.replace("/"));
        }, 2500);
      } catch (withdrawError) {
        setError(withdrawError instanceof Error ? withdrawError.message : "회원탈퇴 처리 중 오류가 발생했습니다.");
        setBusy(false);
      }
    })();
  };

  if (done) {
    return <p className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold leading-7 text-slate-700">회원탈퇴가 완료되었습니다. 이용해 주셔서 감사합니다. 잠시 후 첫 화면으로 이동합니다.</p>;
  }

  return (
    <div className="account-withdrawal pt-1 text-center">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-slate-400 underline underline-offset-4 hover:text-slate-600">
          회원탈퇴
        </button>
      ) : (
        <div className="rounded-[1.5rem] border border-rose-200 bg-rose-50/60 p-5 text-left">
          <p className="text-sm font-bold text-rose-900">회원탈퇴</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-6 text-slate-700">
            <li>탈퇴하면 로그인 계정과 회원정보(이름·생년월일·연락처·이메일)가 삭제되고, 강의실과 수료증 발급을 더 이상 이용할 수 없습니다.</li>
            <li>결제·환불, 수강, 발급된 서류의 기록은 관계 법령과 서류 진위확인을 위해 개인정보처리방침에 정한 기간 동안 보관됩니다.</li>
            <li>수료증 등 발급 서류가 필요하다면 탈퇴 전에 미리 출력하거나 PDF로 저장해 주세요.</li>
            {isNaver ? <li>네이버 연결 해제는 네이버 → 내정보 → 이력관리 → 연결된 서비스 관리에서 할 수 있습니다.</li> : null}
          </ul>
          <label className="mt-4 block text-xs font-semibold text-slate-700">
            계속하려면 아래 칸에 <span className="font-black text-rose-800">회원탈퇴</span>를 입력해 주세요.
            <input value={confirmText} onChange={(event) => setConfirmText(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[16px] text-slate-950" />
          </label>
          {error ? <p className="mt-3 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold leading-6 text-rose-900">{error}</p> : null}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => { setOpen(false); setConfirmText(""); setError(""); }} className="min-h-11 rounded-2xl border border-slate-300 bg-white text-sm font-semibold text-slate-700">취소</button>
            <button type="button" onClick={handleWithdraw} disabled={busy || confirmText.trim() !== "회원탈퇴"} className="min-h-11 rounded-2xl bg-rose-700 text-sm font-bold text-white disabled:opacity-50">
              {busy ? "처리 중..." : "탈퇴하기"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

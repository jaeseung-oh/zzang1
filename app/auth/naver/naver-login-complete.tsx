"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signInWithCustomToken, signOut, type User } from "firebase/auth";
import { getFirebaseServices } from "@/lib/firebase/client";
import { clearNaverSignupInProgress, consumeNaverLoginNonce, getAuthApiBaseUrl, markNaverSignupInProgress, NAVER_LOGIN_RESULT_KEY, safeNaverNextPath } from "@/lib/auth/naver-login";
import { policyVersions } from "@/lib/legal/policy-versions";
import { trackEvent } from "@/lib/analytics/ga";
import { trackNaverSignup } from "@/lib/analytics/naver";
import NaverSignupConsent from "@/app/components/analytics/naver-signup-consent";
import { buttonClass } from "@/app/components/ui/button-styles";

type Prefill = { name: string; birthDate: string; phone: string; email: string };
type Stage = "working" | "form" | "error";

function normalizeBirthDate(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 8 ? `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}` : value.trim();
}

async function callNaverApi(user: User, path: string, body: Record<string, unknown>) {
  const base = getAuthApiBaseUrl();
  if (!base) throw new Error("로그인 서버 주소가 설정되지 않았습니다.");
  const response = await fetch(base + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + (await user.getIdToken()), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok !== true) throw new Error(payload?.message || "네이버 로그인 처리 중 오류가 발생했습니다.");
  return payload;
}

async function recordMemberEvent(user: User, eventType: "member_joined" | "member_login", profile: { name?: string; birthDate?: string; phone?: string; agreements?: Record<string, string> }) {
  const base = getAuthApiBaseUrl();
  if (!base) return;
  await fetch(base + "/api/ledger/member-event", {
    method: "POST",
    headers: { Authorization: "Bearer " + (await user.getIdToken()), "Content-Type": "application/json" },
    body: JSON.stringify({ eventType, loginId: null, birthDate: profile.birthDate || null, name: profile.name || null, phone: profile.phone || null, provider: "naver", agreements: profile.agreements || null }),
    cache: "no-store",
  }).catch(() => undefined);
}

export default function NaverLoginComplete() {
  const router = useRouter();
  const started = useRef(false);
  const [stage, setStage] = useState<Stage>("working");
  const [error, setError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [sealedProfile, setSealedProfile] = useState("");
  const [nextPath, setNextPath] = useState("/");
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // /auth/naver-callback/ (no analytics) moved the login result from the address bar into sessionStorage.
    let stored = "";
    try {
      stored = sessionStorage.getItem(NAVER_LOGIN_RESULT_KEY) || "";
      sessionStorage.removeItem(NAVER_LOGIN_RESULT_KEY);
    } catch {
      stored = "";
    }
    const params = new URLSearchParams(stored);
    const nonceMatches = consumeNaverLoginNonce(params.get("nonce"));
    const token = nonceMatches ? params.get("token") : null;
    const profile = params.get("profile") || "";
    const next = safeNaverNextPath(params.get("next")) || "/";
    setNextPath(next);
    setSealedProfile(profile);
    if (!token) {
      setError("네이버 로그인 정보가 없습니다. 로그인 화면에서 다시 시도해 주세요.");
      setStage("error");
      return;
    }
    void (async () => {
      try {
        const { auth } = getFirebaseServices();
        const credential = await signInWithCustomToken(auth, token);
        markNaverSignupInProgress(credential.user.uid);
        setUser(credential.user);
        const session = await callNaverApi(credential.user, "/api/auth/naver/session", { profile });
        if (session.emailMemberExists) {
          // Same address as an existing email member: do not create a second account.
          clearNaverSignupInProgress();
          await signOut(auth).catch(() => undefined);
          setUser(null);
          setError(session.message || "이 네이버 계정의 이메일은 이미 이메일 회원가입으로 가입되어 있습니다. 기존 이메일과 비밀번호로 로그인해 주세요.");
          setStage("error");
          return;
        }
        const prefill: Prefill = session.prefill || { name: "", birthDate: "", phone: "", email: "" };
        if (session.complete) {
          clearNaverSignupInProgress();
          await recordMemberEvent(credential.user, "member_login", { name: prefill.name, birthDate: prefill.birthDate, phone: prefill.phone });
          trackEvent("login", { method: "naver" });
          router.replace(next);
          return;
        }
        setName(prefill.name);
        setBirthDate(prefill.birthDate);
        setPhone(prefill.phone);
        setEmail(prefill.email);
        setStage("form");
      } catch (loginError) {
        clearNaverSignupInProgress();
        console.error("[naver-login:complete-failed]", loginError instanceof Error ? loginError.message.slice(0, 80) : "unknown");
        setError("네이버 로그인을 완료하지 못했습니다. 잠시 후 다시 시도하거나 이메일로 로그인해 주세요.");
        setStage("error");
      }
    })();
  }, [router]);

  const consentComplete = termsAccepted && privacyAccepted;

  const handleSubmit = () => {
    if (!user) return;
    setError("");
    setSaving(true);
    void (async () => {
      try {
        const normalizedBirthDate = normalizeBirthDate(birthDate);
        const normalizedPhone = phone.replace(/\D/g, "");
        await callNaverApi(user, "/api/auth/naver/complete", {
          profile: sealedProfile,
          name: name.trim(),
          birthDate: normalizedBirthDate,
          phone: normalizedPhone,
          termsAccepted,
          privacyAccepted,
          termsVersion: policyVersions.terms,
          privacyVersion: policyVersions.privacy,
        });
        clearNaverSignupInProgress();
        await recordMemberEvent(user, "member_joined", { name: name.trim(), birthDate: normalizedBirthDate, phone: normalizedPhone, agreements: { terms: policyVersions.terms, privacy: policyVersions.privacy } });
        trackEvent("sign_up", { method: "naver" });
        trackNaverSignup();
        router.replace(nextPath);
      } catch (saveError) {
        const message = saveError instanceof Error ? saveError.message : "회원정보 저장 중 오류가 발생했습니다.";
        if (message.includes("이미 이메일 회원가입으로 가입되어")) {
          // The Worker refused a second account for this address (409): end the Naver session.
          clearNaverSignupInProgress();
          await signOut(getFirebaseServices().auth).catch(() => undefined);
          setUser(null);
          setError(message);
          setStage("error");
          return;
        }
        setError(message);
        setSaving(false);
      }
    })();
  };

  return (
    <main className="flex min-h-[70vh] justify-center bg-[#f5f7fb] px-[18px] py-8 sm:px-6">
      <section className="w-full max-w-[560px] rounded-[1.5rem] border border-[#dbe3ef] bg-white p-5 shadow-[0_28px_80px_rgba(15,23,42,0.1)] sm:p-8">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#0f172a]">네이버 로그인</h1>
        {stage === "working" ? <p className="mt-4 text-sm leading-7 text-slate-600">네이버 계정 정보를 확인하고 있습니다. 잠시만 기다려 주세요.</p> : null}

        {stage === "error" ? (
          <div className="mt-4 space-y-4">
            <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold leading-7 text-amber-950">{error}</p>
            <Link href={nextPath !== "/" ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className={buttonClass("primary", "md", "w-full rounded-2xl !text-white")}>로그인 화면으로 돌아가기</Link>
          </div>
        ) : null}

        {stage === "form" ? (
          <div className="mt-4 space-y-4">
            <p className="keep-korean rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-7 text-blue-900">
              처음 오셨군요. 수료증과 교육이수 자료에 들어갈 정보를 확인하고 약관에 동의하면 가입이 끝납니다. 네이버에서 받은 정보는 미리 채워 두었습니다.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 block space-y-1 text-sm text-slate-700 sm:col-span-1">
                <span className="font-semibold">실명</span>
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-[16px] text-slate-950" />
              </label>
              <label className="col-span-2 block space-y-1 text-sm text-slate-700 sm:col-span-1">
                <span className="font-semibold">생년월일</span>
                <input value={birthDate} onChange={(event) => setBirthDate(event.target.value)} inputMode="numeric" placeholder="1990-01-01" autoComplete="bday" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-[16px] text-slate-950" />
              </label>
              <label className="col-span-2 block space-y-1 text-sm text-slate-700">
                <span className="font-semibold">연락처</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="01012345678" autoComplete="tel" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-[16px] text-slate-950" />
              </label>
            </div>
            {email ? <p className="text-xs leading-6 text-slate-500">네이버 이메일: {email}</p> : null}
            <p className="text-xs leading-6 text-slate-500">이미 이메일로 가입해 수강 중이라면, 기존 수강내역은 이메일 로그인에서 확인할 수 있습니다. 이메일이 같아도 계정은 자동으로 합쳐지지 않습니다.</p>
            <div className="rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3">
              <label className="flex cursor-pointer items-center gap-3 border-b border-slate-200 pb-2.5 text-[15px] font-bold text-slate-900">
                <input type="checkbox" checked={consentComplete} onChange={(event) => { setTermsAccepted(event.target.checked); setPrivacyAccepted(event.target.checked); }} className="h-5 w-5 shrink-0 accent-[#1f4b8f]" />
                <span>필수 약관 전체 동의</span>
              </label>
              <div className="mt-2 grid gap-1 sm:grid-cols-2 sm:gap-3">
                <label className="flex min-h-9 cursor-pointer items-center gap-3 text-sm text-slate-600">
                  <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="h-5 w-5 shrink-0 accent-[#1f4b8f]" />
                  <span>[필수] <Link href="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-900 underline underline-offset-4">이용약관 동의</Link></span>
                </label>
                <label className="flex min-h-9 cursor-pointer items-center gap-3 text-sm text-slate-600">
                  <input type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="h-5 w-5 shrink-0 accent-[#1f4b8f]" />
                  <span>[필수] <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-900 underline underline-offset-4">개인정보 수집 및 이용 동의</Link></span>
                </label>
              </div>
              <NaverSignupConsent />
            </div>
            {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold leading-7 text-rose-900">{error}</p> : null}
            <button type="button" onClick={handleSubmit} disabled={saving || !consentComplete} className={buttonClass("primary", "md", "min-h-[54px] w-full rounded-2xl font-semibold !text-white disabled:opacity-60")}>
              {saving ? "처리 중..." : "동의하고 바로 시작하기"}
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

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
import FlowSteps from "@/app/components/flow/flow-steps";
import styles from "@/app/components/flow/flow.module.css";
import { BIRTH_DATE_ERROR, formatBirthDateInput, parseBirthDate, readableBirthDate } from "@/lib/birth-date";

type Prefill = { name: string; birthDate: string; phone: string; email: string };
type Stage = "working" | "form" | "error";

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
  // Only what Naver did not give is asked; the rest is shown and can be opened for correction.
  const [asked, setAsked] = useState({ name: true, birthDate: true, phone: true });
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; birthDate?: string; phone?: string; agreements?: string }>({});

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
        setAsked({ name: !prefill.name.trim(), birthDate: !parseBirthDate(prefill.birthDate), phone: prefill.phone.replace(/\D/g, "").length < 9 });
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
    const found = {
      name: name.trim() ? undefined : "이름을 적어 주세요.",
      birthDate: parseBirthDate(birthDate) ? undefined : BIRTH_DATE_ERROR,
      phone: /^\d{9,11}$/.test(phone.replace(/\D/g, "")) ? undefined : "휴대폰 번호를 끝까지 적어 주세요. 예: 010-1234-5678",
      agreements: consentComplete ? undefined : "필수 약관 두 가지에 모두 동의해 주세요.",
    };
    setFieldErrors(found);
    const first = (["name", "birthDate", "phone", "agreements"] as const).find((field) => found[field]);
    if (first) {
      if (first !== "agreements") setAsked((current) => ({ ...current, [first]: true }));
      window.requestAnimationFrame(() => document.getElementById("naver-" + first)?.focus());
      return;
    }
    setSaving(true);
    void (async () => {
      try {
        const normalizedBirthDate = parseBirthDate(birthDate);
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

  const toOrder = nextPath.startsWith("/checkout/order");
  const fields = [
    { key: "name", label: "이름", value: name, shown: name, change: setName, props: { autoComplete: "name", placeholder: "홍길동" } },
    { key: "birthDate", label: "생년월일", value: birthDate, shown: readableBirthDate(birthDate), change: (value: string) => setBirthDate(formatBirthDateInput(value)), props: { autoComplete: "bday", placeholder: "19900101", inputMode: "numeric", maxLength: 10 } },
    { key: "phone", label: "휴대폰 번호", value: phone, shown: phone, change: setPhone, props: { autoComplete: "tel", placeholder: "010-0000-0000", inputMode: "tel", type: "tel" } },
  ] as const;

  return (
    <main className={styles.flow}>
      <div className={styles.narrow}>
        {toOrder ? <FlowSteps current={1} /> : null}
        <h1>{stage === "form" ? "가입을 마무리해 주세요" : "네이버 로그인"}</h1>
        {stage === "working" ? <p role="status" className={styles.lead}>네이버 계정 정보를 확인하고 있습니다. 잠시만 기다려 주세요.</p> : null}

        {stage === "error" ? (
          <>
            <p role="alert" className={styles.errorBox}>{error}</p>
            <div className={styles.actions}><Link href={nextPath !== "/" ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className={styles.yellowButton}>로그인 화면으로 돌아가기</Link></div>
          </>
        ) : null}

        {stage === "form" ? (
          <form className={styles.card} noValidate onSubmit={(event) => { event.preventDefault(); handleSubmit(); }}>
            <h2>수료증에 들어가는 정보</h2>
            {fields.filter((field) => !asked[field.key]).map((field) => (
              <div key={field.key} className={styles.identityRow}>
                <span><span className={styles.identityLabel}>{field.label}</span> <strong>{field.shown}</strong></span>
                <button type="button" className={styles.smallButton} aria-label={`${field.label} 고치기`} onClick={() => setAsked((current) => ({ ...current, [field.key]: true }))}>고치기</button>
              </div>
            ))}
            <div className={styles.fields}>
              {fields.filter((field) => asked[field.key]).map((field) => (
                <div key={field.key}>
                  <label htmlFor={"naver-" + field.key} className={styles.label}>{field.label}</label>
                  <input id={"naver-" + field.key} className={styles.input} value={field.value} {...field.props} aria-invalid={Boolean(fieldErrors[field.key])} aria-describedby={fieldErrors[field.key] ? `naver-${field.key}-error` : undefined} onChange={(event) => { field.change(event.target.value); setFieldErrors((current) => ({ ...current, [field.key]: undefined })); }} />
                  {fieldErrors[field.key] ? <p id={`naver-${field.key}-error`} role="alert" className={styles.fieldError}>{fieldErrors[field.key]}</p> : null}
                </div>
              ))}
              {email ? <p className={styles.small}>네이버 이메일: {email}</p> : null}
              <p className={styles.small}>이미 이메일로 가입해 수강 중이라면, 기존 수강내역은 이메일 로그인에서 확인할 수 있습니다. 이메일이 같아도 계정은 자동으로 합쳐지지 않습니다.</p>
              <div>
                <div className={styles.agreements} data-invalid={Boolean(fieldErrors.agreements)}>
                  <label className={`${styles.checkRow} ${styles.checkAll}`}>
                    <input id="naver-agreements" type="checkbox" checked={consentComplete} onChange={(event) => { setTermsAccepted(event.target.checked); setPrivacyAccepted(event.target.checked); }} />
                    <span>필수 약관 전체 동의</span>
                  </label>
                  <label className={styles.checkRow}>
                    <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} />
                    <span>[필수] <Link href="/terms" target="_blank" rel="noopener noreferrer" className={styles.link}>이용약관 동의</Link></span>
                  </label>
                  <label className={styles.checkRow}>
                    <input type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} />
                    <span>[필수] <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className={styles.link}>개인정보 수집 및 이용 동의</Link></span>
                  </label>
                </div>
                {fieldErrors.agreements && !consentComplete ? <p role="alert" className={styles.fieldError}>{fieldErrors.agreements}</p> : null}
              </div>
              {error ? <p role="alert" className={styles.errorBox}>{error}</p> : null}
              <button type="submit" disabled={saving} className={styles.yellowButton}>{saving ? "처리 중..." : toOrder ? "가입하고 결제하러 가기" : "가입하기"}</button>
            </div>
          </form>
        ) : null}
      </div>
    </main>
  );
}

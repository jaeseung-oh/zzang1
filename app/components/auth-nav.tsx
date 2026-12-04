"use client";

import { PaymentReleaseDocumentLink } from "@/app/components/payment-release-document-link";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { getFirebaseServices } from "@/lib/firebase/client";
import { buttonClass } from "@/app/components/ui/button-styles";

function CertificateIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5.5L8.5 2H3z"/>
      <path d="M8.5 2v3.5H12"/>
      <line x1="4" y1="8" x2="10" y2="8"/>
      <line x1="4" y1="10" x2="7" y2="10"/>
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 1 2 3v4c0 2.8 2.5 4.6 5 5.4 2.5-.8 5-2.6 5-5.4V3L7 1z"/>
      <polyline points="4.5 7 6 8.5 9.5 5"/>
    </svg>
  );
}

type AuthState = {
  loading: boolean;
  user: User | null;
};

type AuthNavProps = {
  applyHref?: string;
  variant?: "header" | "panel" | "mobileHeader" | "accountBar";
  showDocumentVerification?: boolean;
  onNavigate?: () => void;
};

export default function AuthNav({ applyHref = "/courses/", variant = "header", showDocumentVerification = false, onNavigate }: AuthNavProps) {
  const [state, setState] = useState<AuthState>({ loading: true, user: null });
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isPanel = variant === "panel";
  const isMobileHeader = variant === "mobileHeader";
  const isAccountBar = variant === "accountBar";
  const showApply = !isMobileHeader && !isAccountBar;
  const wrapperClassName = isMobileHeader
    ? "mobile-auth-nav ml-auto flex min-w-0 shrink-0 items-center justify-end gap-1"
    : isPanel
    ? "grid w-full gap-2"
    : "flex min-w-0 flex-1 flex-nowrap items-center justify-end gap-1.5 sm:flex-none sm:gap-2";
  const compactButtonClassName = isMobileHeader
    ? "mobile-header-action h-10 min-w-0 flex-1 whitespace-nowrap rounded-[10px] px-2 text-[13px] font-black"
    : isPanel
      ? "min-h-12 w-full justify-center rounded-2xl px-4 text-sm font-black"
      : "whitespace-nowrap rounded-full px-3 text-xs font-bold sm:px-4 sm:text-sm";
  const primaryButtonClassName = isMobileHeader
    ? "mobile-header-action h-10 min-w-0 flex-1 whitespace-nowrap rounded-[10px] px-2 text-[13px] font-black !text-white hover:!text-white"
    : isPanel
      ? "min-h-12 w-full justify-center rounded-2xl px-4 text-sm font-black !text-white hover:!text-white"
      : "hidden whitespace-nowrap rounded-full px-4 font-bold !text-white hover:!text-white sm:inline-flex";
  const logoutButtonClassName = isMobileHeader
    ? "mobile-header-action h-10 min-w-0 flex-1 whitespace-nowrap rounded-[10px] px-2 text-[13px] font-black disabled:opacity-100"
    : isPanel
      ? "min-h-12 w-full justify-center rounded-2xl px-4 text-sm font-black disabled:opacity-100"
      : "whitespace-nowrap rounded-full px-3 text-xs font-bold disabled:opacity-100 sm:px-4 sm:text-sm";
  const applyButtonClassName = isMobileHeader
    ? "hidden"
    : isPanel
      ? "min-h-12 w-full justify-center rounded-2xl px-4 text-sm font-black !text-black hover:!text-black"
      : "whitespace-nowrap rounded-full px-3 text-xs font-black !text-black hover:!text-black sm:px-4 sm:text-sm";

  useEffect(() => {
    const { auth } = getFirebaseServices();
    return onAuthStateChanged(auth, (user) => {
      setState({ loading: false, user: user && !user.isAnonymous ? user : null });
      setIsLoggingOut(false);
    });
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const { auth } = getFirebaseServices();
      await signOut(auth);
      onNavigate?.();
      window.location.replace("/");
    } catch (error) {
      console.error(error);
      setIsLoggingOut(false);
    }
  };

  if (isAccountBar) {
    return (
      <ul className="site-account-menu" aria-busy={state.loading}>
        {!state.loading && state.user && (
          <li><PaymentReleaseDocumentLink href="/certificate" onClick={onNavigate}><CertificateIcon />수료증 안내</PaymentReleaseDocumentLink></li>
        )}
        <li><PaymentReleaseDocumentLink href="/verify-document/" onClick={onNavigate}><ShieldCheckIcon />서류진위확인</PaymentReleaseDocumentLink></li>
        {!state.loading && (state.user ? (
          <>
            <li><PaymentReleaseDocumentLink href="/dashboard" onClick={onNavigate}>마이페이지</PaymentReleaseDocumentLink></li>
            <li><button type="button" onClick={handleLogout} disabled={isLoggingOut} aria-busy={isLoggingOut}>로그아웃</button></li>
          </>
        ) : (
          <>
            <li><PaymentReleaseDocumentLink href="/login" onClick={onNavigate}>로그인</PaymentReleaseDocumentLink></li>
            <li><PaymentReleaseDocumentLink href="/signup" onClick={onNavigate}>회원가입</PaymentReleaseDocumentLink></li>
          </>
        ))}
      </ul>
    );
  }

  if (state.loading) {
    return <div aria-label="인증 상태 확인 중" className={isMobileHeader ? "mobile-auth-loading ml-auto min-h-9 w-[104px] shrink-0" : isPanel ? "min-h-12 w-full" : "min-h-9 w-[112px] sm:min-h-10 sm:w-[312px]"} />;
  }

  if (!state.user) {
    return (
      <div className={wrapperClassName}>
        <PaymentReleaseDocumentLink href="/login" onClick={onNavigate} className={buttonClass("secondary", "sm", isMobileHeader ? compactButtonClassName + " min-w-[42px]" : compactButtonClassName)}>로그인</PaymentReleaseDocumentLink>
        <PaymentReleaseDocumentLink href="/signup" onClick={onNavigate} className={buttonClass("primary", "sm", isMobileHeader ? primaryButtonClassName + " min-w-[52px]" : primaryButtonClassName)}>회원가입</PaymentReleaseDocumentLink>
        {showApply ? <PaymentReleaseDocumentLink href={applyHref} onClick={onNavigate} className={buttonClass("warning", "sm", applyButtonClassName)}><span className={isPanel ? "" : "sm:hidden"}>수강 신청</span><span className={isPanel ? "hidden" : "hidden sm:inline"}>교육 신청하기</span></PaymentReleaseDocumentLink> : null}
      </div>
    );
  }

  return (
    <div className={wrapperClassName}>
      {showDocumentVerification && (
        <PaymentReleaseDocumentLink href="/verify-document/" onClick={onNavigate} className={buttonClass("secondary", "sm", compactButtonClassName)}>서류 진위확인</PaymentReleaseDocumentLink>
      )}
      <PaymentReleaseDocumentLink href="/dashboard" onClick={onNavigate} className={buttonClass("secondary", "sm", isMobileHeader ? compactButtonClassName + " min-w-[60px]" : compactButtonClassName)}>마이페이지</PaymentReleaseDocumentLink>
      <button type="button" onClick={handleLogout} disabled={isLoggingOut} className={buttonClass("danger", "sm", logoutButtonClassName)}>
        {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
      </button>
      {showApply ? <PaymentReleaseDocumentLink href={applyHref} onClick={onNavigate} className={buttonClass("warning", "sm", applyButtonClassName)}><span className={isPanel ? "" : "sm:hidden"}>수강 신청</span><span className={isPanel ? "hidden" : "hidden sm:inline"}>교육 신청하기</span></PaymentReleaseDocumentLink> : null}
    </div>
  );
}

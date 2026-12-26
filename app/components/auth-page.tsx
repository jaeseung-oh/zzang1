"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseServices } from "@/lib/firebase/client";
import {
  getCertificateIdentity,
  recordUserLoginSummary,
  getUserProfile,
  upsertUserProfile,
  type StoredUserProfile,
} from "@/lib/firebase/user-profile";
import { trackEvent } from "@/lib/analytics/ga";
import { trackNaverSignup } from "@/lib/analytics/naver";
import { policyVersions } from "@/lib/legal/policy-versions";
import NaverLoginButton from "@/app/components/naver-login-button";
import AccountWithdrawal from "@/app/components/account-withdrawal";
import BirthDateEditor from "@/app/components/flow/birth-date-editor";
import FlowSteps from "@/app/components/flow/flow-steps";
import styles from "@/app/components/flow/flow.module.css";
import { BIRTH_DATE_ERROR } from "@/lib/birth-date";
import { siteInfo } from "@/lib/site-info";
import {
  formatApplicationKrw,
  getApplicationCategory,
  getApplicationProduct,
} from "@/lib/course/application-products";

type AuthMode = "signup" | "login";
type Field = "realName" | "dateOfBirth" | "phoneNumber" | "email" | "password" | "agreements";
type FieldErrors = Partial<Record<Field, string>>;
class FieldError extends Error {
  constructor(public field: Field, message: string) { super(message); }
}
const mainPath = "/";

function isValidEmailAddress(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function normalizePhoneNumberInput(value: string) {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("010")) return digits.slice(0, 3) + "-" + digits.slice(3, 7) + "-" + digits.slice(7);
  if (digits.length === 10 && digits.startsWith("02")) return digits.slice(0, 2) + "-" + digits.slice(2, 6) + "-" + digits.slice(6);
  if (digits.length === 10) return digits.slice(0, 3) + "-" + digits.slice(3, 6) + "-" + digits.slice(6);
  return raw;
}

function normalizeDateOfBirthInput(value: string) {
  const digits = value.replace(/\D/g, "");
  if (/^\d{8}$/.test(digits)) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }
  return value.trim();
}

function isValidPhoneNumberInput(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 11;
}

function hasStoredIdentityFields(profile: StoredUserProfile | null) {
  return Boolean(profile?.dateOfBirth || profile?.birthDate) && Boolean(profile?.phoneNumber || profile?.phone);
}

function isValidDateOfBirth(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }

  const candidate = new Date(year, month - 1, day);
  if (Number.isNaN(candidate.getTime())) {
    return false;
  }

  const isSameCalendarDate =
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day;

  if (!isSameCalendarDate) {
    return false;
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return candidate <= todayStart;
}

function getProfileName(profile: StoredUserProfile | null, user: User | null) {
  return profile?.realName?.trim() || profile?.fullName?.trim() || user?.displayName?.trim() || "회원";
}

function buildLocalStoredProfile(user: User, values: { name: string; birthDate: string; phone: string; provider: string; providerLabel: string }): StoredUserProfile {
  const name = values.name.trim();
  const birthDate = normalizeDateOfBirthInput(values.birthDate);
  const phone = normalizePhoneNumberInput(values.phone);

  return {
    uid: user.uid,
    userId: user.uid,
    loginId: user.email ?? null,
    fullName: name,
    realName: name,
    dateOfBirth: birthDate,
    birthDate,
    email: user.email ?? null,
    isEmailVerified: user.emailVerified,
    phoneNumber: phone || null,
    phone: phone || null,
    provider: values.provider,
    providerLabel: values.providerLabel,
    nickname: null,
  };
}

function formatDateOfBirthInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);

  if (digits.length <= 4) {
    return digits;
  }

  if (digits.length <= 6) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

function getAppOrigin() {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return process.env.NEXT_PUBLIC_APP_ORIGIN || "https://resetedu.kr";
}

function getAuthApiBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_PAYMENT_CONFIRM_URL?.replace(/\/api\/payments\/confirm$/, "") ||
    ""
  );
}

// A Naver member has no email in Firebase Authentication, so Firebase alone cannot stop a second
// account with the same address. The API Worker looks the address up in the member profiles.
// A failed check never blocks sign-up (fail open); the Worker also refuses the reverse case.
const NAVER_MEMBER_EMAIL_MESSAGE =
  "이 이메일은 네이버 간편로그인으로 이미 가입되어 있습니다. 같은 아이디로 계정이 두 개 생기지 않도록 위의 '네이버로 시작하기' 버튼으로 로그인해 주세요.";

async function isNaverMemberEmail(email: string) {
  const baseUrl = getAuthApiBaseUrl();
  if (!baseUrl) return false;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(baseUrl + "/api/account/signup-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
      cache: "no-store",
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    return response.ok && payload?.ok === true && payload?.naverMember === true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

function resolveNextPath(value: string | null) {
  if (!value) {
    return null;
  }

  // Only allow an application-local absolute path. Network-path references
  // such as //example.com (also written with a tab or line break inside) can become an external redirect in browser APIs.
  return value.startsWith("/") && !value.startsWith("//") && !/[\u0000-\u001f\\]/.test(value) ? value : null;
}

function getSelectedProductIntent(nextPath: string | null) {
  const safePath = resolveNextPath(nextPath);
  if (!safePath) return null;

  const url = new URL(safePath, "https://resetedu.kr");
  if (url.pathname.replace(/\/+$/, "") !== "/checkout/order") return null;

  const categoryId = url.searchParams.get("categoryId") || url.searchParams.get("category");
  const productId = url.searchParams.get("productId");
  if (!categoryId || !productId) return null;

  const category = getApplicationCategory(categoryId);
  const product = getApplicationProduct(categoryId, productId);
  if (!category || category.status !== "available" || !product) return null;
  if (!category.products.some((candidate) => candidate.id === product.id)) return null;

  return { category, product, nextPath: safePath };
}

function resolveAuthNextPath(value: string | null) {
  const safePath = resolveNextPath(value);
  if (!safePath) return null;

  const url = new URL(safePath, "https://resetedu.kr");
  if (url.pathname.replace(/\/+$/, "") === "/checkout/order") {
    return getSelectedProductIntent(safePath)?.nextPath || null;
  }
  return safePath;
}

function getAuthErrorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code) : "";
}

function getAuthErrorMessage(error: unknown, fallback = "요청 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.") {
  const code = getAuthErrorCode(error);

  switch (code) {
    case "auth/too-many-requests":
      return "여러 번 시도해 잠시 막혔습니다. 10~30분 뒤에 다시 하거나 010-7727-8619로 전화해 주세요.";
    case "auth/email-already-in-use":
      return '이미 가입된 이메일입니다. 위의 "가입했어요"를 눌러 로그인해 주세요.';
    case "auth/invalid-email":
      return "이메일 형식이 올바르지 않습니다.";
    case "auth/weak-password":
      return "비밀번호는 8자 이상으로 입력해 주세요.";
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "이메일이나 비밀번호가 맞지 않습니다. 다시 확인해 주세요.";
    case "auth/user-not-found":
      return "가입된 계정을 찾을 수 없습니다.";
    case "auth/network-request-failed":
      return "네트워크 연결이 불안정합니다. 인터넷 연결을 확인해 주세요.";
    case "auth/unauthorized-continue-uri":
      return "인증 완료 이동 주소가 Firebase 승인 도메인에 등록되어 있지 않습니다. 관리자에게 resetedu.kr 승인 도메인 설정을 요청해 주세요.";
    case "auth/invalid-continue-uri":
      return "요청 완료 후 이동 주소 형식이 올바르지 않습니다. 관리자에게 도메인 설정을 요청해 주세요.";
    case "auth/missing-continue-uri":
      return "요청 완료 후 이동 주소가 누락되었습니다. 관리자에게 도메인 설정을 요청해 주세요.";
    case "auth/user-disabled":
      return "비활성화된 계정입니다. 관리자에게 문의해 주세요.";
    default:
      if (code.startsWith("auth/")) {
        return fallback;
      }
      return error instanceof Error && error.message ? error.message : fallback;
  }
}


async function recordSupabaseLedgerMemberEvent(user: User, eventType: "member_joined" | "member_login" | "profile_updated" | "admin_modified", profile?: { name?: string | null; birthDate?: string | null; phone?: string | null; provider?: string | null; agreements?: Record<string, string> }) {
  const baseUrl = getAuthApiBaseUrl();
  if (!baseUrl) throw new Error("회원정보 저장 API URL이 설정되지 않았습니다.");
  const idToken = await user.getIdToken();
  const response = await fetch(baseUrl + "/api/ledger/member-event", {
    method: "POST",
    headers: { Authorization: "Bearer " + idToken, "Content-Type": "application/json" },
    body: JSON.stringify({ eventType, loginId: user.email || null, birthDate: profile?.birthDate || null, name: profile?.name || user.displayName || null, phone: profile?.phone || null, provider: profile?.provider || user.providerData[0]?.providerId || null, agreements: profile?.agreements || null }),
    cache: "no-store",
  });
  if (!response.ok) {
    const payload = await response.text().catch(() => "");
    console.error("[supabase-ledger:member-event:http-failed]", response.status, payload.slice(0, 300));
    throw new Error("회원정보 서버 저장에 실패했습니다.");
  }
}

async function getPostLoginPath(user: User, nextPath: string | null) {
  void user;
  return resolveAuthNextPath(nextPath) || mainPath;
}

export default function AuthPage({ mode, nextPath: nextPathProp = null, notice = null }: { mode: AuthMode; nextPath?: string | null; notice?: string | null }) {
  const router = useRouter();
  const nextPath = resolveAuthNextPath(nextPathProp);
  const selectedProductIntent = useMemo(() => getSelectedProductIntent(nextPath), [nextPath]);
  // Coming from an order: "처음이에요" opens first, unless a notice (e.g. a failed Naver login) asks to log in.
  const [tab, setTab] = useState<AuthMode>(selectedProductIntent && !notice ? "signup" : mode);
  const isSignup = tab === "signup";
  // From pressing 가입 until the profile is saved: Firebase already reports the new user, but the page
  // must neither leave nor switch to the account screen before the save has finished.
  const signupStarted = useRef(false);
  const [signingUp, setSigningUp] = useState(false);
  // The login account exists but saving the profile and consents failed: the form stays, and pressing 가입 again finishes the same account.
  const [signupIncomplete, setSignupIncomplete] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StoredUserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [realName, setRealName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, startSubmitTransition] = useTransition();
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isRefreshingVerification, startVerificationTransition] = useTransition();
  const [isResettingPassword, startResetTransition] = useTransition();
  const [isFindingAccount, startFindAccountTransition] = useTransition();
  const [isFindAccountOpen, setIsFindAccountOpen] = useState(false);
  const [findAccountName, setFindAccountName] = useState("");
  const [findAccountPhone, setFindAccountPhone] = useState("");
  const [findAccountMaskedEmails, setFindAccountMaskedEmails] = useState<string[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const isSignupConsentComplete = termsAccepted && privacyAccepted;

  const handleDateOfBirthChange = (value: string) => {
    setDateOfBirth(formatDateOfBirthInput(value));
  };

  useEffect(() => {
    let unsubscribe: () => void = () => {};

    try {
      const { auth } = getFirebaseServices();

      unsubscribe = onAuthStateChanged(auth, async (user) => {
        setAuthUser(user);
        setError("");

        if (!user) {
          setProfile(null);
          setMessage("");
          setProfileLoaded(false);
          return;
        }
        if (signupStarted.current) return; // the sign-up handler saves and loads this profile itself

        try {
          const storedProfile = await getUserProfile(user.uid);
          setProfile(storedProfile);
          setProfileLoaded(true);
          setEmail(user.email ?? storedProfile?.email ?? "");
          setRealName(storedProfile?.realName ?? storedProfile?.fullName ?? user.displayName ?? "");
          setDateOfBirth(storedProfile?.dateOfBirth ?? storedProfile?.birthDate ?? "");
          setPhoneNumber(storedProfile?.phoneNumber ?? storedProfile?.phone ?? user.phoneNumber ?? "");
          const certificateIdentity = getCertificateIdentity(storedProfile);
          setMessage(
            certificateIdentity.isLocked
              ? "생년월일과 연락처를 고치면 발급 문서에 새 정보가 들어갑니다."
              : ""
          );
        } catch (loadError) {
          console.error(loadError);
          setProfile(null);
          setMessage("회원 정보를 불러오지 못했습니다.");
          setError(loadError instanceof Error ? loadError.message : "회원 정보를 불러오는 중 오류가 발생했습니다.");
        }
      });
    } catch (initError) {
      console.error(initError);
      setAuthUser(null);
      setProfile(null);
      setMessage("인증 서비스를 초기화하지 못했습니다.");
      setError(initError instanceof Error ? initError.message : "Firebase 인증 설정을 확인해 주세요.");
    }

    return () => unsubscribe();
  }, [mode]);

  useEffect(() => {
    if (mode !== "login" || !nextPath || !authUser || signupStarted.current) {
      return;
    }

    let cancelled = false;

    void (async () => {
      const postLoginPath = await getPostLoginPath(authUser, nextPath);
      if (!cancelled) {
        router.replace(postLoginPath);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser, mode, nextPath, router]);


  const handleSignup = () => {
    if (isSubmitting) {
      return;
    }

    setError("");
    const normalizedDateOfBirth = normalizeDateOfBirthInput(dateOfBirth);
    const normalizedPhoneNumber = normalizePhoneNumberInput(phoneNumber);
    const found: FieldErrors = {};
    if (!realName.trim()) found.realName = "이름을 적어 주세요.";
    if (!isValidDateOfBirth(normalizedDateOfBirth)) found.dateOfBirth = BIRTH_DATE_ERROR;
    if (!isValidPhoneNumberInput(normalizedPhoneNumber)) found.phoneNumber = "휴대폰 번호를 끝까지 적어 주세요. 예: 010-1234-5678";
    if (!isValidEmailAddress(email)) found.email = email.trim() ? "이메일 주소를 다시 확인해 주세요. 예: name@example.com" : "이메일을 적어 주세요.";
    if (password.length < 8) found.password = "비밀번호는 8자 이상으로 적어 주세요.";
    if (!isSignupConsentComplete) found.agreements = "필수 약관 두 가지에 모두 동의해 주세요.";
    if (showFieldErrors(found)) return;

    startSubmitTransition(async () => {
      try {
        setDateOfBirth(normalizedDateOfBirth);
        setPhoneNumber(normalizedPhoneNumber);

        signupStarted.current = true;
        setSigningUp(true);
        const { auth } = getFirebaseServices();
        const normalizedEmail = email.trim().toLowerCase();
        const unfinishedUser = signupIncomplete && auth.currentUser?.email === normalizedEmail ? auth.currentUser : null;
        if (!unfinishedUser && await isNaverMemberEmail(email)) {
          throw new Error(NAVER_MEMBER_EMAIL_MESSAGE);
        }

        const credential = unfinishedUser ? { user: unfinishedUser } : await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        await updateProfile(credential.user, { displayName: realName.trim() });
        const profileInput = {
          uid: credential.user.uid,
          fullName: realName,
          realName,
          dateOfBirth: normalizedDateOfBirth,
          email: credential.user.email,
          provider: "password",
          providerLabel: "이메일 회원가입",
          isEmailVerified: credential.user.emailVerified,
          phoneNumber: normalizedPhoneNumber,
          termsAccepted: true,
          privacyAccepted: true,
          sensitiveInfoAccepted: false,
          termsVersion: policyVersions.terms,
          privacyVersion: policyVersions.privacy,
        };
        try {
          await upsertUserProfile(profileInput);
        } catch (error) {
          console.error("[profile:signup-client-save-failed]", error);
          throw new Error("회원정보 저장에 실패했습니다. 가입 버튼을 한 번 더 눌러 주세요.");
        }
        await recordSupabaseLedgerMemberEvent(credential.user, "member_joined", { name: realName, birthDate: normalizedDateOfBirth, phone: normalizedPhoneNumber, provider: "password", agreements: { terms: policyVersions.terms, privacy: policyVersions.privacy } }).catch((error) => {
          console.error("[profile:signup-server-save-failed]", error);
        });
        const fallbackProfile = buildLocalStoredProfile(credential.user, { name: realName, birthDate: normalizedDateOfBirth, phone: normalizedPhoneNumber, provider: "password", providerLabel: "이메일 회원가입" });
        const storedProfile = await getUserProfile(credential.user.uid).catch((profileLoadError) => {
          console.error("[profile:load-after-save:failed]", profileLoadError);
          return null;
        });
        if (storedProfile && !hasStoredIdentityFields(storedProfile)) {
          console.error("[profile:signup-identity-fields-missing-after-save]", { uid: credential.user.uid });
          throw new Error("회원정보 저장 확인에 실패했습니다. 생년월일과 연락처를 다시 저장해 주세요.");
        }
        setSignupIncomplete(false);
        trackEvent("sign_up", { method: "password" });
        trackNaverSignup();
        setProfile(storedProfile ?? fallbackProfile);
        setPassword("");
        setTermsAccepted(false);
        setPrivacyAccepted(false);
        setMessage(nextPath ? "회원가입이 완료되었습니다. 선택한 상품으로 돌아갑니다." : "회원가입이 완료되었습니다. 메인 화면으로 이동합니다.");
        router.replace(nextPath || mainPath);
      } catch (submitError) {
        console.error(submitError);
        // The account was not created: a later login in this tab must still continue to the order.
        const accountExists = Boolean(getFirebaseServices().auth.currentUser);
        if (!accountExists) signupStarted.current = false;
        setSignupIncomplete(accountExists);
        setSigningUp(false);
        setProfileLoaded(true);
        const code = getAuthErrorCode(submitError);
        const field: Field | undefined = code === "auth/weak-password" ? "password" : ["auth/email-already-in-use", "auth/invalid-email"].includes(code) ? "email" : undefined;
        if (field) showFieldErrors({ [field]: getAuthErrorMessage(submitError) });
        else setError(getAuthErrorMessage(submitError));
      }
    });
  };

  const showFieldErrors = (found: FieldErrors) => {
    setFieldErrors(found);
    const first = (["realName", "dateOfBirth", "phoneNumber", "email", "password", "agreements"] as const).find((field) => found[field]);
    if (first) window.requestAnimationFrame(() => document.getElementById("auth-" + first)?.focus());
    return Boolean(first);
  };

  const handleLogin = () => {
    setError("");
    const found: FieldErrors = {};
    if (!email.trim()) found.email = "이메일을 적어 주세요.";
    if (!password) found.password = "비밀번호를 적어 주세요.";
    if (showFieldErrors(found)) return;
    startSubmitTransition(async () => {
      try {
        const { auth } = getFirebaseServices();
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const storedProfile = await getUserProfile(credential.user.uid);
        await recordUserLoginSummary(credential.user.uid);
        await recordSupabaseLedgerMemberEvent(credential.user, "member_login", { name: storedProfile?.realName || storedProfile?.fullName || credential.user.displayName || null, birthDate: storedProfile?.dateOfBirth || storedProfile?.birthDate || null, phone: storedProfile?.phoneNumber || storedProfile?.phone || null, provider: "password" });
        trackEvent("login", { method: "password" });
        setProfile(storedProfile);
        setMessage("로그인되었습니다. 수강권 상태를 확인하는 중입니다.");
        setPassword("");
        const postLoginPath = await getPostLoginPath(credential.user, nextPath);
        router.replace(postLoginPath);
      } catch (submitError) {
        console.error(submitError);
        const code = getAuthErrorCode(submitError);
        if ((code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") && (await isNaverMemberEmail(email))) {
          setError(NAVER_MEMBER_EMAIL_MESSAGE);
          return;
        }
        setError(getAuthErrorMessage(submitError));
      }
    });
  };

  const handleProfileSave = () => {
    setError("");
    setIsSavingProfile(true);

    void (async () => {
      try {
        if (!authUser) {
          throw new Error("로그인 후 다시 시도해 주세요.");
        }
        if (!realName.trim()) {
          throw new Error("수료증 발급을 위해 반드시 실명을 입력해 주세요.");
        }
        const normalizedDateOfBirth = normalizeDateOfBirthInput(dateOfBirth);
        const normalizedPhoneNumber = normalizePhoneNumberInput(phoneNumber);
        if (!isValidDateOfBirth(normalizedDateOfBirth)) {
          throw new Error("생년월일을 19900101 또는 1990-01-01 형식으로 입력해 주세요.");
        }
        if (!isValidPhoneNumberInput(normalizedPhoneNumber)) {
          throw new Error("연락처를 01000000000 또는 010-0000-0000 형식으로 정확히 입력해 주세요.");
        }
        setDateOfBirth(normalizedDateOfBirth);
        setPhoneNumber(normalizedPhoneNumber);

        const profileInput = {
          uid: authUser.uid,
          fullName: realName,
          realName,
          dateOfBirth: normalizedDateOfBirth,
          email: authUser.email,
          provider: authUser.providerData[0]?.providerId ?? "password",
          providerLabel: "이메일 회원",
          isEmailVerified: authUser.emailVerified,
          phoneNumber: normalizedPhoneNumber,
        };
        const [firebaseProfileSave, serverProfileSave] = await Promise.allSettled([
          upsertUserProfile(profileInput),
          recordSupabaseLedgerMemberEvent(authUser, "profile_updated", { name: realName, birthDate: normalizedDateOfBirth, phone: normalizedPhoneNumber, provider: authUser.providerData[0]?.providerId ?? "password" }),
        ]);
        if (firebaseProfileSave.status === "rejected") {
          console.error("[profile:update-client-save-failed]", firebaseProfileSave.reason);
          throw new Error("회원정보 저장에 실패했습니다. 생년월일과 연락처가 저장되지 않았습니다.");
        }
        if (serverProfileSave.status === "rejected") console.error("[profile:update-server-save-failed]", serverProfileSave.reason);

        const fallbackProfile = buildLocalStoredProfile(authUser, { name: realName, birthDate: normalizedDateOfBirth, phone: normalizedPhoneNumber, provider: authUser.providerData[0]?.providerId ?? "password", providerLabel: "이메일 회원" });
        const storedProfile = await getUserProfile(authUser.uid).catch((profileLoadError) => {
          console.error("[profile:load-after-save:failed]", profileLoadError);
          return null;
        });
        if (storedProfile && !hasStoredIdentityFields(storedProfile)) {
          console.error("[profile:update-identity-fields-missing-after-save]", { uid: authUser.uid });
          throw new Error("회원정보 저장 확인에 실패했습니다. 생년월일과 연락처를 다시 저장해 주세요.");
        }
        const effectiveProfile = storedProfile ?? fallbackProfile;
        setProfile(effectiveProfile);
        const certificateIdentity = getCertificateIdentity(effectiveProfile);
        setMessage(
          certificateIdentity.isLocked
            ? "회원 정보가 저장되었습니다. 생년월일과 연락처는 발급 문서에 최신 정보로 반영됩니다."
            : "회원 정보가 저장되었습니다. 발급 문서에 최신 회원정보가 반영됩니다."
        );
      } catch (saveError) {
        console.error(saveError);
        const message = saveError instanceof Error ? saveError.message : "";
        if (message.includes("offline")) {
          setError("회원 정보 저장 중 Firestore 연결에 실패했습니다. 새로고침 후 다시 시도해 주세요. 계속 같으면 Firestore 데이터베이스 활성화 상태를 확인해야 합니다.");
          return;
        }

        setError(saveError instanceof Error ? saveError.message : "회원 정보 저장 중 오류가 발생했습니다.");
      } finally {
        setIsSavingProfile(false);
      }
    })();
  };

  const handleLogout = () => {
    setError("");
    startVerificationTransition(async () => {
      try {
        const { auth } = getFirebaseServices();
        await signOut(auth);
        setProfile(null);
        setPassword("");
        setTermsAccepted(false);
        setPrivacyAccepted(false);
        setPhoneNumber("");
        setCurrentPassword("");
        setNewPassword("");
        setNewPasswordConfirm("");
        setMessage("로그아웃되었습니다.");
      } catch (logoutError) {
        console.error(logoutError);
        setError(getAuthErrorMessage(logoutError));
      }
    });
  };

  const handlePasswordReset = () => {
    setError("");
    startResetTransition(async () => {
      try {
        if (!email.trim()) {
          throw new FieldError("email", "이메일을 먼저 적은 뒤 다시 눌러 주세요.");
        }

        const { auth } = getFirebaseServices();
        await sendPasswordResetEmail(auth, email.trim(), { url: `${getAppOrigin()}/login` });
        setMessage("비밀번호 재설정 메일을 보냈습니다. 메일함을 확인해 주세요.");
      } catch (resetError) {
        if (resetError instanceof FieldError) {
          showFieldErrors({ [resetError.field]: resetError.message });
          return;
        }
        console.error(resetError);
        setError(getAuthErrorMessage(resetError));
      }
    });
  };

  const handleAccountFind = () => {
    setError("");
    setFindAccountMaskedEmails([]);
    startFindAccountTransition(async () => {
      try {
        const normalizedName = findAccountName.trim();
        const normalizedPhone = normalizePhoneNumberInput(findAccountPhone);

        if (!normalizedName) {
          throw new Error("가입 시 입력한 실명을 입력해 주세요.");
        }
        if (!isValidPhoneNumberInput(normalizedPhone)) {
          throw new Error("가입 시 입력한 연락처를 01000000000 또는 010-0000-0000 형식으로 입력해 주세요.");
        }

        setFindAccountPhone(normalizedPhone);
        const apiBaseUrl = getAuthApiBaseUrl();
        if (!apiBaseUrl) {
          throw new Error("계정 찾기 API URL이 설정되지 않았습니다.");
        }

        const response = await fetch(`${apiBaseUrl}/api/account/find-id`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ realName: normalizedName, phoneNumber: normalizedPhone }),
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => ({}))) as { ok?: boolean; found?: boolean; maskedEmails?: string[]; message?: string };
        if (!response.ok || payload.ok === false) {
          throw new Error(payload.message || "계정 정보를 확인하지 못했습니다.");
        }
        const maskedEmails = payload.maskedEmails || [];

        if (!payload.found || maskedEmails.length === 0) {
          setMessage("입력한 정보와 일치하는 계정을 찾지 못했습니다. 가입 정보가 다르면 고객센터로 문의해 주세요.");
          return;
        }

        setFindAccountMaskedEmails(maskedEmails);
        setMessage("가입된 아이디를 확인했습니다. 이메일을 입력한 뒤 비밀번호 찾기를 이용해 주세요.");
      } catch (findError) {
        console.error(findError);
        setError(getAuthErrorMessage(findError, "계정 정보를 확인하는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요."));
      }
    });
  };

  const handlePasswordChange = () => {
    if (isUpdatingPassword) {
      return;
    }

    setError("");
    setIsUpdatingPassword(true);

    void (async () => {
      try {
        if (!authUser) {
          throw new Error("로그인 후 다시 시도해 주세요.");
        }
        if (!authUser.email) {
          throw new Error("이메일 계정에서만 비밀번호를 직접 변경할 수 있습니다.");
        }
        if (newPassword.length < 8) {
          throw new Error("새 비밀번호는 8자 이상이어야 합니다.");
        }
        if (newPassword !== newPasswordConfirm) {
          throw new Error("새 비밀번호 확인이 일치하지 않습니다.");
        }

        const isPasswordProvider = authUser.providerData.some((provider) => provider.providerId === "password");
        if (!isPasswordProvider) {
          const { auth } = getFirebaseServices();
          await sendPasswordResetEmail(auth, authUser.email, { url: getAppOrigin() + "/login" });
          setMessage("소셜 로그인 계정은 비밀번호를 직접 변경할 수 없어 재설정 메일을 발송했습니다.");
          return;
        }

        if (!currentPassword) {
          throw new Error("현재 비밀번호를 입력해 주세요.");
        }

        const credential = EmailAuthProvider.credential(authUser.email, currentPassword);
        await reauthenticateWithCredential(authUser, credential);
        await updatePassword(authUser, newPassword);
        setCurrentPassword("");
        setNewPassword("");
        setNewPasswordConfirm("");
        setMessage("비밀번호가 변경되었습니다. 다음 로그인부터 새 비밀번호를 사용해 주세요.");
      } catch (passwordError) {
        console.error(passwordError);
        setError(getAuthErrorMessage(passwordError));
      } finally {
        setIsUpdatingPassword(false);
      }
    })();
  };

  const displayName = getProfileName(profile, authUser);
  const nameIsSet = Boolean(profile?.realName?.trim() || profile?.fullName?.trim());

  const accountScreen = Boolean(authUser) && !signingUp && !signupIncomplete;
  const movingOn = accountScreen && mode === "login" && Boolean(nextPath) && !signupStarted.current;

  const chooseTab = (next: AuthMode) => {
    setTab(next);
    setFieldErrors({});
    setError("");
    setMessage("");
  };
  const clearFieldError = (field: Field) => setFieldErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  const fieldProps = (field: Field) => ({
    id: "auth-" + field,
    className: styles.input,
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `auth-${field}-error` : undefined,
  });

  if (movingOn) {
    return (
      <main className={styles.flow}>
        <div className={styles.narrow}><p role="status">로그인되어 있습니다. {selectedProductIntent ? "결제 화면으로" : "다음 화면으로"} 이동합니다.</p></div>
      </main>
    );
  }

  return (
    <main className={styles.flow}>
      <div className={styles.narrow}>
        {accountScreen && authUser ? (
          <>
            <h1>{displayName} 님 회원정보</h1>
            {notice ? <p className={styles.noticeBox}>{notice}</p> : null}
            {message ? <p className={styles.noticeBox} role="status">{message}</p> : null}
            {error ? <p className={styles.errorBox} role="alert">{error}</p> : null}

            {profileLoaded ? <section className={styles.card} aria-labelledby="account-identity">
              <h2 id="account-identity">수료증에 들어가는 정보</h2>
              {nameIsSet ? (
                <>
                  <div className={styles.identityRow}><span><span className={styles.identityLabel}>이름</span> <strong>{displayName}</strong></span></div>
                  <p className={styles.small}>이름이 틀리면 <a className={styles.link} href={siteInfo.supportPhoneHref}>{siteInfo.supportPhone}</a>로 알려 주세요.</p>
                  <BirthDateEditor user={authUser} value={dateOfBirth} onSaved={(birthDate) => { setDateOfBirth(birthDate); setProfile((current) => (current ? { ...current, dateOfBirth: birthDate, birthDate } : current)); setMessage("생년월일을 저장했습니다. 발급 문서에 새 정보가 들어갑니다."); }} />
                </>
              ) : (
                <div className={styles.fields}>
                  <AuthField field="realName" label="이름" error={fieldErrors.realName}><input {...fieldProps("realName")} value={realName} onChange={(event) => setRealName(event.target.value)} placeholder="홍길동" autoComplete="name" /></AuthField>
                  <AuthField field="dateOfBirth" label="생년월일 8자리" error={fieldErrors.dateOfBirth}><input {...fieldProps("dateOfBirth")} value={dateOfBirth} onChange={(event) => handleDateOfBirthChange(event.target.value)} inputMode="numeric" maxLength={10} placeholder="19900101" autoComplete="bday" /></AuthField>
                </div>
              )}
              <div className={styles.section}>
                <AuthField field="phoneNumber" label="휴대폰 번호" error={fieldErrors.phoneNumber}><input {...fieldProps("phoneNumber")} type="tel" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} placeholder="010-0000-0000" inputMode="tel" autoComplete="tel" /></AuthField>
                <p className={styles.hint}>이메일: {authUser.email || profile?.email || "없음"}</p>
                <div className={styles.buttonPair}><button type="button" className={styles.blueButton} onClick={handleProfileSave} disabled={isSavingProfile}>{isSavingProfile ? "저장 중..." : "정보 저장"}</button></div>
              </div>
            </section> : error ? null : <p className={styles.lead} role="status">회원정보를 불러오는 중입니다.</p>}

            <div className={styles.actions}>
              {selectedProductIntent && nextPath
                ? <Link href={nextPath} className={styles.yellowButton}>고른 교육 결제하러 가기</Link>
                : <Link href="/dashboard/" className={styles.yellowButton}>내 강의실로 가기</Link>}
              <button type="button" className={styles.outlineButton} onClick={handleLogout} disabled={isRefreshingVerification}>로그아웃</button>
            </div>

            <section className={styles.card} aria-labelledby="account-password">
              <h2 id="account-password">비밀번호 변경</h2>
              <p className={styles.small}>이메일로 가입한 회원만 여기서 바꿀 수 있습니다.</p>
              <div className={styles.fields}>
                {([["현재 비밀번호", currentPassword, setCurrentPassword, "current-password"], ["새 비밀번호 (8자 이상)", newPassword, setNewPassword, "new-password"], ["새 비밀번호 한 번 더", newPasswordConfirm, setNewPasswordConfirm, "new-password"]] as const).map(([label, value, change, autoComplete]) => (
                  <label key={label}><span className={styles.label}>{label}</span><input className={styles.input} type="password" value={value} autoComplete={autoComplete} onChange={(event) => change(event.target.value)} /></label>
                ))}
                <button type="button" className={styles.smallButton} onClick={handlePasswordChange} disabled={isUpdatingPassword}>{isUpdatingPassword ? "변경 중..." : "비밀번호 변경"}</button>
              </div>
            </section>
            <AccountWithdrawal user={authUser} />
          </>
        ) : (
          <>
            {selectedProductIntent ? <FlowSteps current={1} /> : null}
            <h1>{selectedProductIntent ? "이제 결제만 남았어요" : isSignup ? "회원가입" : "로그인"}</h1>
            {selectedProductIntent ? <p className={styles.lead}>고른 교육은 그대로 있습니다.</p> : null}
            {notice ? <p className={styles.noticeBox} role="status">{notice}</p> : null}

            {selectedProductIntent ? (
              <aside className={`${styles.card} ${styles.picked}`} aria-label="선택하신 교육과정">
                <div>
                  <strong>{selectedProductIntent.category.title}</strong>
                  {selectedProductIntent.product.title.replace(selectedProductIntent.category.title, "").trim()}
                </div>
                <p className={styles.price}>{formatApplicationKrw(selectedProductIntent.product.price)}</p>
              </aside>
            ) : null}

            <section className={styles.card} aria-label={isSignup ? "회원가입" : "로그인"}>
              <NaverLoginButton nextPath={nextPath} mode={isSignup ? "signup" : "login"} />
              <div className={styles.tabs} role="tablist" aria-label="이메일로 시작하기">
                <button type="button" role="tab" aria-selected={isSignup} onClick={() => chooseTab("signup")}>처음이에요</button>
                <button type="button" role="tab" aria-selected={!isSignup} onClick={() => chooseTab("login")}>가입했어요</button>
              </div>

              <form className={styles.fields} noValidate onSubmit={(event) => { event.preventDefault(); if (isSignup) handleSignup(); else handleLogin(); }}>
                {isSignup ? (
                  <>
                    <AuthField field="realName" label="이름" hint="수료증에 그대로 들어갑니다." error={fieldErrors.realName}>
                      <input {...fieldProps("realName")} value={realName} onChange={(event) => { setRealName(event.target.value); clearFieldError("realName"); }} placeholder="홍길동" autoComplete="name" />
                    </AuthField>
                    <AuthField field="dateOfBirth" label="생년월일 8자리" error={fieldErrors.dateOfBirth}>
                      <input {...fieldProps("dateOfBirth")} type="text" value={dateOfBirth} onChange={(event) => { handleDateOfBirthChange(event.target.value); clearFieldError("dateOfBirth"); }} inputMode="numeric" maxLength={10} placeholder="19900101" autoComplete="bday" />
                    </AuthField>
                    <AuthField field="phoneNumber" label="휴대폰 번호" error={fieldErrors.phoneNumber}>
                      <input {...fieldProps("phoneNumber")} type="tel" value={phoneNumber} onChange={(event) => { setPhoneNumber(event.target.value); clearFieldError("phoneNumber"); }} placeholder="010-0000-0000" inputMode="tel" autoComplete="tel" />
                    </AuthField>
                  </>
                ) : null}
                <AuthField field="email" label="이메일" hint={isSignup ? "로그인할 때 쓰는 아이디입니다." : undefined} error={fieldErrors.email}>
                  <input {...fieldProps("email")} type="email" value={email} onChange={(event) => { setEmail(event.target.value); clearFieldError("email"); }} placeholder="name@example.com" inputMode="email" autoComplete="email" />
                </AuthField>
                <AuthField field="password" label="비밀번호" error={fieldErrors.password}>
                  <span className={styles.passwordRow} style={{ display: "block" }}>
                    <input {...fieldProps("password")} type={showPassword ? "text" : "password"} value={password} onChange={(event) => { setPassword(event.target.value); clearFieldError("password"); }} placeholder={isSignup ? "8자 이상" : "비밀번호"} autoComplete={isSignup ? "new-password" : "current-password"} />
                    <button type="button" aria-pressed={showPassword} aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? "숨기기" : "보기"}</button>
                  </span>
                </AuthField>

                {isSignup ? (
                  <div>
                    <div className={styles.agreements} data-invalid={Boolean(fieldErrors.agreements)}>
                      <label className={`${styles.checkRow} ${styles.checkAll}`}>
                        <input
                          id="auth-agreements"
                          type="checkbox"
                          checked={isSignupConsentComplete}
                          aria-describedby={fieldErrors.agreements ? "auth-agreements-error" : undefined}
                          onChange={(event) => {
                            setTermsAccepted(event.target.checked);
                            setPrivacyAccepted(event.target.checked);
                            clearFieldError("agreements");
                          }}
                        />
                        <span>필수 약관 전체 동의</span>
                      </label>
                      <label className={styles.checkRow}>
                        <input type="checkbox" checked={termsAccepted} onChange={(event) => { setTermsAccepted(event.target.checked); clearFieldError("agreements"); }} />
                        <span>[필수] <Link href="/terms" target="_blank" rel="noopener noreferrer" className={styles.link}>이용약관 동의</Link></span>
                      </label>
                      <label className={styles.checkRow}>
                        <input type="checkbox" checked={privacyAccepted} onChange={(event) => { setPrivacyAccepted(event.target.checked); clearFieldError("agreements"); }} />
                        <span>[필수] <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className={styles.link}>개인정보 수집 및 이용 동의</Link></span>
                      </label>
                    </div>
                    {fieldErrors.agreements ? <p id="auth-agreements-error" role="alert" className={styles.fieldError}>{fieldErrors.agreements}</p> : null}
                  </div>
                ) : null}

                {error ? <p className={styles.errorBox} role="alert">{error}</p> : null}
                {message ? <p className={styles.noticeBox} role="status">{message}</p> : null}
                <button type="submit" className={styles.yellowButton} disabled={isSubmitting || signingUp}>
                  {isSubmitting || signingUp ? "처리 중..." : isSignup ? (selectedProductIntent ? "가입하고 결제하러 가기" : "가입하기") : (selectedProductIntent ? "로그인하고 결제하러 가기" : "로그인")}
                </button>
              </form>

              {!isSignup ? (
                <>
                  <div className={styles.buttonPair}>
                    <button type="button" className={styles.smallButton} aria-expanded={isFindAccountOpen} onClick={() => { setIsFindAccountOpen((value) => !value); setError(""); }}>아이디 찾기</button>
                    <button type="button" className={styles.smallButton} onClick={handlePasswordReset} disabled={isResettingPassword}>{isResettingPassword ? "발송 중..." : "비밀번호 찾기"}</button>
                  </div>
                  {isFindAccountOpen ? (
                    <div className={styles.editBox}>
                      <h2>아이디 찾기</h2>
                      <div className={styles.fields}>
                        <label><span className={styles.label}>가입할 때 적은 이름</span><input className={styles.input} value={findAccountName} onChange={(event) => setFindAccountName(event.target.value)} autoComplete="name" /></label>
                        <label><span className={styles.label}>가입할 때 적은 휴대폰 번호</span><input className={styles.input} type="tel" value={findAccountPhone} onChange={(event) => setFindAccountPhone(event.target.value)} autoComplete="tel" /></label>
                        <button type="button" className={styles.blueButton} onClick={handleAccountFind} disabled={isFindingAccount}>{isFindingAccount ? "확인 중..." : "아이디 확인"}</button>
                      </div>
                      {findAccountMaskedEmails.length > 0 ? (
                        <div className={styles.noticeBox}><strong>가입된 아이디</strong><ul>{findAccountMaskedEmails.map((maskedEmail) => <li key={maskedEmail}>{maskedEmail}</li>)}</ul></div>
                      ) : null}
                    </div>
                  ) : null}
                </>
              ) : null}
            </section>
            {selectedProductIntent ? <p><Link href="/courses/" className={styles.link}>다른 교육 고르기</Link></p> : null}
          </>
        )}
      </div>
    </main>
  );
}

function AuthField({ field, label, hint, error, children }: { field: Field; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={"auth-" + field} className={styles.label}>{label}</label>
      {children}
      {error ? <p id={`auth-${field}-error`} role="alert" className={styles.fieldError}>{error}</p> : hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}

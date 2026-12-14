"use client";

import Link from "next/link";
import { buttonClass } from "@/app/components/ui/button-styles";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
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
import NaverSignupConsent from "@/app/components/analytics/naver-signup-consent";
import { policyVersions } from "@/lib/legal/policy-versions";
import NaverLoginButton from "@/app/components/naver-login-button";
import AccountWithdrawal from "@/app/components/account-withdrawal";
import {
  formatApplicationKrw,
  getApplicationCategory,
  getApplicationProduct,
} from "@/lib/course/application-products";

type AuthMode = "signup" | "login";
const modeCopy = {
  signup: {
    eyebrow: "Member Registration",
    title: "수강 시작 전, 출력문서에 들어갈 정보를 정확히 등록해 주세요",
    intro:
      "실명과 생년월일은 수료증과 제공 자료 등 출력문서에 들어가는 정보입니다. 가입 후 결제와 발급 과정에서는 이 정보가 그대로 사용됩니다.",
    benefits: [
      "등록 정보는 출력문서에 그대로 사용됩니다.",
      "회원가입 후 바로 강의실 이용이 가능합니다.",
      "이름과 생년월일은 정확하게 입력해 주세요.",
    ],
    submitLabel: "회원가입",
    helperTitle: "등록 안내",
    helperBody: "출력문서에 들어갈 이름과 생년월일을 정확히 입력하면 결제와 발급 흐름으로 이어집니다.",
  },
  login: {
    eyebrow: "Member Login",
    title: "로그인 후 바로 강의실과 수료증 발급 흐름을 이용할 수 있습니다",
    intro:
      "이미 가입한 회원은 로그인 후 강의실, 내 수강현황, 수료증 발급 화면으로 이동할 수 있습니다.",
    benefits: [
      "로그인 후 즉시 수강을 시작할 수 있습니다.",
      "저장된 정보로 수료증 발급 흐름이 연결됩니다.",
      "이름과 생년월일은 정확하게 입력해 주세요.",
    ],
    submitLabel: "로그인",
    helperTitle: "이용 안내",
    helperBody: "로그인한 계정은 강의실 입장과 수료증 발급 흐름을 바로 이용할 수 있습니다.",
  },
} as const;

const mainPath = "/";
const signupDefaultMessage = "필수 정보 등록 후 바로 회원가입을 진행할 수 있습니다.";

// The intro renders in the PC column and again in the mobile column (one is hidden by CSS),
// so only the PC copy is the page's H1; the others use H2 with identical styling.
function AuthPromotionIntro({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  return (
    <div>
      <Link href="/" className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#173968]">RESET EDU CENTER</Link>
      <Heading className="mt-4 break-keep tracking-[-0.035em] text-[#102A43]">
        <span className="block text-[27px] font-extrabold leading-[1.3] lg:text-[37px] lg:leading-[1.24]">수료증은 한 장.</span>
        <span className="mt-1 block text-[27px] font-extrabold leading-[1.3] text-[#173968] lg:text-[37px] lg:leading-[1.24]">재범방지 노력은 그 이상.</span>
      </Heading>
      <p className="mt-5 break-keep text-[15px] font-bold leading-6 text-[#334155] lg:text-[18px] lg:leading-[1.5]">
        <strong className="font-extrabold text-[#173968]">양형자료</strong>, 단순한 교육이수 기록에서 끝내지 마세요.
      </p>
      <p className="mt-3 max-w-[500px] break-keep text-sm font-medium leading-[1.65] text-[#475569] lg:text-[15px] lg:leading-[1.7]">
        리셋재범방지교육센터는 사건유형별 재범방지교육부터 <strong className="font-bold text-[#173968]">재발방지계획서</strong>, <strong className="font-bold text-[#173968]">실천계획서</strong>, <strong className="font-bold text-[#173968]">서약서</strong>까지 제공합니다. 실제 교육이수 사실과 재범방지를 위한 구체적인 계획을 <strong className="font-bold text-[#173968]">양형자료</strong>로 준비할 수 있습니다.
      </p>
    </div>
  );
}

const promotionPoints = [
  {
    number: "01",
    title: "수료증만 제공하지 않습니다.",
    body: <><strong className="font-bold text-[#173968]">교육 수료증에 더해 재발방지계획서·실천계획서·재범방지 서약서</strong>까지. 작성 예시문과 참고자료를 제공하여 본인의 상황에 맞는 양형자료를 준비할 수 있습니다.</>,
  },
  {
    number: "02",
    title: "교육이수의 깊이가 다릅니다.",
    body: <>심화이수과정에서는 <strong className="font-bold text-[#173968]">인지행동기반 재범방지교육 이수증·준법의식교육 수료증</strong>과 <strong className="font-bold text-[#173968]">교육이수 상세내역서</strong>까지 추가로 제공합니다.</>,
  },
  {
    number: "03",
    title: "필요한 경우, 전문가의 의견까지 담습니다.",
    body: <>심리상담 종합과정에서는 실제 개별 상담을 진행하고, 상담내용을 토대로 <strong className="font-bold text-[#173968]">맞춤형 심리상담의견서와 기관탄원서</strong>를 작성합니다.</>,
  },
] as const;

function AuthPromotionDetails({ documentHref }: { documentHref: string }) {
  return (
    <div>
      <ol className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
        {promotionPoints.map((point) => (
          <li key={point.number} className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 py-4 lg:grid-cols-[36px_minmax(0,1fr)] lg:gap-4 lg:py-[18px]">
            <span className="pt-0.5 text-xs font-extrabold text-[#176B68] lg:text-[13px]">{point.number}</span>
            <div>
              <h2 className="break-keep text-[15px] font-extrabold leading-6 text-[#102A43] lg:text-[17px]">{point.title}</h2>
              <p className="mt-1.5 break-keep text-[13px] leading-[1.6] text-[#475569] lg:text-sm lg:leading-[1.65]">{point.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <aside className="mt-5 rounded-lg border-l-[3px] border-[#173968] bg-[#EEF4FB] px-4 py-3.5">
        <p className="break-keep text-sm font-extrabold leading-6 text-[#173968] lg:text-[15px]">어떤 양형자료를 받는지, 결제 전에 직접 확인하세요.</p>
        <p className="mt-1 break-keep text-[13px] leading-[1.6] text-[#475569]">리셋재범방지교육센터는 실제 제공서류의 예시를 홈페이지에 공개하고 있습니다.</p>
        <Link href={documentHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex text-[13px] font-bold text-[#A87937] underline decoration-[#A87937]/40 underline-offset-4">실제 제공자료 보기 →</Link>
      </aside>

      <p className="mt-4 break-keep text-xs font-semibold leading-[1.5] text-[#64748B] lg:text-[13px]">온라인 즉시 수강 · 과정별 양형자료 제공 · 기본 49,000원부터</p>
    </div>
  );
}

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
  "이 이메일은 네이버 간편로그인으로 이미 가입되어 있습니다. 같은 아이디로 계정이 두 개 생기지 않도록 아래 '네이버로 로그인' 버튼으로 로그인해 주세요.";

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
  // such as //example.com can become an external redirect in browser APIs.
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : null;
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

function getSelectedProductSummary(product: { planId?: string; id: string }) {
  if (product.planId === "counseling" || product.id.includes("counseling")) {
    return "심화이수과정 전체 포함 + 개별 상담 및 상담 관련 제공자료";
  }
  if (product.planId === "advanced" || product.planId === "premium" || product.id.includes("advanced") || product.id.includes("premium")) {
    return "기본 수료과정 전체 포함 + 추가 교육이수 자료";
  }
  return "온라인 교육 + 수료증 및 기본 제공자료";
}

function getAuthErrorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code) : "";
}

function getAuthErrorMessage(error: unknown, fallback = "요청 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.") {
  const code = getAuthErrorCode(error);

  switch (code) {
    case "auth/too-many-requests":
      return "Firebase 보안 제한으로 요청이 잠시 차단되었습니다. 10~30분 후 다시 시도하고, 계속 반복되면 다른 네트워크에서 시도하거나 고객센터에 문의해 주세요.";
    case "auth/email-already-in-use":
      return "이미 가입된 이메일입니다. 로그인하거나 비밀번호 찾기를 이용해 주세요.";
    case "auth/invalid-email":
      return "이메일 형식이 올바르지 않습니다.";
    case "auth/weak-password":
      return "비밀번호는 8자 이상으로 입력해 주세요.";
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "비밀번호가 올바르지 않습니다.";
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

function isAuthError(error: unknown, expectedCode: string) {
  return getAuthErrorCode(error) === expectedCode;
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
  const copy = modeCopy[mode];
  const isSignup = mode === "signup";
  const nextPath = resolveAuthNextPath(nextPathProp);
  const selectedProductIntent = useMemo(() => getSelectedProductIntent(nextPath), [nextPath]);
  const loginHref = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";
  const signupHref = nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup";
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StoredUserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [realName, setRealName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [message, setMessage] = useState("회원 계정 화면을 준비하는 중입니다.");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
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
        setLoading(true);
        setAuthUser(user);
        setError("");

        if (!user) {
          setProfile(null);
          setLoading(false);
          setMessage(mode === "signup" ? signupDefaultMessage : "로그인 후 바로 강의실과 수료증 발급 흐름을 이용할 수 있습니다.");
          return;
        }

        try {
          const storedProfile = await getUserProfile(user.uid);
          setProfile(storedProfile);
          setEmail(user.email ?? storedProfile?.email ?? "");
          setRealName(storedProfile?.realName ?? storedProfile?.fullName ?? user.displayName ?? "");
          setDateOfBirth(storedProfile?.dateOfBirth ?? storedProfile?.birthDate ?? "");
          setPhoneNumber(storedProfile?.phoneNumber ?? storedProfile?.phone ?? user.phoneNumber ?? "");
          const certificateIdentity = getCertificateIdentity(storedProfile);
          setMessage(
            certificateIdentity.isLocked
              ? "저장된 회원정보를 수정하면 생년월일과 연락처는 발급 문서에 최신 정보로 반영됩니다."
              : "수강을 시작할 준비가 되었습니다. 강의실과 발급 기능을 바로 이용할 수 있습니다."
          );
        } catch (loadError) {
          console.error(loadError);
          setProfile(null);
          setMessage("회원 정보를 불러오지 못했습니다.");
          setError(loadError instanceof Error ? loadError.message : "회원 정보를 불러오는 중 오류가 발생했습니다.");
        } finally {
          setLoading(false);
        }
      });
    } catch (initError) {
      console.error(initError);
      setLoading(false);
      setAuthUser(null);
      setProfile(null);
      setMessage("인증 서비스를 초기화하지 못했습니다.");
      setError(initError instanceof Error ? initError.message : "Firebase 인증 설정을 확인해 주세요.");
    }

    return () => unsubscribe();
  }, [mode]);

  useEffect(() => {
    if (mode !== "login" || !nextPath || !authUser) {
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
    startSubmitTransition(async () => {
      try {
        if (!email.trim()) {
          throw new Error("이메일을 입력해 주세요.");
        }
        if (password.length < 8) {
          throw new Error("비밀번호는 8자 이상이어야 합니다.");
        }
        if (password !== passwordConfirm) {
          throw new Error("비밀번호 확인이 일치하지 않습니다.");
        }
        if (!realName.trim()) {
          throw new Error("출력문서에 들어갈 실명을 입력해 주세요.");
        }
        const normalizedDateOfBirth = normalizeDateOfBirthInput(dateOfBirth);
        const normalizedPhoneNumber = normalizePhoneNumberInput(phoneNumber);
        if (!isValidDateOfBirth(normalizedDateOfBirth)) {
          throw new Error("생년월일을 19900101 또는 1990-01-01 형식으로 정확히 입력해 주세요.");
        }
        if (!isValidPhoneNumberInput(normalizedPhoneNumber)) {
          throw new Error("연락처를 01000000000 또는 010-0000-0000 형식으로 정확히 입력해 주세요.");
        }
        setDateOfBirth(normalizedDateOfBirth);
        setPhoneNumber(normalizedPhoneNumber);
        if (!isSignupConsentComplete) {
          throw new Error("필수 약관과 개인정보 수집·이용 동의에 모두 체크해 주세요.");
        }

        if (!isValidEmailAddress(email)) {
          throw new Error("올바른 이메일 주소를 입력해 주세요.");
        }

        if (await isNaverMemberEmail(email)) {
          throw new Error(NAVER_MEMBER_EMAIL_MESSAGE);
        }

        const { auth } = getFirebaseServices();
        const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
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
          throw new Error("회원정보 저장에 실패했습니다. 생년월일과 연락처가 저장되지 않아 가입을 완료할 수 없습니다.");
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
        trackEvent("sign_up", { method: "password" });
        trackNaverSignup();
        setProfile(storedProfile ?? fallbackProfile);
        setPassword("");
        setPasswordConfirm("");
        setTermsAccepted(false);
        setPrivacyAccepted(false);
        setMessage(nextPath ? "회원가입이 완료되었습니다. 선택한 상품으로 돌아갑니다." : "회원가입이 완료되었습니다. 메인 화면으로 이동합니다.");
        router.replace(nextPath || mainPath);
      } catch (submitError) {
        console.error(submitError);
        setError(getAuthErrorMessage(submitError));
      }
    });
  };

  const handleLogin = () => {
    setError("");
    startSubmitTransition(async () => {
      try {
        if (!email.trim() || !password) {
          throw new Error("이메일과 비밀번호를 입력해 주세요.");
        }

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
        setPasswordConfirm("");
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
          throw new Error("비밀번호 재설정을 위해 이메일을 먼저 입력해 주세요.");
        }

        const { auth } = getFirebaseServices();
        await sendPasswordResetEmail(auth, email.trim(), { url: `${getAppOrigin()}/login` });
        setMessage("비밀번호 재설정 메일을 보냈습니다. 메일함을 확인해 주세요.");
      } catch (resetError) {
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
  const certificateIdentity = getCertificateIdentity(profile);
  const profileReady = Boolean(certificateIdentity.realName) && Boolean(certificateIdentity.dateOfBirth);
  const isVerified = true;

  return (
    <main className="min-h-screen bg-[#eef2f7] text-[#10213f]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <section className="hidden bg-[#F7F9FC] px-9 py-10 lg:block xl:px-11 xl:py-11">
          <div className="mx-auto flex min-h-full max-w-[540px] flex-col justify-center">
            <AuthPromotionIntro heading="h1" />
            <div className="mt-7">
              <AuthPromotionDetails documentHref="/#desktop-document-gallery" />
            </div>
          </div>
        </section>

        <section className={`flex min-w-0 flex-col items-center px-[18px] sm:px-6 lg:min-h-screen lg:px-6 xl:px-8 ${isSignup ? "py-4 lg:justify-start lg:py-5" : "py-6 lg:justify-center lg:py-6"}`}>
          {!isSignup ? (
            <div className="w-full max-w-[680px] lg:hidden">
              <AuthPromotionIntro />
            </div>
          ) : null}
          {/* Signup: no inner scroll box on PC, so the whole form and its button are on the page. */}
          <div className={`w-full max-w-[680px] rounded-[1.5rem] border border-[#dbe3ef] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.1)] sm:rounded-[2rem] xl:max-w-[760px] ${isSignup ? "px-4 py-4 sm:px-7 sm:py-6" : "px-4 py-5 sm:px-7 sm:py-7 lg:max-h-[calc(100vh-36px)] lg:overflow-y-auto"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-[11px] font-semibold uppercase tracking-[0.26em] text-[#8b6a33] ${isSignup ? "hidden" : ""}`}>{copy.eyebrow}</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#0f172a] sm:text-[1.85rem] sm:tracking-[-0.04em]">
                  {authUser ? `${displayName} 님` : mode === "signup" ? "회원가입" : "로그인"}
                </h2>
              </div>
              <Link href="/" className={buttonClass("primary", "sm", "rounded-full px-4 text-xs font-bold !text-white hover:!text-white")}>
                홈으로
              </Link>
            </div>
            {notice ? (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold leading-7 text-amber-950">{notice}</div>
            ) : null}

            {!authUser && selectedProductIntent ? (
              <aside className="mt-4 rounded-xl border border-[#DCE5EF] bg-[#F5F8FC] px-4 py-4 sm:px-[18px]" aria-label="선택하신 교육과정">
                <p className="text-xs font-semibold text-slate-500">선택하신 교육과정</p>
                <div className="mt-2 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-keep text-base font-bold text-slate-950">{selectedProductIntent.category.title}</p>
                    <p className="mt-1 break-keep text-[15px] font-bold text-[#173968]">{selectedProductIntent.product.title}</p>
                  </div>
                  <p className="shrink-0 text-[22px] font-extrabold leading-none text-[#173968]">{formatApplicationKrw(selectedProductIntent.product.price)}</p>
                </div>
                <p className="mt-3 break-keep text-[13px] leading-5 text-slate-600">{getSelectedProductSummary(selectedProductIntent.product)}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE5EF] pt-3 text-xs">
                  <p className="font-semibold text-slate-600">{mode === "signup" ? "가입" : "로그인"} 후 선택한 과정의 결제 단계로 이동합니다.</p>
                  <Link href="/courses" className="font-semibold text-[#173968] underline underline-offset-4">다른 교육과정 선택하기</Link>
                </div>
              </aside>
            ) : null}


            {loading ? (
              <p className="mt-3 text-sm leading-7 text-slate-500">회원 상태를 확인하는 중입니다.</p>
            ) : isSignup && !authUser && message === signupDefaultMessage ? null : (
              <div className="keep-korean mt-4 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-7 text-blue-900 sm:text-[15px]">
                {message}
              </div>
            )}

            {!authUser ? (
              <div className={isSignup ? "mt-4 space-y-3" : "mt-6 space-y-4"}>
                <div className={`grid-cols-2 rounded-full bg-[#eef3fa] p-1 text-sm font-semibold text-slate-600 ${isSignup ? "hidden" : "grid"}`}>
                  <Link href={loginHref} className={`rounded-full px-4 py-2 text-center transition ${mode === "login" ? "bg-white text-slate-950 shadow-sm" : "text-slate-700 hover:bg-white hover:text-slate-950"}`}>
                    로그인
                  </Link>
                  <Link href={signupHref} className={`rounded-full px-4 py-2 text-center transition ${mode === "signup" ? "bg-white text-slate-950 shadow-sm" : "text-slate-700 hover:bg-white hover:text-slate-950"}`}>
                    회원가입
                  </Link>
                </div>

                <NaverLoginButton nextPath={nextPath} mode={isSignup ? "signup" : "login"} />

                {isSignup ? (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-4">
                    <label className="block min-w-0 space-y-1 text-sm text-slate-700">
                      <span className="font-semibold">실명</span>
                      <input
                        value={realName}
                        onChange={(event) => setRealName(event.target.value)}
                        placeholder="홍길동"
                        autoComplete="name"
                        className="w-full scroll-mb-32 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </label>
                    <label className="block min-w-0 space-y-1 text-sm text-slate-700">
                      <span className="font-semibold">생년월일 <span className="font-normal text-slate-500">(숫자 8자리)</span></span>
                      <input
                        type="text"
                        value={dateOfBirth}
                        onChange={(event) => handleDateOfBirthChange(event.target.value)}
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="19900101"
                        autoComplete="bday"
                        className="w-full scroll-mb-32 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </label>
                    <label className="block min-w-0 space-y-1 text-sm text-slate-700 col-span-2 sm:col-span-1">
                      <span className="font-semibold">연락처</span>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(event) => setPhoneNumber(event.target.value)}
                        placeholder="010-0000-0000"
                        inputMode="tel"
                        autoComplete="tel"
                        className="w-full scroll-mb-32 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </label>
                    <label className="block min-w-0 space-y-1 text-sm text-slate-700 col-span-2 sm:col-span-1">
                      <span className="font-semibold">이메일 <span className="font-normal text-slate-500">(아이디)</span></span>
                      <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="name@example.com"
                        inputMode="email"
                        autoComplete="email"
                        className="w-full scroll-mb-32 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </label>
                    <label className="block min-w-0 space-y-1 text-sm text-slate-700">
                      <span className="font-semibold">비밀번호</span>
                      <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="8자 이상"
                        autoComplete="new-password"
                        className="w-full scroll-mb-32 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </label>
                    <label className="block min-w-0 space-y-1 text-sm text-slate-700">
                      <span className="font-semibold">비밀번호 확인</span>
                      <input
                        type="password"
                        value={passwordConfirm}
                        onChange={(event) => setPasswordConfirm(event.target.value)}
                        placeholder="한 번 더 입력"
                        autoComplete="new-password"
                        className="w-full scroll-mb-32 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </label>
                    <p className="col-span-2 break-keep text-xs leading-5 text-slate-500">실명과 생년월일은 수료증 등 출력문서에 그대로 들어갑니다.</p>
                  </div>
                ) : (
                  <>
                <label className="block space-y-2 text-sm text-slate-700">
                  <span className="font-medium">이메일</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                  />
                </label>
                <label className="block space-y-2 text-sm text-slate-700">
                  <span className="font-medium">비밀번호</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="비밀번호 입력"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                  />
                </label>
                  </>
                )}

                {mode === "login" ? (
                  <div className="space-y-4">
                    <div className="flex flex-col items-start justify-between gap-3 text-sm sm:flex-row sm:items-center">
                      <label className="flex items-center gap-2 text-slate-600">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(event) => setRememberMe(event.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 accent-[#1f4b8f]"
                        />
                        <span>자동 로그인</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setIsFindAccountOpen((value) => !value);
                            setError("");
                          }}
                          className="font-semibold text-indigo-700 transition hover:text-slate-950"
                        >
                          아이디 찾기
                        </button>
                        <button
                          type="button"
                          onClick={handlePasswordReset}
                          disabled={isResettingPassword}
                          className="font-semibold text-indigo-700 transition hover:text-slate-950 disabled:cursor-not-allowed disabled:text-gray-800 disabled:opacity-100"
                        >
                          {isResettingPassword ? "발송 중..." : "비밀번호 찾기"}
                        </button>
                      </div>
                    </div>

                    {isFindAccountOpen ? (
                      <div className="rounded-[1.5rem] border border-slate-200 bg-[#f8fafc] p-5">
                        <p className="text-sm font-semibold text-slate-900">아이디 찾기</p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <input
                            value={findAccountName}
                            onChange={(event) => setFindAccountName(event.target.value)}
                            placeholder="가입 시 입력한 실명"
                            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                          />
                          <input
                            type="tel"
                            value={findAccountPhone}
                            onChange={(event) => setFindAccountPhone(event.target.value)}
                            placeholder="가입 시 입력한 연락처"
                            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleAccountFind}
                          disabled={isFindingAccount}
                          className={buttonClass("secondary", "sm", "mt-3 w-full rounded-2xl px-4 disabled:opacity-100")}
                        >
                          {isFindingAccount ? "확인 중..." : "아이디 확인"}
                        </button>
                        {findAccountMaskedEmails.length > 0 ? (
                          <div className="mt-4 rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm text-slate-700">
                            <p className="font-semibold text-slate-900">가입된 아이디</p>
                            <ul className="mt-2 space-y-1">
                              {findAccountMaskedEmails.map((maskedEmail) => (
                                <li key={maskedEmail}>{maskedEmail}</li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {isSignup ? (
                  <div className="rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3">
                    <label className="flex cursor-pointer items-center gap-3 border-b border-slate-200 pb-2.5 text-[15px] font-bold text-slate-900">
                      <input
                        type="checkbox"
                        checked={isSignupConsentComplete}
                        onChange={(event) => {
                          setTermsAccepted(event.target.checked);
                          setPrivacyAccepted(event.target.checked);
                        }}
                        className="h-5 w-5 shrink-0 accent-[#1f4b8f]"
                      />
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
                ) : null}

                <div className={isSignup ? "sticky bottom-0 z-10 -mx-4 bg-white/95 px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none" : ""}>
                  <button
                    type="button"
                    onClick={mode === "signup" ? handleSignup : handleLogin}
                    disabled={loading || isSubmitting || (mode === "signup" && !isSignupConsentComplete)}
                    className={buttonClass("primary", "md", `w-full rounded-2xl px-5 font-semibold !text-white hover:!text-white disabled:opacity-100 ${isSignup ? "min-h-[54px] text-[17px] font-bold" : ""}`)}
                  >
                    {isSubmitting ? "처리 중..." : isSignup ? "회원가입하고 바로 시작하기" : copy.submitLabel}
                  </button>
                  {isSignup && !isSignupConsentComplete ? <p className="mt-1.5 text-center text-xs font-semibold text-slate-500">필수 약관에 동의하면 가입 버튼이 활성화됩니다.</p> : null}
                </div>

                <p className="text-center text-sm text-slate-500">
                  {mode === "login" ? "아직 회원이 아니신가요? " : "이미 회원이신가요? "}
                  <Link href={mode === "login" ? signupHref : loginHref} className="font-semibold text-indigo-700 hover:text-slate-950">
                    {mode === "login" ? "회원가입" : "로그인"}
                  </Link>
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="rounded-[1.5rem] border border-slate-200 bg-[#f8fafc] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">계정 상태</p>
                      <p className="mt-2 text-sm leading-7 text-slate-600">
                        이메일: {authUser.email || "없음"}
                        <br />
                        인증 상태: {isVerified ? "인증 완료" : "인증 대기"}
                      </p>
                    </div>
                    <span className={`rounded-full px-4 py-2 text-xs font-semibold ${isVerified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                      {isVerified ? "ACTIVE" : "VERIFY EMAIL"}
                    </span>
                  </div>
                </div>

                {certificateIdentity.isLocked ? (
                  <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 text-sm text-slate-600">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8b6a33]">수료증 기준 정보 잠금</p>
                    <p className="mt-3 leading-7">아래 정보가 저장되어 있어도 생년월일과 연락처를 수정 저장하면 발급 문서에는 최신 회원정보가 우선 적용됩니다.</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-3">발급 기준 실명: {certificateIdentity.realName}</div>
                      <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-3">발급 기준 생년월일: {certificateIdentity.dateOfBirth}</div>
                    </div>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-2 text-sm text-slate-700">
                    <span className="font-medium">실명</span>
                    <input
                      value={realName}
                      onChange={(event) => setRealName(event.target.value)}
                      placeholder="홍길동"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                    />
                  </label>
                  <label className="space-y-2 text-sm text-slate-700">
                    <span className="font-medium">생년월일</span>
                    <input
                      type="text"
                      value={dateOfBirth}
                      onChange={(event) => handleDateOfBirthChange(event.target.value)}
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="19900101"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                    />
                  </label>
                  <label className="space-y-2 text-sm text-slate-700 sm:col-span-2">
                    <span className="font-medium">연락처</span>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      placeholder="010-0000-0000"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                    />
                  </label>
                </div>

                <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-3">저장된 실명: {profile?.realName || profile?.fullName || "아직 없음"}</div>
                  <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-3">저장된 생년월일: {profile?.dateOfBirth || profile?.birthDate || "아직 없음"}</div>
                  <div className="rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-3 sm:col-span-2">저장된 연락처: {profile?.phoneNumber || profile?.phone || "아직 없음"}</div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleProfileSave}
                    disabled={isSavingProfile}
                    className={buttonClass("primary", "md", "rounded-2xl px-5 disabled:opacity-100")}
                  >
                    {isSavingProfile ? "저장 중..." : "정보 저장"}
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isRefreshingVerification}
                    className={buttonClass("secondary", "md", "rounded-2xl px-5 disabled:opacity-100")}
                  >
                    로그아웃
                  </button>
                </div>

                <div className="rounded-[1.5rem] border border-slate-200 bg-[#f8fafc] p-5">
                  <p className="text-sm font-semibold text-slate-900">비밀번호 변경</p>
                  <p className="mt-2 text-xs leading-6 text-slate-500">이메일 비밀번호 계정은 현재 비밀번호 확인 후 즉시 변경됩니다. 소셜 로그인 계정은 재설정 메일로 안내됩니다.</p>
                  <div className="mt-4 grid gap-3">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      placeholder="현재 비밀번호"
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        placeholder="새 비밀번호 8자 이상"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                      <input
                        type="password"
                        value={newPasswordConfirm}
                        onChange={(event) => setNewPasswordConfirm(event.target.value)}
                        placeholder="새 비밀번호 확인"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#1f4b8f] focus:ring-4 focus:ring-[#1f4b8f]/12"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handlePasswordChange}
                      disabled={isUpdatingPassword}
                      className={buttonClass("secondary", "md", "rounded-2xl px-5 disabled:opacity-100")}
                    >
                      {isUpdatingPassword ? "변경 중..." : "비밀번호 변경"}
                    </button>
                  </div>
                </div>

                {profileReady && isVerified ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Link
                      href="/dashboard"
                      className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#d3ad62_0%,#f0cb85_100%)] px-5 py-3 text-sm font-bold text-black shadow-[0_12px_24px_rgba(164,126,54,0.18)] transition hover:-translate-y-0.5 hover:brightness-105"
                    >
                      내 수강현황 보기
                    </Link>
                    <Link
                      href="/course-room/?v=202607161010"
                      className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-[#10213f] bg-[linear-gradient(135deg,#10213f_0%,#284b84_100%)] px-5 py-3 text-sm font-bold !text-white shadow-[0_12px_24px_rgba(16,33,63,0.18)] transition hover:-translate-y-0.5 hover:!text-white hover:brightness-105"
                    >
                      내 강의실 열기
                    </Link>
                  </div>
                ) : null}

                <AccountWithdrawal user={authUser} />
              </div>
            )}

            {error ? <div className="keep-korean mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-7 text-red-800 sm:text-[15px]">{error}</div> : null}
          </div>
          <div className="mt-7 w-full max-w-[680px] lg:hidden">
            {isSignup ? <div className="mb-6"><AuthPromotionIntro /></div> : null}
            <AuthPromotionDetails documentHref="/#mobile-documents" />
          </div>
        </section>
      </div>
    </main>
  );
}

function certificateIdentityForMemo(profile: StoredUserProfile | null) {
  return getCertificateIdentity(profile);
}

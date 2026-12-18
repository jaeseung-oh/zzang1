"use client";

import * as PortOne from "@portone/browser-sdk/v2";
import PrisonApplicationFields, { usePrisonCourses, type PrisonApplicationFieldsValue } from "@/app/components/prison-application-fields";
import { normalizePrisonApplication } from "@/lib/prison/workflow";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { defaultCourse, getCourseDefinition, getCourseModules } from "@/lib/course/catalog";
import { duiPreventionCourseProduct, formatKrw } from "@/lib/course/product";
import { applicationCourseCategories, counselingEvaluationNoticeText, counselingNoticeText, duiDocumentsApplicationProduct, formatApplicationKrw, getApplicationCategory, getApplicationProduct, getUpsellProductForCheckout, isCounselingProductId, type ApplicationProduct } from "@/lib/course/application-products";
import { getCertificateIdentity, getUserProfile } from "@/lib/firebase/user-profile";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { isNaverMemberUid } from "@/lib/auth/naver-login";
import { paymentConfig } from "@/lib/payment/config";
import { getPrisonConfirmUrl } from "@/lib/prison/api";
import { getVerifiedUserEnrollments, isEnrollmentActive, type EnrollmentRecord } from "@/lib/course/enrollment-service";
import { buttonClass } from "@/app/components/ui/button-styles";
import { trackBeginCheckout, trackEvent } from "@/lib/analytics/ga";
import { getStoredAttributionParams, readStoredAttribution } from "@/lib/marketing/attribution";
import { siteInfo } from "@/lib/site-info";
import { policyVersions } from "@/lib/legal/policy-versions";
import { familyRelations } from "@/lib/course/family-education";

const appOrigin = paymentConfig.siteUrl;
const defaultCheckoutProduct = duiDocumentsApplicationProduct;
const paymentSupportMessage = `결제 실패 시 언제든 고객센터 ${siteInfo.supportPhone}로 연락주시면 즉시 조치해드리겠습니다.`;

const CARD_APPROVAL_DELAY_MESSAGE =
  `안녕하세요. 리셋 재범방지교육센터입니다.\n\n결제 과정에서 카드 승인 후 수강권 반영이 지연된 것으로 확인됩니다.\n중복 결제는 하지 말아주시고, 승인 문자 또는 결제 시각을 보내주시면 확인 후 수강권을 즉시 반영해드리겠습니다.\n\n문제가 계속되면 고객센터 ${siteInfo.supportPhone}로 연락주시면 즉시 조치해드리겠습니다.\n\n이용에 불편을 드려 죄송합니다.`;

type PortOnePaymentResponse = Awaited<ReturnType<typeof PortOne.requestPayment>>;
type CheckoutPaymentMethod = "card" | "transfer" | "virtualAccount" | "kakaopay";
import { rememberNaverCheckout, trackNaverBeginCheckout } from "@/lib/analytics/naver";

type PortOnePayMethod = "CARD" | "TRANSFER" | "VIRTUAL_ACCOUNT" | "EASY_PAY";
type CheckoutPaymentTarget = { categoryId: string; product: ApplicationProduct };

const paymentMethodOptions: Array<{ id: CheckoutPaymentMethod; label: string; description: string }> = [
  { id: "card", label: "신용/체크카드", description: "카드로 바로 결제" },
  { id: "virtualAccount", label: "무통장 입금", description: "입금계좌를 발급받아 송금\n입금 확인 후 수강권이 활성화됩니다" },
  { id: "transfer", label: "실시간 계좌이체", description: "내 은행계좌에서 바로 결제" },
];

const paymentMethodLabels: Record<CheckoutPaymentMethod, string> = {
  card: "신용/체크카드",
  transfer: "실시간 계좌이체",
  virtualAccount: "무통장 입금",
  kakaopay: "카카오페이",
};

const portOnePayMethodByCheckoutMethod: Record<CheckoutPaymentMethod, PortOnePayMethod> = {
  card: "CARD",
  transfer: "TRANSFER",
  virtualAccount: "VIRTUAL_ACCOUNT",
  kakaopay: "EASY_PAY",
};

function paymentMethodButtonClass(isSelected: boolean, isUnavailable: boolean) {
  const stateClass = isSelected ? "border-[#10213f] bg-[#eef3f8] shadow-[0_10px_22px_rgba(16,33,63,0.10)]" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50";
  const availabilityClass = isUnavailable ? "cursor-not-allowed opacity-50" : "";
  return `flex min-h-14 items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition sm:min-h-[5.75rem] sm:gap-4 sm:rounded-2xl sm:border-2 sm:px-4 sm:py-4 ${stateClass} ${availabilityClass}`;
}

function MobileAgreement({ id, checked, onChange, title, children, accent = false }: { id: string; checked: boolean; onChange: (checked: boolean) => void; title: string; children: ReactNode; accent?: boolean }) {
  return (
    <div className={`rounded-xl border px-3.5 py-3 ${accent ? "border-[#d3b271] bg-[#fffaf0]" : "border-slate-200 bg-slate-50"}`}>
      <div className="flex min-h-8 items-center gap-2.5">
        <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 shrink-0 accent-[#10213f]" />
        <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-sm font-black text-slate-950">{title}</label>
      </div>
      <details className="mt-1 pl-[30px]">
        <summary className="cursor-pointer text-xs font-bold text-[#2457C5]">내용 펼쳐보기</summary>
        <div className="mt-2 break-keep text-xs font-medium leading-5 text-slate-600">{children}</div>
      </details>
    </div>
  );
}

function paymentMethodIcon(method: CheckoutPaymentMethod) {
  if (method === "kakaopay") {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FEE500] text-[11px] font-black lowercase tracking-tight text-[#111111] shadow-sm">
        pay
      </span>
    );
  }

  if (method === "transfer") {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#173968] text-white shadow-sm">
        <span className="text-lg font-black">₩</span>
      </span>
    );
  }
  if (method === "virtualAccount") {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d3b271] text-[#10213f] shadow-sm">
        <span className="text-xs font-black">계좌</span>
      </span>
    );
  }

  return (
    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#10213f] shadow-sm">
      <span className="h-7 w-9 rounded-md bg-white shadow-sm">
        <span className="mt-2 block h-1.5 w-full bg-[#d3b271]" />
        <span className="ml-1 mt-1 block h-1 w-4 rounded bg-slate-300" />
      </span>
    </span>
  );
}

function paymentMethodIndicatorClass(isSelected: boolean) {
  return `ml-auto h-4 w-4 shrink-0 rounded-full border ${isSelected ? "border-[#10213f] bg-[#10213f] shadow-[inset_0_0_0_3px_white]" : "border-slate-300 bg-white"}`;
}

function getIncludeEmphasis(item: string, isAdvancedProduct: boolean, isCounselingProduct: boolean) {
  const isCounselingExtra = isCounselingProduct && (item.includes("심리상담") || item.includes("상담기관") || item.includes("종합 평가") || item.includes("유선 상담"));
  const isAdvancedExtra = isAdvancedProduct && !isCounselingExtra && (item.includes("심화이수과정 전체 포함") || item.includes("충실 준비과정 전체 포함") || item.includes("충실준비과정 전체 포함") || item.includes("인지행동") || item.includes("상세 내역서") || item.includes("소감문") || item.includes("반성문") || item.includes("준법의식") || item.includes("CBT"));
  if (isCounselingExtra) return { label: "심리상담 종합과정", className: "font-black text-[#b91c1c]", badgeClassName: "bg-[#fff1f2] text-[#b91c1c] border-[#fecdd3]" };
  if (isAdvancedExtra) return { label: "심화이수 추가", className: "font-black text-[#173968]", badgeClassName: "bg-[#eef3f8] text-[#173968] border-[#b9c8dc]" };
  return { label: "기본 수료 포함", className: "font-semibold text-slate-700", badgeClassName: "bg-white text-slate-500 border-slate-200" };
}

function createPaymentId(seed: string) {
  const randomValue = crypto.getRandomValues(new Uint32Array(1))[0]?.toString(36) || "0";
  const safeSeed = seed.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "member";
  return `pay${Date.now().toString(36)}${safeSeed}${randomValue}`.slice(0, 40);
}

function buildPaymentFailureUrl(courseId: string, code?: string, message?: string) {
  const params = new URLSearchParams({ courseId });
  if (code) params.set("code", code);
  if (message) params.set("message", message);
  return `/payment/fail?${params.toString()}`;
}

const birthDateMissingDocumentNotice = "출력서류에 생년월일이 미표시되는 경우 마이페이지-회원정보 변경에서 생년월일을 입력하여 주시기 바랍니다.";

function normalizeCheckoutErrorMessage(message?: string) {
  const raw = String(message || "");
  if (raw.includes("certificateBirthDate is not defined")) return birthDateMissingDocumentNotice;
  return raw;
}

function formatFamilyBirthDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

function isValidFamilyBirthDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 1900 && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day && date <= new Date();
}

function getCheckoutPaymentFailureMessage(method: CheckoutPaymentMethod, message?: string) {
  const normalizedMessage = normalizeCheckoutErrorMessage(message);
  if (method === "transfer") return "현재 계좌이체 결제를 이용할 수 없습니다. 잠시 후 다시 이용하거나 다른 결제수단을 선택해 주세요.";
  if (method === "virtualAccount") return normalizedMessage || "무통장 입금 계좌 발급이 완료되지 않았습니다. 잠시 후 다시 시도하거나 다른 결제수단을 선택해 주세요.";
  return normalizedMessage || "결제가 완료되지 않았습니다.";
}

export default function CheckoutContent({ prisonOnly = false }: { prisonOnly?: boolean }) {
  const router = useRouter();
  const [selectedCategoryId, setSelectedCategoryId] = useState(prisonOnly ? "prison-education" : "dui");
  const [selectedProductId, setSelectedProductId] = useState(prisonOnly ? "prison-education-basic" : defaultCheckoutProduct.id);
  const [customerUid, setCustomerUid] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerBirthDate, setBuyerBirthDate] = useState("");
  const [familyStudentName, setFamilyStudentName] = useState("");
  const [familyStudentBirthDate, setFamilyStudentBirthDate] = useState("");
  const [educationTargetName, setEducationTargetName] = useState("");
  const [familyRelation, setFamilyRelation] = useState("");
  const [familyRelationOther, setFamilyRelationOther] = useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<CheckoutPaymentMethod>("card");
  const [courseChangeOpen, setCourseChangeOpen] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const paymentSubmitLockRef = useRef(false);
  const [orderNoticeChecked, setOrderNoticeChecked] = useState(false);
  const [refundNoticeChecked, setRefundNoticeChecked] = useState(false);
  const [sensitiveInfoChecked, setSensitiveInfoChecked] = useState(false);
  const agreementsRef = useRef<HTMLDivElement>(null);
  const [showAgreementAttention, setShowAgreementAttention] = useState(false);
  const [activeEnrollment, setActiveEnrollment] = useState<EnrollmentRecord | null>(null);
  const [enrollmentCheckFailed, setEnrollmentCheckFailed] = useState(false);
  const [upsellModalOpen, setUpsellModalOpen] = useState(false);
  const upsellShownRef = useRef(false);
  const [error, setError] = useState("");
  const [checkoutSelectionValid, setCheckoutSelectionValid] = useState(false);
  const [prisonFields, setPrisonFields] = useState<PrisonApplicationFieldsValue>({});

  const selectedCategory = getApplicationCategory(selectedCategoryId) || getApplicationCategory("dui");
  const selectedProduct = getApplicationProduct(selectedCategoryId, selectedProductId) || defaultCheckoutProduct;
  const selectedCourseId = selectedProduct.courseId || duiPreventionCourseProduct.courseId;
  const selectedEntitlementCourseId = selectedProduct.canonicalCourseId || selectedCourseId;
  const selectedCourseDefinition = getCourseDefinition(selectedEntitlementCourseId) || getCourseDefinition(selectedCourseId);
  const selectedCourseTitle = selectedProduct.canonicalCourseId ? selectedProduct.title : selectedCourseDefinition?.title || (selectedProduct.courseId ? selectedProduct.title : duiPreventionCourseProduct.courseTitle);
  const selectedIsCounseling = isCounselingProductId(selectedProduct.id) || selectedProduct.planId === "counseling" || selectedProduct.planId === "family-counseling";
  const selectedIsPrison = selectedCategory?.id === "prison-education";
  const prisonCourses = usePrisonCourses(selectedIsPrison);
  const selectedIsFamily = selectedProduct.planId === "family-basic" || selectedProduct.planId === "family-practice" || selectedProduct.planId === "family-counseling";
  const familyInfoReady = !selectedIsFamily || Boolean(familyStudentName.trim() && isValidFamilyBirthDate(familyStudentBirthDate) && educationTargetName.trim() && familyRelation && (familyRelation !== "기타" || familyRelationOther.trim()));
  const familyInfo = selectedIsFamily ? { familyStudentName: familyStudentName.trim(), familyStudentBirthDate, educationTargetName: educationTargetName.trim(), familyRelation: familyRelation === "기타" ? familyRelationOther.trim() : familyRelation } : undefined;
  const selectedPaymentOrderName = selectedProduct.planId === "family-counseling" ? selectedProduct.title : selectedIsCounseling ? `${selectedCategory?.title || selectedCourseTitle} - ${selectedProduct.title}` : selectedProduct.id === "dui-cbt-advanced" ? "인지행동기반 재발방지교육 심화이수과정" : selectedCourseTitle;
  const selectedIsAdvanced = selectedIsCounseling || selectedProduct.id === "dui-cbt-advanced" || selectedProduct.id.endsWith("advanced") || selectedProduct.id.endsWith("premium") || selectedProduct.planId === "premium";
  const selectedTotalLessons = getCourseModules(selectedEntitlementCourseId).length || (selectedIsAdvanced ? 5 : 3);
  const selectedResourceLabel = selectedCourseDefinition?.outputs.join(" · ") || (selectedProduct.id === "dui-cbt-advanced" ? "수료증 · 재발방지계획서 · 음주예방실천계획서 · 음주운전 재발방지 서약서" : (selectedProduct.id === "dui-cbt-basic" || selectedProduct.id === "dui-documents") ? "수료증 · 재발방지계획서 · 음주예방실천계획서 · 음주운전 재발방지 서약서" : "수료증 · 기본 작성자료");
  const selectedChannelKey = selectedPaymentMethod === "kakaopay" ? paymentConfig.kakaoPayChannelKey : paymentConfig.kcpChannelKey;
  const selectedPaymentProvider = selectedPaymentMethod === "kakaopay" ? "portone-kakaopay-v2" : "portone-kcp-v2";
  const selectedPortOnePayMethod = portOnePayMethodByCheckoutMethod[selectedPaymentMethod];
  const hasPaymentConfig = Boolean(paymentConfig.storeId && selectedChannelKey);
  const hasActiveEnrollment = !selectedIsPrison && isEnrollmentActive(activeEnrollment);
  const selectedCategoryAvailable = selectedCategory?.status === "available";
  const checkoutDisplayTitle = selectedIsCounseling ? selectedPaymentOrderName : selectedCourseTitle;
  const checkoutButtonLabel = hasActiveEnrollment ? "이미 결제된 강의입니다" : isSubmitting ? "결제 진행 중..." : checkoutDisplayTitle + " " + formatKrw(selectedProduct.price) + " 결제하기";
  const paymentButtonDisabled = !checkoutSelectionValid || !hasPaymentConfig || !selectedCategoryAvailable || !isMember || hasActiveEnrollment || isInitializing || isSubmitting;
  const mobilePaymentButtonDisabled = hasActiveEnrollment || isInitializing || isSubmitting;
  const upsellProduct = getUpsellProductForCheckout(selectedCategoryId, selectedProduct.id);
  const isCounselingUpsell = Boolean(upsellProduct && isCounselingProductId(upsellProduct.id));

  const revealMissingAgreement = (requiresSensitiveInfo = selectedIsCounseling) => {
    const missingAgreementId = !orderNoticeChecked
      ? "mobile-order-notice"
      : !refundNoticeChecked
        ? "mobile-refund-notice"
        : requiresSensitiveInfo && !sensitiveInfoChecked
          ? "mobile-sensitive-info"
          : "";

    if (!missingAgreementId) return false;

    const focusAndRevealAgreement = () => {
      const missingAgreement = document.getElementById(missingAgreementId) as HTMLInputElement | null;
      if (!missingAgreement) return;
      missingAgreement.focus();
      missingAgreement.scrollIntoView({ behavior: "auto", block: "center", inline: "nearest" });
    };

    setError("아래 필수 동의 항목을 확인하고 체크해 주세요.");
    setShowAgreementAttention(true);
    focusAndRevealAgreement();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        focusAndRevealAgreement();
        window.setTimeout(focusAndRevealAgreement, 250);
      });
    });
    return true;
  };

  useEffect(() => {
    if (orderNoticeChecked && refundNoticeChecked && (!selectedIsCounseling || sensitiveInfoChecked)) {
      setShowAgreementAttention(false);
      setError((current) => current === "아래 필수 동의 항목을 확인하고 체크해 주세요." ? "" : current);
    }
  }, [orderNoticeChecked, refundNoticeChecked, selectedIsCounseling, sensitiveInfoChecked]);
  const checkoutPath = prisonOnly ? "/prison-education/checkout/" : "/checkout/order";
  const checkoutLoginReturnHref = `${checkoutPath}?categoryId=${encodeURIComponent(selectedCategoryId)}&productId=${encodeURIComponent(selectedProduct.id)}${selectedIsPrison && prisonFields.studyCourseId ? "&studyCourseId=" + encodeURIComponent(String(prisonFields.studyCourseId)) : ""}`;

  const getCheckoutPaymentTargetDetails = (target?: CheckoutPaymentTarget) => {
    const targetCategoryId = target?.categoryId || selectedCategoryId;
    const targetProduct = target?.product || selectedProduct;
    const targetCategory = getApplicationCategory(targetCategoryId) || selectedCategory;
    const targetCourseId = targetProduct.courseId || duiPreventionCourseProduct.courseId;
    const targetEntitlementCourseId = targetProduct.canonicalCourseId || targetCourseId;
    const targetCourseDefinition = getCourseDefinition(targetEntitlementCourseId) || getCourseDefinition(targetCourseId);
    const targetCourseTitle = targetProduct.canonicalCourseId ? targetProduct.title : targetCourseDefinition?.title || (targetProduct.courseId ? targetProduct.title : duiPreventionCourseProduct.courseTitle);
    const targetIsCounseling = isCounselingProductId(targetProduct.id) || targetProduct.planId === "counseling" || targetProduct.planId === "family-counseling";
    const targetPaymentOrderName = targetProduct.planId === "family-counseling" ? targetProduct.title : targetIsCounseling ? `${targetCategory?.title || targetCourseTitle} - ${targetProduct.title}` : targetProduct.id === "dui-cbt-advanced" ? "인지행동기반 재발방지교육 심화이수과정" : targetCourseTitle;
    return {
      categoryId: targetCategoryId,
      product: targetProduct,
      courseId: targetCourseId,
      entitlementCourseId: targetEntitlementCourseId,
      courseTitle: targetCourseTitle,
      paymentOrderName: targetPaymentOrderName,
    };
  };

  const getStoredAttribution = () => readStoredAttribution() || {};

  const getStoredAttributionUrlParams = () => getStoredAttributionParams();

  const replaceCheckoutSelectionUrl = (categoryId: string, productId: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("categoryId", categoryId);
    params.set("productId", productId);
    const stored = getStoredAttributionUrlParams();
    Object.entries(stored).forEach(([key, value]) => { if (value && !params.has(key)) params.set(key, value); });
    window.history.replaceState(null, "", window.location.pathname + "?" + params.toString());
  };

  const handleCheckoutCategorySelect = (categoryId: string) => {
    const category = getApplicationCategory(categoryId);
    if (!category || category.status !== "available" || (prisonOnly && category.id !== "prison-education")) return;
    const nextProductId = category.defaultProductId || category.products[0]?.id || defaultCheckoutProduct.id;
    setSelectedCategoryId(category.id);
    setSelectedProductId(nextProductId);
    setCheckoutSelectionValid(true);
    setActiveEnrollment(null);
    setEnrollmentCheckFailed(false);
    setCourseChangeOpen(true);
    replaceCheckoutSelectionUrl(category.id, nextProductId);
  };

  const handleCheckoutProductSelect = (productId: string) => {
    const product = getApplicationProduct(selectedCategoryId, productId);
    if (!product) return;
    setSelectedProductId(productId);
    setCheckoutSelectionValid(true);
    trackEvent("product_select", { category: selectedCategoryId, productId: product.id, productName: product.title, price: product.price });
    setActiveEnrollment(null);
    setEnrollmentCheckFailed(false);
    replaceCheckoutSelectionUrl(selectedCategoryId, productId);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedCategoryId = prisonOnly ? "prison-education" : params.get("categoryId") || params.get("category") || "";
    const requestedProductParam = params.get("productId");
    const studyCourseId = params.get("studyCourseId");
    if (studyCourseId) setPrisonFields({ studyCourseId });
    const explicitlyRequestedCategory = getApplicationCategory(requestedCategoryId);
    if (requestedCategoryId && requestedProductParam && (!explicitlyRequestedCategory || !explicitlyRequestedCategory.products.some((product) => product.id === requestedProductParam))) {
      setCheckoutSelectionValid(false);
      setError("선택한 교육과정과 상품 정보가 일치하지 않습니다. 교육과정을 다시 선택해 주세요.");
      return;
    }
    const categoryByProduct = requestedProductParam ? applicationCourseCategories.find((category) => category.products.some((product) => product.id === requestedProductParam)) : null;
    const requestedCategory = categoryByProduct || getApplicationCategory(requestedCategoryId);
    const requestedProductId = requestedProductParam || requestedCategory?.defaultProductId || "";
    const requestedProduct = requestedCategory ? getApplicationProduct(requestedCategory.id, requestedProductId) : null;
    if (!requestedCategory || requestedCategory.status !== "available" || !requestedProduct || (prisonOnly && requestedCategory.id !== "prison-education")) {
      setCheckoutSelectionValid(false);
      setError("선택한 교육과정을 확인할 수 없습니다. 교육과정을 다시 선택해 주세요.");
      return;
    }
    setSelectedCategoryId(requestedCategory.id);
    setSelectedProductId(requestedProduct.id);
    setCheckoutSelectionValid(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const prepareOrder = async () => {
      try {
        const user = await requireAuthenticatedUser();
        const profile = await getUserProfile(user.uid);
        if (cancelled) return;

        const identity = getCertificateIdentity(profile);
        const realName = identity.realName.trim();
        const birthDate = identity.dateOfBirth.trim();

        setIsMember(true);
        setCustomerUid(user.uid);
        setBuyerName(realName);
        setEducationTargetName((current) => current.trim() ? current : realName);
        setBuyerBirthDate(birthDate);
        setBuyerEmail(user.email || profile?.email || "");
        setBuyerPhone(profile?.phoneNumber || "");
        setProfileReady(Boolean(realName && birthDate));
        setIsInitializing(false);
        if (prisonOnly) return;
        try {
          const enrollments = await getVerifiedUserEnrollments(user, selectedEntitlementCourseId, { lookup: "direct" });
          if (cancelled) return;
          setActiveEnrollment(enrollments.find((row) => row.courseId === selectedEntitlementCourseId) ?? null);
          setEnrollmentCheckFailed(false);
        } catch (enrollmentError) {
          if (cancelled) return;
          console.error("Verified enrollment lookup failed before checkout", enrollmentError);
          setActiveEnrollment(null);
          setEnrollmentCheckFailed(true);
        }
      } catch (authError) {
        if (cancelled) return;
        const message = authError instanceof Error ? authError.message : "";
        if (message !== "AUTH_LOGIN_REQUIRED") console.error(authError);
        setIsMember(false);
        setProfileReady(false);
        setCustomerUid("");
        const next = window.location.pathname + window.location.search;
        setError("로그인 후 결제할 수 있습니다.");
        const loginHref = `/login?next=${encodeURIComponent(next)}`;
        if (prisonOnly) window.location.replace(loginHref);
        else router.replace(loginHref);
      } finally {
        if (!cancelled) setIsInitializing(false);
      }
    };

    void prepareOrder();

    return () => {
      cancelled = true;
    };
  }, [router, selectedCourseId, selectedEntitlementCourseId, selectedCategoryId, prisonOnly]);

  const handleRequestPayment = async (target?: CheckoutPaymentTarget) => {
    if (paymentSubmitLockRef.current) return;
    paymentSubmitLockRef.current = true;
    setIsSubmitting(true);

    const releasePaymentSubmitLock = () => {
      paymentSubmitLockRef.current = false;
      setIsSubmitting(false);
    };

    const targetRequiresSensitiveInfo = target
      ? isCounselingProductId(target.product.id) || target.product.planId === "counseling" || target.product.planId === "family-counseling"
      : selectedIsCounseling;
    if (revealMissingAgreement(targetRequiresSensitiveInfo)) {
      releasePaymentSubmitLock();
      return;
    }

    if (!target && !checkoutSelectionValid) {
      setError("선택한 교육과정을 확인할 수 없어 결제를 중단했습니다. 교육과정을 다시 선택해 주세요.");
      releasePaymentSubmitLock();
      return;
    }

    const paymentTarget = getCheckoutPaymentTargetDetails(target);
    if (prisonOnly && paymentTarget.categoryId !== "prison-education") {
      releasePaymentSubmitLock();
      return;
    }
    let verifiedUid = customerUid;
    let verifiedName = buyerName.trim();
    let verifiedBirthDate = buyerBirthDate.trim();
    let authenticatedPaymentUser: Awaited<ReturnType<typeof requireAuthenticatedUser>> | null = null;

    try {
      const user = await requireAuthenticatedUser();
      authenticatedPaymentUser = user;
      const profilePromise = profileReady && customerUid === user.uid && buyerName.trim() && buyerBirthDate.trim()
        ? Promise.resolve(null)
        : getUserProfile(user.uid);
      const enrollmentPromise = prisonOnly ? Promise.resolve([]) : getVerifiedUserEnrollments(user, paymentTarget.entitlementCourseId, { lookup: "direct" });
      const profile = await profilePromise;
      const identity = profile
        ? getCertificateIdentity(profile)
        : { realName: buyerName.trim(), dateOfBirth: buyerBirthDate.trim() };
      verifiedUid = user.uid;
      verifiedName = identity.realName.trim() || user.displayName?.trim() || buyerName.trim();
      verifiedBirthDate = identity.dateOfBirth.trim() || buyerBirthDate.trim();
      void enrollmentPromise.then((enrollments) => {
        const enrollment = enrollments.find((row) => row.courseId === paymentTarget.entitlementCourseId) ?? null;
        setActiveEnrollment(enrollment);
        setEnrollmentCheckFailed(false);
      }).catch((enrollmentError) => {
        console.error("Verified enrollment lookup failed immediately before payment", enrollmentError);
        setEnrollmentCheckFailed(true);
      });
      setCustomerUid(user.uid);
      setBuyerName(verifiedName);
      setEducationTargetName((current) => current.trim() ? current : verifiedName);
      setBuyerBirthDate(verifiedBirthDate);
      setBuyerEmail(user.email || profile?.email || "");
      setBuyerPhone(profile?.phoneNumber || "");
      setIsMember(true);
      setProfileReady(true);
    } catch (guardError) {
      const message = guardError instanceof Error ? guardError.message : "";
      if (message === "AUTH_LOGIN_REQUIRED") {
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        setError("로그인 후 결제할 수 있습니다.");
        releasePaymentSubmitLock();
        return;
      }
      console.error("Payment preflight failed", guardError);
      setError("결제 전 회원정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      releasePaymentSubmitLock();
      return;
    }

    // The certificate name comes only from the member profile; without it no certificate can be issued.
    if (!verifiedName.trim()) {
      setError(isNaverMemberUid(verifiedUid)
        ? "네이버 회원가입이 아직 끝나지 않아 결제할 수 없습니다. 로그아웃한 뒤 네이버 로그인을 다시 눌러 실명·생년월일·연락처를 입력해 주세요."
        : "수료증에 들어갈 실명이 회원정보에 없어 결제할 수 없습니다. 상단 메뉴의 정보 수정에서 실명을 입력한 뒤 결제해 주세요.");
      releasePaymentSubmitLock();
      return;
    }

    if (!target && hasActiveEnrollment) {
      setError("이미 결제 완료된 수강권이 있어 중복 결제를 진행할 수 없습니다.");
      releasePaymentSubmitLock();
      return;
    }

    if (!hasPaymentConfig) {
      setError("결제 설정 확인이 필요합니다. 잠시 후 다시 시도해 주세요.");
      releasePaymentSubmitLock();
      return;
    }

    if (!familyInfoReady) {
      setError("가족 수강자와 교육대상자 정보를 모두 정확히 입력해 주세요.");
      releasePaymentSubmitLock();
      return;
    }

    if (!orderNoticeChecked || !refundNoticeChecked || ((isCounselingProductId(paymentTarget.product.id) || paymentTarget.product.planId === "counseling" || paymentTarget.product.planId === "family-counseling") && !sensitiveInfoChecked)) {
      setError("필수 확인 항목에 동의한 뒤 결제를 진행해 주세요.");
      releasePaymentSubmitLock();
      return;
    }

    const prisonInfo = paymentTarget.categoryId === "prison-education"
      ? normalizePrisonApplication({ ...prisonFields, applicantEmail: prisonFields.applicantEmail || buyerEmail })
      : undefined;
    if (paymentTarget.categoryId === "prison-education" && !prisonInfo) {
      setError("교육과정, 실제 교육생, 신청자 및 수령 정보를 확인해 주세요.");
      document.getElementById("prison-application-fields")?.scrollIntoView({ block: "start" });
      releasePaymentSubmitLock();
      return;
    }
    setError("");

    let recoveryPaymentId = "";
    let recoveryProductId = paymentTarget.product.id;
    let paymentWindowRequested = false;

    try {
      const confirmUrl = prisonInfo ? getPrisonConfirmUrl(paymentConfig.confirmUrl) : paymentConfig.confirmUrl;
      const successPath = prisonInfo && process.env.NEXT_PUBLIC_PRISON_API_BASE_URL
        ? "/prison-education/payment/success/"
        : "/payment/success";
      const activePaymentId = (prisonInfo ? "prison-" : "") + createPaymentId(verifiedUid);
      recoveryPaymentId = activePaymentId;
      recoveryProductId = paymentTarget.product.id;
      const paymentAttribution = getStoredAttribution();
      window.localStorage.setItem("resetedu:pending-portone-order", JSON.stringify({ paymentId: activePaymentId, categoryId: paymentTarget.categoryId, productId: paymentTarget.product.id, courseId: paymentTarget.courseId, amount: paymentTarget.product.price, paymentMethod: selectedPortOnePayMethod, certificateName: verifiedName, certificateBirthDate: verifiedBirthDate, familyInfo, phoneNumber: buyerPhone.trim() || null, buyerPhone: buyerPhone.trim() || null, agreements: { termsVersion: policyVersions.terms, privacyVersion: policyVersions.privacy, refundPolicyVersion: policyVersions.refund, sensitiveInfoVersion: isCounselingProductId(paymentTarget.product.id) ? policyVersions.sensitiveInfo : null }, attribution: paymentAttribution, savedAt: new Date().toISOString() }));
      try {
        const paymentUser = authenticatedPaymentUser;
        if (!paymentUser) throw new Error("AUTH_LOGIN_REQUIRED");
        if (paymentUser.uid !== verifiedUid) throw new Error("USER_MISMATCH");
        const idToken = await paymentUser.getIdToken();
        const orderCreateUrl = confirmUrl.replace(/\/api\/payments\/confirm$/, "/api/payments/portone-order");
        const orderResponse = await fetch(orderCreateUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + idToken },
          body: JSON.stringify({ paymentId: activePaymentId, uid: verifiedUid, categoryId: paymentTarget.categoryId, productId: paymentTarget.product.id, courseId: paymentTarget.courseId, amount: paymentTarget.product.price, orderName: paymentTarget.paymentOrderName, paymentMethod: selectedPortOnePayMethod, frontendPaymentMethod: selectedPaymentMethod, paymentProvider: selectedPaymentProvider, certificateName: verifiedName, certificateBirthDate: verifiedBirthDate, birthDate: verifiedBirthDate, dateOfBirth: verifiedBirthDate, familyInfo, prisonInfo, phoneNumber: buyerPhone.trim() || null, buyerPhone: buyerPhone.trim() || null, customerPhone: buyerPhone.trim() || null, agreements: { termsVersion: policyVersions.terms, privacyVersion: policyVersions.privacy, refundPolicyVersion: policyVersions.refund, sensitiveInfoVersion: isCounselingProductId(paymentTarget.product.id) ? policyVersions.sensitiveInfo : null }, attribution: paymentAttribution }),
        });
        if (!orderResponse.ok) {
          const orderText = await orderResponse.text().catch(() => "");
          let orderPayload: { code?: unknown; message?: unknown; raw?: string } = {};
          try { orderPayload = orderText ? JSON.parse(orderText) : {}; } catch { orderPayload = { raw: orderText }; }
          console.error("PortOne pending order create failed", { url: orderCreateUrl, method: "POST", status: orderResponse.status, responseText: orderText, payload: orderPayload, paymentId: activePaymentId });
          const orderMessage = typeof orderPayload.message === "string" && orderPayload.message.trim()
            ? orderPayload.message
            : "결제 전 주문 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.";
          setError(normalizeCheckoutErrorMessage(orderMessage));
          releasePaymentSubmitLock();
          return;
        }
      } catch (orderCreateError) {
        console.error("PortOne pending order create failed", orderCreateError);
        setError(normalizeCheckoutErrorMessage(orderCreateError instanceof Error ? orderCreateError.message : "결제 전 주문 확인에 실패했습니다. 잠시 후 다시 시도해 주세요."));
        releasePaymentSubmitLock();
        return;
      }

      rememberNaverCheckout(activePaymentId);
      paymentWindowRequested = true;
      const attribution = paymentAttribution;
      trackEvent("checkout_start", { category: paymentTarget.categoryId, productId: paymentTarget.product.id, price: paymentTarget.product.price, ...attribution });
      trackBeginCheckout({
        value: paymentTarget.product.price,
        currency: "KRW",
        items: [{ item_id: paymentTarget.product.id, item_name: paymentTarget.courseTitle, price: paymentTarget.product.price, quantity: 1 }],
      });
      trackNaverBeginCheckout();
      console.info("PortOne requestPayment started", { paymentId: activePaymentId, amount: paymentTarget.product.price, paymentMethod: selectedPortOnePayMethod, provider: selectedPaymentProvider, confirmUrl: confirmUrl, webhookUrl: confirmUrl.replace(/\/api\/payments\/confirm$/, "/api/payments/portone-webhook") });
      const response: PortOnePaymentResponse = await PortOne.requestPayment({
        storeId: paymentConfig.storeId,
        channelKey: selectedChannelKey,
        paymentId: activePaymentId,
        orderName: paymentTarget.paymentOrderName,
        totalAmount: paymentTarget.product.price,
        currency: "KRW",
        payMethod: selectedPortOnePayMethod,
        ...(selectedPortOnePayMethod === "VIRTUAL_ACCOUNT"
          ? {
              virtualAccount: {
                accountExpiry: {
                  validHours: 72,
                },
              },
            }
          : {}),
        redirectUrl: `${appOrigin}${successPath}?courseId=${paymentTarget.courseId}&categoryId=${paymentTarget.categoryId}&productId=${paymentTarget.product.id}`,
        noticeUrls: [confirmUrl.replace(/\/api\/payments\/confirm$/, "/api/payments/portone-webhook")],
        locale: "KO_KR",
        customer: {
          customerId: verifiedUid,
          fullName: verifiedName,
          email: buyerEmail.trim() || undefined,
          phoneNumber: buyerPhone.trim() || undefined,
        },
        ...(selectedPaymentMethod === "kakaopay"
          ? { windowType: { pc: "IFRAME", mobile: "REDIRECTION" } }
          : {
              bypass: {
                kcp_v2: {
                  site_name: "리셋 재범방지교육센터",
                  kcp_pay_title: "리셋 재범방지교육센터 재범방지교육 결제",
                  shop_user_id: verifiedUid,
                },
              },
            }),
        customData: {
          uid: verifiedUid,
          courseId: paymentTarget.courseId,
          purchaseType: "member",
          categoryId: paymentTarget.categoryId,
          productId: paymentTarget.product.id,
          orderName: paymentTarget.paymentOrderName,
          paymentMethod: selectedPaymentMethod,
          payMethod: selectedPortOnePayMethod,
          paymentProvider: selectedPaymentProvider,
          certificateName: verifiedName,
          certificateBirthDate: verifiedBirthDate,
          familyInfo,
          attribution: paymentAttribution,
        },
      });

      console.info("PortOne requestPayment returned", { requestedPaymentId: activePaymentId, returnedPaymentId: response?.paymentId, code: response?.code, message: response?.message });
      if (response?.paymentId && response.paymentId !== activePaymentId) console.error("PortOne paymentId mismatch", { requestedPaymentId: activePaymentId, returnedPaymentId: response.paymentId });

      if (response?.code !== undefined) {
        const failureMessage = getCheckoutPaymentFailureMessage(selectedPaymentMethod, response.message);
        window.location.href = buildPaymentFailureUrl(paymentTarget.courseId, response.code, failureMessage);
        return;
      }

      const confirmedPaymentId = response?.paymentId || activePaymentId;
      window.location.href = `${successPath}?paymentId=${encodeURIComponent(confirmedPaymentId)}&courseId=${encodeURIComponent(paymentTarget.courseId)}&categoryId=${encodeURIComponent(paymentTarget.categoryId)}&productId=${encodeURIComponent(paymentTarget.product.id)}`;
    } catch (paymentError) {
      const message = paymentError instanceof Error ? paymentError.message : String(paymentError);
      console.error("PortOne requestPayment failed", { stage: paymentWindowRequested ? "requestPayment_or_redirect" : "before_requestPayment", paymentId: recoveryPaymentId, productId: recoveryProductId, message, error: paymentError });
      const methodFailureMessage = getCheckoutPaymentFailureMessage(selectedPaymentMethod, message);
      const failureMessage = selectedPaymentMethod === "transfer" ? methodFailureMessage : `결제창 처리 실패: ${methodFailureMessage}. ${paymentSupportMessage}`;
      setError(failureMessage);
      releasePaymentSubmitLock();
      if (paymentWindowRequested) {
        window.location.href = buildPaymentFailureUrl(paymentTarget.courseId, "PAYMENT_WINDOW_FAILED", failureMessage);
      }
    }
  };


  const handleCheckoutPaymentClick = () => {
    if (upsellProduct && !upsellShownRef.current) {
      setUpsellModalOpen(true);
      return;
    }

    if (revealMissingAgreement()) return;

    void handleRequestPayment();
  };

  const handleContinueCurrentCheckout = () => {
    upsellShownRef.current = true;
    setUpsellModalOpen(false);
    setError("");
  };

  const handleSelectUpsellCheckout = () => {
    const nextProduct = getUpsellProductForCheckout(selectedCategoryId, selectedProduct.id);
    if (!nextProduct) {
      upsellShownRef.current = true;
      setUpsellModalOpen(false);
      setError("");
      return;
    }

    upsellShownRef.current = true;
    setUpsellModalOpen(false);
    setSelectedProductId(nextProduct.id);
    setActiveEnrollment(null);
    setEnrollmentCheckFailed(false);
    replaceCheckoutSelectionUrl(selectedCategoryId, nextProduct.id);
    trackEvent("product_select", { category: selectedCategoryId, productId: nextProduct.id, productName: nextProduct.title, price: nextProduct.price, source: "checkout_upsell" });
    setError("");
  };
  return (
    <main className="keep-korean min-h-screen bg-[#f3f6f9] pb-[calc(88px+env(safe-area-inset-bottom))] text-slate-950 lg:pb-0">
      <section className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-8 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 lg:items-end">
          <div>
            <h1 className="text-xl font-bold leading-tight text-slate-950 sm:text-4xl">결제하기</h1>
            <p className="mt-3 hidden max-w-3xl text-sm leading-7 text-slate-600 sm:block">결제 정보를 확인한 후 결제를 진행해 주세요.</p>
          </div>
          <Link href={selectedCourseDefinition?.categoryId ? `/courses/apply?category=${selectedCourseDefinition.categoryId}&productId=${selectedProduct.id}` : selectedProduct.id === "dui-cbt-advanced" ? "/courses/apply?category=dui&productId=dui-cbt-advanced" : "/courses/dui-prevention"} className={buttonClass("secondary", "sm", "min-h-9 shrink-0 rounded-lg px-3 text-xs font-semibold sm:min-h-11 sm:rounded-full sm:px-5 sm:text-sm")}>
            상품 변경
          </Link>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1500px] gap-3 px-3 py-3 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="space-y-3 sm:space-y-6">
          <article className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:block">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-indigo-700">Step 1</p>
                <h2 className="mt-1 text-2xl font-black text-slate-950">교육 확인</h2>
                <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">선택한 교육과 금액만 간단히 확인합니다.</p>
              </div>
              <button
                type="button"
                onClick={() => setCourseChangeOpen((value) => !value)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-black text-[#10213f] shadow-sm transition hover:border-[#10213f] hover:bg-slate-50"
                aria-expanded={courseChangeOpen}
              >
                {courseChangeOpen ? "교육 목록 닫기" : "다른 교육 선택"}
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3 rounded-2xl border-2 border-[#10213f] bg-[#eef3f8] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-black text-[#10213f]">현재 선택한 교육</p>
                <h3 className="mt-1 break-keep text-xl font-black leading-snug text-slate-950 sm:text-2xl">{checkoutDisplayTitle}</h3>
              </div>
              <span className="w-fit rounded-full bg-white px-3 py-1.5 text-sm font-black text-[#10213f] shadow-sm">{selectedProduct.title}</span>
            </div>

            {courseChangeOpen ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-black text-slate-950">교육 과정 선택</p>
                  <p className="text-xs font-bold text-slate-600">선택 후 아래 상품을 고르세요</p>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {applicationCourseCategories.filter((category) => !prisonOnly || category.id === "prison-education").map((category) => {
                    const isSelected = selectedCategory?.id === category.id;
                    const isUnavailable = category.status !== "available";
                    return (
                      <button
                        key={category.id}
                        type="button"
                        data-checkout-course-choice="true"
                        onClick={() => handleCheckoutCategorySelect(category.id)}
                        disabled={isSubmitting || isUnavailable}
                        aria-pressed={isSelected}
                        className={`min-h-[76px] rounded-xl border-2 p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[#10213f] focus:ring-offset-2 ${isSelected ? "border-[#10213f] bg-[#10213f] text-white shadow-[0_14px_30px_rgba(16,33,63,0.18)]" : isUnavailable ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500 opacity-70" : "border-slate-200 bg-white text-slate-950 hover:border-[#10213f]/45 hover:bg-white"}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`checkout-choice-title ${isSelected ? "break-keep text-sm font-black leading-snug text-white" : "break-keep text-sm font-black leading-snug text-slate-950"}`}>{category.title}</span>
                          <span className={isSelected ? "rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-[#10213f]" : isUnavailable ? "rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-black text-slate-500" : "rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600"}>{isUnavailable ? "준비중" : isSelected ? "선택됨" : "선택"}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {selectedCategory ? (
              <div className="mt-5 border-t border-slate-200 pt-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-indigo-700">Step 2</p>
                    <h2 className="mt-1 text-xl font-black text-slate-950 sm:text-2xl">수강권 선택</h2>
                  </div>
                  <p className="break-keep text-sm font-bold text-slate-600">선택한 수강권만 최종 확인합니다.</p>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {selectedCategory.products.map((product) => {
                    const isSelected = selectedProduct.id === product.id;
                    const isCounselingProduct = isCounselingProductId(product.id) || product.planId === "counseling";
                    const isAdvancedProduct = isCounselingProduct || product.id === "dui-cbt-advanced" || product.id.endsWith("advanced") || product.id.endsWith("premium") || product.planId === "premium";
                    const isFamilyBasicProduct = product.planId === "family-basic";
                    const isFamilyPracticeProduct = product.planId === "family-practice";
                    const isFamilyCounselingProduct = product.planId === "family-counseling";
                    const isFamilyChoiceProduct = isFamilyBasicProduct || isFamilyPracticeProduct;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        data-checkout-product-choice="true"
                        onClick={() => handleCheckoutProductSelect(product.id)}
                        disabled={isSubmitting}
                        className={`${isFamilyChoiceProduct ? "min-h-[176px]" : "min-h-[86px]"} rounded-xl border-2 p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[#10213f] focus:ring-offset-2 ${isSelected ? "border-[#10213f] bg-[#eef3f8] text-[#10213f] shadow-[0_14px_30px_rgba(16,33,63,0.14)]" : isCounselingProduct ? "border-[#d3b271] bg-white text-slate-950 hover:border-[#10213f]" : "border-slate-200 bg-white text-slate-950 hover:border-[#10213f]/45"}`}
                        aria-pressed={isSelected}
                      >
                        <span className={isFamilyCounselingProduct ? "flex min-w-0 flex-col gap-2" : "flex items-start justify-between gap-2"}>
                          <span className="min-w-0">
                            <span className="checkout-choice-title block break-keep text-sm font-black leading-snug text-slate-950">{product.title}</span>
                            <span className="mt-1 block text-lg font-black text-[#10213f]">{formatApplicationKrw(product.price)}</span>
                          </span>
                          <span className={isFamilyCounselingProduct ? "flex min-w-0 flex-col items-start gap-1" : "flex shrink-0 flex-col items-end gap-1"}>
                            {isFamilyPracticeProduct ? <span className={isSelected ? "rounded-full bg-[#d3b271] px-2 py-0.5 text-[11px] font-black text-[#10213f]" : "rounded-full bg-[#eef3f8] px-2 py-0.5 text-[11px] font-black text-[#173968]"}>추천</span> : null}
                            <span className={isSelected ? "max-w-full rounded-full bg-white px-2 py-0.5 text-[11px] font-black leading-5 text-[#10213f]" : isAdvancedProduct ? "max-w-full rounded-full bg-[#eef3f8] px-2 py-0.5 text-[11px] font-black leading-5 text-[#173968]" : "max-w-full rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black leading-5 text-slate-600"}>{isSelected ? "선택됨" : selectedCategory.id === "prison-education" ? product.planId === "basic" ? "기본과정" : "심화솔루션과정" : isFamilyCounselingProduct ? product.badge : isCounselingProduct ? "심리상담 종합과정" : isAdvancedProduct ? "심화이수과정" : "기본 수료과정"}</span>
                          </span>
                        </span>
                        {isFamilyCounselingProduct ? <span className="mt-3 block break-keep text-xs font-black leading-5 text-[#5f4514]">{product.subtitle}</span> : null}
                        {isFamilyChoiceProduct ? <span className={isSelected ? "mt-3 block border-t border-white/20 pt-3 text-[13px] font-bold leading-5 text-white" : "mt-3 block border-t border-slate-200 pt-3 text-[13px] font-bold leading-5 text-slate-700"}>{isFamilyBasicProduct ? "가족참여형 재범방지교육 + 가족 명의 수료증" : "가족참여형 재범방지교육 + 가족 명의 수료증 + 가족 실천계획서 + 가족 탄원서 작성·예시자료"}{isFamilyPracticeProduct ? <span className={isSelected ? "mt-2 block text-xs font-semibold leading-5 text-blue-100" : "mt-2 block text-xs font-semibold leading-5 text-slate-500"}>가족의 교육 참여뿐 아니라 구체적인 재범방지 지원 노력까지 자료로 준비할 수 있습니다.</span> : null}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="hidden text-sm font-semibold text-slate-500 sm:block">구매자 정보</p>
                <h2 className="text-base font-bold text-slate-950 sm:mt-1 sm:text-2xl">결제자 정보</h2>
              </div>
              <span className="w-fit rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 sm:px-3 sm:py-1 sm:text-xs">
                {isMember ? "회원 결제" : "로그인 필요"}
              </span>
            </div>

            <div className="checkout-buyer-grid mt-3 grid gap-2 sm:mt-6 sm:grid-cols-3 sm:gap-4">
              <label className="block text-xs font-semibold text-slate-600 sm:text-sm sm:text-slate-700">
                수료증 성명
                <input
                  value={buyerName}
                  readOnly
                  placeholder="회원정보에 저장된 실명"
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-base text-slate-950 outline-none sm:mt-2 sm:h-12 sm:rounded-xl sm:px-3 sm:text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600 sm:text-sm sm:text-slate-700">
                이메일
                <input
                  value={buyerEmail}
                  onChange={(event) => setBuyerEmail(event.target.value)}
                  placeholder="선택 입력"
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-base text-slate-950 outline-none transition focus:border-[#10213f] focus:ring-2 focus:ring-[#10213f]/10 sm:mt-2 sm:h-12 sm:rounded-xl sm:px-3 sm:text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600 sm:text-sm sm:text-slate-700">
                생년월일
                <input
                  value={buyerBirthDate}
                  readOnly
                  placeholder="YYYY-MM-DD"
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-base text-slate-950 outline-none sm:mt-2 sm:h-12 sm:rounded-xl sm:px-3 sm:text-sm"
                />
              </label>
            </div>
            {!isInitializing && !isMember ? <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900"><p className="font-bold">로그인 후 결제할 수 있습니다.</p><Link href={`/login?next=${encodeURIComponent(checkoutLoginReturnHref)}`} className="mt-2 inline-flex font-bold text-[#10213f] underline underline-offset-4">로그인 또는 회원가입하기</Link></div> : null}
          </article>
          {selectedIsPrison ? <article id="prison-application-fields" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-2xl font-black text-[#173968]">수용자교육 신청 정보</h2>
            <p className="mb-5 mt-2 break-keep text-sm leading-6 text-slate-700">신청자와 실제 교육생을 구분해서 입력해 주세요. 교정시설에 직접 발송하는 경우 수용시설과 수용번호가 필요합니다.</p>
            <PrisonApplicationFields value={prisonFields} onChange={(info) => {
              if (prisonFields.studyCourseId !== info.studyCourseId) {
                const url = new URL(window.location.href);
                if (info.studyCourseId) url.searchParams.set("studyCourseId", String(info.studyCourseId));
                else url.searchParams.delete("studyCourseId");
                window.history.replaceState(null, "", url.pathname + url.search);
              }
              setPrisonFields(info);
            }} courses={prisonCourses} plan={selectedProduct.planId === "advanced" ? "advanced" : "basic"} />
          </article> : null}
          {selectedIsFamily ? <article className="rounded-2xl border-2 border-[#B7C9E5] bg-white p-5 shadow-sm sm:p-6">
            <p className="text-sm font-black text-[#2457C5]">가족교육 필수정보</p><h2 className="mt-1 text-2xl font-black">실제 가족 수강자 정보</h2><p className="mt-2 break-keep text-sm font-medium leading-6 text-slate-600">결제회원과 실제 가족 수강자, 교육대상자를 구분해 입력합니다. 수료 후에는 명의 보호를 위해 회원이 직접 변경할 수 없습니다.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-bold">가족 수강자 성명<input value={familyStudentName} onChange={e=>setFamilyStudentName(e.target.value)} className="mt-2 h-12 w-full rounded-xl border px-3" placeholder="실명 입력"/></label>
              <label className="text-sm font-bold">가족 수강자 생년월일<input type="text" inputMode="numeric" autoComplete="bday" maxLength={10} value={familyStudentBirthDate} onChange={e=>setFamilyStudentBirthDate(formatFamilyBirthDateInput(e.target.value))} className="mt-2 h-12 w-full rounded-xl border px-3" placeholder="예: 19900101"/><span className="mt-1.5 block text-xs font-medium text-slate-500">숫자 8자리만 입력하면 날짜 형식으로 자동 변환됩니다.</span></label>
              <label className="text-sm font-bold">교육대상자 성명<input value={educationTargetName} onChange={e=>setEducationTargetName(e.target.value)} className="mt-2 h-12 w-full rounded-xl border px-3" placeholder="마스킹하지 않은 실명"/><span className="mt-1.5 block text-xs font-medium leading-5 text-slate-500">회원가입 시 등록한 성명이 기본으로 표시됩니다. 실제 교육대상자가 다른 경우 수정할 수 있습니다.</span></label>
              <label className="text-sm font-bold">교육대상자와의 관계<select value={familyRelation} onChange={e=>setFamilyRelation(e.target.value)} className="mt-2 h-12 w-full rounded-xl border bg-white px-3"><option value="">선택</option>{familyRelations.map(item=><option key={item}>{item}</option>)}</select></label>
              {familyRelation === "기타" ? <label className="text-sm font-bold sm:col-span-2">관계 직접입력<input value={familyRelationOther} onChange={e=>setFamilyRelationOther(e.target.value)} className="mt-2 h-12 w-full rounded-xl border px-3"/></label> : null}
            </div>
          </article> : null}
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-6">
            <h2 className="hidden text-xl font-black leading-snug text-slate-950 sm:block sm:text-2xl">결제하기</h2>
            <div className="mt-3 rounded-lg border border-[#B7C9E5] bg-[#F5F8FC] px-3 py-2.5 sm:mt-4 sm:rounded-xl sm:px-4 sm:py-3">
              <p className="text-[11px] font-black text-[#2457C5] sm:text-xs">선택한 수강권</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p className="min-w-0 break-keep text-sm font-black leading-5 text-slate-950 sm:text-base">{selectedProduct.title}</p>
                <strong className="shrink-0 text-base font-black text-[#10213f] sm:text-lg">{formatKrw(selectedProduct.price)}</strong>
              </div>
            </div>

            <div className="mt-4 sm:mt-5">
              <div>
                <p className="hidden text-sm font-semibold text-slate-500 sm:block">결제수단</p>
                <h3 className="text-base font-black leading-tight text-slate-950 sm:mt-1 sm:text-xl">결제수단 선택</h3>
              </div>
              <div className="mt-2 grid gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-3 lg:grid-cols-1">
                {paymentMethodOptions.map((option) => {
                  const isSelected = selectedPaymentMethod === option.id;
                  const isUnavailable = option.id === "kakaopay" && !paymentConfig.kakaoPayChannelKey;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => { if (!isUnavailable) setSelectedPaymentMethod(option.id); }}
                      disabled={isUnavailable || isSubmitting}
                      className={paymentMethodButtonClass(isSelected, isUnavailable)}
                      aria-pressed={isSelected}
                    >
                      {paymentMethodIcon(option.id)}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-black text-slate-950 sm:text-lg">{option.label}</span>
                        <span className="mt-0.5 block whitespace-pre-line text-[11px] font-semibold leading-4 text-slate-500 sm:mt-1.5 sm:text-sm sm:leading-5">{isUnavailable ? "채널키 설정 필요" : option.description}</span>
                      </span>
                      <span className={paymentMethodIndicatorClass(isSelected)} />
                    </button>
                  );
                })}
              </div>
            </div>

            <dl className="mt-5 hidden space-y-4 border-b border-slate-200 pb-5 sm:block">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-sm font-semibold text-slate-500">상품명</dt>
                <dd className="text-right text-sm font-bold text-slate-950">{selectedPaymentOrderName}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-sm font-semibold text-slate-500">결제수단</dt>
                <dd className="text-sm font-bold text-slate-950">{paymentMethodLabels[selectedPaymentMethod]}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-sm font-semibold text-slate-500">{selectedIsPrison ? "교육 방식" : "수강기간"}</dt>
                <dd className="text-sm font-bold text-slate-950">{selectedIsPrison ? "전문교재 기반 서면교육" : `결제일로부터 ${duiPreventionCourseProduct.durationDays}일`}</dd>
              </div>
            </dl>

            <div className="mt-5 hidden items-end justify-between gap-3 sm:flex">
              <span className="text-base font-bold text-slate-700">결제금액</span>
              <div className="text-right"><strong className="block text-2xl font-bold text-[#10213f] sm:text-3xl">{formatKrw(selectedProduct.price)}</strong></div>
            </div>
            <div
              ref={agreementsRef}
              data-required-agreements="true"
              aria-label="필수 동의 항목"
              aria-live="polite"
              className={`mt-4 scroll-m-28 space-y-2 rounded-2xl transition sm:mt-6 sm:space-y-3 ${showAgreementAttention ? "-mx-2 border-2 border-red-400 bg-red-50/70 p-2 shadow-[0_0_0_4px_rgba(248,113,113,0.14)]" : ""}`}
            >
              {showAgreementAttention ? <p className="px-1 pb-1 text-sm font-black text-red-700">필수 동의 항목을 체크해 주세요.</p> : null}
              <MobileAgreement id="mobile-order-notice" checked={orderNoticeChecked} onChange={setOrderNoticeChecked} title={selectedIsPrison ? "[필수] 상품·금액·서면교육 방식 확인" : "[필수] 상품·금액·수강기간 확인"}>
                {checkoutDisplayTitle}, 결제금액, {selectedIsPrison ? "서면교육 방식" : "수강기간"}을 확인했습니다.
              </MobileAgreement>
              <MobileAgreement id="mobile-refund-notice" checked={refundNoticeChecked} onChange={setRefundNoticeChecked} title="[필수] 환불 및 서비스 제공기준 확인">
                {selectedIsPrison ? "교재 발송 및 반송 여부와 실제 제공된 서비스에 따라 환불금액이 달라질 수 있습니다." : "강의 수강을 시작한 이후에는 실제 제공된 교육서비스 부분을 반영하여 환불금액이 산정됩니다. 교육과정을 모두 수료하고 수료증·이수증 또는 과정에 포함된 제공서류를 발급·다운로드·출력한 경우 해당 교육서비스 및 결과물이 모두 제공된 것으로 보아 해당 교육서비스 부분은 환불되지 않는 것을 원칙으로 합니다. 상담 또는 맞춤형 자료가 포함된 과정은 각 서비스의 실제 제공 여부에 따라 환불범위가 달라질 수 있습니다."} 자세한 내용은 <Link href="/refund-policy" target="_blank" className="font-bold text-[#10213f] underline underline-offset-4">환불규정 보기</Link>에서 확인해 주세요.
              </MobileAgreement>
              {selectedIsCounseling ? <MobileAgreement id="mobile-sensitive-info" checked={sensitiveInfoChecked} onChange={setSensitiveInfoChecked} title="[필수] 민감정보 수집·이용 동의" accent>상담서비스 제공 과정에서 건강상태, 정신건강 관련 정보, 성생활 등 민감정보가 포함될 수 있습니다. 상담서비스 제공, 상담내용 확인 및 신청한 상담 관련 자료 작성을 위해 상담 과정에서 제공하는 서비스상 필요한 민감정보를 수집·이용하며, 서비스 완료 후 3년 또는 관계 법령상 보존기간까지 보유합니다. 동의를 거부할 수 있으나 해당 정보가 반드시 필요한 상담 또는 관련 자료 작성 서비스 이용이 제한될 수 있습니다.<span className="mt-2 block font-bold">위 민감정보의 수집·이용에 동의합니다.</span></MobileAgreement> : null}
              <div className="checkout-policy-links grid grid-cols-3 gap-1.5 sm:gap-2">
                <Link href="/terms" className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-xs font-bold leading-5 text-[#10213f] shadow-sm transition hover:border-[#10213f] hover:bg-slate-50 md:min-h-11 md:rounded-xl md:px-3 md:py-2 md:text-sm md:leading-6">이용약관 보기</Link>
                <Link href="/privacy-policy" className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-xs font-bold leading-5 text-[#10213f] shadow-sm transition hover:border-[#10213f] hover:bg-slate-50 md:min-h-11 md:rounded-xl md:px-3 md:py-2 md:text-sm md:leading-6">개인정보처리방침 보기</Link>
                <Link href="/refund-policy" className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-xs font-bold leading-5 text-[#10213f] shadow-sm transition hover:border-[#10213f] hover:bg-slate-50 md:min-h-11 md:rounded-xl md:px-3 md:py-2 md:text-sm md:leading-6">환불규정 보기</Link>
              </div>
            </div>

            {error ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">{error}</p> : null}
            {isInitializing ? <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">주문서를 준비하는 중입니다...</p> : null}
            {!isInitializing && !isMember ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">로그인 및 회원가입 후 결제를 진행할 수 있습니다.</p> : null}
            {!isInitializing && !selectedCategoryAvailable ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">준비중인 과정은 아직 결제할 수 없습니다.</p> : null}
            {!isInitializing && !hasPaymentConfig ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">결제 설정 확인이 필요합니다. 잠시 후 다시 시도해 주세요.</p> : null}
            {hasActiveEnrollment ? <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-900"><p className="font-bold">이미 결제 완료된 수강권이 있습니다.</p><p>중복 결제를 막기 위해 결제 버튼을 비활성화했습니다.</p><div className="mt-3 flex flex-wrap gap-2"><Link href="/course-room/?v=202607161010" className={buttonClass("primary", "sm", "rounded-full px-4 font-bold")}>강의실로 이동</Link><Link href="/certificate" className={buttonClass("secondary", "sm", "rounded-full px-4 font-bold")}>수료증 출력</Link></div></div> : null}

            <button type="button" onClick={handleCheckoutPaymentClick} disabled={paymentButtonDisabled} className={buttonClass("primary", "lg", "mt-5 hidden w-full rounded-xl font-bold disabled:opacity-100 lg:flex")}>
              {checkoutButtonLabel}
            </button>

            <div className="mt-4 rounded-xl border border-[#d3b271] bg-[#fffaf0] p-4 text-xs font-semibold leading-6 text-slate-700 sm:text-sm sm:leading-7">
              <p className="break-keep font-black text-[#5f4514]">결제에 어려움이 있으신 경우 고객센터({siteInfo.supportPhone}, {siteInfo.supportHours.replace(/\s*\(.*\)$/, "")})로 문의해 주세요.</p>
              {selectedIsCounseling ? <><p className="mt-2 break-keep">{counselingNoticeText}</p><p className="mt-1 break-keep">{counselingEvaluationNoticeText}</p></> : null}
            </div>

            {isSubmitting ? (
              <div className="mt-4 rounded-xl border border-[#d3b271]/60 bg-[#fffaf0] p-4 text-sm leading-6 text-[#5f4514]">
                <p className="font-extrabold text-[#10213f]">결제창을 불러오고 있습니다.</p>
                <p className="mt-1">
                  결제창이 열리기까지 약 10초 정도 소요될 수 있습니다. 현재 화면을 닫거나 결제 버튼을 다시 누르지 말고 잠시만 기다려 주세요.
                </p>
              </div>
            ) : null}

            <div className="mt-4 space-y-1 text-center text-xs font-medium leading-5 text-slate-500">
              <p>결제 완료 후 즉시 수강을 시작할 수 있습니다.</p>
              <p>결제 후 강의 수강 여부와 관계없이 과정에 포함된 출력서류를 이용할 수 있습니다.</p>
            </div>
          </section>
        </aside>
      </div>


      {upsellModalOpen && upsellProduct ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:px-6 sm:py-6" role="dialog" aria-modal="true" aria-labelledby="checkout-upsell-title">
          <div className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.30)] sm:max-h-[min(820px,calc(100vh-3rem))] sm:rounded-2xl">
            <div className="flex items-start gap-4 border-b border-slate-200 px-4 py-4 sm:px-7 sm:py-5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black tracking-wide text-[#2457C5]">결제 전 과정 안내</p>
                <h2 id="checkout-upsell-title" className="mt-1 break-keep text-xl font-black leading-[1.35] text-slate-950 sm:text-2xl">
                  {isCounselingUpsell ? "교육 이수를 넘어, 진지한 반성과 변화의 노력을 더욱 깊이 있게 전달하세요." : "반성과 재범방지를 위한 노력, 더욱 충실한 양형자료로 준비하세요."}
                </h2>
              </div>
              <button type="button" onClick={handleContinueCurrentCheckout} disabled={isSubmitting} aria-label="추천 안내를 닫고 기존 과정으로 결제하기" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 disabled:opacity-60">×</button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 text-sm leading-6 text-slate-700 sm:px-7 sm:py-6 sm:text-base sm:leading-7">
              <div className="sm:hidden">
                <p className="break-keep">{isCounselingUpsell ? "수사기관·공소청·법원 등에 자신의 반성과 재범방지 노력을 전달할 때에는 교육 이수뿐만 아니라, 행동을 돌아보고 변화를 실천하는 과정도 중요합니다." : "수사기관·공소청·법원 등에 진지한 반성과 재범방지 의지를 전달하려면, 실제로 어떤 노력을 했는지 구체적인 자료로 보여주는 것이 중요합니다."}</p>
                <h3 className="mt-4 font-black text-slate-950">{isCounselingUpsell ? "심리상담 종합과정 추가 구성" : "심화이수과정 추가 구성"}</h3>
                <ul className="mt-2 space-y-2 rounded-xl border border-[#cfdceb] bg-[#f5f8fc] p-3.5 font-bold text-slate-900">
                  {(isCounselingUpsell ? ["개별 심리상담", "개별 맞춤형 심리상담의견서", "기관탄원서", "재범방지 실천·성찰 일일기록지(PDF)"] : ["인지행동 기반 재발방지교육", "준법의식교육", "교육별 이수증·수료증", "교육소감문 및 이수 상세내역서"]).map((item) => <li key={item} className="flex gap-2"><span aria-hidden="true" className="text-[#2457C5]">✓</span><span>{item}</span></li>)}
                </ul>
                <p className="mt-4 break-keep font-black text-slate-950">{isCounselingUpsell ? "개별 상담과 추가 양형자료를 통해 자신의 반성과 재범방지 노력을 더욱 체계적으로 준비해 보세요." : "더 폭넓은 교육과 추가 자료로 자신의 반성과 재범방지 노력을 더욱 충실하게 전달해 보세요."}</p>
              </div>

              <div className="hidden sm:block">
                <p className="break-keep">{isCounselingUpsell ? "경찰·중대범죄수사청 등 수사기관과 공소청·법원 등 관련 기관에 자신의 반성과 재범방지 의지를 전달하기 위해서는 교육 이수뿐만 아니라 자신의 행동 원인을 돌아보고, 같은 잘못을 반복하지 않기 위해 어떠한 변화를 실천하고 있는지 구체적으로 보여주는 것도 중요합니다." : "경찰·중대범죄수사청 등 수사기관과 공소청·법원 등 관련 기관에 자신의 반성과 재범방지 의지를 전달하기 위해서는 단순한 다짐을 넘어, 잘못을 돌아보고 재범을 방지하기 위해 어떠한 노력을 기울였는지 구체적인 자료로 보여주는 것이 중요합니다."}</p>
                <p className="mt-4 break-keep">{isCounselingUpsell ? "심리상담 종합과정은 심화교육 전체에 개별 심리상담을 추가하고, 반성과 재범방지를 위한 노력을 보다 체계적으로 준비할 수 있도록 다음과 같은 자료를 제공합니다." : "심화이수과정은 기본교육에 인지행동 기반 재발방지교육과 준법의식교육을 추가하고, 교육별 이수증·수료증, 교육소감문, 이수 상세내역서 등 다양한 교육 관련 자료를 제공합니다."}</p>
                {isCounselingUpsell ? <section className="mt-5 rounded-xl border border-[#cfdceb] bg-[#f5f8fc] p-5"><h3 className="font-black text-slate-950">추가 제공자료</h3><ol className="mt-3 space-y-3"><li><strong className="text-slate-950">1. 개별 맞춤형 심리상담의견서:</strong> 개인의 문제 인식과 행동 원인, 반성 및 재범방지를 위한 변화 노력을 상담을 바탕으로 정리한 자료</li><li><strong className="text-slate-950">2. 기관탄원서:</strong> 교육 이수와 심리상담 과정에서 확인된 반성과 재범방지 노력을 바탕으로 작성·검토되는 기관 명의의 탄원자료</li><li><strong className="text-slate-950">3. 재범방지 실천·성찰 일일기록지:</strong> 일상에서 실천하는 재범방지 활동과 자기성찰 과정을 지속적으로 기록하고 PDF로 정리할 수 있는 자료</li></ol></section> : null}
                <p className="mt-5 break-keep font-black text-slate-950">{isCounselingUpsell ? "단순한 교육 이수를 넘어, 개별 심리상담과 추가 양형자료를 통해 자신의 진지한 반성과 변화 의지, 재범방지를 위한 실질적인 노력을 더욱 충실하게 전달하고 싶다면 심리상담 종합과정을 선택해 보세요." : "보다 폭넓은 교육 이수와 추가 양형자료를 통해 자신의 진지한 반성과 재범방지 노력을 더욱 충실하게 전달하고 싶다면 심화이수과정을 선택해 보세요."}</p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#d3b271] bg-[#fffaf0] px-4 py-3">
                <div><p className="text-xs font-bold text-slate-500">추천 과정 결제금액</p><p className="font-black text-[#10213f]">{upsellProduct.title}</p></div>
                <div className="text-right"><strong className="block text-xl font-black text-[#10213f]">{formatKrw(upsellProduct.price)}</strong><span className="text-xs font-bold text-[#7a5b1b]">기존 대비 +{formatKrw(upsellProduct.price - selectedProduct.price)}</span></div>
              </div>
              <p className="mt-4 break-keep text-[11px] leading-5 text-slate-500 sm:text-xs">※ 교육 및 상담 관련 자료는 특정한 수사·재판 결과나 양형상 유리한 판단을 보장하지 않습니다. 심리상담의견서와 기관탄원서는 상담 및 내용 검토 완료 후 제공됩니다.</p>
            </div>

            <div className="grid shrink-0 gap-2 border-t border-slate-200 bg-slate-50 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:grid-cols-2 sm:px-7 sm:py-5">
              <button type="button" onClick={handleSelectUpsellCheckout} disabled={isSubmitting} className={buttonClass("primary", "md", "min-h-12 rounded-xl px-3 text-sm font-black disabled:opacity-60 sm:order-2")}>{upsellProduct.title}으로 변경 · {formatKrw(upsellProduct.price)}</button>
              <button type="button" onClick={handleContinueCurrentCheckout} disabled={isSubmitting} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-black text-[#10213f] shadow-sm transition hover:border-[#10213f] disabled:opacity-60 sm:order-1">{selectedProduct.title} 유지 · {formatKrw(selectedProduct.price)}</button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_rgba(15,23,42,0.14)] backdrop-blur lg:hidden">
        <div className="mx-auto max-w-md">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-black text-slate-600">{selectedProduct.title}</p>
              <p className="mt-0.5 text-lg font-black text-[#10213f]">{formatKrw(selectedProduct.price)}</p>
            </div>
            <button type="button" onClick={handleCheckoutPaymentClick} disabled={mobilePaymentButtonDisabled} className={buttonClass("primary", "md", "min-h-12 shrink-0 rounded-xl px-4 font-black disabled:opacity-100")}>
              {hasActiveEnrollment ? "결제완료" : isSubmitting ? "진행 중" : !familyInfoReady ? "가족정보 확인 후 결제" : !orderNoticeChecked || !refundNoticeChecked || (selectedIsCounseling && !sensitiveInfoChecked) ? "필수동의 확인 후 결제" : "바로 결제"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

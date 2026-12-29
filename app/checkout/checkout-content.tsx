"use client";

import * as PortOne from "@portone/browser-sdk/v2";
import PrisonApplicationFields, { usePrisonCourses, type PrisonApplicationFieldsValue } from "@/app/components/prison-application-fields";
import { normalizePrisonApplication } from "@/lib/prison/workflow";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { getCourseDefinition } from "@/lib/course/catalog";
import { duiPreventionCourseProduct, formatKrw } from "@/lib/course/product";
import { applicationCourseCategories, counselingEvaluationNoticeText, counselingNoticeText, duiDocumentsApplicationProduct, getApplicationCategory, getApplicationProduct, getUpsellProductForCheckout, isCounselingProductId, type ApplicationProduct } from "@/lib/course/application-products";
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
import { getProductMaterials } from "@/lib/course/product-materials";
import { BIRTH_DATE_ERROR, formatBirthDateInput, parseBirthDate } from "@/lib/birth-date";
import { getUserBirthDate } from "@/lib/user-identity";
import { saveIdentity } from "@/app/components/flow/birth-date-editor";
import { won } from "@/app/components/home/plan-parts";
import FlowSteps from "@/app/components/flow/flow-steps";
import { createPaymentAttempt } from "@/lib/payment/attempt-log";
import { externalBrowserHref, inAppBrowserName, isPaymentCancel, loadPortOne, paymentFailureText, paymentPhone, watchPaymentWindow } from "@/lib/payment/portone";
import styles from "@/app/components/flow/flow.module.css";

const appOrigin = paymentConfig.siteUrl;
const defaultCheckoutProduct = duiDocumentsApplicationProduct;
// When the payment window has not opened after this long, the member is told what to do next.
const WINDOW_WAIT = 8_000;
const windowFailedText = "결제창을 열지 못했어요. 다시 시도해 주세요.";

// Analytics and advertising scripts must never stop a payment.
function ignoreErrors(run: () => void) {
  try { run(); } catch (error) { console.error("[checkout:tracking-failed]", error); }
}

function withTimeout<T>(work: Promise<T>, milliseconds: number) {
  return Promise.race([work, new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("TIMEOUT")), milliseconds))]);
}

type PortOnePaymentResponse = Awaited<ReturnType<typeof PortOne.requestPayment>>;
type CheckoutPaymentMethod = "card" | "transfer" | "virtualAccount" | "kakaopay";
import { rememberNaverCheckout, trackNaverBeginCheckout } from "@/lib/analytics/naver";

type PortOnePayMethod = "CARD" | "TRANSFER" | "VIRTUAL_ACCOUNT" | "EASY_PAY";
type CheckoutPaymentTarget = { categoryId: string; product: ApplicationProduct };

const paymentMethodOptions: Array<{ id: CheckoutPaymentMethod; label: string; description: string }> = [
  { id: "card", label: "신용/체크카드", description: "결제하면 바로 들을 수 있어요" },
  { id: "virtualAccount", label: "무통장 입금", description: "입금할 계좌를 받아요. 입금이 확인되면 강의가 열려요" },
  { id: "transfer", label: "실시간 계좌이체", description: "내 은행 계좌에서 바로 결제해요" },
];

const portOnePayMethodByCheckoutMethod: Record<CheckoutPaymentMethod, PortOnePayMethod> = {
  card: "CARD",
  transfer: "TRANSFER",
  virtualAccount: "VIRTUAL_ACCOUNT",
  kakaopay: "EASY_PAY",
};

// Kept in this tab so a failed payment comes back with the same choice.
const PAY_METHOD_KEY = "resetedu:pay-method";
const PENDING_ORDER_KEY = "resetedu:pending-portone-order";

function createPaymentId(seed: string) {
  const randomValue = crypto.getRandomValues(new Uint32Array(1))[0]?.toString(36) || "0";
  const safeSeed = seed.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "member";
  return `pay${Date.now().toString(36)}${safeSeed}${randomValue}`.slice(0, 40);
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
  const [memberUser, setMemberUser] = useState<User | null>(null);
  // Typed here only when the profile has none or it is wrong; saved to the profile before the payment opens.
  const [typedName, setTypedName] = useState("");
  // The birth date from the signup is filled in; null until the member changes it.
  const [typedBirthDate, setTypedBirthDate] = useState<string | null>(null);
  const [identityErrors, setIdentityErrors] = useState<{ name?: string; birthDate?: string }>({});
  const [isMember, setIsMember] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const paymentSubmitLockRef = useRef(false);
  const identitySavedRef = useRef(false);
  const [orderNoticeChecked, setOrderNoticeChecked] = useState(false);
  const [refundNoticeChecked, setRefundNoticeChecked] = useState(false);
  const [sensitiveInfoChecked, setSensitiveInfoChecked] = useState(false);
  const [showAgreementAttention, setShowAgreementAttention] = useState(false);
  const [activeEnrollment, setActiveEnrollment] = useState<EnrollmentRecord | null>(null);
  const [, setEnrollmentCheckFailed] = useState(false);
  const [upsellModalOpen, setUpsellModalOpen] = useState(false);
  const upsellShownRef = useRef(false);
  const [error, setError] = useState("");
  const [checkoutSelectionValid, setCheckoutSelectionValid] = useState(false);
  const [prisonFields, setPrisonFields] = useState<PrisonApplicationFieldsValue>({});
  // Until the address is read, the page must not show another course as the chosen one.
  const [selectionRead, setSelectionRead] = useState(false);
  const [sdkState, setSdkState] = useState<"loading" | "ready" | "failed">("loading");
  const [prepareFailed, setPrepareFailed] = useState(false);
  const [prepareCount, setPrepareCount] = useState(0);
  // The window did not open in time, or the state of the earlier payment is not known.
  const [stalled, setStalled] = useState("");
  const memberUserRef = useRef<User | null>(null);
  const attemptRef = useRef<ReturnType<typeof createPaymentAttempt> | null>(null);
  // A payment whose result this page has not seen. It is looked up before another one starts.
  const openPaymentIdRef = useRef("");
  const runRef = useRef(0);
  const stopWaitingRef = useRef<() => void>(() => undefined);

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
  const selectedChannelKey = selectedPaymentMethod === "kakaopay" ? paymentConfig.kakaoPayChannelKey : paymentConfig.kcpChannelKey;
  const selectedPaymentProvider = selectedPaymentMethod === "kakaopay" ? "portone-kakaopay-v2" : "portone-kcp-v2";
  const selectedPortOnePayMethod = portOnePayMethodByCheckoutMethod[selectedPaymentMethod];
  const hasPaymentConfig = Boolean(paymentConfig.storeId && selectedChannelKey);
  const hasActiveEnrollment = !selectedIsPrison && isEnrollmentActive(activeEnrollment);
  const selectedCategoryAvailable = selectedCategory?.status === "available";
  const checkoutDisplayTitle = selectedIsCounseling ? selectedPaymentOrderName : selectedCourseTitle;
  const preparing = checkoutSelectionValid && !prepareFailed && sdkState !== "failed" && (isInitializing || !isMember || sdkState === "loading");
  const checkoutButtonLabel = hasActiveEnrollment ? "이미 결제한 교육입니다" : isSubmitting ? "결제창 여는 중" : preparing ? "결제 준비 중" : `${won(selectedProduct.price)} ${selectedPaymentMethod === "virtualAccount" ? "입금 계좌 받기" : "결제하기"}`;
  const paymentButtonDisabled = !checkoutSelectionValid || !hasPaymentConfig || !selectedCategoryAvailable || !isMember || hasActiveEnrollment || isInitializing || isSubmitting || sdkState !== "ready";
  const materials = getProductMaterials(selectedCategoryId, selectedProduct);
  const agreedToAll = orderNoticeChecked && refundNoticeChecked;
  const userAgent = selectionRead ? window.navigator.userAgent : "";
  const inAppName = inAppBrowserName(userAgent);
  const externalHref = inAppName ? externalBrowserHref(userAgent, window.location.href) : "";
  const productShortTitle = (product: ApplicationProduct) => (selectedCategory && product.title.replace(selectedCategory.title, "").trim()) || product.title;
  const upsellProduct = getUpsellProductForCheckout(selectedCategoryId, selectedProduct.id);
  const isCounselingUpsell = Boolean(upsellProduct && isCounselingProductId(upsellProduct.id));

  const revealMissingAgreement = (requiresSensitiveInfo = selectedIsCounseling) => {
    const missingAgreementId = !orderNoticeChecked || !refundNoticeChecked
      ? "checkout-agree-all"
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
    setSelectionRead(true);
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
        const user = await withTimeout(requireAuthenticatedUser(), 15_000);
        const [profile] = await withTimeout(Promise.all([getUserProfile(user.uid), user.getIdToken()]), 15_000);
        if (cancelled) return;
        memberUserRef.current = user;
        if (!attemptRef.current) {
          attemptRef.current = newAttempt(user.uid);
          attemptRef.current.mark("page_enter");
        }

        const identity = getCertificateIdentity(profile);
        const realName = identity.realName.trim();
        // The profile birth date first: a member may have corrected it after an earlier payment.
        const birthDate = getUserBirthDate(profile) || identity.dateOfBirth.trim();

        setIsMember(true);
        setMemberUser(user);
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
        if (message !== "AUTH_LOGIN_REQUIRED") {
          // The member may well be signed in: sending them to the login page would only bounce them back here.
          console.error("[checkout:prepare-failed]", authError);
          setPrepareFailed(true);
          return;
        }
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
  }, [router, selectedCourseId, selectedEntitlementCourseId, selectedCategoryId, prisonOnly, prepareCount]);

  const newAttempt = (uid: string) => createPaymentAttempt(createPaymentId(uid));

  const prepareSdk = () => {
    setSdkState("loading");
    loadPortOne().then(() => setSdkState("ready")).catch((sdkError) => {
      console.error("[checkout:sdk-load-failed]", sdkError);
      attemptRef.current?.mark("sdk_failed", { failureCode: "SDK_LOAD_FAILED" });
      attemptRef.current?.send(memberUserRef.current);
      setSdkState("failed");
    });
  };
  useEffect(prepareSdk, []);
  const prepareAgain = () => {
    if (sdkState === "failed") prepareSdk();
    if (prepareFailed) {
      setPrepareFailed(false);
      setIsInitializing(true);
      setPrepareCount((count) => count + 1);
    }
  };

  useEffect(() => {
    if (isMember && sdkState === "ready") attemptRef.current?.mark("ready");
  }, [isMember, sdkState]);

  useEffect(() => {
    // Going back from the payment page can show this page as it was left, with the button still locked.
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      runRef.current += 1;
      stopWaitingRef.current();
      paymentSubmitLockRef.current = false;
      setIsSubmitting(false);
      setStalled("");
    };
    const onHide = () => attemptRef.current?.send(memberUserRef.current);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("pagehide", onHide);
    return () => {
      stopWaitingRef.current();
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  useEffect(() => {
    const saved = window.sessionStorage.getItem(PAY_METHOD_KEY);
    const method = paymentMethodOptions.find((option) => option.id === saved)?.id;
    if (method) setSelectedPaymentMethod(method);
  }, []);
  const choosePaymentMethod = (method: CheckoutPaymentMethod) => {
    setSelectedPaymentMethod(method);
    window.sessionStorage.setItem(PAY_METHOD_KEY, method);
  };

  const handleRequestPayment = async (target?: CheckoutPaymentTarget) => {
    if (paymentSubmitLockRef.current) return;
    paymentSubmitLockRef.current = true;
    setIsSubmitting(true);
    setStalled("");
    const run = ++runRef.current;
    const isCurrent = () => run === runRef.current;

    const releasePaymentSubmitLock = () => {
      if (!isCurrent()) return;
      stopWaitingRef.current();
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
    attemptRef.current?.mark("click", { productId: paymentTarget.product.id, method: selectedPortOnePayMethod });

    try {
      const user = await requireAuthenticatedUser();
      authenticatedPaymentUser = user;
      const profilePromise = profileReady && !identitySavedRef.current && customerUid === user.uid && buyerName.trim() && buyerBirthDate.trim()
        ? Promise.resolve(null)
        : withTimeout(getUserProfile(user.uid), 10_000);
      const enrollmentPromise = prisonOnly ? Promise.resolve([]) : getVerifiedUserEnrollments(user, paymentTarget.entitlementCourseId, { lookup: "direct" });
      const profile = await profilePromise;
      const identity = profile
        ? { realName: getCertificateIdentity(profile).realName, dateOfBirth: getUserBirthDate(profile) || getCertificateIdentity(profile).dateOfBirth }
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

    const attempt = attemptRef.current ?? newAttempt(verifiedUid);
    attemptRef.current = null; // one number per attempt: PortOne refuses a number that was already paid
    attempt.mark("click", { productId: paymentTarget.product.id, method: selectedPortOnePayMethod });
    const activePaymentId = (prisonInfo ? "prison-" : "") + attempt.id;
    const finishAttempt = (stage: "cancelled" | "failed" | "order_failed", failureCode?: string) => {
      attempt.mark(stage, { failureCode });
      attempt.send(authenticatedPaymentUser);
      if (!attemptRef.current) attemptRef.current = newAttempt(verifiedUid);
    };
    const waitTimer = window.setTimeout(() => {
      if (!isCurrent()) return;
      attempt.mark("timeout", { failureCode: "WINDOW_NOT_OPENED" });
      attempt.send(authenticatedPaymentUser);
      paymentSubmitLockRef.current = false;
      setIsSubmitting(false);
      setStalled(windowFailedText);
    }, WINDOW_WAIT);
    let stopWatching = () => {};
    stopWaitingRef.current = () => { window.clearTimeout(waitTimer); stopWatching(); };

    try {
      const confirmUrl = prisonInfo ? getPrisonConfirmUrl(paymentConfig.confirmUrl) : paymentConfig.confirmUrl;
      const successPath = prisonInfo && process.env.NEXT_PUBLIC_PRISON_API_BASE_URL
        ? "/prison-education/payment/success/"
        : "/payment/success";
      const paymentAttribution = getStoredAttribution();
      window.localStorage.setItem(PENDING_ORDER_KEY, JSON.stringify({ paymentId: activePaymentId, categoryId: paymentTarget.categoryId, productId: paymentTarget.product.id, courseId: paymentTarget.courseId, amount: paymentTarget.product.price, paymentMethod: selectedPortOnePayMethod, certificateName: verifiedName, certificateBirthDate: verifiedBirthDate, familyInfo, phoneNumber: buyerPhone.trim() || null, buyerPhone: buyerPhone.trim() || null, agreements: { termsVersion: policyVersions.terms, privacyVersion: policyVersions.privacy, refundPolicyVersion: policyVersions.refund, sensitiveInfoVersion: isCounselingProductId(paymentTarget.product.id) ? policyVersions.sensitiveInfo : null }, attribution: paymentAttribution, savedAt: new Date().toISOString() }));
      try {
        const paymentUser = authenticatedPaymentUser;
        if (!paymentUser) throw new Error("AUTH_LOGIN_REQUIRED");
        if (paymentUser.uid !== verifiedUid) throw new Error("USER_MISMATCH");
        const idToken = await paymentUser.getIdToken();
        const orderCreateUrl = confirmUrl.replace(/\/api\/payments\/confirm$/, "/api/payments/portone-order");
        const orderResponse = await fetch(orderCreateUrl, {
          method: "POST",
          signal: AbortSignal.timeout?.(20_000),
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
          if (!isCurrent()) return;
          finishAttempt("order_failed", typeof orderPayload.code === "string" ? orderPayload.code : `HTTP_${orderResponse.status}`);
          setStalled("");
          setError(normalizeCheckoutErrorMessage(orderMessage));
          releasePaymentSubmitLock();
          return;
        }
      } catch (orderCreateError) {
        console.error("PortOne pending order create failed", orderCreateError);
        if (!isCurrent()) return;
        finishAttempt("order_failed", "ORDER_REQUEST_FAILED");
        setStalled(windowFailedText);
        releasePaymentSubmitLock();
        return;
      }

      if (!isCurrent()) return; // the member already started again
      const attribution = paymentAttribution;
      ignoreErrors(() => rememberNaverCheckout(activePaymentId));
      ignoreErrors(() => trackEvent("checkout_start", { category: paymentTarget.categoryId, productId: paymentTarget.product.id, price: paymentTarget.product.price, ...attribution }));
      ignoreErrors(() => trackBeginCheckout({
        value: paymentTarget.product.price,
        currency: "KRW",
        items: [{ item_id: paymentTarget.product.id, item_name: paymentTarget.courseTitle, price: paymentTarget.product.price, quantity: 1 }],
      }));
      ignoreErrors(trackNaverBeginCheckout);
      openPaymentIdRef.current = activePaymentId;
      attempt.mark("window_requested");
      attempt.send(authenticatedPaymentUser);
      stopWatching = watchPaymentWindow(() => {
        window.clearTimeout(waitTimer);
        if (isCurrent()) setStalled("");
        attempt.mark("window_opened");
        attempt.send(authenticatedPaymentUser);
      });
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
          fullName: verifiedName.slice(0, 30),
          email: buyerEmail.trim() || undefined,
          phoneNumber: paymentPhone(buyerPhone),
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

      stopWatching();
      if (response?.code !== undefined) {
        finishAttempt(isPaymentCancel(response.code, response.message) ? "cancelled" : "failed", response.code);
        if (!isCurrent()) return;
        openPaymentIdRef.current = "";
        setStalled("");
        setError(paymentFailureText(response.code, response.message));
        releasePaymentSubmitLock();
        return;
      }

      const confirmedPaymentId = response?.paymentId || activePaymentId;
      window.location.href = `${successPath}?paymentId=${encodeURIComponent(confirmedPaymentId)}&courseId=${encodeURIComponent(paymentTarget.courseId)}&categoryId=${encodeURIComponent(paymentTarget.categoryId)}&productId=${encodeURIComponent(paymentTarget.product.id)}`;
    } catch (paymentError) {
      console.error("PortOne requestPayment failed", { paymentId: activePaymentId, productId: paymentTarget.product.id, error: paymentError });
      stopWatching();
      const message = paymentError instanceof Error ? paymentError.message : "";
      finishAttempt("failed", /팝업/.test(message) ? "POPUP_BLOCKED" : "WINDOW_CALL_FAILED");
      if (!isCurrent()) return;
      setStalled(/팝업/.test(message) ? "팝업이 막혀 있어 결제창을 열지 못했어요. 주소창 옆의 팝업 차단을 풀고 다시 시도해 주세요." : windowFailedText);
      releasePaymentSubmitLock();
    }
  };

  /** Asks the server what became of a payment. "none": not paid, so another one may start. */
  const lookUpPayment = async (user: User, paymentId: string) => {
    const confirmUrl = paymentId.startsWith("prison-") ? getPrisonConfirmUrl(paymentConfig.confirmUrl) : paymentConfig.confirmUrl;
    const response = await fetch(confirmUrl.replace(/confirm$/, "portone-status"), {
      method: "POST",
      signal: AbortSignal.timeout?.(8_000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + await user.getIdToken() },
      body: JSON.stringify({ paymentId }),
    });
    if (response.status === 403) return "none"; // another member's payment on a shared device
    const { state } = await response.json().catch(() => ({})) as { state?: string };
    return response.ok && state ? state : "unknown";
  };

  /** A finished payment goes to the result page, which opens the course. */
  const openPaidResult = (paymentId: string, state: string) => {
    if (state !== "paid" && state !== "deposit") return false;
    const successPath = paymentId.startsWith("prison-") && process.env.NEXT_PUBLIC_PRISON_API_BASE_URL ? "/prison-education/payment/success/" : "/payment/success/";
    window.location.href = `${successPath}?${new URLSearchParams({ paymentId, courseId: getCheckoutPaymentTargetDetails().courseId, categoryId: selectedCategoryId, productId: selectedProduct.id })}`;
    return true;
  };

  // After paying, a member may have closed the window or come back in another tab: look before they pay again.
  useEffect(() => {
    if (!memberUser) return;
    let paymentId = "";
    try { paymentId = JSON.parse(window.localStorage.getItem(PENDING_ORDER_KEY) || "{}").paymentId || ""; } catch { /* nothing to look up */ }
    if (!paymentId || openPaymentIdRef.current) return;
    openPaymentIdRef.current = paymentId;
    lookUpPayment(memberUser, paymentId).then((state) => {
      if (openPaymentIdRef.current !== paymentId || paymentSubmitLockRef.current) return;
      if (openPaidResult(paymentId, state)) return;
      if (state !== "none") return;
      openPaymentIdRef.current = "";
      window.localStorage.removeItem(PENDING_ORDER_KEY);
    }).catch((lookUpError) => console.error("[checkout:earlier-payment-check-failed]", lookUpError));
  }, [memberUser]);

  /** Looks up a payment whose result was not seen. Returns false when another one must not start. */
  const earlierPaymentIsClear = async () => {
    const paymentId = openPaymentIdRef.current;
    if (!paymentId) return true;
    if (paymentSubmitLockRef.current) return false;
    paymentSubmitLockRef.current = true;
    setIsSubmitting(true);
    try {
      const user = await requireAuthenticatedUser();
      const state = await lookUpPayment(user, paymentId);
      if (openPaidResult(paymentId, state)) return false;
      if (state === "none") {
        openPaymentIdRef.current = "";
        return true;
      }
      setStalled(state === "processing"
        ? "앞서 누른 결제가 아직 처리되고 있어요. 1분쯤 뒤에 다시 시도해 주세요. 두 번 결제하지 않도록 막아 두었어요."
        : "앞서 누른 결제가 끝났는지 확인하지 못했어요. 잠시 뒤 다시 시도하거나 전화해 주세요.");
      return false;
    } catch (statusError) {
      console.error("[checkout:status-check-failed]", statusError);
      setStalled("앞서 누른 결제가 끝났는지 확인하지 못했어요. 잠시 뒤 다시 시도하거나 전화해 주세요.");
      return false;
    } finally {
      paymentSubmitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCheckoutPaymentClick = () => {
    if (upsellProduct && !upsellShownRef.current) {
      setUpsellModalOpen(true);
      return;
    }
    startPayment();
  };

  const startPayment = () => {
    if (revealMissingIdentity()) return;
    if (!familyInfoReady) {
      setError("교육을 들을 가족 정보를 모두 적어 주세요.");
      document.getElementById("family-fields")?.scrollIntoView({ block: "start" });
      return;
    }
    if (revealMissingAgreement()) return;

    void (async () => {
      if (!(await earlierPaymentIsClear())) return;
      if (!(await saveMissingIdentity())) return;
      await handleRequestPayment();
    })();
  };

  const needsName = isMember && !buyerName.trim();
  const shownBirthDate = typedBirthDate ?? buyerBirthDate;
  const birthDateChanged = typedBirthDate !== null && parseBirthDate(typedBirthDate) !== buyerBirthDate;
  const needsBirthDate = isMember && (!buyerBirthDate.trim() || birthDateChanged);

  const revealMissingIdentity = () => {
    const found = {
      name: needsName && !typedName.trim() ? "이름을 적어 주세요." : undefined,
      birthDate: needsBirthDate && !parseBirthDate(shownBirthDate) ? BIRTH_DATE_ERROR : undefined,
    };
    setIdentityErrors(found);
    if (!found.name && !found.birthDate) return false;
    document.getElementById(found.name ? "checkout-name" : "checkout-birth-date")?.focus();
    return true;
  };

  // handleRequestPayment reads the profile again after a save (identitySavedRef), so it uses what is saved here.
  const identitySavingRef = useRef(false);
  const saveMissingIdentity = async () => {
    if (!needsName && !needsBirthDate) return true;
    if (!memberUser || identitySavingRef.current) return false;
    identitySavingRef.current = true;
    setIsSubmitting(true); // the course and the payment method must not change while this saves
    const birthDate = needsBirthDate ? parseBirthDate(shownBirthDate) : buyerBirthDate.trim();
    try {
      const saved = await withTimeout(saveIdentity(memberUser, { birthDate, name: typedName }), 15_000);
      setBuyerName(saved.realName);
      identitySavedRef.current = true;
      setBuyerBirthDate(birthDate);
      setTypedBirthDate(null);
      return true;
    } catch (saveError) {
      console.error("[checkout:identity-save-failed]", saveError);
      setError("이름과 생년월일을 저장하지 못했습니다. 잠시 후 다시 눌러 주세요.");
      setIsSubmitting(false);
      return false;
    } finally {
      identitySavingRef.current = false;
    }
  };

  const chooseAll = (checked: boolean) => {
    setOrderNoticeChecked(checked);
    setRefundNoticeChecked(checked);
  };

  const closeUpsell = () => {
    upsellShownRef.current = true;
    setUpsellModalOpen(false);
    setError("");
  };
  // The member pressed 결제하기 and then kept the course: go on to the payment without a second press.
  const handleContinueCurrentCheckout = () => {
    closeUpsell();
    startPayment();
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
    <main className={`${styles.flow} ${styles.withBar}`}>
      <div className={styles.wide}>
        <FlowSteps current={2} />
        <h1>결제하기</h1>

        {!selectionRead ? <p role="status" className={styles.lead}>고른 교육을 불러오는 중입니다.</p> : null}
        <div className={styles.orderGrid} style={selectionRead ? undefined : { display: "none" }}>
          <div className={styles.stack}>
            <section className={styles.card} aria-labelledby="order-course">
              <h2 id="order-course">신청할 교육</h2>
              <p>{selectedCategory?.title}</p>
              <fieldset disabled={isSubmitting}>
                <legend className={styles.srOnly}>과정 고르기</legend>
                <div className={styles.choices}>
                  {selectedCategory?.products.map((product) => (
                    <label key={product.id} className={styles.choice} data-checkout-product-choice="true">
                      <input type="radio" name="checkout-product" value={product.id} checked={selectedProduct.id === product.id} onChange={() => handleCheckoutProductSelect(product.id)} />
                      <span className={styles.choiceBody}>
                        <span className={styles.choiceHead}><span>{productShortTitle(product)}</span> <span>{won(product.price)}</span></span>
                        {product.planId === "family-counseling" && product.subtitle ? <span className={styles.choiceNote}>{product.subtitle}</span> : null}
                        {product.planId === "family-basic" ? <span className={styles.choiceNote}>가족참여형 재범방지교육, 가족 명의 수료증</span> : null}
                        {product.planId === "family-practice" ? <span className={styles.choiceNote}>가족참여형 재범방지교육, 가족 명의 수료증, 가족 실천계획서, 가족 탄원서 작성·예시자료</span> : null}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {!prisonOnly ? (
                <label className={styles.section} style={{ display: "block" }}>
                  <span className={styles.label}>다른 사건 교육으로 바꾸기</span>
                  <select className={styles.input} value={selectedCategoryId} disabled={isSubmitting} data-checkout-course-choice="true" onChange={(event) => handleCheckoutCategorySelect(event.target.value)}>
                    {applicationCourseCategories.map((category) => <option key={category.id} value={category.id} disabled={category.status !== "available"}>{category.title}{category.status !== "available" ? " (준비중)" : ""}</option>)}
                  </select>
                </label>
              ) : null}
            </section>

            {selectedIsPrison ? <section id="prison-application-fields" className={styles.card}>
              <h2>수용자교육 신청 정보</h2>
              <p className={styles.lead}>신청자와 실제 교육생을 구분해서 입력해 주세요. 교정시설에 직접 발송하는 경우 수용시설과 수용번호가 필요합니다.</p>
              <PrisonApplicationFields value={prisonFields} onChange={(info) => {
                if (prisonFields.studyCourseId !== info.studyCourseId) {
                  const url = new URL(window.location.href);
                  if (info.studyCourseId) url.searchParams.set("studyCourseId", String(info.studyCourseId));
                  else url.searchParams.delete("studyCourseId");
                  window.history.replaceState(null, "", url.pathname + url.search);
                }
                setPrisonFields(info);
              }} courses={prisonCourses} plan={selectedProduct.planId === "advanced" ? "advanced" : "basic"} />
            </section> : null}

            {selectedIsFamily ? <section className={styles.card} id="family-fields" aria-labelledby="family-title">
              <h2 id="family-title">교육을 들을 가족 정보</h2>
              <p className={styles.lead}>수료 후에는 명의 보호를 위해 회원이 직접 바꿀 수 없습니다.</p>
              <div className={styles.fields}>
                <label><span className={styles.label}>가족 수강자 이름</span><input className={styles.input} value={familyStudentName} onChange={(event) => setFamilyStudentName(event.target.value)} placeholder="홍길동" /></label>
                <label><span className={styles.label}>가족 수강자 생년월일 8자리</span><input className={styles.input} type="text" inputMode="numeric" maxLength={10} value={familyStudentBirthDate} onChange={(event) => setFamilyStudentBirthDate(formatFamilyBirthDateInput(event.target.value))} placeholder="19900101" /></label>
                <label><span className={styles.label}>교육대상자 이름</span><input className={styles.input} value={educationTargetName} onChange={(event) => setEducationTargetName(event.target.value)} placeholder="홍길동" /><span className={styles.hint} style={{ display: "block" }}>회원 이름이 먼저 들어가 있습니다. 실제 교육대상자가 다르면 고쳐 주세요.</span></label>
                <label><span className={styles.label}>교육대상자와의 관계</span><select className={styles.input} value={familyRelation} onChange={(event) => setFamilyRelation(event.target.value)}><option value="">선택</option>{familyRelations.map((item) => <option key={item}>{item}</option>)}</select></label>
                {familyRelation === "기타" ? <label><span className={styles.label}>관계를 직접 적어 주세요</span><input className={styles.input} value={familyRelationOther} onChange={(event) => setFamilyRelationOther(event.target.value)} /></label> : null}
              </div>
            </section> : null}

            <section className={styles.card} aria-labelledby="order-method">
              <h2 id="order-method">결제 방법</h2>
              <fieldset disabled={isSubmitting}>
                <legend className={styles.srOnly}>결제 방법 고르기</legend>
                <div className={styles.choices}>
                  {paymentMethodOptions.map((option) => (
                    <label key={option.id} className={styles.choice}>
                      <input type="radio" name="checkout-method" value={option.id} checked={selectedPaymentMethod === option.id} onChange={() => choosePaymentMethod(option.id)} />
                      <span className={styles.choiceBody}>
                        <span className={styles.choiceHead}>{option.label}</span>
                        <span className={styles.choiceNote}>{option.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>
          </div>

          <section className={styles.card} aria-labelledby="order-summary">
            <h2 id="order-summary">주문 내용</h2>
            <dl className={styles.facts}>
              <div><dt>교육</dt><dd>{selectedCategory?.title}</dd></div>
              <div><dt>과정</dt><dd>{productShortTitle(selectedProduct)}</dd></div>
              <div><dt>{selectedIsPrison ? "교육 방식" : "수강기간"}</dt><dd>{selectedIsPrison ? "전문교재 기반 서면교육" : `결제일부터 ${duiPreventionCourseProduct.durationDays}일`}</dd></div>
            </dl>

            <div className={styles.section}>
              <h3>받는 자료</h3>
              <ul className={styles.materials}>
                {materials.map((item) => <li key={item.label}><span>{item.label}</span>{item.written ? <span className={styles.tag}>직접 쓰는 서류</span> : null}</li>)}
              </ul>
              {!selectedIsPrison ? <p className={styles.hint}>계획서와 서약서 등 직접 쓰는 서류는 결제 후 바로 쓰고 뽑을 수 있습니다. 수료증은 강의를 모두 들으면 나옵니다.</p> : null}
              {selectedIsCounseling ? <><p className={styles.hint}>{counselingNoticeText}</p><p className={styles.hint}>{counselingEvaluationNoticeText}</p></> : null}
            </div>

            <div className={styles.section}>
              <h3>{selectedIsPrison ? "회원 정보" : "수료증에 들어가는 정보"}</h3>
              {!isInitializing && !isMember && !prepareFailed ? <p role="status" className={styles.small}>로그인 화면으로 이동합니다.</p> : null}
              {isInitializing ? <p role="status" className={styles.small}>회원정보를 불러오는 중입니다.</p> : null}
              {isMember && !needsName ? (
                <>
                  <div className={styles.identityRow}><span><span className={styles.identityLabel}>이름</span> <strong>{buyerName}</strong></span></div>
                  <p className={styles.small}>이름이 틀리면 <a className={styles.link} href={siteInfo.supportPhoneHref}>{siteInfo.supportPhone}</a>로 알려 주세요.</p>
                </>
              ) : null}
              {needsName ? (
                <div className={styles.fields}>
                  <div>
                    <label htmlFor="checkout-name" className={styles.label}>이름</label>
                    <input id="checkout-name" className={styles.input} value={typedName} autoComplete="name" placeholder="홍길동" aria-invalid={Boolean(identityErrors.name)} aria-describedby={identityErrors.name ? "checkout-name-error" : undefined} onChange={(event) => { setTypedName(event.target.value); setIdentityErrors((current) => ({ ...current, name: undefined })); }} />
                    {identityErrors.name ? <p id="checkout-name-error" role="alert" className={styles.fieldError}>{identityErrors.name}</p> : null}
                  </div>
                </div>
              ) : null}
              {isMember ? (
                <div className={styles.fields}>
                  <div>
                    <label htmlFor="checkout-birth-date" className={styles.label}>생년월일 8자리</label>
                    <input id="checkout-birth-date" className={styles.input} value={shownBirthDate} disabled={isSubmitting} inputMode="numeric" maxLength={10} autoComplete="bday" placeholder="19900101" aria-invalid={Boolean(identityErrors.birthDate)} aria-describedby={identityErrors.birthDate ? "checkout-birth-date-error" : buyerBirthDate ? "checkout-birth-date-hint" : undefined} onChange={(event) => { setTypedBirthDate(formatBirthDateInput(event.target.value)); setIdentityErrors((current) => ({ ...current, birthDate: undefined })); }} />
                    {identityErrors.birthDate ? <p id="checkout-birth-date-error" role="alert" className={styles.fieldError}>{identityErrors.birthDate}</p> : buyerBirthDate ? <p id="checkout-birth-date-hint" className={styles.small}>회원정보에 저장된 생년월일입니다. 틀릴 때만 고쳐 주세요.</p> : null}
                  </div>
                </div>
              ) : null}
              {!isInitializing && !isMember && !prepareFailed ? <p>로그인 후 결제할 수 있습니다. <Link href={`/login?next=${encodeURIComponent(checkoutLoginReturnHref)}`} className={styles.link}>로그인 또는 회원가입하기</Link></p> : null}
            </div>

            <p className={styles.total} aria-live="polite"><span>결제 금액</span> <strong className={styles.price}>{won(selectedProduct.price)}</strong></p>

            <div data-required-agreements="true" className={styles.section}>
              <div className={styles.agreements} data-invalid={showAgreementAttention}>
                <label className={`${styles.checkRow} ${styles.checkAll}`}>
                  <input id="checkout-agree-all" type="checkbox" checked={agreedToAll} onChange={(event) => chooseAll(event.target.checked)} />
                  <span>모두 확인하고 동의합니다</span>
                </label>
                <details>
                  <summary>동의 내용 보기 (필수 2가지)</summary>
                  <p><strong>[필수] {selectedIsPrison ? "상품·금액·서면교육 방식 확인" : "상품·금액·수강기간 확인"}</strong><br />{checkoutDisplayTitle}, 결제금액, {selectedIsPrison ? "서면교육 방식" : "수강기간"}을 확인했습니다.</p>
                  <p><strong>[필수] 환불 및 서비스 제공기준 확인</strong><br />{selectedIsPrison ? "교재 발송 및 반송 여부와 실제 제공된 서비스에 따라 환불금액이 달라질 수 있습니다." : "강의 수강을 시작한 이후에는 실제 제공된 교육서비스 부분을 반영하여 환불금액이 산정됩니다. 교육과정을 모두 수료하고 수료증·이수증 또는 과정에 포함된 제공서류를 발급·다운로드·출력한 경우 해당 교육서비스 및 결과물이 모두 제공된 것으로 보아 해당 교육서비스 부분은 환불되지 않는 것을 원칙으로 합니다. 상담 또는 맞춤형 자료가 포함된 과정은 각 서비스의 실제 제공 여부에 따라 환불범위가 달라질 수 있습니다."}</p>
                  <p><Link href="/refund-policy" target="_blank" className={styles.link}>환불규정</Link>, <Link href="/terms" target="_blank" className={styles.link}>이용약관</Link>, <Link href="/privacy-policy" target="_blank" className={styles.link}>개인정보처리방침</Link></p>
                </details>
                {selectedIsCounseling ? <>
                  <label className={styles.checkRow}>
                    <input id="mobile-sensitive-info" type="checkbox" checked={sensitiveInfoChecked} onChange={(event) => setSensitiveInfoChecked(event.target.checked)} />
                    <span>[필수] 민감정보 수집·이용 동의</span>
                  </label>
                  <details><summary>내용 펼쳐보기</summary><p>상담서비스 제공 과정에서 건강상태, 정신건강 관련 정보, 성생활 등 민감정보가 포함될 수 있습니다. 상담서비스 제공, 상담내용 확인 및 신청한 상담 관련 자료 작성을 위해 상담 과정에서 제공하는 서비스상 필요한 민감정보를 수집·이용하며, 서비스 완료 후 3년 또는 관계 법령상 보존기간까지 보유합니다. 동의를 거부할 수 있으나 해당 정보가 반드시 필요한 상담 또는 관련 자료 작성 서비스 이용이 제한될 수 있습니다.</p><p><strong>위 민감정보의 수집·이용에 동의합니다.</strong></p></details>
                </> : null}
              </div>
              {showAgreementAttention ? <p role="alert" className={styles.fieldError}>필수 동의 항목을 체크해 주세요.</p> : null}
            </div>

            {error && !showAgreementAttention ? <p role="alert" className={styles.errorBox}>{error}</p> : null}
            {!isInitializing && !selectedCategoryAvailable ? <p className={styles.noticeBox}>준비중인 과정은 아직 결제할 수 없습니다.</p> : null}
            {!isInitializing && !hasPaymentConfig ? <p role="alert" className={styles.errorBox}>결제 설정 확인이 필요합니다. 잠시 후 다시 시도해 주세요.</p> : null}
            {hasActiveEnrollment ? <div className={styles.noticeBox}><strong>이미 결제한 교육입니다.</strong> 두 번 결제되지 않게 버튼을 막아 두었습니다.<div className={styles.buttonPair}><Link href="/course-room/?v=202607161010" className={styles.blueButton}>강의실로 가기</Link><Link href="/certificate" className={styles.smallButton}>수료증 출력</Link></div></div> : null}

            {prepareFailed || sdkState === "failed" ? (
              <div role="alert" className={styles.errorBox}>
                {prepareFailed ? "회원정보를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." : "결제 준비를 하지 못했어요. 인터넷 연결이나 광고 차단 앱을 확인하고 다시 시도해 주세요."}
                <div className={styles.buttonPair}>
                  <button type="button" className={styles.blueButton} onClick={prepareAgain}>다시 시도</button>
                  <a className={styles.smallButton} href={siteInfo.supportPhoneHref}>전화 문의 {siteInfo.supportPhone}</a>
                </div>
              </div>
            ) : null}
            {stalled ? (
              <div role="alert" id="payment-stalled" className={styles.errorBox}>
                {stalled}
                {inAppName ? <p className={styles.small}>{inAppName} 안에서는 결제창이 안 열릴 수 있어요. {externalHref ? <a className={styles.link} href={externalHref}>다른 브라우저로 열기</a> : "화면 메뉴에서 'Safari로 열기'를 눌러 주세요."}</p> : null}
                <div className={styles.buttonPair}>
                  <button type="button" className={styles.blueButton} onClick={startPayment}>다시 시도</button>
                  <button type="button" className={styles.smallButton} onClick={() => { setStalled(""); document.getElementById("order-method")?.scrollIntoView({ block: "start" }); }}>다른 결제수단</button>
                  <a className={styles.smallButton} href={siteInfo.supportPhoneHref}>전화 문의 {siteInfo.supportPhone}</a>
                </div>
              </div>
            ) : null}

            <div className={styles.fixedBar}>
              <button type="button" onClick={handleCheckoutPaymentClick} disabled={paymentButtonDisabled} className={styles.yellowButton}>{checkoutButtonLabel}</button>
              <p className={styles.hint}>결제창이 안 뜨거나 오류가 있으면 고객센터 <a className={styles.link} href={siteInfo.supportPhoneHref}>{siteInfo.supportPhone}</a>로 연락해 주세요.</p>
              <span role="status" className={styles.srOnly}>{isSubmitting ? "결제창을 여는 중입니다." : ""}</span>
            </div>
            <p className={styles.hint}>고객센터 {siteInfo.supportHours}</p>
          </section>
        </div>
      </div>

      {upsellModalOpen && upsellProduct ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:px-6 sm:py-6" role="dialog" aria-modal="true" aria-labelledby="checkout-upsell-title">
          <div className="flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.30)] sm:max-h-[min(820px,calc(100vh-3rem))] sm:rounded-2xl">
            <div className="flex items-start gap-4 border-b border-slate-200 px-4 py-4 sm:px-7 sm:py-5">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-black tracking-wide text-[#2457C5]">결제 전 과정 안내</p>
                <h2 id="checkout-upsell-title" className="mt-1 break-keep text-xl font-black leading-[1.35] text-slate-950 sm:text-2xl">
                  {isCounselingUpsell ? "교육 이수를 넘어, 진지한 반성과 변화의 노력을 더욱 깊이 있게 전달하세요." : "반성과 재범방지를 위한 노력, 더욱 충실한 양형자료로 준비하세요."}
                </h2>
              </div>
              <button type="button" onClick={closeUpsell} disabled={isSubmitting} aria-label="추천 안내 닫기" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 disabled:opacity-60">×</button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 text-base leading-6 text-slate-700 sm:px-7 sm:py-6 sm:text-base sm:leading-7">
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
                <div><p className="text-[15px] font-bold text-slate-500">추천 과정 결제금액</p><p className="font-black text-[#10213f]">{upsellProduct.title}</p></div>
                <div className="text-right"><strong className="block text-xl font-black text-[#10213f]">{formatKrw(upsellProduct.price)}</strong><span className="text-[15px] font-bold text-[#7a5b1b]">기존 대비 +{formatKrw(upsellProduct.price - selectedProduct.price)}</span></div>
              </div>
              <p className="mt-4 break-keep text-[15px] leading-5 text-slate-500 sm:text-[15px]">※ 교육 및 상담 관련 자료는 특정한 수사·재판 결과나 양형상 유리한 판단을 보장하지 않습니다. 심리상담의견서와 기관탄원서는 상담 및 내용 검토 완료 후 제공됩니다.</p>
            </div>

            <div className="grid shrink-0 gap-2 border-t border-slate-200 bg-slate-50 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:grid-cols-2 sm:px-7 sm:py-5">
              <button type="button" onClick={handleSelectUpsellCheckout} disabled={isSubmitting} className={buttonClass("primary", "md", "min-h-12 rounded-xl px-3 text-base font-black disabled:opacity-60 sm:order-2")}>{upsellProduct.title}으로 변경 · {formatKrw(upsellProduct.price)}</button>
              <button type="button" onClick={handleContinueCurrentCheckout} disabled={isSubmitting} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-base font-black text-[#10213f] shadow-sm transition hover:border-[#10213f] disabled:opacity-60 sm:order-1">{selectedProduct.title} 유지 · {formatKrw(selectedProduct.price)}</button>
            </div>
          </div>
        </div>
      ) : null}

    </main>
  );
}

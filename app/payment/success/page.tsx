"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { duiPreventionCourseProduct } from "@/lib/course/product";
import { normalizeCourseDisplayText } from "@/lib/course/display-names";
import {
  counselingEvaluationNoticeText,
  getApplicationProduct,
  isCounselingProductId,
} from "@/lib/course/application-products";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { paymentConfig } from "@/lib/payment/config";
import { getPrisonConfirmUrl } from "@/lib/prison/api";
import { ensureCertificateIdentityLock } from "@/lib/firebase/user-profile";
import { invalidateEnrollmentLookupCache } from "@/lib/course/enrollment-service";
import { buttonClass } from "@/app/components/ui/button-styles";
import {
  trackEvent,
  trackGoogleAdsPurchaseConversionOnce,
  trackPurchaseOnce,
} from "@/lib/analytics/ga";
import { queueNaverPurchase } from "@/lib/analytics/naver";
import {
  readStoredAttribution,
  type StoredAttribution,
} from "@/lib/marketing/attribution";
import { getCourseApplyHref } from "@/lib/course/catalog";
import { formatKoreanBankName } from "@/lib/payment/bank-names";

type ConfirmResponse = {
  savedPurchaseId?: string;
  orderId?: string;
  paymentId?: string;
  method?: string;
  status?: string;
  paymentStatus?: string;
  totalAmount?: number;
  naverVerifiedPurchase?: { paymentId: string; orderId: string; amount: number } | null;
  approvedAt?: string;
  expiresAt?: string;
  courseTitle?: string;
  courseId?: string;
  productId?: string;
  productTitle?: string;
  accessStatus?: string;
  educationMode?: string;
  virtualAccount?: {
    bank?: string | null;
    bankCode?: string | null;
    accountNumber?: string | null;
    accountType?: string | null;
    remitteeName?: string | null;
    remitterName?: string | null;
    expiredAt?: string | null;
    issuedAt?: string | null;
  };
  receipt?: {
    url?: string;
  };
};

const disclaimer =
  "본 서비스는 법률 검토나 상담을 제공하지 않으며, 자발적인 교육 이수와 생활 실천 계획 정리를 돕는 민간 교육 서비스입니다.";

const paymentSupportMessage =
  "결제 실패 시 언제든 고객센터 010-7727-8619로 연락주시면 즉시 조치해드리겠습니다.";

const CARD_APPROVAL_DELAY_MESSAGE =
  "안녕하세요. 리셋 재범방지교육센터입니다.\n\n결제 과정에서 카드 승인 후 수강권 반영이 지연된 것으로 확인됩니다.\n중복 결제는 하지 말아주시고, 승인 문자 또는 결제 시각을 보내주시면 확인 후 수강권을 즉시 반영해드리겠습니다.\n\n문제가 계속되면 고객센터 010-7727-8619로 연락주시면 즉시 조치해드리겠습니다.\n\n이용에 불편을 드려 죄송합니다.";

const birthDateMissingDocumentNotice =
  "출력서류에 생년월일이 미표시되는 경우 마이페이지-회원정보 변경에서 생년월일을 입력하여 주시기 바랍니다.";

function getPaymentDisplayErrorMessage(message?: string) {
  const raw = String(message || "");
  if (raw.includes("certificateBirthDate is not defined"))
    return birthDateMissingDocumentNotice;
  return raw;
}

async function waitForRetry(attempt: number) {
  await new Promise((resolve) => window.setTimeout(resolve, 900 * attempt));
}

async function fetchJsonWithRetry(
  url: string,
  init: RequestInit,
  attempts = 3,
) {
  let lastError: unknown;
  const method = init.method || "GET";
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, init);
      const responseText = await response.text();
      const payload = responseText
        ? (() => {
            try {
              return JSON.parse(responseText);
            } catch {
              return { raw: responseText };
            }
          })()
        : {};
      if (!response.ok) {
        const error = new Error(
          payload?.message || "결제 검증 처리에 실패했습니다.",
        ) as Error & {
          status?: number;
          payload?: unknown;
          url?: string;
          method?: string;
          responseText?: string;
          attempt?: number;
        };
        error.status = response.status;
        error.payload = payload;
        error.url = url;
        error.method = method;
        error.responseText = responseText;
        error.attempt = attempt;
        console.error("Payment confirm API failed", {
          url,
          method,
          status: response.status,
          responseText,
          payload,
          attempt,
        });
        throw error;
      }
      return payload;
    } catch (error) {
      if (error instanceof TypeError)
        console.error("Payment confirm fetch failed before HTTP response", {
          url,
          method,
          attempt,
          message: error.message,
        });
      lastError = error;
      if (attempt === attempts) break;
      await waitForRetry(attempt);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("결제 검증 처리에 실패했습니다.");
}

function readMatchingPendingPortOneOrder(paymentId: string) {
  const raw = window.localStorage.getItem("resetedu:pending-portone-order");
  if (!raw) return null;
  try {
    const pending = JSON.parse(raw) as {
      paymentId?: string;
      categoryId?: string;
      productId?: string;
      courseId?: string;
      amount?: number;
      certificateBirthDate?: string;
      birthDate?: string;
      dateOfBirth?: string;
      phoneNumber?: string;
      buyerPhone?: string;
      customerPhone?: string;
      attribution?: StoredAttribution | null;
    };
    return pending.paymentId === paymentId ? pending : null;
  } catch {
    return null;
  }
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 fill-none stroke-current"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "확인 중";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ko-KR");
}

function formatPaymentMethod(method?: string | null) {
  if (method === "CARD" || method === "PaymentMethodCard")
    return "신용/체크카드";
  if (method === "TRANSFER" || method === "PaymentMethodTransfer")
    return "실시간 계좌이체";
  if (method === "VIRTUAL_ACCOUNT" || method === "PaymentMethodVirtualAccount")
    return "무통장 입금";
  return method || "확인 중";
}

function PortOnePaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "";
  const message = getPaymentDisplayErrorMessage(
    searchParams.get("message") || "",
  );
  const paymentId = searchParams.get("paymentId") || "";
  const recovery = searchParams.get("recovery") === "1";
  const [loading, setLoading] = useState(!code && !message && !recovery);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ConfirmResponse | null>(null);
  const [accountCopied, setAccountCopied] = useState(false);
  const resultProductId =
    result?.productId || searchParams.get("productId") || "";
  const isPrisonResult = result?.educationMode === "correspondence" || resultProductId.startsWith("prison-education-");
  const isCounselingResult =
    isCounselingProductId(resultProductId) ||
    result?.productTitle === "심리상담 종합과정" ||
    String(result?.courseTitle || "").includes("심리상담 종합과정");
  const courseRoomCourseId =
    resultProductId === "drug-addiction-basic" ||
    resultProductId === "drug-addiction-premium"
      ? resultProductId
      : result?.courseId || searchParams.get("courseId") || "";
  const courseRoomHref =
    "/course-room/?v=202607181430" +
    (courseRoomCourseId
      ? "&courseId=" + encodeURIComponent(courseRoomCourseId)
      : "");
  const applicationHref = isPrisonResult ? "/prison-education/" : getCourseApplyHref(
    result?.courseId || searchParams.get("courseId") || "",
  );
  const isAwaitingDeposit =
    result?.paymentStatus === "awaiting_deposit" ||
    result?.status === "awaiting_deposit";
  const virtualAccountBankName = formatKoreanBankName(
    result?.virtualAccount?.bank,
    result?.virtualAccount?.bankCode,
  );
  const verifiedPaymentStatus = String(
    result?.paymentStatus || result?.status || "",
  ).toLowerCase();
  const isVerifiedPaid =
    Boolean(result) &&
    !loading &&
    !error &&
    !isAwaitingDeposit &&
    (verifiedPaymentStatus === "paid" || result?.accessStatus === "active");
  useEffect(() => {
    if (!isVerifiedPaid || !isCounselingResult || !result) return;
    const verifiedOrderId =
      result.orderId || result.savedPurchaseId || result.paymentId || paymentId;
    const counselingParams = new URLSearchParams({ fromPayment: "1" });
    if (verifiedOrderId) counselingParams.set("orderId", verifiedOrderId);
    router.replace(`/counseling/?${counselingParams.toString()}`);
  }, [
    error,
    isAwaitingDeposit,
    isCounselingResult,
    isVerifiedPaid,
    loading,
    paymentId,
    result,
    router,
  ]);
  const copyVirtualAccountNumber = async () => {
    const accountNumber = result?.virtualAccount?.accountNumber;
    if (!accountNumber) return;
    try {
      await navigator.clipboard.writeText(accountNumber);
      setAccountCopied(true);
      window.setTimeout(() => setAccountCopied(false), 1800);
    } catch (copyError) {
      console.error(copyError);
    }
  };

  useEffect(() => {
    if (code || message) {
      trackEvent("payment_fail", { page_location: window.location.origin + "/payment/success/", page_referrer: window.location.origin + "/", page_title: "결제 실패" });
      setLoading(false);
      return;
    }
    if (recovery) {
      setError(CARD_APPROVAL_DELAY_MESSAGE);
      setLoading(false);
      return;
    }
    if (!paymentId) {
      setError(
        "결제번호가 전달되지 않았습니다. 결제내역 확인 후 수강권을 반영할 수 있습니다.",
      );
      setLoading(false);
      return;
    }

    const isPrisonPayment = paymentId.startsWith("prison-");
    const confirmUrl = isPrisonPayment ? getPrisonConfirmUrl(paymentConfig.confirmUrl) : paymentConfig.confirmUrl;
    if (!confirmUrl) {
      setError("결제 검증 Worker URL이 설정되지 않았습니다.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    const syncPayment = async () => {
      try {
        const user = await requireAuthenticatedUser();
        if (!isPrisonPayment) invalidateEnrollmentLookupCache(user.uid);
        const idToken = await user.getIdToken();
        const pending = readMatchingPendingPortOneOrder(paymentId);
        const categoryId =
          pending?.categoryId ||
          searchParams.get("categoryId") ||
          searchParams.get("category") ||
          "";
        const productId =
          pending?.productId || searchParams.get("productId") || "";
        const product = getApplicationProduct(categoryId, productId);
        const confirmedCourseId =
          pending?.courseId ||
          searchParams.get("courseId") ||
          product?.courseId ||
          "";
        if (!categoryId || !productId || !product || !confirmedCourseId) {
          throw new Error(
            "결제 상품 정보를 확인할 수 없어 처리를 중단했습니다. 고객센터로 문의해 주세요.",
          );
        }
        const amount =
          typeof pending?.amount === "number" ? pending.amount : product?.price;
        const attribution =
          readStoredAttribution() || pending?.attribution || null;

        const payload = await fetchJsonWithRetry(confirmUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + idToken,
          },
          body: JSON.stringify({
            paymentId,
            uid: user.uid,
            courseId: confirmedCourseId,
            categoryId,
            productId,
            amount,
            legalDisclaimerAccepted: true,
            finalReviewResponsibilityAccepted: true,
            certificateBirthDate:
              pending?.certificateBirthDate ||
              pending?.birthDate ||
              pending?.dateOfBirth ||
              null,
            birthDate:
              pending?.birthDate ||
              pending?.certificateBirthDate ||
              pending?.dateOfBirth ||
              null,
            dateOfBirth:
              pending?.dateOfBirth ||
              pending?.certificateBirthDate ||
              pending?.birthDate ||
              null,
            phoneNumber: pending?.phoneNumber || pending?.buyerPhone || pending?.customerPhone || null,
            buyerPhone:
              pending?.buyerPhone ||
              pending?.phoneNumber ||
              pending?.customerPhone ||
              null,
            customerPhone:
              pending?.customerPhone ||
              pending?.phoneNumber ||
              pending?.buyerPhone ||
              null,
            attribution,
          }),
        });

        if (!cancelled) {
          setResult(payload);
          if (!isPrisonPayment) invalidateEnrollmentLookupCache(user.uid);
          const isDepositWaiting =
            payload?.paymentStatus === "awaiting_deposit" ||
            payload?.status === "awaiting_deposit";
          const status = payload.paymentStatus || payload.status;
          const isPaidResponse = status ? status === "paid" : !isPrisonPayment && payload.accessStatus === "active";
          const paidAmount = payload.totalAmount;
          if (
            !isDepositWaiting && isPaidResponse && payload.paymentId === paymentId &&
            typeof paidAmount === "number" && Number.isSafeInteger(paidAmount) && paidAmount > 0
          ) {
            void trackGoogleAdsPurchaseConversionOnce({
              transaction_id: payload.paymentId,
              value: paidAmount,
              currency: "KRW",
            });

            const tier = productId.split("-").pop();
            const tierNames = new Map([
              ["basic", "기본 수료과정"],
              ["advanced", "심화이수과정"],
              ["counseling", "심리상담 종합과정"],
              ["correspondence", "통신교육"],
            ]);
            const tierName = tierNames.get(tier ?? "");
            void trackPurchaseOnce({
              transaction_id: payload.paymentId,
              value: paidAmount,
              currency: "KRW",
              items: [{
                item_id: tierName ? `course-${tier}` : "course-other",
                item_name: tierName || "수강권",
                price: paidAmount,
                quantity: 1,
              }],
            }).then(() => {
              trackEvent("payment_success", {
                page_location: window.location.origin + "/payment/success/",
                page_referrer: window.location.origin + "/",
                page_title: "결제 완료",
                price: paidAmount,
              });
            }).catch(() => {
              // 측정 실패가 결제 완료 처리를 중단하지 않도록 합니다.
            });
          }
          if (!isDepositWaiting) {
            const verifiedPurchase = payload.naverVerifiedPurchase;
            if ((payload.accessStatus === "active" || (payload.educationMode === "correspondence" && payload.paymentStatus === "paid")) && verifiedPurchase?.paymentId === paymentId) {
              queueNaverPurchase(verifiedPurchase);
            }
            if (payload.educationMode !== "correspondence") {
              const entitlementCourseId =
                payload.courseId ||
                pending?.courseId ||
                searchParams.get("courseId") ||
                product?.courseId ||
                duiPreventionCourseProduct.courseId;
              window.localStorage.setItem(
                "resetedu:recent-paid-entitlement",
                JSON.stringify({
                  paymentId: payload.paymentId || paymentId,
                  orderId:
                    payload.orderId || payload.savedPurchaseId || paymentId,
                  courseId: entitlementCourseId,
                  productId: payload.productId || productId,
                  savedAt: new Date().toISOString(),
                }),
              );
            }
          }

          window.localStorage.removeItem("resetedu:pending-portone-order");
        }

        if (
          !(
            payload?.paymentStatus === "awaiting_deposit" ||
            payload?.status === "awaiting_deposit"
          )
        ) {
          try {
            await ensureCertificateIdentityLock({
              uid: user.uid,
              purchaseId:
                payload.savedPurchaseId || payload.orderId || paymentId,
              lockSource: "payment",
            });
          } catch (lockError) {
            console.error(lockError);
          }
        }
      } catch (syncError) {
        console.error(syncError);
        const errorMessage =
          syncError instanceof Error ? syncError.message : "";
        if (errorMessage === "AUTH_LOGIN_REQUIRED") {
          router.replace(
            "/login?next=" +
              encodeURIComponent("/payment/success?" + searchParams.toString()),
          );
          if (!cancelled)
            setError("로그인한 회원만 결제 완료를 계정에 연결할 수 있습니다.");
          return;
        }
        if (!cancelled) {
          const rawDetail =
            syncError instanceof Error && "status" in syncError
              ? `${(syncError as any).responseText || syncError.message}`
              : CARD_APPROVAL_DELAY_MESSAGE;
          const detail =
            getPaymentDisplayErrorMessage(rawDetail) ||
            CARD_APPROVAL_DELAY_MESSAGE;
          setError(detail);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void syncPayment();
    return () => {
      cancelled = true;
    };
  }, [code, message, paymentId, recovery, router, searchParams]);

  if (code || message) {
    return (
      <main className="min-h-screen bg-[#f3f6f9] px-4 py-8 text-slate-950 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-6 lg:p-8">
          <h1 className="text-[1.9rem] font-bold leading-tight text-slate-950 sm:text-3xl">
            결제가 완료되지 않았습니다
          </h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            결제가 취소되었거나 처리 중 문제가 발생했습니다. 내용을 확인한 뒤
            다시 시도해 주세요.
          </p>
          <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm leading-7 text-red-700">
            {message || "결제 실패 사유를 확인하지 못했습니다."}
          </div>
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold leading-7 text-amber-900">
            {paymentSupportMessage}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={applicationHref}
              className={buttonClass(
                "primary",
                "md",
                "rounded-full px-6 font-bold",
              )}
            >
              결제 페이지로 돌아가기
            </Link>
            <Link
              href="/refund-policy"
              className={buttonClass(
                "secondary",
                "md",
                "rounded-full px-6 font-bold",
              )}
            >
              환불규정 보기
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6f9] px-4 py-10 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#10213f] text-white">
          <CheckIcon />
        </div>
        <h1 className="mt-5 text-3xl font-bold text-slate-950 sm:text-4xl">
          {isAwaitingDeposit ? "무통장 입금대기" : "결제 완료 확인"}
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          {loading
            ? "서버에서 결제 상태와 금액을 검증하는 중입니다."
            : error
              ? "결제 검증을 완료하지 못했습니다."
              : isAwaitingDeposit
                ? "입금 확인 전이며, 입금이 확인되면 수강권이 자동으로 활성화됩니다."
                : "결제 검증이 완료되어 수강권이 반영되었습니다."}
        </p>
        {isCounselingResult && isVerifiedPaid ? (
          <div className="mt-7 rounded-xl border-2 border-[#d3b271] bg-[#fffaf0] p-5 text-left text-sm font-bold leading-7 text-[#5f4514]">
            <p className="text-base font-black text-slate-950">
              결제가 정상적으로 완료되었습니다.
            </p>
            <p className="mt-2">
              마이페이지의{" "}
              <strong className="text-slate-950">심리상담 요청 및 현황</strong>
              에서 서면 또는 유선 심리상담 중 원하는 방식을 반드시 신청해
              주세요.
            </p>
            <p className="mt-2 text-slate-800">
              {counselingEvaluationNoticeText}
            </p>
          </div>
        ) : null}

        <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-5 text-left">
          {loading ? (
            <p className="text-sm text-slate-600">
              결제 정보를 확인하는 중입니다...
            </p>
          ) : null}
          {error ? (
            <p className="whitespace-pre-line text-sm leading-7 text-red-700">
              {error}
            </p>
          ) : null}
          {!loading && result && isAwaitingDeposit ? (
            <div className="overflow-hidden rounded-2xl border border-[#C9D8E8] bg-white shadow-[0_18px_50px_rgba(15,23,42,.08)]">
              <div className="border-b border-[#C9D8E8] bg-[linear-gradient(135deg,#10213F,#173968)] px-5 py-5 text-white sm:px-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-black text-white">입금대기</span>
                  <span className="text-xs font-bold text-blue-100">NHN KCP 안전결제</span>
                </div>
                <h2 className="mt-4 text-2xl font-black leading-tight text-white sm:text-3xl">가상계좌 발급이 완료되었습니다</h2>
                <p className="mt-2 text-sm leading-6 text-blue-100">{isPrisonResult ? "입금 확인 후 서면교육 신청이 접수됩니다." : "입금 확인 후 수강권이 자동으로 활성화됩니다."}</p>
              </div>

              <div className="p-5 sm:p-7">
                <div className="rounded-2xl border-2 border-[#173968] bg-[#F5F8FC] p-5 text-center sm:p-6">
                  <p className="text-sm font-black text-[#475569]">입금할 계좌</p>
                  <p className="mt-2 text-xl font-black text-[#173968] sm:text-2xl">{virtualAccountBankName}</p>
                  <p className="mt-2 break-all text-[25px] font-black tracking-[.02em] text-slate-950 sm:text-3xl">
                    {result.virtualAccount?.accountNumber || "계좌번호 확인 중"}
                  </p>
                  {result.virtualAccount?.accountNumber ? (
                    <button type="button" onClick={() => void copyVirtualAccountNumber()} className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#173968] px-5 text-sm font-black text-white shadow-sm transition hover:bg-[#10213F] focus:outline-none focus:ring-4 focus:ring-[#2563EB]/25">
                      {accountCopied ? "복사되었습니다 ✓" : "계좌번호 복사"}
                    </button>
                  ) : null}
                </div>

                <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold text-slate-500">입금금액</dt>
                    <dd className="mt-1 text-xl font-black text-[#10213F]">{typeof result.totalAmount === "number" ? result.totalAmount.toLocaleString("ko-KR") + "원" : "확인 중"}</dd>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold text-slate-500">입금기한</dt>
                    <dd className="mt-1 text-sm font-black leading-6 text-slate-950">{formatDateTime(result.virtualAccount?.expiredAt)}</dd>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold text-slate-500">예금주</dt>
                    <dd className="mt-1 text-sm font-black leading-6 text-slate-950">{result.virtualAccount?.remitteeName || "결제창 발급정보 참조"}</dd>
                  </div>
                </dl>

                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                  <p className="font-black">입금 전 꼭 확인해 주세요</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    <li>입금금액과 계좌번호를 정확히 확인해 주세요.</li>
                    <li>입금기한이 지나면 해당 가상계좌를 사용할 수 없습니다.</li>
                    <li>입금 확인까지 금융기관 사정에 따라 잠시 시간이 걸릴 수 있습니다.</li>
                  </ul>
                </div>

                <p className="mt-4 break-all text-center text-xs leading-5 text-slate-500">주문번호 {result.orderId || result.paymentId || paymentId}</p>
              </div>
            </div>
          ) : null}
          {!loading && result && !isAwaitingDeposit ? (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-slate-500">상품명</dt>
                <dd className="mt-1 text-base font-bold text-slate-950">
                  {String(
                    normalizeCourseDisplayText(
                      result.courseTitle ||
                        result.productTitle ||
                        duiPreventionCourseProduct.courseTitle,
                    ),
                  )}{" "}
                  수강권
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">
                  결제금액
                </dt>
                <dd className="mt-1 text-2xl font-bold text-[#10213f]">
                  {typeof result.totalAmount === "number"
                    ? result.totalAmount.toLocaleString("ko-KR") + "원"
                    : "확인 완료"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">
                  결제수단
                </dt>
                <dd className="mt-1 text-base font-bold text-slate-950">
                  {formatPaymentMethod(result.method)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">
                  {isPrisonResult ? "신청 상태" : "수강권 상태"}
                </dt>
                <dd className="mt-1 text-base font-bold text-slate-950">
                  {isPrisonResult ? "서면교육 신청 완료" : result.accessStatus || "active"}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {!isAwaitingDeposit && !isPrisonResult ? (
            <Link
              href={courseRoomHref}
              className={buttonClass(
                "primary",
                "md",
                "rounded-full px-6 font-bold",
              )}
            >
              내 강의실로 이동
            </Link>
          ) : null}
          <Link
            href={applicationHref}
            className={buttonClass(
              "secondary",
              "md",
              "rounded-full px-6 font-bold",
            )}
          >
            {isPrisonResult ? "수용자교육 안내 보기" : "결제 페이지로 이동"}
          </Link>
        </div>
      </div>
    </main>
  );
}

function InvalidPaymentSuccessContent() {
  return (
    <main className="min-h-screen bg-[#f3f6f9] px-4 py-10 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl rounded-[1.75rem] border border-[#d7e1ef] bg-white p-6 text-center shadow-[0_24px_60px_rgba(15,23,42,0.10)] sm:p-8">
        <h1 className="text-3xl font-bold sm:text-4xl">
          결제 정보가 없습니다.
        </h1>
        <p className="mt-4 text-sm leading-7 text-slate-600">
          공식 결제 페이지에서 결제를 진행해 주세요. 이 화면에서는 수강권을
          생성하거나 변경하지 않습니다.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/courses/apply/"
            className={buttonClass(
              "primary",
              "md",
              "rounded-full px-6 font-bold",
            )}
          >
            결제 페이지로 이동
          </Link>
          <Link
            href="/dashboard"
            className={buttonClass(
              "secondary",
              "md",
              "rounded-full px-6 font-bold",
            )}
          >
            내 수강권 확인
          </Link>
        </div>
      </div>
    </main>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  if (
    searchParams.get("paymentId") ||
    searchParams.get("code") ||
    searchParams.get("message")
  )
    return <PortOnePaymentSuccessContent />;
  return <InvalidPaymentSuccessContent />;
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[linear-gradient(180deg,#07111f_0%,#09111d_45%,#050a12_100%)] px-4 py-10 text-white sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 lg:p-8">
            <p className="text-sm text-white/70">
              결제 완료 정보를 불러오는 중입니다...
            </p>
          </div>
        </main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
